import { parseApiBaseUrl, readPublicConfig } from '../../src/data/network/public-config';
import { userMessage } from '../../src/shared/errors';

test('allows offline startup without a server URL', () => {
  expect(parseApiBaseUrl(' ')).toBeUndefined();
});

test('accepts an HTTPS endpoint', () => {
  expect(parseApiBaseUrl('https://api.example.com/v1')).toBe('https://api.example.com/v1');
});

test.each(['http://example.com', 'https://user:pass@example.com', 'https:///example.com', 'https://example.com/?token=x', 'https://example.com/#x'])(
  'rejects invalid endpoint %s',
  (url) => {
    expect(() => parseApiBaseUrl(url)).toThrow('A configuração do aplicativo é inválida.');
  },
);

test('does not expose an unexpected error message', () => {
  expect(userMessage(new Error('sensitive'))).toBe('Algo deu errado. Tente novamente.');
});

test('development HTTP is limited to local addresses', () => {
  const previous = process.env.EXPO_PUBLIC_DEV_API_BASE_URL;
  try {
    process.env.EXPO_PUBLIC_DEV_API_BASE_URL = 'http://10.0.2.2:3000';
    expect(readPublicConfig().apiBaseUrl).toBe('http://10.0.2.2:3000/');
    process.env.EXPO_PUBLIC_DEV_API_BASE_URL = 'http://example.com:3000';
    expect(() => readPublicConfig()).toThrow();
  } finally {
    if (previous === undefined) delete process.env.EXPO_PUBLIC_DEV_API_BASE_URL;
    else process.env.EXPO_PUBLIC_DEV_API_BASE_URL = previous;
  }
});

