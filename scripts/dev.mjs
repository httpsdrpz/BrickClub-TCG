import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { developmentConfig, windowsDefaultHost } from './dev-config.mjs';

const require = createRequire(import.meta.url);
const cwd = fileURLToPath(new URL('../', import.meta.url));
const children = new Set();
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());

async function main() {
  let preferredHost;
  if (process.platform === 'win32') {
    try { preferredHost = windowsDefaultHost(execFileSync('route.exe', ['print', '-4'], { encoding: 'utf8', windowsHide: true })); } catch { /* Wi-Fi selection remains available without the route utility. */ }
  }
  const config = developmentConfig(process.env, undefined, preferredHost);
  console.log(`API do aplicativo: ${config.apiUrl}`);
  console.log('Computador e celular precisam estar na mesma rede Wi-Fi.');
  if (process.argv.includes('--check')) return;
  // Reserve the port ourselves: never silently connect to an unrelated service.
  const { createApp } = await import('../backend/server.mjs');
  const api = createApp(process.env.DATABASE_PATH);
  await new Promise((resolve, reject) => {
    api.once('error', reject);
    api.listen(config.port, '0.0.0.0', resolve);
  }).catch(error => { api.close(); throw error; });
  console.log('API iniciada. Abra o QR code do Expo no celular e crie sua conta em Perfil.');
  const expo = spawn(process.execPath, [require.resolve('expo/bin/cli'), 'start', '--lan'], {
    cwd, stdio: 'inherit', env: {
      ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: config.host,
      EXPO_PUBLIC_DEV_API_BASE_URL: config.apiUrl,
    },
  });
  children.add(expo);
  const closeApi = () => api.close();
  process.once('SIGINT', closeApi);
  process.once('SIGTERM', closeApi);
  expo.once('error', error => { console.error(error.message); closeApi(); stop(1); });
  expo.once('exit', code => { children.delete(expo); closeApi(); stop(code || 0); });
}
main().catch(error => {
  console.error(error.code === 'EADDRINUSE' ? 'A porta da API já está ocupada. Encerre a instância anterior ou escolha outra PORT.' : error.message);
  stop(1);
});
