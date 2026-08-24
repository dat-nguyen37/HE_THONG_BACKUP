import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = process.env.ENCRYPTION_KEY || 'default-32-byte-encryption-key!!';

/**
 * Encryption Service
 * Encrypt/decrypt database passwords using AES-256-GCM
 */
const encryptionService = {
  encrypt(text: string): { encrypted: string; iv: string; tag: string } {
    const key = Buffer.from(KEY, 'utf-8').slice(0, 32);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    let encrypted = cipher.update(text, 'utf-8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
    };
  },

  decrypt(encrypted: string, iv: string, tag: string): string {
    const key = Buffer.from(KEY, 'utf-8').slice(0, 32);
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      key,
      Buffer.from(iv, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
    decrypted += decipher.final('utf-8');

    return decrypted;
  },
};

export default encryptionService;
