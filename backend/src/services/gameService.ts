import { Server as SocketServer } from 'socket.io';
import pool from '../config/database';
import logger from '../config/logger';
import {
  generateServerSeed,
  hashServerSeed,
  generateClientSeed,
  calculateCrashPoint,
  generateRoundId,
} from '../utils/crypto';
import { GameState, ActiveBet, GameRound } from '../types';

class GameService {
  private io: SocketServer | null = null;
  private currentRound: GameRound | null = null;
  private gameState: GameState = {
    roundId: '',
    status: 'waiting',
    multiplier: 1.0,
    crashPoint: null,
    timeRemaining: 0,
    bets: [],
    history: [],
  };
  private gameInterval: NodeJS.Timeout | null = null;
  private countdownInterval: NodeJS.Timeout | null = null;
  private multiplierInterval: NodeJS.Timeout | null = null;
  private readonly BETTING_DURATION = 5000; // 5 seconds to place bets
  private readonly COUNTDOWN_DURATION = 3000; // 3 seconds countdown before start
  private readonly MULTIPLIER_UPDATE_INTERVAL = 50; // Update every 50ms

  // Game configuration
  private houseEdge: number = 1.0;
  private minBet: number = 10;
  private maxBet: number = 10000;

  constructor() {
    this.loadSettings();
  }

  /**
   * Initialize Socket.IO
   */
  initialize(io: SocketServer): void {
    this.io = io;
    this.setupSocketHandlers();
    this.startGameLoop();
    logger.info('Game service initialized');
  }

  /**
   * Load game settings from database
   */
  private async loadSettings(): Promise<void> {
    try {
      const [settings] = await pool.execute(
        'SELECT setting_key, setting_value FROM admin_settings WHERE setting_key IN (?, ?, ?)',
        ['house_edge', 'min_bet', 'max_bet']
      );

      (settings as any[]).forEach((setting) => {
        switch (setting.setting_key) {
          case 'house_edge':
            this.houseEdge = parseFloat(setting.setting_value);
            break;
          case 'min_bet':
            this.minBet = parseFloat(setting.setting_value);
            break;
          case 'max_bet':
            this.maxBet = parseFloat(setting.setting_value);
            break;
        }
      });
    } catch (error) {
      logger.error('Failed to load game settings:', error);
    }
  }

  /**
   * Setup Socket.IO event handlers
   */
  private setupSocketHandlers(): void {
    if (!this.io) return;

    this.io.on('connection', (socket) => {
      logger.info('Client connected:', socket.id);

      // Send current game state
      socket.emit('gameState', this.gameState);

      // Handle place bet
      socket.on('placeBet', async (data, callback) => {
        try {
          const result = await this.placeBet(socket, data);
          callback({ success: true, data: result });
        } catch (error: any) {
          callback({ success: false, message: error.message });
        }
      });

      // Handle cashout
      socket.on('cashout', async (data, callback) => {
        try {
          const result = await this.cashout(socket, data);
          callback({ success: true, data: result });
        } catch (error: any) {
          callback({ success: false, message: error.message });
        }
      });

      // Handle cancel bet
      socket.on('cancelBet', async (data, callback) => {
        try {
          const result = await this.cancelBet(socket, data);
          callback({ success: true, data: result });
        } catch (error: any) {
          callback({ success: false, message: error.message });
        }
      });

      socket.on('disconnect', () => {
        logger.info('Client disconnected:', socket.id);
      });
    });
  }

  /**
   * Start the main game loop
   */
  private startGameLoop(): void {
    this.startNewRound();
  }

  /**
   * Start a new game round
   */
  private async startNewRound(): Promise<void> {
    try {
      // Generate seeds for provably fair
      const serverSeed = generateServerSeed();
      const serverSeedHash = hashServerSeed(serverSeed);
      const clientSeed = generateClientSeed();
      const nonce = Date.now();
      const roundId = generateRoundId();

      // Calculate crash point
      const crashPoint = calculateCrashPoint(serverSeed, clientSeed, nonce, this.houseEdge);

      // Create round in database
      const [result] = await pool.execute(
        `INSERT INTO game_rounds 
         (round_id, crash_point, server_seed, server_seed_hash, client_seed, nonce, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
        [roundId, crashPoint, serverSeed, serverSeedHash, clientSeed, nonce, 'pending']
      );

      const roundDbId = (result as any)[0]?.id;

      this.currentRound = {
        id: roundDbId,
        round_id: roundId,
        crash_point: crashPoint,
        server_seed: serverSeed,
        server_seed_hash: serverSeedHash,
        client_seed: clientSeed,
        nonce,
        status: 'pending',
        started_at: null,
        crashed_at: null,
        total_bets: 0,
        total_bet_amount: 0,
        total_payout: 0,
      };

      // Reset game state
      this.gameState = {
        roundId,
        status: 'waiting',
        multiplier: 1.0,
        crashPoint: null,
        timeRemaining: this.BETTING_DURATION / 1000,
        bets: [],
        history: this.gameState.history.slice(-50), // Keep last 50 rounds
      };

      // Broadcast new round
      this.broadcast('newRound', {
        roundId,
        serverSeedHash,
        timeRemaining: this.gameState.timeRemaining,
      });

      // Start betting phase
      this.startBettingPhase();
    } catch (error) {
      logger.error('Failed to start new round:', error);
      // Retry after delay
      setTimeout(() => this.startNewRound(), 5000);
    }
  }

  /**
   * Start betting phase
   */
  private startBettingPhase(): void {
    let timeRemaining = this.BETTING_DURATION / 1000;

    this.countdownInterval = setInterval(() => {
      timeRemaining -= 0.1;
      this.gameState.timeRemaining = Math.max(0, timeRemaining);

      if (timeRemaining <= 0) {
        this.clearCountdown();
        this.startCountdownPhase();
      }
    }, 100);
  }

  /**
   * Start countdown phase (before plane takes off)
   */
  private startCountdownPhase(): void {
    this.gameState.status = 'starting';
    this.gameState.timeRemaining = this.COUNTDOWN_DURATION / 1000;

    this.broadcast('countdownStart', {
      timeRemaining: this.gameState.timeRemaining,
    });

    let countdown = this.COUNTDOWN_DURATION / 1000;

    this.countdownInterval = setInterval(() => {
      countdown -= 0.1;
      this.gameState.timeRemaining = Math.max(0, countdown);

      if (countdown <= 0) {
        this.clearCountdown();
        this.startFlyingPhase();
      }
    }, 100);
  }

  /**
   * Start flying phase (multiplier increases)
   */
  private async startFlyingPhase(): Promise<void> {
    if (!this.currentRound) return;

    this.gameState.status = 'flying';
    this.gameState.crashPoint = this.currentRound.crash_point;
    this.gameState.multiplier = 1.0;

    // Update round status in database
    await pool.execute(
      'UPDATE game_rounds SET status = ?, started_at = NOW() WHERE id = ?',
      ['active', this.currentRound.id]
    );

    this.currentRound.status = 'active';
    this.currentRound.started_at = new Date();

    this.broadcast('roundStart', {
      roundId: this.gameState.roundId,
      multiplier: this.gameState.multiplier,
    });

    // Start multiplier increase
    const startTime = Date.now();
    const crashPoint = this.currentRound.crash_point;

    this.multiplierInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      // Exponential growth formula
      this.gameState.multiplier = Math.pow(1.0005, elapsed) * 1.0;

      // Check for auto cashouts
      this.checkAutoCashouts();

      // Broadcast multiplier update
      this.broadcast('multiplierUpdate', {
        multiplier: this.gameState.multiplier,
      });

      // Check if crashed
      if (this.gameState.multiplier >= crashPoint) {
        this.handleCrash();
      }
    }, this.MULTIPLIER_UPDATE_INTERVAL);
  }

  /**
   * Handle crash
   */
  private async handleCrash(): Promise<void> {
    this.clearMultiplierInterval();

    if (!this.currentRound) return;

    this.gameState.status = 'crashed';
    this.gameState.multiplier = this.currentRound.crash_point;

    // Update round status
    await pool.execute(
      'UPDATE game_rounds SET status = ?, crashed_at = NOW() WHERE id = ?',
      ['crashed', this.currentRound.id]
    );

    // Update all active bets as crashed
    await pool.execute(
      `UPDATE bets SET status = 'crashed', updated_at = NOW() 
       WHERE round_id = ? AND status = 'active'`,
      [this.currentRound.id]
    );

    this.currentRound.status = 'crashed';
    this.currentRound.crashed_at = new Date();

    // Add to history
    this.gameState.history.unshift({
      roundId: this.gameState.roundId,
      crashPoint: this.currentRound.crash_point,
      timestamp: new Date(),
    });

    this.broadcast('crash', {
      roundId: this.gameState.roundId,
      crashPoint: this.currentRound.crash_point,
      serverSeed: this.currentRound.server_seed,
      clientSeed: this.currentRound.client_seed,
      nonce: this.currentRound.nonce,
    });

    // Start new round after delay
    setTimeout(() => {
      this.startNewRound();
    }, 3000);
  }

  /**
   * Place a bet
   */
  private async placeBet(socket: any, data: any): Promise<any> {
    const { userId, username, amount, panel, autoCashout } = data;

    // Validate game state
    if (this.gameState.status !== 'waiting') {
      throw new Error('Betting is closed for this round');
    }

    // Validate amount
    if (amount < this.minBet || amount > this.maxBet) {
      throw new Error(`Bet amount must be between ${this.minBet} and ${this.maxBet}`);
    }

    // Check if user already has a bet on this panel
    const existingBet = this.gameState.bets.find(
      (b) => b.userId === userId && b.panel === panel
    );
    if (existingBet) {
      throw new Error('You already have a bet on this panel');
    }

    // Check user balance
    const [users] = await pool.execute('SELECT balance FROM users WHERE id = ?', [userId]);
    const user = (users as any[])[0];

    if (!user) {
      throw new Error('User not found');
    }

    const balance = parseFloat(user.balance);
    if (balance < amount) {
      throw new Error('Insufficient balance');
    }

    // Deduct balance
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Update user balance
      await connection.execute(
        'UPDATE users SET balance = balance - ?, total_bets = total_bets + ? WHERE id = ?',
        [amount, amount, userId]
      );

      // Create bet record
      const [betResult] = await connection.execute(
        `INSERT INTO bets (user_id, round_id, panel, bet_amount, auto_cashout, status) 
         VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
        [userId, this.currentRound?.id, panel, amount, autoCashout || null, 'active']
      );

      // Create transaction record
      await connection.execute(
        `INSERT INTO transactions 
         (user_id, type, amount, balance_before, balance_after, description, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
        [userId, 'bet', amount, balance, balance - amount, `Bet on round ${this.gameState.roundId}`, 'completed']
      );

      await connection.commit();

      const betId = (betResult as any)[0]?.id;

      // Add to game state
      const bet: ActiveBet = {
        userId,
        username,
        panel,
        amount,
        autoCashout: autoCashout || null,
        cashedOut: false,
        cashoutMultiplier: null,
        winAmount: null,
      };

      this.gameState.bets.push(bet);

      // Broadcast new bet
      this.broadcast('newBet', {
        username,
        panel,
        amount,
      });

      return {
        betId,
        balance: balance - amount,
      };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  /**
   * Cash out a bet
   */
  private async cashout(socket: any, data: any): Promise<any> {
    const { userId, panel } = data;

    // Validate game state
    if (this.gameState.status !== 'flying') {
      throw new Error('Cannot cash out now');
    }

    // Find the bet
    const betIndex = this.gameState.bets.findIndex(
      (b) => b.userId === userId && b.panel === panel && !b.cashedOut
    );

    if (betIndex === -1) {
      throw new Error('No active bet found on this panel');
    }

    const bet = this.gameState.bets[betIndex];
    const multiplier = this.gameState.multiplier;
    const winAmount = bet.amount * multiplier;

    // Update bet in database
    await pool.execute(
      `UPDATE bets SET status = 'cashed_out', cashed_out_at = ?, cashout_amount = ?, updated_at = NOW() 
       WHERE user_id = ? AND round_id = ? AND panel = ?`,
      [multiplier, winAmount, userId, this.currentRound?.id, panel]
    );

    // Update user balance
    const [users] = await pool.execute('SELECT balance FROM users WHERE id = ?', [userId]);
    const user = (users as any[])[0];
    const balanceBefore = parseFloat(user.balance);
    const balanceAfter = balanceBefore + winAmount;

    await pool.execute(
      'UPDATE users SET balance = ?, total_wins = total_wins + ? WHERE id = ?',
      [balanceAfter, winAmount, userId]
    );

    // Create win transaction
    await pool.execute(
      `INSERT INTO transactions 
       (user_id, type, amount, balance_before, balance_after, description, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'win', winAmount, balanceBefore, balanceAfter, `Win on round ${this.gameState.roundId}`, 'completed']
    );

    // Update game state
    bet.cashedOut = true;
    bet.cashoutMultiplier = multiplier;
    bet.winAmount = winAmount;

    // Broadcast cashout
    this.broadcast('cashout', {
      username: bet.username,
      panel,
      multiplier,
      winAmount,
    });

    return {
      multiplier,
      winAmount,
      balance: balanceAfter,
    };
  }

  /**
   * Cancel a bet (only during waiting phase)
   */
  private async cancelBet(socket: any, data: any): Promise<any> {
    const { userId, panel } = data;

    // Validate game state
    if (this.gameState.status !== 'waiting') {
      throw new Error('Cannot cancel bet now');
    }

    // Find the bet
    const betIndex = this.gameState.bets.findIndex(
      (b) => b.userId === userId && b.panel === panel && !b.cashedOut
    );

    if (betIndex === -1) {
      throw new Error('No active bet found on this panel');
    }

    const bet = this.gameState.bets[betIndex];

    // Update bet in database
    await pool.execute(
      `UPDATE bets SET status = 'cancelled', updated_at = NOW() 
       WHERE user_id = ? AND round_id = ? AND panel = ?`,
      [userId, this.currentRound?.id, panel]
    );

    // Refund user balance
    const [users] = await pool.execute('SELECT balance FROM users WHERE id = ?', [userId]);
    const user = (users as any[])[0];
    const balanceBefore = parseFloat(user.balance);
    const balanceAfter = balanceBefore + bet.amount;

    await pool.execute(
      'UPDATE users SET balance = ?, total_bets = total_bets - ? WHERE id = ?',
      [balanceAfter, bet.amount, userId]
    );

    // Create refund transaction
    await pool.execute(
      `INSERT INTO transactions 
       (user_id, type, amount, balance_before, balance_after, description, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, 'refund', bet.amount, balanceBefore, balanceAfter, `Cancelled bet on round ${this.gameState.roundId}`, 'completed']
    );

    // Remove from game state
    this.gameState.bets.splice(betIndex, 1);

    return {
      refunded: bet.amount,
      balance: balanceAfter,
    };
  }

  /**
   * Check and process auto cashouts
   */
  private async checkAutoCashouts(): Promise<void> {
    const currentMultiplier = this.gameState.multiplier;

    for (const bet of this.gameState.bets) {
      if (
        !bet.cashedOut &&
        bet.autoCashout &&
        currentMultiplier >= bet.autoCashout
      ) {
        // Auto cashout
        try {
          await this.cashout(
            { id: 'auto' },
            { userId: bet.userId, panel: bet.panel }
          );
        } catch (error) {
          logger.error('Auto cashout failed:', error);
        }
      }
    }
  }

  /**
   * Broadcast event to all connected clients
   */
  private broadcast(event: string, data: any): void {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  /**
   * Clear countdown interval
   */
  private clearCountdown(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }

  /**
   * Clear multiplier interval
   */
  private clearMultiplierInterval(): void {
    if (this.multiplierInterval) {
      clearInterval(this.multiplierInterval);
      this.multiplierInterval = null;
    }
  }

  /**
   * Get current game state
   */
  getGameState(): GameState {
    return this.gameState;
  }

  /**
   * Get current round info
   */
  getCurrentRound(): GameRound | null {
    return this.currentRound;
  }

  /**
   * Update game settings
   */
  async updateSettings(settings: { houseEdge?: number; minBet?: number; maxBet?: number }): Promise<void> {
    if (settings.houseEdge !== undefined) this.houseEdge = settings.houseEdge;
    if (settings.minBet !== undefined) this.minBet = settings.minBet;
    if (settings.maxBet !== undefined) this.maxBet = settings.maxBet;
  }
}

export default new GameService();
