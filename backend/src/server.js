import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import { onError } from './middleware/index.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }), express.json({ limit: '500kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60e3, limit: 30 }), authRoutes);
app.use('/api/groups', orderRoutes);
app.use(onError);
app.listen(process.env.PORT || 5000, () => console.log('API running'));