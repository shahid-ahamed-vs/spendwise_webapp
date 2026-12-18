import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    await connectDB();
    console.log(`[SpendWise] Connected to MongoDB: ${env.mongoUri}`);

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`[SpendWise] Server running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[SpendWise] Failed to start server:', err);
    process.exit(1);
  }
}

startServer();

