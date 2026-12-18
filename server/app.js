import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import incomeRoutes from './routes/incomeRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import fuelRoutes from './routes/fuelRoutes.js';
import savingsRoutes from './routes/savingsRoutes.js';
import reminderRoutes from './routes/reminderRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import familyRoutes from './routes/familyRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import studyPlanRoutes from './routes/studyPlanRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Static receipt uploads
  app.use('/uploads', express.static(path.resolve('uploads')));

  app.get('/api/health', (req, res) => {
    res.json({ success: true, service: 'SpendWise API', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/income', incomeRoutes);
  app.use('/api/expenses', expenseRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/budgets', budgetRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/fuel', fuelRoutes);
  app.use('/api/savings', savingsRoutes);
  app.use('/api/reminders', reminderRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/family', familyRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/study-plans', studyPlanRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

