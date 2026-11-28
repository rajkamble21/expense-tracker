import 'dotenv/config';
import fs from 'node:fs';
import mongoose from 'mongoose';
import { Month, Entry } from './models.js';

const force = process.argv.includes('--force');
const seed = JSON.parse(fs.readFileSync(new URL('../data/seed.json', import.meta.url), 'utf8'));

await mongoose.connect(process.env.MONGODB_URI);
if ((await Month.countDocuments()) > 0 && !force) {
  console.log('Database already has data. Run "npm run seed -- --force" to wipe and re-import.');
  process.exit(0);
}
await Entry.deleteMany({});
await Month.deleteMany({});
for (const [i, m] of seed.entries()) {
  const month = await Month.create({ name: m.name, order: i });
  await Entry.insertMany([
    ...m.received.map(([name, amount]) => ({ month: month._id, type: 'in', name, amount })),
    ...m.spent.map(([name, amount]) => ({ month: month._id, type: 'out', name, amount })),
  ]);
  console.log(`${m.name}: ${m.received.length} money-in, ${m.spent.length} spending rows`);
}
await mongoose.disconnect();
