const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'https://event-ticket-booking-system-jet.vercel.app',
];

export const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, '');

export const getAllowedOrigins = (envClientUrl = process.env.CLIENT_URL) => {
  const configured = (envClientUrl || '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item && item !== '*')
    .map(normalizeOrigin);

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]));
};

export const createCorsOptions = (envClientUrl = process.env.CLIENT_URL) => {
  const allowedOrigins = new Set(getAllowedOrigins(envClientUrl));

  return {
    origin(origin, callback) {
      // Allow non-browser requests that omit Origin (e.g. health probes, server-to-server).
      if (!origin) {
        return callback(null, true);
      }

      const normalized = normalizeOrigin(origin);
      if (allowedOrigins.has(normalized)) {
        return callback(null, normalized);
      }

      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  };
};

