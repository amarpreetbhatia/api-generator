import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { registerRoutes } from './routes';
import { requestIdMiddleware } from './middleware/requestId';
import { errorHandler } from './middleware/errorHandler';
import { httpRequestDuration } from './utils/metrics';
import onFinished from 'on-finished';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(requestIdMiddleware);

  // Metrics per request
  app.use((req, res, next) => {
    const start = process.hrtime.bigint();
    onFinished(res, () => {
      const durationSeconds = Number(process.hrtime.bigint() - start) / 1e9;
      const route = (req.route && (req.route.path as string)) || req.path;
      httpRequestDuration
        .labels(req.method, route, String(res.statusCode))
        .observe(durationSeconds);
    });
    next();
  });
  registerRoutes(app);
  app.use(errorHandler);
  return app;
}


