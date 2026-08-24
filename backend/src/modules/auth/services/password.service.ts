import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Password Service
 * Xử lý hash và verify password bằng bcrypt
 */

export class PasswordService {
  /**
   * Hash password bằng bcrypt
   * @param password - Password plain text
   * @returns Promise<string> - Password hash
   */
  static async hash(password: string): Promise<string> {
    try {
      const salt = await bcrypt.genSalt(SALT_ROUNDS);
      const hash = await bcrypt.hash(password, salt);
      return hash;
    } catch (error) {
      throw new Error('Failed to hash password');
    }
  }

  /**
   * Verify password với hash
   * @param password - Password plain text
   * @param hash - Password hash từ database
   * @returns Promise<boolean> - True nếu password khớp
   */
  static async verify(password: string, hash: string): Promise<boolean> {
    try {
      return await bcrypt.compare(password, hash);
    } catch (error) {
      throw new Error('Failed to verify password');
    }
  }

  /**
   * Validate password strength
   * @param password - Password to validate
   * @returns { isValid: boolean; errors: string[] }
   */
  static validateStrength(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

export default PasswordService;
