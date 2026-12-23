import { Router } from 'express';
import { body, param } from 'express-validator';
import { db, run } from '../config/supabase.js';
import { auth, validate } from '../middleware/index.js';

const r = Router();
r.get('/', auth(), async (req, res) => {
  let q = db.from('group_orders')
    .select('*, product:products!inner(*, wholesaler:users(name, area))')
    .order('deadline');
  q = req.user.role === 'wholesaler'
    ? q.eq('product.wholesaler_id', req.user.id)
    : q.gt('deadline', new Date().toISOString());
  res.json(await run(q));
});

r.get('/admin', auth('admin'), async (req, res) => {
  const users = await run(db.from('users').select('id, name, phone, area, role').order('name'));
  const deals = await run(db.from('group_orders')
    .select('id, target_qty, joined_qty, deadline, product:products(name, unit, wholesaler:users(name))')
    .order('deadline'));
  res.json({ users, deals });
});

r.get('/mine', auth('shopkeeper'), async (req, res) => {
  res.json(await run(db.from('order_participants')
    .select('qty, group:group_orders(*, product:products(*, wholesaler:users(name, area)))')
    .eq('user_id', req.user.id)));
});

r.get('/buyers', auth('wholesaler'), async (req, res) => {
  res.json(await run(db.from('group_orders')
    .select('id, target_qty, product:products!inner(name, unit, group_price), buyers:order_participants(qty, shop:users(name, area, phone))')
    .eq('product.wholesaler_id', req.user.id)
    .order('deadline')));
});

r.post('/', auth('wholesaler'), body(['name', 'unit']).trim().notEmpty(),
  body(['retail_price', 'group_price']).isFloat({ gt: 0 }), body('target_qty').isInt({ min: 1 }),
  body('days').isInt({ min: 1, max: 30 }),
  body('image').optional({ values: 'falsy' }).isString().isLength({ max: 400000 })
    .matches(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/),
  validate, async (req, res) => {
    const { name, unit, retail_price, group_price, target_qty, days, image } = req.body;
    if (Number(group_price) >= Number(retail_price))
      return res.status(400).json({ message: 'Group price must be lower than the usual price' });
    const product = await run(db.from('products')
      .insert({ name, unit, retail_price, group_price, image_url: image || null, wholesaler_id: req.user.id })
      .select().single());
    const deadline = new Date(Date.now() + days * 864e5).toISOString();
    await run(db.from('group_orders').insert({ product_id: product.id, target_qty, deadline }));
    res.status(201).json({ message: 'Deal published' });
  });

r.post('/:id/join', auth('shopkeeper'), param('id').isUUID(), body('qty').isInt({ min: 1 }),
  validate, async (req, res) => {
    await run(db.rpc('join_group', { p_group: req.params.id, p_user: req.user.id, p_qty: Number(req.body.qty) }));
    res.json({ message: 'Joined' });
  });

r.delete('/:id/join', auth('shopkeeper'), param('id').isUUID(), validate, async (req, res) => {
  await run(db.rpc('leave_group', { p_group: req.params.id, p_user: req.user.id }));
  res.json({ message: 'Order cancelled' });
});

export default r;