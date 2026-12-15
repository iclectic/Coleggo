import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import circleRoutes from './routes/circles';
import journeyRoutes from './routes/journeys';
import notificationRoutes from './routes/notifications';
import workplaceRoutes from './routes/workplaces';
import profileRoutes from './routes/profiles';
import matchRoutes from './routes/matches';
import reliabilityRoutes from './routes/reliability';
import metricsRoutes from './routes/metrics';
import jobRoutes from './routes/jobs';
import messageRoutes from './routes/messages';
import moderationRoutes from './routes/moderation';
import pushRoutes from './routes/push';
import incidentRoutes from './routes/incidents';
import validationRoutes from './routes/validation';
import requestRoutes from './routes/requests';
import telemetryRoutes from './routes/telemetry';
import legalHoldRoutes from './routes/legalHolds';
import placeRoutes from './routes/places';
import { prisma } from './lib/prisma';
import { getRuntimeConfig } from './lib/runtimeConfig';
import { requestLogging } from './middleware/requestLogging';

export function createApp() {
  const { corsOrigin } = getRuntimeConfig();
  const app = express();
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json());
  app.use(requestLogging);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/health/ready', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ready', database: 'up' });
    } catch {
      res.status(503).json({ status: 'not_ready', database: 'down' });
    }
  });

  app.use('/auth', authRoutes);
  app.use('/workplaces', workplaceRoutes);
  app.use('/profiles', profileRoutes);
  app.use('/matches', matchRoutes);
  app.use('/reliability', reliabilityRoutes);
  app.use('/metrics', metricsRoutes);
  app.use('/jobs', jobRoutes);
  app.use('/circles', circleRoutes);
  app.use('/journeys', journeyRoutes);
  app.use('/notifications', notificationRoutes);
  app.use('/moderation', moderationRoutes);
  app.use('/push', pushRoutes);
  app.use('/incidents', incidentRoutes);
  app.use('/validation', validationRoutes);
  app.use('/requests', requestRoutes);
  app.use('/telemetry', telemetryRoutes);
  app.use('/legal-holds', legalHoldRoutes);
  app.use('/places', placeRoutes);
  app.use(messageRoutes);

  return app;
}
