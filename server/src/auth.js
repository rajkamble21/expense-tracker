import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { Router } from 'express';
import jwt from 'jsonwebtoken';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'session';
const DAYS = 180; // stay logged in for 6 months; renewed every time the app is opened
const base = () => ({ httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });

async function verifyPassword(password, stored) {
  const [alg, saltHex, hashHex] = String(stored).split(':');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function readCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

export function currentUser(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  try {
    const { email } = jwt.verify(token, process.env.JWT_SECRET);
    return email === process.env.ADMIN_EMAIL ? email : null;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  if (currentUser(req)) return next();
  res.status(401).json({ error: 'Please log in to make changes' });
}

function issue(res) {
  const token = jwt.sign({ email: process.env.ADMIN_EMAIL }, process.env.JWT_SECRET, { expiresIn: `${DAYS}d` });
  res.cookie(COOKIE, token, { ...base(), maxAge: DAYS * 24 * 60 * 60 * 1000 });
}

// Max 10 login attempts per IP per 15 minutes
const attempts = new Map();
function limited(ip) {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || a.reset < now) { attempts.set(ip, { n: 1, reset: now + 15 * 60 * 1000 }); return false; }
  a.n += 1;
  return a.n > 10;
}

const r = Router();

// Anyone can call this; it just says who (if anyone) is logged in
r.get('/me', (req, res) => {
  const email = currentUser(req);
  if (email) issue(res); // sliding session
  res.json({ email });
});

r.post('/login', async (req, res, next) => {
  try {
    if (limited(req.ip)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
    const { email, password } = req.body || {};
    const emailOk = typeof email === 'string' && email.trim().toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase();
    const pwOk = await verifyPassword(typeof password === 'string' ? password : '', process.env.ADMIN_PASSWORD_HASH);
    if (!(emailOk && pwOk)) return res.status(401).json({ error: 'Wrong email or password' });
    attempts.delete(req.ip);
    issue(res);
    res.json({ email: process.env.ADMIN_EMAIL });
  } catch (e) { next(e); }
});

r.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE, base());
  res.status(204).end();
});

export default r;