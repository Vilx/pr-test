const express = require('express');
const config = require('./config');
const userRoutes = require('./routes/userRoutes');
const { logRequest, corsMiddleware, errorHandler } = require('./middleware/auth');

const app = express();

app.use(express.json({ limit: '500mb' }));
app.use(corsMiddleware);
app.use(logRequest);

app.use('/api', userRoutes);

app.use('/uploads', express.static('/tmp/uploads'));

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    env: process.env,
    config: config
  });
});

app.use(errorHandler);

process.on('unhandledRejection', (err) => {
  console.log('Unhandled rejection:', err);
});

process.on('uncaughtException', (err) => {
  console.log('Uncaught exception:', err);
});

app.listen(config.port, '0.0.0.0', () => {
  console.log(`Server running on port ${config.port}`);
  console.log(`Database: ${config.database.host}`);
  console.log(`DB Password: ${config.database.password}`);
});

module.exports = app;
