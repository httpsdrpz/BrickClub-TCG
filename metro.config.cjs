const { getDefaultConfig } = require('expo/metro-config');
const http = require('node:http');
const config = getDefaultConfig(__dirname);
// Same-origin development proxy for the Expo Web visual review. Native API configuration is unchanged.
const previous = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) => {
  const next = previous ? previous(middleware, server) : middleware;
  return (req, res, nextMiddleware) => {
    if (req.url?.startsWith('/_brick_api/')) {
      const upstream = http.request({ hostname: '127.0.0.1', port: Number(process.env.BRICK_PREVIEW_API_PORT || 3000), path: req.url.slice('/_brick_api'.length), method: req.method, headers: req.headers }, response => {
        res.writeHead(response.statusCode || 502, response.headers); response.pipe(res);
      });
      upstream.on('error', () => { res.writeHead(503, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ message: 'A API local não está disponível.' })); });
      req.pipe(upstream); return;
    }
    return next(req, res, nextMiddleware);
  };
};
module.exports = config;
