import 'dotenv/config';
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI;

const AGENT_DEBUG_LOG = join(process.cwd(), '..', '.cursor', 'debug-f5bf7f.log');

function agentLog(payload: Record<string, unknown>) {
  try {
    mkdirSync(dirname(AGENT_DEBUG_LOG), { recursive: true });
    appendFileSync(
      AGENT_DEBUG_LOG,
      JSON.stringify({
        sessionId: 'f5bf7f',
        timestamp: Date.now(),
        ...payload,
      }) + '\n'
    );
  } catch {
    /* ignore */
  }
}

if (!MONGO_URI) {
  console.error('MONGO_URI is not set');
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set');
  process.exit(1);
}

const app = createApp();

mongoose
  .connect(MONGO_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
      // #region agent log
      agentLog({
        hypothesisId: 'H3',
        location: 'index.ts:listen',
        message: 'server_listening',
        data: { port: PORT, cwd: process.cwd() },
      });
      // #endregion
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    // #region agent log
    agentLog({
      hypothesisId: 'H3',
      location: 'index.ts:mongo_catch',
      message: 'mongo_connect_failed',
      data: { errName: err instanceof Error ? err.name : 'unknown' },
    });
    // #endregion
    process.exit(1);
  });
