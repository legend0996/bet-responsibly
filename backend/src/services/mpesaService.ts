import axios from 'axios';
import moment from 'moment';
import pool from '../config/database';
import logger from '../config/logger';
import { MpesaSTKPushRequest, MpesaSTKPushResponse, MpesaCallbackData } from '../types';

class MpesaService {
  private consumerKey: string;
  private consumerSecret: string;
  private passkey: string;
  private shortcode: string;
  private environment: string;
  private baseUrl: string;
  private callbackUrl: string;

  constructor() {
    this.consumerKey = process.env.MPESA_CONSUMER_KEY || '';
    this.consumerSecret = process.env.MPESA_CONSUMER_SECRET || '';
    this.passkey = process.env.MPESA_PASSKEY || '';
    this.shortcode = process.env.MPESA_SHORTCODE || '';
    this.environment = process.env.MPESA_ENVIRONMENT || 'sandbox';
    this.callbackUrl = process.env.MPESA_CALLBACK_URL || '';
    this.baseUrl =
      this.environment === 'production'
        ? 'https://api.safaricom.co.ke'
        : 'https://sandbox.safaricom.co.ke';
  }

  /**
   * Get OAuth access token
   */
  private async getAccessToken(): Promise<string> {
    try {
      const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
      
      const response = await axios.get(
        `${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
        {
          headers: {
            Authorization: `Basic ${auth}`,
          },
        }
      );

      return response.data.access_token;
    } catch (error: any) {
      logger.error('M-Pesa getAccessToken error:', error.response?.data || error.message);
      throw new Error('Failed to get M-Pesa access token');
    }
  }

  /**
   * Generate password for STK push
   */
  private generatePassword(timestamp: string): string {
    const data = `${this.shortcode}${this.passkey}${timestamp}`;
    return Buffer.from(data).toString('base64');
  }

  /**
   * Initiate STK Push (deposit)
   */
  async initiateSTKPush(
    userId: number,
    request: MpesaSTKPushRequest
  ): Promise<MpesaSTKPushResponse> {
    try {
      const accessToken = await this.getAccessToken();
      const timestamp = moment().format('YYYYMMDDHHmmss');
      const password = this.generatePassword(timestamp);

      const response = await axios.post(
        `${this.baseUrl}/mpesa/stkpush/v1/processrequest`,
        {
          BusinessShortCode: this.shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: Math.round(request.amount),
          PartyA: request.phoneNumber,
          PartyB: this.shortcode,
          PhoneNumber: request.phoneNumber,
          CallBackURL: this.callbackUrl,
          AccountReference: request.accountReference,
          TransactionDesc: request.transactionDesc,
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      // Save payment record
      await pool.execute(
        `INSERT INTO mpesa_payments 
         (user_id, merchant_request_id, checkout_request_id, phone_number, amount, status) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          userId,
          response.data.MerchantRequestID,
          response.data.CheckoutRequestID,
          request.phoneNumber,
          request.amount,
          'pending',
        ]
      );

      return {
        merchantRequestID: response.data.MerchantRequestID,
        checkoutRequestID: response.data.CheckoutRequestID,
        responseCode: response.data.ResponseCode,
        responseDescription: response.data.ResponseDescription,
        customerMessage: response.data.CustomerMessage,
      };
    } catch (error: any) {
      logger.error('M-Pesa STK Push error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.errorMessage || 'Failed to initiate M-Pesa payment');
    }
  }

  /**
   * Handle M-Pesa callback
   */
  async handleCallback(callbackData: MpesaCallbackData): Promise<void> {
    try {
      const { stkCallback } = callbackData.body;
      const { 
        MerchantRequestID, 
        CheckoutRequestID, 
        ResultCode, 
        ResultDesc, 
        CallbackMetadata 
      } = stkCallback;

      // Find the payment record
      const [payments] = await pool.execute(
        'SELECT * FROM mpesa_payments WHERE checkout_request_id = ?',
        [CheckoutRequestID]
      );

      const payment = (payments as any[])[0];
      if (!payment) {
        logger.error('Payment record not found for callback:', CheckoutRequestID);
        return;
      }

      // Extract metadata
      let mpesaReceipt = null;
      let transactionDate = null;
      let phoneNumber = null;
      let amount = null;

      if (CallbackMetadata && CallbackMetadata.item) {
        CallbackMetadata.item.forEach((item: any) => {
          switch (item.name) {
            case 'MpesaReceiptNumber':
              mpesaReceipt = item.value;
              break;
            case 'TransactionDate':
              transactionDate = item.value;
              break;
            case 'PhoneNumber':
              phoneNumber = item.value;
              break;
            case 'Amount':
              amount = item.value;
              break;
          }
        });
      }

      const status = ResultCode === 0 ? 'success' : 'failed';

      // Update payment record
      await pool.execute(
        `UPDATE mpesa_payments 
         SET status = ?, result_code = ?, result_desc = ?, mpesa_receipt = ?, 
             transaction_date = ?, updated_at = NOW() 
         WHERE checkout_request_id = ?`,
        [status, ResultCode, ResultDesc, mpesaReceipt, transactionDate, CheckoutRequestID]
      );

      // If successful, create transaction and update user balance
      if (status === 'success' && amount) {
        await this.processSuccessfulDeposit(payment.user_id, amount, mpesaReceipt, phoneNumber);
      }

      logger.info('M-Pesa callback processed:', {
        checkoutRequestID: CheckoutRequestID,
        resultCode: ResultCode,
        status,
      });
    } catch (error: any) {
      logger.error('M-Pesa callback handling error:', error.message);
      throw error;
    }
  }

  /**
   * Process successful deposit
   */
  private async processSuccessfulDeposit(
    userId: number,
    amount: number,
    mpesaReceipt: string,
    phoneNumber: string
  ): Promise<void> {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      // Get current balance
      const [users] = await connection.execute(
        'SELECT balance FROM users WHERE id = ? FOR UPDATE',
        [userId]
      );

      const user = (users as any[])[0];
      if (!user) {
        throw new Error('User not found');
      }

      const balanceBefore = parseFloat(user.balance);
      const balanceAfter = balanceBefore + amount;

      // Create transaction record
      const [transactionResult] = await connection.execute(
        `INSERT INTO transactions 
         (user_id, type, amount, balance_before, balance_after, reference, description, status, mpesa_receipt, mpesa_phone) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
        [
          userId,
          'deposit',
          amount,
          balanceBefore,
          balanceAfter,
          mpesaReceipt,
          'M-Pesa deposit',
          'completed',
          mpesaReceipt,
          phoneNumber,
        ]
      );

      const transactionId = (transactionResult as any)[0]?.id;

      // Update user balance
      await connection.execute(
        'UPDATE users SET balance = ?, total_deposits = total_deposits + ? WHERE id = ?',
        [balanceAfter, amount, userId]
      );

      // Update mpesa_payments with transaction_id
      await connection.execute(
        'UPDATE mpesa_payments SET transaction_id = ? WHERE mpesa_receipt = ?',
        [transactionId, mpesaReceipt]
      );

      await connection.commit();

      logger.info('Deposit processed successfully:', {
        userId,
        amount,
        mpesaReceipt,
        newBalance: balanceAfter,
      });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Check STK Push status
   */
  async checkStatus(checkoutRequestID: string): Promise<any> {
    try {
      const accessToken = await this.getAccessToken();
      const timestamp = moment().format('YYYYMMDDHHmmss');
      const password = this.generatePassword(timestamp);

      const response = await axios.post(
        `${this.baseUrl}/mpesa/stkpushquery/v1/query`,
        {
          BusinessShortCode: this.shortcode,
          Password: password,
          Timestamp: timestamp,
          CheckoutRequestID: checkoutRequestID,
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error('M-Pesa status check error:', error.response?.data || error.message);
      throw new Error('Failed to check payment status');
    }
  }

  /**
   * Initiate B2C payment (withdrawal)
   */
  async initiateB2C(
    userId: number,
    phoneNumber: string,
    amount: number,
    remarks: string = 'Withdrawal'
  ): Promise<any> {
    try {
      const accessToken = await this.getAccessToken();

      const response = await axios.post(
        `${this.baseUrl}/mpesa/b2c/v1/paymentrequest`,
        {
          InitiatorName: 'testapi',
          SecurityCredential: this.passkey,
          CommandID: 'BusinessPayment',
          Amount: Math.round(amount),
          PartyA: this.shortcode,
          PartyB: phoneNumber,
          Remarks: remarks,
          QueueTimeOutURL: `${this.callbackUrl}/b2c-timeout`,
          ResultURL: `${this.callbackUrl}/b2c-result`,
          Occasion: 'Withdrawal',
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error('M-Pesa B2C error:', error.response?.data || error.message);
      throw new Error(error.response?.data?.errorMessage || 'Failed to initiate withdrawal');
    }
  }

  /**
   * Query transaction status
   */
  async queryTransaction(mpesaReceipt: string): Promise<any> {
    try {
      const accessToken = await this.getAccessToken();
      const timestamp = moment().format('YYYYMMDDHHmmss');
      const password = this.generatePassword(timestamp);

      const response = await axios.post(
        `${this.baseUrl}/mpesa/transactionstatus/v1/query`,
        {
          BusinessShortCode: this.shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionID: mpesaReceipt,
          IdentifierType: '1',
          ResultURL: `${this.callbackUrl}/transaction-result`,
          QueueTimeOutURL: `${this.callbackUrl}/transaction-timeout`,
          Remarks: 'Query transaction',
          Occasion: 'Query',
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error('M-Pesa query transaction error:', error.response?.data || error.message);
      throw new Error('Failed to query transaction');
    }
  }
}

export default new MpesaService();
