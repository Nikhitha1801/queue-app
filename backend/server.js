require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

require('./db/init'); // ensures tables exist

const authRoutes = require('./routes/auth');
const queueRoutes = require('./routes/queues');
const tokenRoutes = require('./routes/tokens');
const analyticsRoutes = require('./routes/analytics');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/queues', queueRoutes);
app.use('/api', tokenRoutes); // exposes /api/queues/:queueId/tokens and /api/tokens/:id/*
app.use('/api/analytics', analyticsRoutes);

// Serve the built React app in production so the whole app runs with one command.
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => {
  console.log(`Queue app backend running on http://localhost:${PORT}`);
});
