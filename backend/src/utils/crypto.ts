import crypto from 'crypto';

/**
 * Generate a random server seed
 */
export const generateServerSeed = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Hash the server seed using SHA-256
 */
export const hashServerSeed = (serverSeed: string): string => {
  return crypto.createHash('sha256').update(serverSeed).digest('hex');
};

/**
 * Generate a client seed
 */
export const generateClientSeed = (): string => {
  return crypto.randomBytes(16).toString('hex');
};

/**
 * Calculate crash point using provably fair algorithm
 * Formula: 0.99 / (1 - random_number) with house edge
 */
export const calculateCrashPoint = (
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  houseEdge: number = 1.0
): number => {
  // Combine seeds with nonce
  const seed = `${serverSeed}:${clientSeed}:${nonce}`;
  
  // Generate HMAC SHA-256 hash
  const hash = crypto.createHmac('sha256', serverSeed).update(seed).digest('hex');
  
  // Take first 13 characters of hash and convert to integer
  const hashInt = parseInt(hash.substring(0, 13), 16);
  
  // Calculate random number between 0 and 1
  const random = hashInt / Math.pow(16, 13);
  
  // Apply house edge
  const edgeFactor = 1 - (houseEdge / 100);
  
  // Calculate crash point
  // If random is 0 or very small, crash at 1.00
  if (random === 0 || random >= 1) {
    return 1.00;
  }
  
  const crashPoint = Math.floor((0.99 / (1 - random)) * edgeFactor * 100) / 100;
  
  // Minimum crash point is 1.00
  return Math.max(1.00, crashPoint);
};

/**
 * Verify game result
 */
export const verifyCrashPoint = (
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  claimedCrashPoint: number,
  houseEdge: number = 1.0
): boolean => {
  const calculatedCrashPoint = calculateCrashPoint(serverSeed, clientSeed, nonce, houseEdge);
  return calculatedCrashPoint === claimedCrashPoint;
};

/**
 * Generate JWT secret
 */
export const generateJWTSecret = (): string => {
  return crypto.randomBytes(64).toString('hex');
};

/**
 * Hash password using bcrypt
 */
export const hashPassword = async (password: string): Promise<string> => {
  const bcrypt = await import('bcryptjs');
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

/**
 * Compare password with hash
 */
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  const bcrypt = await import('bcryptjs');
  return bcrypt.compare(password, hash);
};

/**
 * Generate random round ID
 */
export const generateRoundId = (): string => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RND${timestamp}${random}`;
};

/**
 * Generate unique transaction reference
 */
export const generateTransactionRef = (prefix: string = 'TXN'): string => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}${timestamp}${random}`;
};
