import { Router } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db, run } from '../config/supabase.js';
import { validate } from '../middleware/index.js';

const r = Router();
const session = ({ password_hash, ...user }) => ({
  user,
  token: jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' }),
});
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
  if (!user || !(await bcrypt.compare(req.body.password, user.password_hash)))
    return res.status(401).json({ message: 'Wrong phone number or password' });
  res.json(session(user));
});
export default r;
