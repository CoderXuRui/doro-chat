import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
const PORT = process.env.PORT || 3001;

// SiliconFlow API proxy
app.use('/api/chat/completions', createProxyMiddleware({
  target: 'https://api.siliconflow.cn/v1',
  changeOrigin: true,
  pathRewrite: { '^/api': '' },
  on: {
    proxyReq: (proxyReq) => {
      const apiKey = process.env.VITE_SILICONFLOW_API_KEY || '';
      proxyReq.setHeader('Authorization', `Bearer ${apiKey}`);
    }
  }
}));

// Weather API proxy
app.use('/api/weather', createProxyMiddleware({
  target: 'https://api.openweathermap.org/data/2.5',
  changeOrigin: true,
  pathRewrite: { '^/api': '' }
}));

// Serve static files from dist
app.use(express.static('dist'));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
