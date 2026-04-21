const { spawn, execSync } = require('child_process');
const path = require('path');
const http = require('http');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const electronExe = path.join(root, 'node_modules', 'electron', 'dist', 'electron.exe');

function cleanEnv() {
  const env = Object.assign({}, process.env);
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

// Step 1: Build main + preload
console.log('[1/3] Building main & preload...');
try {
  execSync('npx electron-vite build', { cwd: root, stdio: 'inherit', env: cleanEnv() });
} catch (e) {
  console.error('Build failed:', e.message);
  process.exit(1);
}

if (!fs.existsSync(path.join(root, 'out', 'main', 'index.js'))) {
  console.error('Build output not found');
  process.exit(1);
}

// Step 2: Start vite dev server
console.log('[2/3] Starting renderer dev server...');
const vite = spawn('node', [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  '--config', path.join(root, 'vite.renderer.config.ts'),
  '--port', '5173'
], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: cleanEnv(),
  shell: false
});

vite.stdout.on('data', (d) => process.stdout.write(d));
vite.stderr.on('data', (d) => process.stderr.write(d));

vite.on('error', (err) => {
  console.error('Vite failed:', err.message);
  process.exit(1);
});

vite.on('close', (code) => {
  if (!electronStarted) {
    console.error('Vite exited unexpectedly, code:', code);
    process.exit(1);
  }
});

let electronStarted = false;

// Wait for vite to actually respond to HTTP requests
function waitForVite(cb) {
  const start = Date.now();
  const check = () => {
    if (Date.now() - start > 30000) {
      console.error('Timeout: Vite dev server did not start in 30s');
      vite.kill();
      process.exit(1);
    }
    const req = http.get('http://localhost:5173/', (res) => {
      res.resume();
      if (res.statusCode === 200) {
        cb();
      } else {
        setTimeout(check, 500);
      }
    });
    req.on('error', () => {
      setTimeout(check, 500);
    });
    req.setTimeout(2000, () => {
      req.destroy();
      setTimeout(check, 500);
    });
  };
  // Give vite a moment to start before first check
  setTimeout(check, 1000);
}

waitForVite(() => {
  electronStarted = true;
  console.log('[3/3] Starting Electron...');
  const electronEnv = cleanEnv();
  electronEnv.ELECTRON_RENDERER_URL = 'http://localhost:5173';

  const electron = spawn(electronExe, ['.'], {
    cwd: root,
    stdio: 'inherit',
    env: electronEnv
  });

  electron.on('error', (err) => {
    console.error('Electron failed:', err.message);
    vite.kill();
    process.exit(1);
  });

  electron.on('close', (code) => {
    console.log('Electron exited, code:', code);
    vite.kill();
    process.exit(code || 0);
  });
});

process.on('SIGINT', () => {
  vite.kill();
  process.exit();
});
