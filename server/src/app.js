
import cors from 'cors';
import express from 'express';

import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import itemsRouter from './routes/items.js';
import claimsRouter from './routes/claims.js';
import notificationsRouter from './routes/notifications.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10kb' }));

app.use('/api/v1/health', healthRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/items', itemsRouter);
app.use('/api/v1/claims', claimsRouter);
app.use('/api/v1/notifications', notificationsRouter);

export default app;