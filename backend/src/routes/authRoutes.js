import { Router } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { db, run } from '../config/supabase.js';
import { validate, banMessage } from '../middleware/index.js';

const CLIENT_ID = '496019556024-3v30ue8ogh137drbsdf6hhrmgvvkctt7.apps.googleusercontent.com';
const google = new OAuth2Client(CLIENT_ID);
const r = Router();
const session = ({ password_hash, ...user }) => ({
  user,
  token: jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' }),
});
const logIn = (res, user) => {
  const banned = banMessage(user);
  if (banned) return res.status(403).json({ message: banned });
  res.json(session(user));
};
const phone = body('phone').matches(/^9\d{9}$/);

r.post('/register', phone, body('password').isLength({ min: 8, max: 72 }),
  body('name').trim().notEmpty(), body('area').trim().notEmpty(),
  body('role').isIn(['shopkeeper', 'wholesaler']), validate, async (req, res) => {
    const { name, area, role, phone, password } = req.body;
    const password_hash = await bcrypt.hash(password, 12);
    const user = await run(db.from('users').insert({ name, area, role, phone, password_hash }).select().single());
    res.status(201).json(session(user));
  });

r.post('/login', phone, body('password').isString(), validate, async (req, res) => {
  const user = await run(db.from('users').select().eq('phone', req.body.phone).maybeSingle());
  if (!user?.password_hash || !(await bcrypt.compare(req.body.password, user.password_hash)))
    return res.status(401).json({ message: 'Wrong phone number or password' });
  logIn(res, user);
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