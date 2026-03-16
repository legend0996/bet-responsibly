export interface User {
  id: number;
  username: string;
  email: string;
  phone: string;
  balance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalBets: number;
  totalWins: number;
  isAdmin: boolean;
  createdAt: string;
  lastLogin: string | null;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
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
  timestamp: string;
  totalBets?: number;
}

export interface Bet {
  id: number;
  roundId: number;
  roundIdentifier: string;
  panel: 'panel1' | 'panel2';
  betAmount: number;
  autoCashout: number | null;
  cashedOutAt: number | null;
  cashoutAmount: number | null;
  status: 'pending' | 'active' | 'cashed_out' | 'crashed' | 'cancelled';
  crashPoint: number;
  createdAt: string;
}

export interface Transaction {
  id: number;
  type: 'deposit' | 'withdrawal' | 'bet' | 'win' | 'bonus' | 'refund';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reference: string | null;
  description: string | null;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  mpesaReceipt: string | null;
  createdAt: string;
}

export interface MpesaPayment {
  id: number;
  phoneNumber: string;
  amount: number;
  mpesaReceipt: string | null;
  status: 'pending' | 'success' | 'failed' | 'cancelled';
  resultCode: number | null;
  resultDesc: string | null;
  createdAt: string;
}

export interface ChatMessage {
  id: number;
  userId: number;
  username: string;
  message: string;
  isDeleted: boolean;
  createdAt: string;
}

export interface AdminSettings {
  minDeposit: string;
  maxDeposit: string;
  minWithdrawal: string;
  maxWithdrawal: string;
  minBet: string;
  maxBet: string;
  houseEdge: string;
  mpesaPaybill: string;
  mpesaConsumerKey: string;
  mpesaConsumerSecret: string;
  mpesaPasskey: string;
  mpesaShortcode: string;
}

export interface DashboardStats {
  users: {
    total: number;
    active: number;
    inactive: number;
    newToday: number;
    online: number;
  };
  transactions: {
    totalDeposits: number;
    totalWithdrawals: number;
    depositsToday: number;
    withdrawalsToday: number;
  };
  bets: {
    totalBets: number;
    totalPayouts: number;
    totalBetCount: number;
    betsToday: number;
    profit: number;
  };
  recentRounds: RoundHistory[];
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  phone: string;
  balance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalBets: number;
  totalWins: number;
  isActive: boolean;
  createdAt: string;
  lastLogin: string | null;
}

export interface GameRound {
  id: number;
  roundId: string;
  crashPoint: number;
  serverSeedHash: string;
  status: string;
  totalBets: number;
  totalBetAmount: number;
  totalPayout: number;
  startedAt: string;
  crashedAt: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
