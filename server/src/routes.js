import { Router } from 'express';
import { Month, Entry } from './models.js';
import { requireAuth } from './auth.js';

const r = Router();

// Anyone can read. Only the logged-in owner can add, edit or delete.
r.use((req, res, next) => (req.method === 'GET' ? next() : requireAuth(req, res, next)));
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

// Spending on one item per month. q = comma-separated name fragments, e.g. "petrol, पेट्रोल"
r.get('/item-trend', wrap(async (req, res) => {
  const terms = String(req.query.q || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 5);
  if (!terms.length) return res.json([]);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rx = new RegExp(terms.map(esc).join('|'), 'i');
  const sums = await Entry.aggregate([
    { $match: { type: 'out', name: { $regex: rx } } },
    { $group: { _id: '$month', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  const months = await Month.find().sort({ order: 1, createdAt: 1 }).lean();
  res.json(months.map((m) => {
    const s = sums.find((x) => String(x._id) === String(m._id));
    return { _id: m._id, name: m.name, total: s ? money(s.total) : 0, count: s ? s.count : 0 };
  }));
}));

// Most-used names (with their latest amount) for one-tap entry
r.get('/suggestions', wrap(async (req, res) => {
  const type = req.query.type === 'in' ? 'in' : 'out';
  const rows = await Entry.aggregate([
    { $match: { type } },
    { $sort: { createdAt: 1, _id: 1 } },
    { $group: { _id: '$name', count: { $sum: 1 }, last: { $last: '$amount' } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 8 },
  ]);
  res.json(rows.map((x) => ({ name: x._id, last: x.last })));
}));

r.delete('/entries/:id', wrap(async (req, res) => {
  await Entry.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

export default r;