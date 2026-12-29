import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './src/db/database.js';
import { seedDatabase } from './src/db/seed.js';
import { handleApiRoute } from './src/routes/api.js';
import { EventHub } from './src/services/events.js';
import { serveStatic } from './src/utils/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');

/**
 * Creates the FarmDirect HTTP server wired to the provided SQLite database.
 */
export function createApp({ dbPath } = {}) {
  const db = initDatabase(dbPath || process.env.DB_PATH);
  seedDatabase(db);
  const eventHub = new EventHub();

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const handled = await handleApiRoute(db, eventHub, req, res, reqUrl);
    if (!handled) {
      serveStatic(PUBLIC_DIR, reqUrl.pathname, res);
    }
  });

  return { server, db, eventHub };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const { server } = createApp();
  server.listen(port, host, () => {
    console.log(`FarmDirect running at http://127.0.0.1:${port}`);
    const nets = os.networkInterfaces();
    for (const entries of Object.values(nets)) {
      for (const info of entries || []) {
        if (info.family === 'IPv4' && !info.internal) {
          console.log(`Mobile / LAN URL: http://${info.address}:${port}`);
        }
      }
    }
  });
}
