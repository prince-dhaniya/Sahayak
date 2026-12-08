import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from '../routes/index.js';
import { notFound } from '../middleware/notFound.middleware.js';
import { errorHandler } from '../middleware/error.middleware.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: true, credentials: true }));

// 2. Parse JSON & URL-encoded data
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 3. Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} [${res.statusCode}] - ${Date.now() - start}ms`);
  });
  next();
});

// 5. API Routes
app.use('/api', routes);
app.use('/api/v1', routes);

// 6. 404 & Error handlers (from middleware/)
app.use(notFound);
app.use(errorHandler);

export default app;
