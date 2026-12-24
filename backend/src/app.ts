import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger';
import config from './config';
import patientRoutes from './routes/patientRoutes';
import publicPatientRoutes from './routes/publicPatientRoutes';
import clinicRoutes from './routes/clinicRoutes';
import publicClinicRoutes from './routes/publicClinicRoutes';
import appointmentRoutes from './routes/appointmentRoutes';
import medicalAIRoutes from './routes/medicalAIRoutes';
import authRoutes from './routes/authRoutes';
import staffRoutes from './routes/staffRoutes';
import userRoutes from './routes/userRoutes';
import supportRoutes from './routes/supportRoutes';
import { errorHandler } from './middleware/errorHandler';
import publicAppointmentRoutes from './routes/publicAppointmentRoutes';
import { authenticate } from './middleware/auth';

const app = express();

// Do not advertise the framework in response headers
app.disable('x-powered-by');

// CORS: restrict to an explicit allowlist. Requests without an Origin header
// (server-to-server, curl, same-origin navigations) are allowed.
const DEFAULT_ALLOWED_ORIGINS = [
  'https://www.autobebesys.com',
  'https://autobebesys.com',
  'https://autobebesys.fly.dev',
  'https://joytriage.fly.dev',
];

const envAllowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([...DEFAULT_ALLOWED_ORIGINS, ...envAllowedOrigins]);

const isLocalhostOrigin = (origin: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }
    if (allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    if (config.nodeEnv !== 'production' && isLocalhostOrigin(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));

// Middleware to parse JSON bodies
app.use(express.json());

// Require the Cloudflare-injected origin secret when configured. The Fly
// hostname is publicly reachable and bypasses Cloudflare, so this ensures
// only requests that passed through the edge can reach the API. Health
// probes are exempt so Fly checks and monitors keep working.
const originSecret = process.env.ORIGIN_SECRET;
if (originSecret) {
  const expectedSecret = Buffer.from(originSecret);
  app.use((req, res, next) => {
    if (req.path === '/health' || req.path === '/api/health') {
      return next();
    }

    const providedSecret = req.header('x-origin-secret');
    if (typeof providedSecret !== 'string') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const providedBuffer = Buffer.from(providedSecret);
    const isValid =
      providedBuffer.length === expectedSecret.length &&
      crypto.timingSafeEqual(providedBuffer, expectedSecret);

    if (!isValid) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    return next();
  });
}

// Swagger documentation (development only)
if (config.nodeEnv !== 'production') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

// Log configuration for debugging (remove in production)
if (config.nodeEnv === 'development') {
  console.log('Configuration loaded:', {
    medicalAI: {
      apiKey: config.medicalAI.apiKey ? 'Set' : 'Not set',
      url: config.medicalAI.url,
      model: config.medicalAI.model
    }
  });
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// Public routes (no authentication required)
app.use('/api/public/patients', publicPatientRoutes);
app.use('/api/public/clinics', publicClinicRoutes);
app.use('/api/public/appointments', publicAppointmentRoutes);
app.use('/api/support', supportRoutes);

// Protected routes (require authentication)
app.use('/api/auth', authRoutes);
app.use('/api/clinics', clinicRoutes);

// Use the appointment routes
app.use('/api/appointments', authenticate, appointmentRoutes);

// Use the medical AI routes
app.use('/api/medicalai', medicalAIRoutes);

// Use the staff routes
app.use('/api/staff', authenticate, staffRoutes);

// Use the patient routes
app.use('/api/admin/patients', authenticate, patientRoutes);

// Error handling middleware
app.use(errorHandler);

export default app;