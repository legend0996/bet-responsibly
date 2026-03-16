import { io, Socket } from 'socket.io-client';
import { GameState, ActiveBet, RoundHistory, ChatMessage } from '../types';

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Function[]> = new Map();

  connect() {
    if (this.socket) return;

    const token = localStorage.getItem('token');
    
    this.socket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', {
      auth: {
        token,
      },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('Socket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    // Game events
    this.socket.on('gameState', (data: GameState) => {
      this.emit('gameState', data);
    });

    this.socket.on('newRound', (data: { roundId: string; serverSeedHash: string; timeRemaining: number }) => {
      this.emit('newRound', data);
    });

    this.socket.on('countdownStart', (data: { timeRemaining: number }) => {
      this.emit('countdownStart', data);
    });

    this.socket.on('roundStart', (data: { roundId: string; multiplier: number }) => {
      this.emit('roundStart', data);
    });

    this.socket.on('multiplierUpdate', (data: { multiplier: number }) => {
      this.emit('multiplierUpdate', data);
    });

    this.socket.on('crash', (data: { 
      roundId: string; 
      crashPoint: number; 
      serverSeed: string; 
      clientSeed: string; 
      nonce: number;
    }) => {
      this.emit('crash', data);
    });

    this.socket.on('newBet', (data: { username: string; panel: string; amount: number }) => {
      this.emit('newBet', data);
    });

    this.socket.on('cashout', (data: { 
      username: string; 
      panel: string; 
      multiplier: number; 
      winAmount: number;
    }) => {
      this.emit('cashout', data);
    });

    // Chat events
    this.socket.on('chatHistory', (data: ChatMessage[]) => {
      this.emit('chatHistory', data);
    });

    this.socket.on('newMessage', (data: ChatMessage) => {
      this.emit('newMessage', data);
    });

    this.socket.on('messageDeleted', (data: { messageId: number }) => {
      this.emit('messageDeleted', data);
    });

    this.socket.on('chatCleared', (data: { clearedBy: number }) => {
      this.emit('chatCleared', data);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Place bet
  placeBet(data: { 
    userId: number; 
    username: string; 
    amount: number; 
    panel: 'panel1' | 'panel2'; 
    autoCashout?: number;
  }, callback: (response: any) => void) {
    if (this.socket) {
      this.socket.emit('placeBet', data, callback);
    }
  }

  // Cashout
  cashout(data: { userId: number; panel: 'panel1' | 'panel2' }, callback: (response: any) => void) {
    if (this.socket) {
      this.socket.emit('cashout', data, callback);
    }
  }

  // Cancel bet
  cancelBet(data: { userId: number; panel: 'panel1' | 'panel2' }, callback: (response: any) => void) {
    if (this.socket) {
      this.socket.emit('cancelBet', data, callback);
    }
  }

  // Send chat message
  sendMessage(data: { userId: number; username: string; message: string }, callback: (response: any) => void) {
    if (this.socket) {
      this.socket.emit('chatMessage', data, callback);
    }
  }

  // Delete message (admin)
  deleteMessage(data: { messageId: number; isAdmin: boolean }, callback: (response: any) => void) {
    if (this.socket) {
      this.socket.emit('deleteMessage', data, callback);
    }
  }

  // Event subscription
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)?.push(callback);
  }

  off(event: string, callback: Function) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(data));
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export default new SocketService();
