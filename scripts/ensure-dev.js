#!/usr/bin/env node
const net = require('net');
const { execSync } = require('child_process');
const { appendFileSync, mkdirSync } = require('fs');
const { dirname, join } = require('path');

const ROOT = join(__dirname, '..');
const DEBUG_LOG = join(ROOT, '.cursor', 'debug-f5bf7f.log');
const MONGO_CONTAINER = 'smart-leads-mongo';

function agentLog(payload) {
  try {
    mkdirSync(dirname(DEBUG_LOG), { recursive: true });
    appendFileSync(
      DEBUG_LOG,
      JSON.stringify({ sessionId: 'f5bf7f', timestamp: Date.now(), ...payload }) + '\n'
    );
  } catch {
    /* ignore */
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host }, () => {
      socket.end();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
    socket.setTimeout(2000, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function waitForPort(port, attempts = 90) {
  for (let i = 0; i < attempts; i++) {
    if (await isPortOpen(port)) return true;
    await sleep(1000);
  }
  return false;
}

function run(cmd, opts = {}) {
  execSync(cmd, { cwd: ROOT, stdio: 'inherit', ...opts });
}

function containerRunning(name) {
  try {
    const out = execSync(
      `docker ps --filter name=^/${name}$ --filter status=running --format "{{.Names}}"`,
      { encoding: 'utf8' }
    ).trim();
    return out === name;
  } catch {
    return false;
  }
}

function containerExists(name) {
  try {
    const out = execSync(
      `docker ps -a --filter name=^/${name}$ --format "{{.Names}}"`,
      { encoding: 'utf8' }
    ).trim();
    return out === name;
  } catch {
    return false;
  }
}

function startMongoWithDocker() {
  if (containerRunning(MONGO_CONTAINER)) {
    agentLog({
      hypothesisId: 'H3',
      location: 'ensure-dev.js:docker',
      message: 'mongo_container_already_running',
      data: {},
    });
    return true;
  }

  if (containerExists(MONGO_CONTAINER)) {
    try {
      run(`docker start ${MONGO_CONTAINER}`);
      agentLog({
        hypothesisId: 'H3',
        location: 'ensure-dev.js:docker',
        message: 'mongo_container_started',
        data: { method: 'docker start' },
      });
      return true;
    } catch {
      /* fall through */
    }
  }

  const strategies = [
    {
      name: 'docker compose',
      fn: () => run('docker compose up mongo -d'),
    },
    {
      name: 'docker-compose',
      fn: () => run('docker-compose up -d mongo'),
    },
    {
      name: 'docker run',
      fn: () =>
        run(
          `docker run -d --name ${MONGO_CONTAINER} -p 27017:27017 -v smart_leads_mongo_data:/data/db mongo:7`
        ),
    },
  ];

  for (const strategy of strategies) {
    try {
      strategy.fn();
      agentLog({
        hypothesisId: 'H3',
        location: 'ensure-dev.js:docker',
        message: 'mongo_start_attempt_ok',
        data: { method: strategy.name },
      });
      return true;
    } catch {
      agentLog({
        hypothesisId: 'H3',
        location: 'ensure-dev.js:docker',
        message: 'mongo_start_attempt_failed',
        data: { method: strategy.name },
      });
    }
  }

  return false;
}

function printManualMongoHelp() {
  console.error('\nMongoDB is required on localhost:27017 but could not be started automatically.');
  console.error('\nPick ONE option:\n');
  console.error('  1) Docker (pulls mongo:7 on first run):');
  console.error('     docker run -d --name smart-leads-mongo -p 27017:27017 -v smart_leads_mongo_data:/data/db mongo:7\n');
  console.error('  2) Install Docker Compose plugin, then:');
  console.error('     docker compose up mongo -d\n');
  console.error('  3) System MongoDB service (Arch example):');
  console.error('     sudo pacman -S mongodb-bin');
  console.error('     sudo systemctl enable --now mongod\n');
  console.error('Then run: npm run dev\n');
}

async function main() {
  let mongoUp = await isPortOpen(27017);
  agentLog({
    hypothesisId: 'H3',
    location: 'ensure-dev.js:precheck',
    message: 'mongo_precheck',
    data: { mongoUp },
  });

  if (!mongoUp) {
    console.log('MongoDB not detected on localhost:27017 — attempting to start...');
    const started = startMongoWithDocker();
    if (!started) {
      agentLog({
        hypothesisId: 'H3',
        location: 'ensure-dev.js:docker',
        message: 'docker_all_strategies_failed',
        data: {},
      });
      printManualMongoHelp();
      process.exit(1);
    }
    mongoUp = await waitForPort(27017);
  }

  agentLog({
    hypothesisId: 'H3',
    location: 'ensure-dev.js:ready',
    message: 'mongo_ready',
    data: { mongoUp },
  });

  if (!mongoUp) {
    printManualMongoHelp();
    process.exit(1);
  }

  console.log('MongoDB is ready on localhost:27017.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
