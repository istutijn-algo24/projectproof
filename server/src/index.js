import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import suggestionRoutes from './routes/suggestionRoutes.js';

const app = express();

app.set('trust proxy', 1);

app.use(helmet());

const allowedOrigins = env.CLIENT_URL.split(',').map((s) => s.trim()).filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/api', generalLimiter);

// Health & config status endpoint (no secrets exposed)
app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'projectproof-api',
      database: 'connected',
      aiConfigured: Boolean(env.OPENAI_API_KEY),
      githubTokenConfigured: Boolean(env.GITHUB_TOKEN),
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      service: 'projectproof-api',
      database: 'disconnected',
    });
  }
});

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api', documentRoutes);
app.use('/api', suggestionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  console.log(`ProjectProof API running on http://localhost:${env.PORT}`);
  console.log(`AI Mode: ${env.OPENAI_API_KEY ? `OpenAI (${env.OPENAI_MODEL})` : 'Deterministic fallback (set OPENAI_API_KEY for LLM mode)'}`);
  console.log(`GitHub Token: ${env.GITHUB_TOKEN ? 'Configured (5,000 req/hr)' : 'Anonymous (60 req/hr)'}`);
});

const shutdown = async () => {
  console.log('Shutting down ProjectProof API...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
