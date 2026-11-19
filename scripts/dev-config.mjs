import { networkInterfaces } from 'node:os';

export function developmentConfig(env = process.env, interfaces = networkInterfaces(), preferredHost) {
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT precisa ser uma porta entre 1 e 65535.');
  const privateAddress = address => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address);
  const addresses = Object.values(interfaces).flat().filter(item => item && item.family === 'IPv4' && !item.internal && privateAddress(item.address));
  const wifi = Object.entries(interfaces).filter(([name]) => /wi-?fi|wlan|wireless/i.test(name)).flatMap(([, items]) => items || []).find(item => addresses.includes(item));
  const host = env.BRICK_DEV_HOST || addresses.find(item => item.address === preferredHost)?.address || wifi?.address || addresses[0]?.address;
  if (!host || !privateAddress(host) || !/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.split('.').some(part => Number(part) > 255)) {
    throw new Error('Rede local não encontrada. Conecte o computador ao Wi-Fi e, se necessário, defina BRICK_DEV_HOST com o IP privado do computador.');
  }
  return { port, host, apiUrl: `http://${host}:${port}` };
}

export function windowsDefaultHost(output) {
  return output.split(/\r?\n/).map(line => line.trim().split(/\s+/)).filter(parts => parts[0] === '0.0.0.0' && parts[1] === '0.0.0.0').sort((a, b) => Number(a[4]) - Number(b[4]))[0]?.[3];
}
