import express from 'express';
import cors from 'cors';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import pool, { testDbConnection } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import readingRoutes from './routes/readingRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import { SESSION_COOKIE_NAME } from './middleware/authMiddleware.js';

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing. Please set it in server/.env');
}

// Required in production when running behind a reverse proxy for secure cookies
if (isProduction) {
  app.set('trust proxy', 1);
}

// Create PostgreSQL session store constructor
const PgSession = connectPgSimple(session);

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true, // Allow session cookies from the React frontend
  })
);
app.use(express.json());

// Session configuration stored in PostgreSQL
app.use(
  session({
    name: SESSION_COOKIE_NAME,
    store: new PgSession({
      pool,
      tableName: 'session',
      createTableIfMissing: true, // Automatically creates the session table if needed
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true, // Prevents client-side JS from reading the cookie
      sameSite: 'lax', // Basic protection against CSRF attacks
      secure: isProduction, // Use HTTPS-only cookies in production
      maxAge: 60 * 60 * 1000, // 1 hour (in milliseconds)
    },
  })
);

// Authentication routes
app.use('/api/auth', authRoutes);

// Blood glucose reading routes (protected by requireAuth)
app.use('/api/readings', readingRoutes);

// Report routes (protected by requireAuth)
app.use('/api/reports', reportRoutes);

// Simple health-check route to confirm the server is running
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Sweety backend is running!',
  });
});

// Database health-check route (never exposes credentials)
app.get('/api/db-health', async (req, res) => {
  try {
    const info = await testDbConnection();
    res.json({
      status: 'ok',
      message: 'Connected to PostgreSQL!',
      database: info.current_database,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Could not connect to PostgreSQL. Check server/.env settings.',
    });
  }
});

// Start the server and check database connectivity
app.listen(PORT, async () => {
  console.log(`Server is running at http://localhost:${PORT}`);
  try {
    const info = await testDbConnection();
    console.log(`Connected to PostgreSQL database: ${info.current_database}`);
  } catch (error) {
    console.warn(`PostgreSQL not connected yet: ${error.message}`);
  }
});
