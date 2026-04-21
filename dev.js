// 启动脚本 - 清除 ELECTRON_RUN_AS_NODE 后启动 electron-vite
delete process.env.ELECTRON_RUN_AS_NODE;
require('child_process').execSync('npx electron-vite dev', {
  stdio: 'inherit',
  cwd: __dirname,
  env: { ...process.env, ELECTRON_RUN_AS_NODE: '' }
});
