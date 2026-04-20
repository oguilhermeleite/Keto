import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import apiRoutes from './routes/api.js';

const app = express();

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));

app.use(express.json());

// Rate limit: 60 requests por minuto por IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições. Aguarde um momento.' },
});

app.use('/api', limiter, apiRoutes);

// Root
app.get('/', (req, res) => {
  res.json({
    name: 'Portfolio Tracker API',
    version: '1.0.0',
    endpoints: {
      portfolio: 'GET /api/portfolio/:address?chains=ethereum,bitcoin,solana',
      aportes: 'GET /api/aportes/:address',
      health: 'GET /api/health',
    },
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Portfolio API rodando na porta ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health`);
});
