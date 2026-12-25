import { createHash, randomUUID } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { twoFactor } from 'better-auth/plugins';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from '@/lib/db';

const ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
export const MIN_PASSWORD = 12;

// Counts by email as well as by address, because an address can be faked on some hosts.
async function limitLogins(email: string) {
  const key = `email:${createHash('sha256').update(email.trim().toLowerCase()).digest('hex')}`;
  const now = Date.now();
  await db().query(
    `INSERT INTO rate_limit (id, \`key\`, count, lastRequest) VALUES (?, ?, 1, ?)
     ON DUPLICATE KEY UPDATE count = IF(lastRequest < ?, 1, count + 1), lastRequest = IF(lastRequest < ?, VALUES(lastRequest), lastRequest)`,
    [randomUUID(), key, now, now - WINDOW_MS, now - WINDOW_MS],
  );
  const [rows] = await db().query<RowDataPacket[]>('SELECT count FROM rate_limit WHERE `key` = ?', [key]);
  if (Number(rows[0]?.count ?? 0) > ATTEMPTS) throw new APIError('TOO_MANY_REQUESTS', { message: 'Too many attempts.' });
}

function createAuth() {
  return betterAuth({
    appName: 'Super Admin',
    baseURL: process.env.SITE_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    database: db(),
    // While testing, also trust the address the page was opened on, such as a tunnel. Live, only SITE_URL.
    trustedOrigins:
      process.env.NODE_ENV === 'production'
        ? []
        : (request) => {
            const origin = request?.headers.get('origin');
            try {
              return origin && new URL(origin).host === request?.headers.get('host') ? [origin] : [];
            } catch {
              return [];
            }
          },
    // Its own cookie name, so testing beside a salon on one computer doesn't log either of them out.
    advanced: { cookiePrefix: 'super-admin' },
    session: { expiresIn: 7 * 24 * 3600, updateAge: 24 * 3600 },
    rateLimit: { enabled: true, storage: 'database', modelName: 'rate_limit' },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-in/email' && typeof ctx.body?.email === 'string') await limitLogins(ctx.body.email);
      }),
    },
    // Nobody can sign up. The one login is made on the set-up page.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: MIN_PASSWORD },
    // nextCookies must stay last, so cookies set by server actions reach the browser.
    plugins: [twoFactor({ issuer: 'Super Admin', schema: { twoFactor: { modelName: 'two_factor' } } }), nextCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;
export function auth() {
  instance ??= createAuth();
  return instance;
}
