import { Express, Request, Response } from 'express';
import { __endpoint__Router } from './routes/__endpoint__/router';
import { register as metricsRegister } from './utils/metrics';
import { loadEnv } from './utils/env';

export function registerRoutes(app: Express): void {
  const env = loadEnv();

  // Liveness
  app.get('/healthz', (_req: Request, res: Response) => res.json({ status: 'ok' }));

  // Readiness (add dependency checks as needed)
  app.get('/readyz', (_req: Request, res: Response) => {
    const dependencies: Record<string, boolean> = {
      database: !!env.DATABASE_URL, // optional; set to true if you add a real check
    };
    const ready = Object.values(dependencies).every(Boolean) || Object.values(dependencies).length === 0;
    res.status(ready ? 200 : 503).json({ ready, dependencies });
  });

  // Prometheus metrics
  app.get('/metrics', async (_req: Request, res: Response) => {
    res.set('Content-Type', metricsRegister.contentType);
    res.end(await metricsRegister.metrics());
  });

  // Versioned API
  app.use('/api/v1/__endpoint__', __endpoint__Router);
}


