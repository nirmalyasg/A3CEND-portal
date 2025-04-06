/**
 * Authentication-related utility functions
 */
import crypto from 'crypto';

/**
 * Generates a random password reset token and expiry date
 * @returns Object containing token and expiry timestamp
 */
export function generateResetToken() {
  // Generate a random token
  const token = crypto.randomBytes(32).toString('hex');
  
  // Set expiry to 1 hour from now
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 1);
  
  return {
    token,
    expiresAt
  };
}

/**
 * Validates if a token expiry timestamp is still valid
 * @param expiryTimestamp Timestamp to check
 * @returns boolean indicating if token is still valid
 */
export function isTokenValid(expiryTimestamp: Date | string | null): boolean {
  if (!expiryTimestamp) return false;
  
  const expiry = typeof expiryTimestamp === 'string' 
    ? new Date(expiryTimestamp) 
    : expiryTimestamp;
    
  const now = new Date();
  return expiry > now;
}

/**
 * Validates password strength
 * @param password Password to validate
 * @returns Object with validation result and message
 */
export function validatePassword(password: string) {
  if (!password) {
    return {
      isValid: false,
      message: 'Password is required'
    };
  }
  
  if (password.length < 8) {
    return {
      isValid: false,
      message: 'Password must be at least 8 characters long'
    };
  }
  
  // Check for uppercase letters
  if (!/[A-Z]/.test(password)) {
    return {
      isValid: false,
      message: 'Password must contain at least one uppercase letter'
    };
  }
  
  // Check for lowercase letters
  if (!/[a-z]/.test(password)) {
    return {
      isValid: false,
      message: 'Password must contain at least one lowercase letter'
    };
  }
  
  // Check for numbers
  if (!/[0-9]/.test(password)) {
    return {
      isValid: false,
      message: 'Password must contain at least one number'
    };
  }
  
  return {
    isValid: true,
    message: ''
  };
}