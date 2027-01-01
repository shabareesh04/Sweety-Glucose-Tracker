import express from 'express';
import cors from 'cors';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pool, { testDbConnection } from '../../server/src/config/db.js';
import authRoutes from '../../server/src/routes/authRoutes.js';
import readingRoutes from '../../server/src/routes/readingRoutes.js';
import reportRoutes from '../../server/src/routes/reportRoutes.js';
import { SESSION_COOKIE_NAME } from '../../server/src/middleware/authMiddleware.js';

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET environment variable is required.');
}

// Trust Netlify's HTTPS proxy so secure session cookies work correctly
app.set('trust proxy', 1);

const PgSession = connectPgSimple(session);

app.use(
  cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true,
  })
);
app.use(express.json());

app.use(
  session({
    name: SESSION_COOKIE_NAME,
    store: new PgSession({
      pool,
      tableName: 'session',
      createTableIfMissing: false, // Schema is created via netlify/database/migrations
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      maxAge: 60 * 60 * 1000, // 1 hour
    },
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/reports', reportRoutes);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Sweety backend is running on Netlify Server!',
  });
});

app.get('/api/db-health', async (req, res) => {
  try {
    const info = await testDbConnection();
    res.json({
      status: 'ok',
      message: 'Connected to PostgreSQL!',
      database: info.current_database,
    });
  } catch {
    res.status(500).json({
      status: 'error',
      message: 'Could not connect to PostgreSQL.',
    });
  }
});

export const config = {
  path: '/api/*',
};

export default app;
