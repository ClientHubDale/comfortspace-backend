import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env.js';
import connectDB from './config/db.js';
import requestLogger from './middleware/requestLogger.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.disable('x-powered-by');
// behind a reverse proxy / load balancer, trust its X-Forwarded-For so the
// login rate limit sees real client IPs (leave off when exposed directly)
if (env.TRUST_PROXY) app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => {
      // no Origin header = curl, server-to-server or same-origin: allow
      if (!origin || env.clientUrls.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  })
);
// indented JSON in development so responses are easy to read in a browser or Postman
if (!env.isProduction) app.set('json spaces', 2);

app.use(requestLogger);
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => res.json({ name: 'comfortspace-backend', docs: '/api/health' }));

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (e) {
    next(e);
  }
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
