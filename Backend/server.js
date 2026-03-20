const express  = require('express');
const Database = require('./config/db.js');
const cors     = require('cors');
require('dotenv').config();

const authRoutes         = require('./routes/auth');
const activityRoutes     = require('./routes/activities.js');
const analyticsRoutes    = require('./routes/analytics.js');
const goalRoutes         = require('./routes/goals.js');
const achievementRoutes  = require('./routes/achievement.js');
const articleRoutes      = require('./routes/articles.js');
const notificationRoutes = require('./routes/notifications.js');

const app = express();

// ── ALLOWED ORIGINS (strip trailing slashes to avoid CORS mismatch) ──
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  process.env.FRONTEND_DEV_URL,
  process.env.FRONTEND_MAIN_URL,
].filter(Boolean).map(url => url.trim().replace(/\/$/, ''));

const corsOptions = {
  origin: (origin, callback) => {
    // Allow server-to-server requests (no origin) and whitelisted origins
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    console.warn(`CORS blocked request from: ${origin}`);
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Apply CORS globally (handles preflight OPTIONS automatically)
app.use(cors(corsOptions));
app.options('*path', cors(corsOptions));

app.use(express.json());

// ── ROUTES ──
app.use('/api/auth',          authRoutes);
app.use('/api/activities',    activityRoutes);
app.use('/api/analytics',     analyticsRoutes);
app.use('/api/goals',         goalRoutes);
app.use('/api/achievements',  achievementRoutes);
app.use('/api/articles',      articleRoutes);
app.use('/api/notifications', notificationRoutes);

// ── HEALTH CHECK ──
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ── 404 HANDLER ──
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ── GLOBAL ERROR HANDLER ──
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  if (err.message.startsWith('CORS blocked')) {
    return res.status(403).json({ message: err.message });
  }
  res.status(500).json({ message: err.message || 'Internal server error' });
});

// ── CONNECT DB THEN START SERVER ──
Database().then(() => {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log('Allowed CORS origins:', allowedOrigins);

    // ── KEEP-ALIVE PING (prevents Render free tier from spinning down) ──
    // Only runs if RENDER_EXTERNAL_URL is set (Render injects this automatically)
    const selfUrl = process.env.RENDER_EXTERNAL_URL;
    if (selfUrl) {
      const pingUrl = `${selfUrl}/api/health`;
      setInterval(async () => {
        try {
          const res = await fetch(pingUrl);
          console.log(`[keep-alive] ping → ${res.status}`);
        } catch (e) {
          console.warn('[keep-alive] ping failed:', e.message);
        }
      }, 14 * 60 * 1000); // every 14 minutes
      console.log(`[keep-alive] pinging ${pingUrl} every 14 min`);
    }
  });
}).catch(err => {
  console.error('Failed to connect to MongoDB:', err.message);
  process.exit(1);
});