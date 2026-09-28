import morgan from 'morgan';
import env from '../config/env.js';

/*
 * One readable line per request, e.g.
 *   14:02:11  GET     /api/services                200   12.4 ms   5.1 kB
 *   14:02:15  POST    /api/auth/login              401    3.1 ms   → Incorrect email or password
 * Colours in development; plain text (with the full date) in production so log
 * collectors can parse it.
 */

const color = (code, text) => (env.isProduction ? text : `\x1b[${code}m${text}\x1b[0m`);

const METHOD_COLORS = { GET: 36, POST: 32, PUT: 33, PATCH: 35, DELETE: 31 };

const statusColor = (status) => (status >= 500 ? 31 : status >= 400 ? 33 : status >= 300 ? 36 : 32);

const formatSize = (bytes) => {
  const n = Number(bytes);
  if (!n) return '-';
  return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} kB`;
};

morgan.token('time', () => {
  const d = new Date();
  return env.isProduction ? d.toISOString() : d.toTimeString().slice(0, 8);
});

// errorHandler stores the message it sent, so failures explain themselves in the log
morgan.token('error', (req, res) => res.locals.errorMessage || '');

const format = (tokens, req, res) => {
  const status = Number(tokens.status(req, res)) || 0;
  const method = tokens.method(req, res);
  const ms = tokens['response-time'](req, res);
  const error = tokens.error(req, res);

  return [
    color(90, tokens.time(req, res)),
    color(METHOD_COLORS[method] || 37, method.padEnd(7)),
    tokens.url(req, res).padEnd(40),
    color(statusColor(status), String(status || '---')),
    color(90, `${ms ? `${Number(ms).toFixed(1)} ms` : '-'}`.padStart(9)),
    error ? color(statusColor(status), `→ ${error}`) : color(90, formatSize(tokens.res(req, res, 'content-length'))),
  ].join('  ');
};

/** Request logging; in production the health checks Docker makes every 30 s are left out. */
const requestLogger = morgan(format, {
  skip: (req) => env.isProduction && req.originalUrl === '/api/health',
});

export default requestLogger;
