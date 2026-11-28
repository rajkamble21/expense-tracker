import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import routes from './routes.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', routes);

// In production, serve the built React app from the same server
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.name === 'CastError' || err.name === 'ValidationError' ? 400 : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 400 ? 'Invalid data' : 'Server error' });
});

if (!process.env.MONGODB_URI) {
  console.error('Missing MONGODB_URI. Copy server/.env.example to server/.env and set your password.');
  process.exit(1);
}
const port = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
