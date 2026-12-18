import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import config from './config/env.js';
import prisma from './config/prismaClient.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import visionRoutes from './routes/visionRoutes.js';
import widgetRoutes from './routes/widgetRoutes.js';
import errorHandler from './middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Enable CORS for client application with credentials support
app.use(
  cors({
    origin: config.CLIENT_URL,
    credentials: true,
  })
);

// Parse JSON request payloads up to 10MB
app.use(express.json({ limit: '10mb' }));

// Serve locally saved CropScan fallback uploads statically
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/vision', visionRoutes);
app.use('/api/widgets', widgetRoutes);

// Global error handling middleware (must be registered after routes)
app.use(errorHandler);

// Start server on configured port
const PORT = config.PORT || 3001;
const server = app.listen(PORT, () => {
  console.log(`[AgroGuide Server] running on http://localhost:${PORT}`);
  console.log(`[AgroGuide Server] Health endpoint: http://localhost:${PORT}/api/health`);
  console.log(`[AgroGuide Server] Allowed client origin: ${config.CLIENT_URL}`);
});

// Graceful shutdown on termination signals
const handleShutdown = async (signal) => {
  console.log(`\n[AgroGuide Server] Received ${signal}. Initiating graceful shutdown...`);

  server.close(async () => {
    console.log('[AgroGuide Server] HTTP server closed.');
    try {
      await prisma.$disconnect();
      console.log('[AgroGuide Server] Prisma client disconnected cleanly.');
    } catch (err) {
      console.error('[AgroGuide Server] Error disconnecting Prisma during shutdown:', err);
    } finally {
      process.exit(0);
    }
  });

  // Force process exit if server close hangs beyond 10 seconds
  setTimeout(() => {
    console.error('[AgroGuide Server] Forceful shutdown initiated after timeout.');
    process.exit(1);
  }, 10000).unref();
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

export default app;
