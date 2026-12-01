import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import routes from './routes.js';
import authRoutes from './auth.js';

const missing = ['MONGODB_URI', 'ADMIN_EMAIL', 'ADMIN_PASSWORD_HASH', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing in server/.env: ${missing.join(', ')}.\nSee .env.example. Run "npm run hash-password" (in the server folder) to create ADMIN_PASSWORD_HASH and JWT_SECRET.`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is too short. Use the one created by "npm run hash-password".');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1); // behind Render's proxy
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api', routes);

// In production, serve the built React app from the same server
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const bad = err.name === 'CastError' || err.name === 'ValidationError' || err.type === 'entity.parse.failed';
  if (!bad) console.error(err);
  res.status(bad ? 400 : 500).json({ error: bad ? 'Invalid data' : 'Server error' });
});

const port = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => app.listen(port, () => console.log(`API running on http://localhost:${port}`)))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });