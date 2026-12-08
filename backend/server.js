
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pathToFileURL } from 'node:url';

import connectDB from './config/db.js';
import errors from './middleware/errors.js';
import apiRoutes from './routes/apiRoutes.js';

const app = express();

app.use(helmet());

app.use(cors({
  origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map(x => x.trim()),
  credentials: false
}));

app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API routes
app.use('/api', apiRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Global error handler
app.use(errors);

const port = process.env.PORT || 5000;

// Check whether this file is being run directly
const isMainModule =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  connectDB()
    .then(() => {
      app.listen(port, () => {
        console.log(`API listening on ${port}`);
      });
    })
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

export default app;
