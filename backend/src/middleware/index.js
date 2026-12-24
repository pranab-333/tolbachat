import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import { db, run } from '../config/supabase.js';

export const banMessage = (user) => {
  if (!user?.banned_until || new Date(user.banned_until) < new Date()) return null;
  const until = new Date(user.banned_until).toLocaleDateString('en-GB', { timeZone: 'Asia/Kathmandu' });
  return `Your account is banned until ${until}. Reason: ${user.ban_reason}`;
};

export const auth = (...roles) => async (req, res, next) => {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(' ')[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Please log in again' });
  }
  if (roles.length && !roles.includes(req.user.role))
    return res.status(403).json({ message: 'Your account cannot do this' });
  try {
    const user = await run(db.from('users').select('banned_until, ban_reason').eq('id', req.user.id).maybeSingle());
    if (!user) return res.status(401).json({ message: 'Please log in again' });
    const banned = banMessage(user);
    if (banned) return res.status(403).json({ message: banned });
  } catch (err) {
    return next(err);
  }
  next();
};
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  res.status(400).json({ message: `Check this field: ${errors.array()[0].path}` });
};
export const onError = (err, req, res, next) => {
  if (err.code === '23505') return res.status(409).json({ message: 'That phone number is already registered' });
  if (err.code === 'P0001') return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong. Try again.' });
};