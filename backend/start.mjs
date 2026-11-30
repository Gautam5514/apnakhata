#!/usr/bin/env node
/**
 * Sets up and runs the whole project with one command.
 *
 *   npm run all           backend + app, reachable from a phone on your Wi-Fi
 *   npm run all:local     this computer only
 *   npm run all:test      run every test and exit
 */
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backend = dirname(fileURLToPath(import.meta.url));
const app = join(backend, '..', 'frontend');
const API_PORT = 4000;
const flags = new Set(process.argv.slice(2));

const fail = (message) => {
  console.error(`\n✖ ${message}`);
  process.exit(1);
};
const step = (message) => console.log(`\n▶ ${message}`);

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) fail(`"${command} ${args.join(' ')}" failed`);
}

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 24 || (major === 24 && minor < 3)) fail(`Node 24.3 or newer is needed (found ${process.versions.node}).`);

for (const [name, directory] of [['backend', backend], ['app', app]]) {
  if (existsSync(join(directory, 'node_modules'))) continue;
  step(`Installing ${name} packages (first run only)`);
  run('npm', ['install'], directory);
}

if (flags.has('--test')) {
  step('Backend tests');
  run('npm', ['test'], backend);
  step('App tests');
  run('npm', ['test'], app);
  step('App lint');
  run('npm', ['run', 'lint'], app);
  console.log('\n✔ All checks passed');
  process.exit(0);
}

const settings = join(backend, '.env');
if (!existsSync(settings)) {
  step('Creating backend/.env');
  copyFileSync(join(backend, '.env.example'), settings);
  writeFileSync(settings, readFileSync(settings, 'utf8').replace(/^AUTO_REMINDERS=.*/m, 'AUTO_REMINDERS=true'));
}

/** The address other devices on the same network can reach. */
function lanAddress() {
  const all = Object.entries(networkInterfaces())
    .flatMap(([name, list]) => (list || []).map((item) => ({ ...item, name })))
    .filter((i) => i.family === 'IPv4' && !i.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address));
  return (all.find((i) => i.name === 'en0') || all[0])?.address;
}

const portFree = (port) =>
  new Promise((resolve) => {
    const probe = createServer()
      .once('error', () => resolve(false))
      .once('listening', () => probe.close(() => resolve(true)))
      .listen(port, '0.0.0.0');
  });

if (!(await portFree(API_PORT))) fail(`Port ${API_PORT} is already in use. Stop the other server first (lsof -i :${API_PORT}).`);

// Another project may already be using Expo's usual port, so take the next free one.
let APP_PORT = 8081;
while (APP_PORT <= 8099 && !(await portFree(APP_PORT))) APP_PORT += 1;
if (APP_PORT > 8099) fail('No free port between 8081 and 8099 for the app.');
if (APP_PORT !== 8081) console.warn(`\n! Port 8081 is busy (another project?), so the app uses ${APP_PORT}.`);

const ip = flags.has('--local') ? null : lanAddress();
if (!ip && !flags.has('--local')) console.warn('\n! No Wi-Fi address found, so only this computer can connect.');
const apiUrl = `http://${ip || 'localhost'}:${API_PORT}`;

step(`Starting backend on ${apiUrl}`);
// Variables given here take precedence over backend/.env, so a changed Wi-Fi address just works.
const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--env-file-if-exists=.env', 'src/server.js'], {
  cwd: backend,
  stdio: 'inherit',
  env: {
    ...process.env,
    HOST: ip ? '0.0.0.0' : '127.0.0.1',
    PORT: String(API_PORT),
    PUBLIC_URL: apiUrl,
    CORS_ORIGINS: `http://localhost:${APP_PORT}`,
    // Never hand login codes to the network.
    ...(ip && { DEV_OTP_IN_RESPONSE: 'false' }),
  },
});

let expo;
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  expo?.kill('SIGINT');
  if (server.exitCode === null) {
    server.once('exit', () => process.exit(code));
    server.kill('SIGTERM');
    setTimeout(() => process.exit(code), 8000).unref();
  } else process.exit(code);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
server.on('exit', (code) => {
  if (!stopping) {
    console.error('\n✖ The backend stopped. See the message above.');
    stop(code || 1);
  }
});

for (let attempt = 0; ; attempt += 1) {
  const healthy = await fetch(`http://127.0.0.1:${API_PORT}/health`).then((r) => r.ok, () => false);
  if (healthy) break;
  if (attempt > 100) {
    console.error('\n✖ The backend did not start.');
    stop(1);
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
}

step('Starting the app');
console.log(`  Phone: open the Saakh development build and scan the QR code (Google login and push need it).
         No build yet? Start with --go to use Expo Go instead; those two features stay off there.
  Address if you need to type it: exp://${ip || 'localhost'}:${APP_PORT}
  Browser: http://localhost:${APP_PORT}
  Cloud sync server address in the app: ${apiUrl}
  Login codes appear in this window. Press Ctrl+C to stop both.\n`);

// The app has a development build; --go opens it in Expo Go instead.
expo = spawn('npx', ['expo', 'start', flags.has('--go') ? '--go' : '--dev-client', ip ? '--lan' : '--localhost', '--port', String(APP_PORT)], {
  cwd: app,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, EXPO_PUBLIC_API_URL: apiUrl },
});
expo.on('exit', (code) => stop(code || 0));
