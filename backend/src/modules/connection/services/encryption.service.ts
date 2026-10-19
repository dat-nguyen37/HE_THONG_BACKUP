import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

/**
 * Khoá mặc định cũ (công khai trong source). Chỉ giữ để giải mã dữ liệu
 * của các môi trường chưa đặt ENCRYPTION_KEY — xem scripts/rotate-encryption-key.ts.
 */
export const LEGACY_DEFAULT_ENCRYPTION_KEY = 'default-32-byte-encryption-key!!';

const KEY = process.env.ENCRYPTION_KEY || LEGACY_DEFAULT_ENCRYPTION_KEY;

export const isUsingDefaultEncryptionKey = (): boolean =>
  !process.env.ENCRYPTION_KEY || process.env.ENCRYPTION_KEY === LEGACY_DEFAULT_ENCRYPTION_KEY;

/** Giữ nguyên cách tạo key cũ (UTF-8, cắt 32 byte) để tương thích dữ liệu đã mã hoá */
const toKeyBuffer = (keyString: string): Buffer => {
  const key = Buffer.from(keyString, 'utf-8').slice(0, 32);
  if (key.length !== 32) {
    throw new Error('ENCRYPTION_KEY phải dài tối thiểu 32 byte');
  }
  return key;
};

/**
 * Encryption Service
 * Encrypt/decrypt database passwords using AES-256-GCM
 */
const encryptionService = {
  encrypt(text: string): { encrypted: string; iv: string; tag: string } {
    return encryptionService.encryptWithKey(text, KEY);
  },

  decrypt(encrypted: string, iv: string, tag: string): string {
    return encryptionService.decryptWithKey(encrypted, iv, tag, KEY);
  },

  encryptWithKey(text: string, keyString: string): { encrypted: string; iv: string; tag: string } {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, toKeyBuffer(keyString), iv);

    let encrypted = cipher.update(text, 'utf-8', 'hex');
    encrypted += cipher.final('hex');

    const tag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      tag: tag.toString('hex'),
    };
  },

  decryptWithKey(encrypted: string, iv: string, tag: string, keyString: string): string {
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      toKeyBuffer(keyString),
      Buffer.from(iv, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tag, 'hex'));

    let decrypted = decipher.update(encrypted, 'hex', 'utf-8');
    decrypted += decipher.final('utf-8');

    return decrypted;
  },
};

export default encryptionService;
