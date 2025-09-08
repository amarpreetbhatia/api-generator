import 'dotenv/config';
import config from 'config';
import { logger } from './utils/logger';
import { createApp } from './app';
import { loadEnv } from './utils/env';
import { shutdownTracing, startTracingIfEnabled } from './utils/tracing';

const app = createApp();
await startTracingIfEnabled().catch((err) => logger.warn({ err }, 'Tracing start failed'));

const env = loadEnv();
const port = env.PORT || config.get<number>('port');
const server = app.listen(port, () => {
  logger.info(`Service started on port ${port}`);
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down');
  server.close(async () => {
    await shutdownTracing().catch((err) => logger.warn({ err }, 'Tracing shutdown failed'));
    logger.info('Server closed');
    process.exit(0);
  });
  // Fallback forced exit
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));


