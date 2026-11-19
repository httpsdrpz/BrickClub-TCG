import { AppError } from '../../shared/errors';

export function parseApiBaseUrl(value: string | undefined): string | undefined {
  const input = value?.trim();
  if (!input) return undefined;

  try {
    const url = new URL(input);
    if (
      !/^https:\/\/[^/]/i.test(input) ||
      /[\s\\?#]/.test(input) ||
      url.protocol !== 'https:' ||
      !url.hostname ||
      url.username ||
      url.password
    ) {
      throw new AppError('INVALID_PUBLIC_CONFIG');
    }
    return url.href;
  } catch {
    throw new AppError('INVALID_PUBLIC_CONFIG');
  }
}

export function readPublicConfig() {
  const devUrl = process.env.EXPO_PUBLIC_DEV_API_BASE_URL;
  if (__DEV__ && devUrl) {
    const url = new URL(devUrl);
    const privateHost = /^(localhost|127\.0\.0\.1|10\.(?:\d{1,3}\.){2}\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/.test(url.hostname);
    if (url.protocol !== 'http:' || !privateHost || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new AppError('INVALID_PUBLIC_CONFIG');
    return { apiBaseUrl: url.href };
  }
  return { apiBaseUrl: parseApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL) };
}

