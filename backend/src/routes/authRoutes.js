import { Router } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomInt } from 'node:crypto';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import { db, run } from '../config/supabase.js';
import { validate, banMessage } from '../middleware/index.js';

const CLIENT_ID = '496019556024-3v30ue8ogh137drbsdf6hhrmgvvkctt7.apps.googleusercontent.com';
const google = new OAuth2Client(CLIENT_ID);
const r = Router();
const session = ({ password_hash, reset_code_hash, reset_expires, reset_attempts, ...user }) => ({
  user,
  token: jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' }),
});
const logIn = (res, user) => {
  const banned = banMessage(user);
  if (banned) return res.status(403).json({ message: banned });
  res.json(session(user));
};
const phone = body('phone').matches(/^9\d{9}$/);
const email = body('email').trim().isEmail();
const clean = (value) => String(value || '').trim().toLowerCase();

// only accounts that have a password can reset it
const findByEmail = (address) => run(db.from('users').select().eq('email', address)
  .not('password_hash', 'is', null).neq('role', 'admin').limit(1).maybeSingle());

const sendCode = (to, code) => nodemailer
  .createTransport({ service: 'gmail', auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } })
  .sendMail({
    from: `TolBachat <${process.env.MAIL_USER}>`,
    to,
    subject: 'Your TolBachat code',
    text: `Your password reset code is ${code}. It works for 10 minutes. If you did not ask for it, ignore this email.`,
  });

r.post('/register', phone, body('password').isLength({ min: 8, max: 72 }),
  body('name').trim().notEmpty(), body('area').trim().notEmpty(),
  body('email').optional({ values: 'falsy' }).trim().isEmail(),
  body('role').isIn(['shopkeeper', 'wholesaler']), validate, async (req, res) => {
    const { name, area, role, phone, password } = req.body;
    const address = clean(req.body.email) || null;
    if (address && await findByEmail(address))
      return res.status(400).json({ message: 'That email is already used' });
    const password_hash = await bcrypt.hash(password, 12);
    const user = await run(db.from('users')
      .insert({ name, area, role, phone, password_hash, email: address }).select().single());
    res.status(201).json(session(user));
  });

r.post('/login', phone, body('password').isString(), validate, async (req, res) => {
  const user = await run(db.from('users').select().eq('phone', req.body.phone).maybeSingle());
  if (!user?.password_hash || !(await bcrypt.compare(req.body.password, user.password_hash)))
    return res.status(401).json({ message: 'Wrong phone number or password' });
  logIn(res, user);
});

r.post('/forgot', email, validate, async (req, res) => {
  const user = await findByEmail(clean(req.body.email));
  const justSent = user?.reset_expires && new Date(user.reset_expires) - Date.now() > 9 * 60e3;
  if (user && !justSent) {
    const code = String(randomInt(100000, 1000000));
    await run(db.from('users').update({
      reset_code_hash: await bcrypt.hash(code, 10),
      reset_expires: new Date(Date.now() + 10 * 60e3).toISOString(),
      reset_attempts: 0,
    }).eq('id', user.id));
    sendCode(user.email, code).catch((err) => console.error('Email failed:', err.message));
  }
  res.json({ message: 'If that email has an account, we sent a code' });
});

r.post('/reset', email, body('code').matches(/^\d{6}$/), body('password').isLength({ min: 8, max: 72 }),
  validate, async (req, res) => {
    const wrong = () => res.status(400).json({ message: 'Wrong or expired code' });
    const user = await findByEmail(clean(req.body.email));
    if (!user?.reset_code_hash || new Date(user.reset_expires) < new Date() || user.reset_attempts >= 5)
      return wrong();
    // count the try first, so nobody can keep guessing
    const counted = await run(db.from('users').update({ reset_attempts: user.reset_attempts + 1 })
      .eq('id', user.id).eq('reset_attempts', user.reset_attempts).select('id'));
    if (!counted.length || !(await bcrypt.compare(req.body.code, user.reset_code_hash))) return wrong();
    const password_hash = await bcrypt.hash(req.body.password, 12);
    await run(db.from('users')
      .update({ password_hash, reset_code_hash: null, reset_expires: null }).eq('id', user.id));
    res.json({ message: 'Password changed. You can log in now.' });
  });

r.post('/google', body('credential').isString().notEmpty(), validate, async (req, res) => {
  let info;
  try {
    const ticket = await google.verifyIdToken({ idToken: req.body.credential, audience: CLIENT_ID });
    info = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: 'Google sign-in failed. Try again.' });
  }
  const found = await run(db.from('users').select().eq('google_id', info.sub).maybeSingle());
  if (found) return logIn(res, found);

  // first time: ask for the shop details
  const { phone, role } = req.body;
  const name = String(req.body.name || '').trim();
  const area = String(req.body.area || '').trim();
  if (!phone) return res.json({ needProfile: true, name: info.name });
  if (!name || !area || !/^9\d{9}$/.test(phone) || !['shopkeeper', 'wholesaler'].includes(role))
    return res.status(400).json({ message: 'Please fill in all the boxes correctly' });
  const taken = await run(db.from('users').select('id').eq('phone', phone).maybeSingle());
  if (taken) return res.status(400).json({ message: 'This phone number already has an account. Log in with your password.' });
  const user = await run(db.from('users')
    .insert({ name, area, role, phone, google_id: info.sub, email: info.email }).select().single());
  res.status(201).json(session(user));
});

export default r;