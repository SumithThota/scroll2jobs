require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const jobsRoutes = require('./routes/jobs');
const telegramRoutes = require('./routes/telegram');

const app = express();
const PORT = process.env.PORT || 5000;

// Security
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);

// Routes
app.get('/health', (req, res) => res.json({ status: 'ok', app: 'Scroll2Jobs API' }));
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/telegram', telegramRoutes);

// 404
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`✅ Scroll2Jobs API running at http://localhost:${PORT}`);
  console.log(`   Health check:  http://localhost:${PORT}/health`);
  console.log(`   Jobs API:      http://localhost:${PORT}/api/jobs`);
  console.log(`   Telegram Bot:  http://localhost:${PORT}/api/telegram`);
});
