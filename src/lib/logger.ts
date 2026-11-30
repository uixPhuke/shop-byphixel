import pino from 'pino';

const redact = ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.token', '*.address'];

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  redact: { paths: redact, censor: '[REDACTED]' },
  base: { service: 'byphixel-commerce' },
  ...(process.env.NODE_ENV !== 'production' ? { transport: { target: 'pino-pretty', options: { colorize: true } } } : {}),
});
