import { Router } from 'express';
import { Month, Entry } from './models.js';

const r = Router();
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const money = (n) => Math.round(Number(n) * 100) / 100;
const bad = (res, msg) => res.status(400).json({ error: msg });

// Months with their totals
r.get('/months', wrap(async (_req, res) => {
  const months = await Month.find().sort({ order: 1, createdAt: 1 }).lean();
  const sums = await Entry.aggregate([{ $group: { _id: { m: '$month', t: '$type' }, total: { $sum: '$amount' } } }]);
  res.json(months.map((m) => {
    const get = (t) => sums.find((s) => String(s._id.m) === String(m._id) && s._id.t === t)?.total || 0;
    return { ...m, received: money(get('in')), spent: money(get('out')) };
  }));
}));

r.post('/months', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return bad(res, 'Month name is required');
  const last = await Month.findOne().sort({ order: -1 });
  res.status(201).json(await Month.create({ name, order: (last?.order ?? -1) + 1 }));
}));

r.patch('/months/:id', wrap(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return bad(res, 'Month name is required');
  const month = await Month.findByIdAndUpdate(req.params.id, { name }, { new: true });
  if (!month) return res.status(404).json({ error: 'Month not found' });
  res.json(month);
}));

r.delete('/months/:id', wrap(async (req, res) => {
  await Entry.deleteMany({ month: req.params.id });
  await Month.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

// Entries of one month
r.get('/months/:id/entries', wrap(async (req, res) => {
  res.json(await Entry.find({ month: req.params.id }).sort({ createdAt: 1, _id: 1 }));
}));

r.post('/months/:id/entries', wrap(async (req, res) => {
  const { type, name, amount } = req.body;
  if (!['in', 'out'].includes(type)) return bad(res, 'type must be "in" or "out"');
  if (!String(name || '').trim()) return bad(res, 'Name is required');
  if (!(money(amount) >= 0)) return bad(res, 'Amount must be 0 or more');
  if (!(await Month.exists({ _id: req.params.id }))) return res.status(404).json({ error: 'Month not found' });
  res.status(201).json(await Entry.create({ month: req.params.id, type, name, amount: money(amount) }));
}));

r.patch('/entries/:id', wrap(async (req, res) => {
  const update = {};
  if (req.body.name !== undefined) {
    if (!String(req.body.name).trim()) return bad(res, 'Name is required');
    update.name = String(req.body.name).trim();
  }
  if (req.body.amount !== undefined) {
    if (!(money(req.body.amount) >= 0)) return bad(res, 'Amount must be 0 or more');
    update.amount = money(req.body.amount);
  }
  const entry = await Entry.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!entry) return res.status(404).json({ error: 'Entry not found' });
  res.json(entry);
}));

r.delete('/entries/:id', wrap(async (req, res) => {
  await Entry.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

export default r;
