# Bet Responsibility - Crash Game Platform

A complete crash gambling game platform similar to Aviator, built with React, Node.js/TypeScript, MySQL, and M-Pesa integration for Kenya.

## Features

- **Dual Bet Panels** - Place two simultaneous bets per round
- **Auto Cashout** - Set automatic cashout multipliers
- **Live Chat** - Real-time chat between players
- **M-Pesa Integration** - Deposit and withdraw via M-Pesa Paybill (Daraja API)
- **Provably Fair** - Verifiable game results using server/client seed system
- **Admin Dashboard** - Manage users, view statistics, configure settings
- **Real-time Game** - WebSocket-based live game updates

## Tech Stack

### Backend
- Node.js with TypeScript
- Express.js
- Socket.IO for real-time communication
- MySQL database
- M-Pesa Daraja API integration
- JWT authentication
- Winston logging

### Frontend
- React with TypeScript
- Tailwind CSS
- Socket.IO client
- Chart.js for statistics
- React Router for navigation
- React Toastify for notifications

## Prerequisites

- Node.js (v16 or higher)
- MySQL (v5.7 or higher)
- M-Pesa Daraja API credentials (for payments)

## Installation

### 1. Database Setup

1. Create a MySQL database:
```sql
CREATE DATABASE bet_responsibility CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Run the SQL script from `DATABASE_SCHEMA.md` to create all tables.

### 2. Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Edit `.env` with your configuration:
```env
# Server
NODE_ENV=production
PORT=5000
FRONTEND_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=bet_responsibility
DB_USER=root
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_super_secret_key

# M-Pesa (Get from Safaricom Daraja Portal)
MPESA_ENVIRONMENT=production
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_PASSKEY=your_passkey
MPESA_SHORTCODE=your_shortcode
MPESA_PAYBILL=your_paybill
MPESA_CALLBACK_URL=https://yourdomain.com/api/mpesa/callback
```

5. Build and start:
```bash
npm run build
npm start
```

For development:
```bash
npm run dev
```

### 3. Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
REACT_APP_API_URL=http://localhost:5000
```

4. Build for production:
```bash
npm run build
```

For development:
```bash
npm start
```

## Admin Access

Default admin credentials:
- Username: `admin`
- Password: `admin123` (change this immediately!)

## M-Pesa Configuration

1. Register on the [Safaricom Daraja Portal](https://developer.safaricom.co.ke/)
2. Create an app and get your credentials
3. Configure the callback URL to point to your server
4. Update the settings in the admin panel or `.env` file

## Game Mechanics

### Provably Fair System

The crash point is calculated using:
- Server Seed (hidden until round ends)
- Client Seed (public)
- Nonce (round number)

Formula: `crash_point = 0.99 / (1 - random) * (1 - house_edge/100)`

Players can verify results after each round.

### House Edge

Default house edge is 1%, meaning 99% RTP (Return to Player).

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get profile
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password

### User
- `GET /api/user/balance` - Get balance
- `GET /api/user/transactions` - Get transaction history
- `GET /api/user/bets` - Get bet history
- `GET /api/user/game-history` - Get game history

### Payments
- `POST /api/payments/deposit` - Initiate M-Pesa deposit
- `POST /api/payments/withdrawal` - Initiate withdrawal
- `GET /api/payments/history` - Get payment history

### Admin
- `GET /api/admin/dashboard` - Get dashboard stats
- `GET /api/admin/users` - List users
- `POST /api/admin/users/:id/balance` - Add balance to user
- `PUT /api/admin/users/:id/toggle-status` - Toggle user status
- `GET /api/admin/rounds` - List game rounds
- `GET /api/admin/settings` - Get settings
- `PUT /api/admin/settings` - Update settings

## WebSocket Events

### Client -> Server
- `placeBet` - Place a bet
- `cashout` - Cash out a bet
- `cancelBet` - Cancel pending bet
- `chatMessage` - Send chat message

### Server -> Client
- `gameState` - Current game state
- `newRound` - New round started
- `roundStart` - Round begins
- `multiplierUpdate` - Multiplier update
- `crash` - Round crashed
- `newBet` - New bet placed
- `cashout` - User cashed out
- `newMessage` - New chat message

## Security Considerations

1. Change default admin password immediately
2. Use strong JWT secret
3. Enable HTTPS in production
4. Configure CORS properly
5. Set up rate limiting
6. Use environment variables for sensitive data
7. Regular database backups

## License

This software is provided as-is for licensed gambling operators. Ensure you comply with all local laws and regulations.

## Support

For issues and questions, contact support.

---

**Play Responsibly. Gambling can be addictive.**
