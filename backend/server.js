const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import Routers
const authRouter = require('./routes/auth');
const enquiriesRouter = require('./routes/enquiries');
const mediaRouter = require('./routes/media');
const playersRouter = require('./routes/players');
const coachesRouter = require('./routes/coaches');
const tournamentsRouter = require('./routes/tournaments');

// Import Middleware
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Middleware
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',');
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
      return cb(null, true);
    }
    cb(new Error('CORS blocked'));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '1mb' }));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/enquiries', enquiriesRouter);
app.use('/api/media', mediaRouter);
app.use('/api/players', playersRouter);
app.use('/api/coaches', coachesRouter);
app.use('/api/tournaments', tournamentsRouter);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'STARXI Backend', version: '2.0', timestamp: new Date().toISOString() });
});

// Error Handling
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`[STARXI] Server running on port ${PORT} ✓`);
});