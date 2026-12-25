import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

// Server only. Salon keys are locked before they reach the database, so a copy of the database alone
// can't control anyone's site. Each is tied to its salon's id, so one can't be swapped for another.

function lockKey() {
  const secret = process.env.ENCRYPTION_KEY ?? '';
  if (secret.length < 32) throw new Error('ENCRYPTION_KEY must be at least 32 characters.');
  return createHash('sha256').update(secret).digest();
}

export const newSalonKey = () => randomBytes(32).toString('hex');

export function lock(text: string, salonId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', lockKey(), iv);
  cipher.setAAD(Buffer.from(salonId));
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), body].map((part) => part.toString('base64url')).join('.');
}

// Null when it can't be opened, such as after ENCRYPTION_KEY changed.
export function unlock(locked: string | null, salonId: string) {
  if (!locked) return null;
  try {
    const [iv, tag, body] = locked.split('.').map((part) => Buffer.from(part, 'base64url'));
    const decipher = createDecipheriv('aes-256-gcm', lockKey(), iv, { authTagLength: 16 });
    decipher.setAAD(Buffer.from(salonId));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}
