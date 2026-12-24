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
  const users = await run(db.from('users').select('id, name, phone, area, role, banned_until, ban_reason').order('name'));
  const deals = await run(db.from('group_orders')
    .select('id, target_qty, joined_qty, deadline, product:products(name, unit, wholesaler:users(name))')
    .order('deadline'));
  res.json({ users, deals });
});

r.post('/admin/ban/:id', auth('admin'), param('id').isUUID(), body('days').isIn([1, 7, 30]),
  body('reason').trim().isLength({ min: 1, max: 200 }), validate, async (req, res) => {
    const banned_until = new Date(Date.now() + Number(req.body.days) * 864e5).toISOString();
    await run(db.from('users').update({ banned_until, ban_reason: req.body.reason })
      .eq('id', req.params.id).neq('role', 'admin'));
    res.json({ message: 'User banned' });
  });

r.delete('/admin/ban/:id', auth('admin'), param('id').isUUID(), validate, async (req, res) => {
  await run(db.from('users').update({ banned_until: null, ban_reason: null }).eq('id', req.params.id));
  res.json({ message: 'User unbanned' });
});

r.get('/mine', auth('shopkeeper'), async (req, res) => {
  res.json(await run(db.from('order_participants')
    .select('qty, group:group_orders(*, product:products(*, wholesaler:users(name, area)))')
    .eq('user_id', req.user.id)));
});

r.get('/buyers', auth('wholesaler'), async (req, res) => {
  res.json(await run(db.from('group_orders')
    .select('id, target_qty, delivery_status, product:products!inner(name, unit, group_price), buyers:order_participants(qty, shop:users(name, area, phone))')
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

r.patch('/:id/status', auth('wholesaler'), param('id').isUUID(),
  body('status').isIn(['Confirmed', 'On the way', 'Delivered']), validate, async (req, res) => {
    const deal = await run(db.from('group_orders')
      .select('joined_qty, target_qty, product:products!inner(wholesaler_id)')
      .eq('id', req.params.id).eq('product.wholesaler_id', req.user.id).maybeSingle());
    if (!deal) return res.status(404).json({ message: 'Deal not found' });
    if (deal.joined_qty < deal.target_qty)
      return res.status(400).json({ message: 'The group is not full yet' });
    await run(db.from('group_orders').update({ delivery_status: req.body.status }).eq('id', req.params.id));
    res.json({ message: 'Status updated' });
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