import { test } from 'node:test';
import assert from 'node:assert/strict';
import { developmentConfig, windowsDefaultHost } from './dev-config.mjs';

test('uses a private LAN address rather than the loopback address', () => {
  const config = developmentConfig({}, { loopback: [{ family: 'IPv4', internal: true, address: '127.0.0.1' }], wifi: [{ family: 'IPv4', internal: false, address: '192.168.1.42' }] });
  assert.equal(config.apiUrl, 'http://192.168.1.42:3000');
});
test('supports an explicit adapter and port', () => {
  assert.equal(developmentConfig({ BRICK_DEV_HOST: '10.0.0.15', PORT: '3100' }, {}).apiUrl, 'http://10.0.0.15:3100');
});
test('rejects missing LAN, public addresses and invalid ports', () => {
  assert.throws(() => developmentConfig({}, {}));
  assert.throws(() => developmentConfig({ BRICK_DEV_HOST: '8.8.8.8' }, {}));
  assert.throws(() => developmentConfig({ BRICK_DEV_HOST: '192.168.1.500' }, {}));
  assert.throws(() => developmentConfig({ BRICK_DEV_HOST: '192.168.1.42', PORT: 'oops' }, {}));
});

test('prefers the default network route over a virtual adapter', () => {
  const route = windowsDefaultHost('0.0.0.0 0.0.0.0 192.168.18.1 192.168.18.194 30\n0.0.0.0 0.0.0.0 10.0.0.1 10.0.0.2 80');
  const interfaces = { virtual: [{ family: 'IPv4', internal: false, address: '192.168.56.1' }], physical: [{ family: 'IPv4', internal: false, address: '192.168.18.194' }] };
  assert.equal(developmentConfig({}, interfaces, route).host, '192.168.18.194');
});
