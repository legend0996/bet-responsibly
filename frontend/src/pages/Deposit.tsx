import React, { useState } from 'react';
import { paymentAPI } from '../services/api';
import { toast } from 'react-toastify';

const Deposit: React.FC = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [checkoutRequestID, setCheckoutRequestID] = useState<string | null>(null);

  const formatPhone = (phone: string) => {
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '254' + cleaned.substring(1);
    }
    if (!cleaned.startsWith('254')) {
      cleaned = '254' + cleaned;
    }
    return cleaned;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!phoneNumber || !amount) {
      toast.error('Please enter phone number and amount');
      return;
    }

    const formattedPhone = formatPhone(phoneNumber);
    if (formattedPhone.length !== 12) {
      toast.error('Please enter a valid phone number');
      return;
    }

    const numAmount = parseFloat(amount);
    if (numAmount < 10 || numAmount > 100000) {
      toast.error('Amount must be between 10 and 100,000 KES');
      return;
    }

    setIsLoading(true);

    try {
      const response = await paymentAPI.initiateDeposit({
        phoneNumber: formattedPhone,
        amount: numAmount,
      });

      setCheckoutRequestID(response.data.data.checkoutRequestID);
      toast.success('Please check your phone and enter M-Pesa PIN');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to initiate deposit');
    } finally {
      setIsLoading(false);
    }
  };

  const checkStatus = async () => {
    if (!checkoutRequestID) return;

    try {
      const response = await paymentAPI.checkDepositStatus(checkoutRequestID);
      toast.info(`Status: ${response.data.data.resultDesc || 'Processing'}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to check status');
    }
  };

  const quickAmounts = [100, 200, 500, 1000, 2000, 5000];

  return (
    <div className="min-h-screen bg-dark p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">Deposit</h1>

        <div className="card p-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-white mb-2">M-Pesa Deposit</h2>
            <p className="text-gray-400 text-sm">
              Enter your M-Pesa registered phone number and amount to deposit.
            </p>
          </div>

          {!checkoutRequestID ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="input-field"
                  placeholder="07XX XXX XXX"
                  required
                />
                <p className="text-gray-500 text-xs mt-1">
                  Enter your M-Pesa registered number
                </p>
              </div>

              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Amount (KES)
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="input-field"
                  placeholder="Enter amount"
                  min="10"
                  max="100000"
                  required
                />
                <p className="text-gray-500 text-xs mt-1">
                  Min: 10 KES, Max: 100,000 KES
                </p>
              </div>

              <div>
                <label className="block text-gray-400 text-sm mb-2">Quick Select</label>
                <div className="flex flex-wrap gap-2">
                  {quickAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmount(amt.toString())}
                      className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm text-white"
                    >
                      {amt}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-primary disabled:opacity-50"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </span>
                ) : (
                  'Deposit'
                )}
              </button>
            </form>
          ) : (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white">Payment Pending</h3>
              <p className="text-gray-400">
                Please check your phone and enter your M-Pesa PIN to complete the payment.
              </p>
              <div className="bg-gray-800 rounded-lg p-4">
                <p className="text-gray-400 text-sm">Transaction ID</p>
                <p className="text-white font-mono text-sm break-all">{checkoutRequestID}</p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={checkStatus}
                  className="flex-1 btn-secondary"
                >
                  Check Status
                </button>
                <button
                  onClick={() => setCheckoutRequestID(null)}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 px-6 rounded-lg"
                >
                  New Deposit
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Instructions */}
        <div className="card p-6 mt-4">
          <h3 className="text-lg font-bold text-white mb-3">How to Deposit</h3>
          <ol className="space-y-2 text-gray-400 text-sm">
            <li className="flex items-start">
              <span className="bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">1</span>
              Enter your M-Pesa registered phone number
            </li>
            <li className="flex items-start">
              <span className="bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">2</span>
              Enter the amount you want to deposit
            </li>
            <li className="flex items-start">
              <span className="bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">3</span>
              Click Deposit and wait for the STK push
            </li>
            <li className="flex items-start">
              <span className="bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">4</span>
              Enter your M-Pesa PIN on your phone
            </li>
            <li className="flex items-start">
              <span className="bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center text-xs mr-2 mt-0.5">5</span>
              Your balance will be updated automatically
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default Deposit;
