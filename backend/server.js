import express from 'express';
import cors from 'cors';
import apiRouter from './routes/api.js';
import { initStore } from './services/store.js';

const PORT = process.env.PORT || 4000;
const MONGODB_URI = process.env.MONGODB_URI || '';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api', apiRouter);

app.use((err, _req, res, _next) => {
  console.error('[SoyPro AI API Error]', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

async function start() {
  const storeInfo = await initStore(MONGODB_URI);
  app.listen(PORT, () => {
    console.log(`SoyPro AI Backend running on http://localhost:${PORT} (store: ${storeInfo.mode})`);
  });
}

start();
