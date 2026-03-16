export interface User {
  id: number;
  username: string;
  email: string;
  phone: string;
  password_hash: string;
  balance: number;
  total_deposits: number;
  total_withdrawals: number;
  total_bets: number;
  total_wins: number;
  is_active: boolean;
  is_admin: boolean;
  created_at: Date;
  updated_at: Date;
  last_login: Date | null;
}

export interface GameRound {
  id: number;
  round_id: string;
  crash_point: number;
  server_seed: string;
  server_seed_hash: string;
  client_seed: string;
  nonce: number;
  status: 'pending' | 'active' | 'crashed' | 'completed';
  started_at: Date | null;
  crashed_at: Date | null;
  total_bets: number;
  total_bet_amount: number;
  total_payout: number;
}

export interface Bet {
  id: number;
  user_id: number;
  round_id: number;
  panel: 'panel1' | 'panel2';
  bet_amount: number;
  auto_cashout: number | null;
  cashed_out_at: number | null;
  cashout_amount: number | null;
  status: 'pending' | 'active' | 'cashed_out' | 'crashed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

export interface Transaction {
  id: number;
  user_id: number;
  type: 'deposit' | 'withdrawal' | 'bet' | 'win' | 'bonus' | 'refund';
  amount: number;
  balance_before: number;
  balance_after: number;
  reference: string | null;
  description: string | null;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  mpesa_receipt: string | null;
  mpesa_phone: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface MpesaPayment {
  id: number;
  user_id: number;
  transaction_id: number | null;
  merchant_request_id: string | null;
  checkout_request_id: string | null;
  phone_number: string;
  amount: number;
  mpesa_receipt: string | null;
  transaction_date: Date | null;
  result_code: number | null;
  result_desc: string | null;
  status: 'pending' | 'success' | 'failed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

export interface ChatMessage {
  id: number;
  user_id: number;
  username: string;
  message: string;
  is_deleted: boolean;
  created_at: Date;
}

export interface AdminSetting {
  id: number;
  setting_key: string;
  setting_value: string;
  description: string | null;
  updated_at: Date;
  updated_by: number | null;
}

export interface AdminLog {
  id: number;
  admin_id: number;
  action: string;
  target_user_id: number | null;
  details: any;
  ip_address: string | null;
  created_at: Date;
}

export interface UserSession {
  id: number;
  user_id: number;
  token: string;
  ip_address: string | null;
  user_agent: string | null;
  is_active: boolean;
  expires_at: Date;
  created_at: Date;
}

export interface JwtPayload {
  userId: number;
  username: string;
  isAdmin: boolean;
}

export interface GameState {
  roundId: string;
  status: 'waiting' | 'starting' | 'flying' | 'crashed';
  multiplier: number;
  crashPoint: number | null;
  timeRemaining: number;
  bets: ActiveBet[];
  history: RoundHistory[];
}

export interface ActiveBet {
  userId: number;
  username: string;
  panel: 'panel1' | 'panel2';
  amount: number;
  autoCashout: number | null;
  cashedOut: boolean;
  cashoutMultiplier: number | null;
  winAmount: number | null;
}

export interface RoundHistory {
  roundId: string;
  crashPoint: number;
  timestamp: Date;
}

export interface MpesaSTKPushRequest {
  phoneNumber: string;
  amount: number;
  accountReference: string;
  transactionDesc: string;
}

export interface MpesaSTKPushResponse {
  merchantRequestID: string;
  checkoutRequestID: string;
  responseCode: string;
  responseDescription: string;
  customerMessage: string;
}

export interface MpesaCallbackData {
  body: {
    stkCallback: {
      merchantRequestID: string;
      checkoutRequestID: string;
      resultCode: number;
      resultDesc: string;
      callbackMetadata?: {
        item: Array<{
          name: string;
          value: string | number;
        }>;
      };
    };
  };
}
