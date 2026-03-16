import { Server as SocketServer } from 'socket.io';
import pool from '../config/database';
import logger from '../config/logger';
import { ChatMessage } from '../types';

class ChatService {
  private io: SocketServer | null = null;
  private messageHistory: ChatMessage[] = [];
  private readonly MAX_HISTORY = 100;

  /**
   * Initialize Socket.IO
   */
  initialize(io: SocketServer): void {
    this.io = io;
    this.loadMessageHistory();
    this.setupSocketHandlers();
    logger.info('Chat service initialized');
  }

  /**
   * Load recent message history from database
   */
  private async loadMessageHistory(): Promise<void> {
    try {
      const [messages] = await pool.execute(
        `SELECT c.*, u.username 
         FROM chat_messages c 
         JOIN users u ON c.user_id = u.id 
         WHERE c.is_deleted = false 
         ORDER BY c.created_at DESC 
         LIMIT ?`,
        [this.MAX_HISTORY]
      );

      this.messageHistory = (messages as any[]).reverse();
    } catch (error) {
      logger.error('Failed to load chat history:', error);
    }
  }

  /**
   * Setup Socket.IO event handlers
   */
  private setupSocketHandlers(): void {
    if (!this.io) return;

    this.io.on('connection', (socket) => {
      // Send message history to new client
      socket.emit('chatHistory', this.messageHistory);

      // Handle new message
      socket.on('chatMessage', async (data, callback) => {
        try {
          const result = await this.handleMessage(socket, data);
          callback({ success: true, data: result });
        } catch (error: any) {
          callback({ success: false, message: error.message });
        }
      });

      // Handle delete message (admin only)
      socket.on('deleteMessage', async (data, callback) => {
        try {
          const result = await this.deleteMessage(socket, data);
          callback({ success: true, data: result });
        } catch (error: any) {
          callback({ success: false, message: error.message });
        }
      });
    });
  }

  /**
   * Handle new chat message
   */
  private async handleMessage(socket: any, data: any): Promise<ChatMessage> {
    const { userId, username, message } = data;

    // Validate input
    if (!message || message.trim().length === 0) {
      throw new Error('Message cannot be empty');
    }

    if (message.length > 500) {
      throw new Error('Message is too long (max 500 characters)');
    }

    // Check for spam (rate limiting)
    const recentMessages = this.messageHistory.filter(
      (m) => m.user_id === userId && new Date().getTime() - new Date(m.created_at).getTime() < 5000
    );

    if (recentMessages.length >= 3) {
      throw new Error('Please wait before sending more messages');
    }

    // Filter inappropriate content
    const filteredMessage = this.filterMessage(message.trim());

    // Save to database
    const [result] = await pool.execute(
      `INSERT INTO chat_messages (user_id, username, message) 
       VALUES (?, ?, ?) RETURNING id`,
      [userId, username, filteredMessage]
    );

    const messageId = (result as any)[0]?.id;
    const newMessage: ChatMessage = {
      id: messageId,
      user_id: userId,
      username,
      message: filteredMessage,
      is_deleted: false,
      created_at: new Date(),
    };

    // Add to history
    this.messageHistory.push(newMessage);

    // Trim history if too long
    if (this.messageHistory.length > this.MAX_HISTORY) {
      this.messageHistory = this.messageHistory.slice(-this.MAX_HISTORY);
    }

    // Broadcast to all clients
    this.broadcast('newMessage', newMessage);

    return newMessage;
  }

  /**
   * Delete a message (admin only)
   */
  private async deleteMessage(socket: any, data: any): Promise<any> {
    const { messageId, isAdmin } = data;

    if (!isAdmin) {
      throw new Error('Only admins can delete messages');
    }

    // Soft delete in database
    await pool.execute(
      'UPDATE chat_messages SET is_deleted = true WHERE id = ?',
      [messageId]
    );

    // Update local history
    const messageIndex = this.messageHistory.findIndex((m) => m.id === messageId);
    if (messageIndex !== -1) {
      this.messageHistory[messageIndex].is_deleted = true;
    }

    // Broadcast deletion
    this.broadcast('messageDeleted', { messageId });

    return { messageId, deleted: true };
  }

  /**
   * Filter inappropriate content
   */
  private filterMessage(message: string): string {
    // List of words to filter
    const badWords = [
      'spam', 'scam', 'fraud', 'hack', 'cheat', 'exploit',
      // Add more as needed
    ];

    let filtered = message;

    // Replace bad words with asterisks
    badWords.forEach((word) => {
      const regex = new RegExp(word, 'gi');
      filtered = filtered.replace(regex, '*'.repeat(word.length));
    });

    // Remove excessive caps
    if (filtered === filtered.toUpperCase() && filtered.length > 10) {
      filtered = filtered.toLowerCase();
    }

    // Limit consecutive newlines
    filtered = filtered.replace(/\n{3,}/g, '\n\n');

    return filtered;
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
   * Get message history
   */
  getMessageHistory(): ChatMessage[] {
    return this.messageHistory.filter((m) => !m.is_deleted);
  }

  /**
   * Clear chat history (admin only)
   */
  async clearHistory(adminId: number): Promise<void> {
    // Soft delete all messages
    await pool.execute('UPDATE chat_messages SET is_deleted = true');

    // Clear local history
    this.messageHistory = [];

    // Broadcast clear
    this.broadcast('chatCleared', { clearedBy: adminId });

    logger.info('Chat history cleared by admin:', adminId);
  }
}

export default new ChatService();
