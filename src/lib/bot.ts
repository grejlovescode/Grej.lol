import 'server-only';
import http from 'node:http';
import https from 'node:https';
import { presenceUrl } from './env';

/**
 * Asks our own bot. Only this server talks to it, never a visitor's browser.
 * BOT_CERT is the bot's own certificate (public, one line of base64). With it the bot needs
 * no domain or proxy: this server then trusts that certificate and no other.
 */
export function askBot(path: string, token?: string): Promise<{ status: number; body: string }> {
  const to = new URL(path, presenceUrl);
  const safe = to.protocol === 'https:';
  // Someone's yes from Discord must never cross the internet in the open.
  if (token && !safe && !['127.0.0.1', 'localhost'].includes(to.hostname)) return Promise.reject(new Error('The bot needs HTTPS to connect people'));
  const cert = process.env.BOT_CERT?.trim();
  const options = {
    method: token ? 'POST' : 'GET',
    headers: token ? { authorization: `Bearer ${token}`, 'content-length': 0 } : {},
    signal: AbortSignal.timeout(token ? 12_000 : 5_000),
  };
  return new Promise((resolve, reject) => {
    const answer = (r: http.IncomingMessage) => {
      let body = '';
      r.setEncoding('utf8');
      r.on('data', (part: string) => { if ((body += part).length > 100_000) r.destroy(new Error('Too long')); });
      r.on('end', () => resolve({ status: r.statusCode ?? 0, body }));
      r.on('error', reject);
    };
    const request = safe
      ? https.request(to, { ...options, ...(cert && { ca: `-----BEGIN CERTIFICATE-----\n${cert.match(/.{1,64}/g)!.join('\n')}\n-----END CERTIFICATE-----\n` }) }, answer)
      : http.request(to, options, answer);
    request.on('error', reject).end();
  });
}
