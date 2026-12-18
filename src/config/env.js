// One place that reads environment variables, so the rest of the code
// never touches process.env directly.
const toList = (value) =>
  (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrls: toList(process.env.CLIENT_URL || 'http://localhost:5173'),
};

export const isProduction = env.nodeEnv === 'production';