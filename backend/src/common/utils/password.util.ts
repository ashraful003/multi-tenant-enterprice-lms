import * as bcrypt from 'bcrypt';
import { scrypt, timingSafeEqual } from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;

export class PasswordUtil {
  static async hash(password: string, saltRounds = 12): Promise<string> {
    return bcrypt.hash(password, saltRounds);
  }

  /** Also accepts `scrypt:<salt>:<hex>`, the form of accounts imported from the web app. */
  static async compare(password: string, hash: string): Promise<boolean> {
    if (hash.startsWith('scrypt:')) {
      const [, salt, hex] = hash.split(':');
      const stored = Buffer.from(hex, 'hex');
      const attempt = await scryptAsync(password, salt, stored.length);
      return stored.length > 0 && timingSafeEqual(attempt, stored);
    }
    return bcrypt.compare(password, hash);
  }
}
