# Bet Responsibility - Database Schema

## Overview
This document outlines all the MySQL database tables and fields required for the Bet Responsibility crash game platform.

---

## Tables

### 1. users
Stores all user account information.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Unique user ID |
| username | VARCHAR(50) | Unique username |
| email | VARCHAR(100) | User email address |
| phone | VARCHAR(15) | Phone number (for M-Pesa) |
| password_hash | VARCHAR(255) | Bcrypt hashed password |
| balance | DECIMAL(15,2) | Current wallet balance (KES) |
| total_deposits | DECIMAL(15,2) | Total amount deposited |
| total_withdrawals | DECIMAL(15,2) | Total amount withdrawn |
| total_bets | DECIMAL(15,2) | Total amount bet |
| total_wins | DECIMAL(15,2) | Total winnings |
| is_active | BOOLEAN | Account status (1=active, 0=inactive) |
| is_admin | BOOLEAN | Admin flag (0=user, 1=admin) |
| created_at | DATETIME | Account creation timestamp |
| updated_at | DATETIME | Last update timestamp |
| last_login | DATETIME | Last login timestamp |

---

### 2. game_rounds
Stores each game round/crash data.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Round ID |
| round_id | VARCHAR(20) | Unique round identifier (e.g., "RND123456") |
| crash_point | DECIMAL(8,2) | The multiplier where plane crashed |
| server_seed | VARCHAR(64) | Server seed for provably fair |
| server_seed_hash | VARCHAR(64) | Hashed server seed (shown before round) |
| client_seed | VARCHAR(64) | Client seed combined for result |
| nonce | INT | Round nonce for seed chain |
| status | ENUM | Round status: 'pending', 'active', 'crashed', 'completed' |
| started_at | DATETIME | Round start time |
| crashed_at | DATETIME | Crash time |
| total_bets | INT | Number of bets in this round |
| total_bet_amount | DECIMAL(15,2) | Total amount bet in round |
| total_payout | DECIMAL(15,2) | Total payout amount |

---

### 3. bets
Stores all user bets.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Bet ID |
| user_id | INT (FK) | Reference to users.id |
| round_id | INT (FK) | Reference to game_rounds.id |
| panel | ENUM | 'panel1' or 'panel2' for dual bet |
| bet_amount | DECIMAL(12,2) | Amount bet |
| auto_cashout | DECIMAL(8,2) | Auto cashout multiplier (NULL if manual) |
| cashed_out_at | DECIMAL(8,2) | Actual cashout multiplier |
| cashout_amount | DECIMAL(12,2) | Amount won (if cashed out) |
| status | ENUM | 'pending', 'active', 'cashed_out', 'crashed', 'cancelled' |
| created_at | DATETIME | Bet placement time |
| updated_at | DATETIME | Last update time |

---

### 4. transactions
Stores all financial transactions (deposits, withdrawals, game transactions).

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Transaction ID |
| user_id | INT (FK) | Reference to users.id |
| type | ENUM | 'deposit', 'withdrawal', 'bet', 'win', 'bonus', 'refund' |
| amount | DECIMAL(15,2) | Transaction amount |
| balance_before | DECIMAL(15,2) | Balance before transaction |
| balance_after | DECIMAL(15,2) | Balance after transaction |
| reference | VARCHAR(100) | External reference (M-Pesa code, etc.) |
| description | VARCHAR(255) | Transaction description |
| status | ENUM | 'pending', 'completed', 'failed', 'cancelled' |
| mpesa_receipt | VARCHAR(50) | M-Pesa receipt number |
| mpesa_phone | VARCHAR(15) | M-Pesa phone number used |
| created_at | DATETIME | Transaction time |
| updated_at | DATETIME | Last update time |

---

### 5. mpesa_payments
Stores M-Pesa payment details.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Payment ID |
| user_id | INT (FK) | Reference to users.id |
| transaction_id | INT (FK) | Reference to transactions.id |
| merchant_request_id | VARCHAR(50) | Daraja merchant request ID |
| checkout_request_id | VARCHAR(50) | Daraja checkout request ID |
| phone_number | VARCHAR(15) | Customer phone number |
| amount | DECIMAL(12,2) | Payment amount |
| mpesa_receipt | VARCHAR(50) | M-Pesa receipt number |
| transaction_date | DATETIME | M-Pesa transaction date |
| result_code | INT | Daraja result code |
| result_desc | VARCHAR(255) | Daraja result description |
| status | ENUM | 'pending', 'success', 'failed', 'cancelled' |
| created_at | DATETIME | Request time |
| updated_at | DATETIME | Last update time |

---

### 6. chat_messages
Stores live chat messages.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Message ID |
| user_id | INT (FK) | Reference to users.id |
| username | VARCHAR(50) | Username (denormalized for performance) |
| message | TEXT | Chat message content |
| is_deleted | BOOLEAN | Soft delete flag |
| created_at | DATETIME | Message timestamp |

---

### 7. admin_settings
Stores admin-configurable settings.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Setting ID |
| setting_key | VARCHAR(50) | Unique setting key |
| setting_value | TEXT | Setting value |
| description | VARCHAR(255) | Setting description |
| updated_at | DATETIME | Last update time |
| updated_by | INT (FK) | Admin user who updated |

**Default Settings:**
- `min_deposit` - Minimum deposit amount (default: 10)
- `max_deposit` - Maximum deposit amount (default: 100000)
- `min_withdrawal` - Minimum withdrawal amount (default: 50)
- `max_withdrawal` - Maximum withdrawal amount (default: 50000)
- `min_bet` - Minimum bet amount (default: 10)
- `max_bet` - Maximum bet amount (default: 10000)
- `house_edge` - House edge percentage (default: 1.0)
- `mpesa_paybill` - M-Pesa paybill number
- `mpesa_consumer_key` - Daraja API consumer key
- `mpesa_consumer_secret` - Daraja API consumer secret
- `mpesa_passkey` - Daraja API passkey
- `mpesa_shortcode` - M-Pesa shortcode

---

### 8. admin_logs
Stores admin activity logs.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Log ID |
| admin_id | INT (FK) | Admin user ID |
| action | VARCHAR(50) | Action performed |
| target_user_id | INT (FK) | Affected user ID (if applicable) |
| details | JSON | Additional action details |
| ip_address | VARCHAR(45) | Admin IP address |
| created_at | DATETIME | Action timestamp |

---

### 9. user_sessions
Stores user login sessions.

| Field | Type | Description |
|-------|------|-------------|
| id | INT (PK, AUTO_INCREMENT) | Session ID |
| user_id | INT (FK) | Reference to users.id |
| token | VARCHAR(255) | JWT or session token |
| ip_address | VARCHAR(45) | User IP address |
| user_agent | VARCHAR(255) | Browser user agent |
| is_active | BOOLEAN | Session active status |
| expires_at | DATETIME | Session expiration |
| created_at | DATETIME | Session creation |

---

## Indexes

```sql
-- Users
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_is_active ON users(is_active);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Game Rounds
CREATE INDEX idx_game_rounds_status ON game_rounds(status);
CREATE INDEX idx_game_rounds_started_at ON game_rounds(started_at);

-- Bets
CREATE INDEX idx_bets_user_id ON bets(user_id);
CREATE INDEX idx_bets_round_id ON bets(round_id);
CREATE INDEX idx_bets_status ON bets(status);
CREATE INDEX idx_bets_created_at ON bets(created_at);

-- Transactions
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);

-- M-Pesa Payments
CREATE INDEX idx_mpesa_checkout ON mpesa_payments(checkout_request_id);
CREATE INDEX idx_mpesa_receipt ON mpesa_payments(mpesa_receipt);

-- Chat Messages
CREATE INDEX idx_chat_created_at ON chat_messages(created_at);

-- Admin Logs
CREATE INDEX idx_admin_logs_admin_id ON admin_logs(admin_id);
CREATE INDEX idx_admin_logs_created_at ON admin_logs(created_at);
```

---

## Foreign Keys

```sql
-- Bets
ALTER TABLE bets ADD FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE bets ADD FOREIGN KEY (round_id) REFERENCES game_rounds(id);

-- Transactions
ALTER TABLE transactions ADD FOREIGN KEY (user_id) REFERENCES users(id);

-- M-Pesa Payments
ALTER TABLE mpesa_payments ADD FOREIGN KEY (user_id) REFERENCES users(id);
ALTER TABLE mpesa_payments ADD FOREIGN KEY (transaction_id) REFERENCES transactions(id);

-- Chat Messages
ALTER TABLE chat_messages ADD FOREIGN KEY (user_id) REFERENCES users(id);

-- Admin Logs
ALTER TABLE admin_logs ADD FOREIGN KEY (admin_id) REFERENCES users(id);
ALTER TABLE admin_logs ADD FOREIGN KEY (target_user_id) REFERENCES users(id);

-- User Sessions
ALTER TABLE user_sessions ADD FOREIGN KEY (user_id) REFERENCES users(id);
```

---

## SQL Create Statements

```sql
-- Create Database
CREATE DATABASE IF NOT EXISTS bet_responsibility CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bet_responsibility;

-- Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(15) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    balance DECIMAL(15,2) DEFAULT 0.00,
    total_deposits DECIMAL(15,2) DEFAULT 0.00,
    total_withdrawals DECIMAL(15,2) DEFAULT 0.00,
    total_bets DECIMAL(15,2) DEFAULT 0.00,
    total_wins DECIMAL(15,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login DATETIME NULL,
    INDEX idx_phone (phone),
    INDEX idx_email (email),
    INDEX idx_is_active (is_active),
    INDEX idx_created_at (created_at)
);

-- Game Rounds Table
CREATE TABLE game_rounds (
    id INT AUTO_INCREMENT PRIMARY KEY,
    round_id VARCHAR(20) UNIQUE NOT NULL,
    crash_point DECIMAL(8,2) NOT NULL,
    server_seed VARCHAR(64) NOT NULL,
    server_seed_hash VARCHAR(64) NOT NULL,
    client_seed VARCHAR(64) NOT NULL,
    nonce INT NOT NULL,
    status ENUM('pending', 'active', 'crashed', 'completed') DEFAULT 'pending',
    started_at DATETIME NULL,
    crashed_at DATETIME NULL,
    total_bets INT DEFAULT 0,
    total_bet_amount DECIMAL(15,2) DEFAULT 0.00,
    total_payout DECIMAL(15,2) DEFAULT 0.00,
    INDEX idx_status (status),
    INDEX idx_started_at (started_at)
);

-- Bets Table
CREATE TABLE bets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    round_id INT NOT NULL,
    panel ENUM('panel1', 'panel2') NOT NULL,
    bet_amount DECIMAL(12,2) NOT NULL,
    auto_cashout DECIMAL(8,2) NULL,
    cashed_out_at DECIMAL(8,2) NULL,
    cashout_amount DECIMAL(12,2) NULL,
    status ENUM('pending', 'active', 'cashed_out', 'crashed', 'cancelled') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (round_id) REFERENCES game_rounds(id),
    INDEX idx_user_id (user_id),
    INDEX idx_round_id (round_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Transactions Table
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type ENUM('deposit', 'withdrawal', 'bet', 'win', 'bonus', 'refund') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    balance_before DECIMAL(15,2) NOT NULL,
    balance_after DECIMAL(15,2) NOT NULL,
    reference VARCHAR(100) NULL,
    description VARCHAR(255) NULL,
    status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
    mpesa_receipt VARCHAR(50) NULL,
    mpesa_phone VARCHAR(15) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_user_id (user_id),
    INDEX idx_type (type),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- M-Pesa Payments Table
CREATE TABLE mpesa_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    transaction_id INT NULL,
    merchant_request_id VARCHAR(50) NULL,
    checkout_request_id VARCHAR(50) UNIQUE NULL,
    phone_number VARCHAR(15) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    mpesa_receipt VARCHAR(50) NULL,
    transaction_date DATETIME NULL,
    result_code INT NULL,
    result_desc VARCHAR(255) NULL,
    status ENUM('pending', 'success', 'failed', 'cancelled') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (transaction_id) REFERENCES transactions(id),
    INDEX idx_checkout (checkout_request_id),
    INDEX idx_receipt (mpesa_receipt)
);

-- Chat Messages Table
CREATE TABLE chat_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    username VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_created_at (created_at)
);

-- Admin Settings Table
CREATE TABLE admin_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(50) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description VARCHAR(255) NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT NULL,
    FOREIGN KEY (updated_by) REFERENCES users(id)
);

-- Admin Logs Table
CREATE TABLE admin_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    action VARCHAR(50) NOT NULL,
    target_user_id INT NULL,
    details JSON NULL,
    ip_address VARCHAR(45) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id),
    FOREIGN KEY (target_user_id) REFERENCES users(id),
    INDEX idx_admin_id (admin_id),
    INDEX idx_created_at (created_at)
);

-- User Sessions Table
CREATE TABLE user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Insert Default Admin Settings
INSERT INTO admin_settings (setting_key, setting_value, description) VALUES
('min_deposit', '10', 'Minimum deposit amount in KES'),
('max_deposit', '100000', 'Maximum deposit amount in KES'),
('min_withdrawal', '50', 'Minimum withdrawal amount in KES'),
('max_withdrawal', '50000', 'Maximum withdrawal amount in KES'),
('min_bet', '10', 'Minimum bet amount in KES'),
('max_bet', '10000', 'Maximum bet amount in KES'),
('house_edge', '1.0', 'House edge percentage'),
('mpesa_paybill', '', 'M-Pesa paybill number'),
('mpesa_consumer_key', '', 'Daraja API consumer key'),
('mpesa_consumer_secret', '', 'Daraja API consumer secret'),
('mpesa_passkey', '', 'Daraja API passkey'),
('mpesa_shortcode', '', 'M-Pesa shortcode');

-- Create Default Admin User (password: admin123 - CHANGE THIS!)
-- Password hash is for 'admin123' - bcrypt
INSERT INTO users (username, email, phone, password_hash, is_admin, is_active) VALUES
('admin', 'admin@betresponsibility.com', '254700000000', '$2b$10$YourHashedPasswordHere', TRUE, TRUE);
```

---

## Notes

1. **Security**: Change the default admin password immediately after setup
2. **M-Pesa**: Configure Daraja API credentials in admin_settings before going live
3. **House Edge**: Default 1% house edge means 99% RTP (Return to Player)
4. **Provably Fair**: The game uses server seed + client seed + nonce for verifiable randomness
5. **Indexes**: All indexes are optimized for common query patterns
