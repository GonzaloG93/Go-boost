// backend/middleware/cors.js - VERSIÓN FINAL
const allowedOrigins = [
  // Desarrollo
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',  // Vite
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
   // ✅ AGREGAR TU IP LOCAL
  'http://192.168.0.6:3000',
  'http://192.168.0.6:5173',, // IP local (ejemplo)
  
  // Producción
  'https://gonboost.com',
  'https://www.gonboost.com',
  
  // Staging
  'https://staging.gonboost.com'
];

const corsOptions = {
  origin: function (origin, callback) {
    // Permitir requests sin origin (apps móviles, Postman, etc)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      console.warn(`⚠️ CORS bloqueado para origen: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin',
    'X-Request-ID',
    'X-Socket-ID',
    'X-Debug',
    'X-Order-Id', 
    'X-User-Id',
    'X-Token-Expired',
    'X-Token-Refresh-Suggested'
  ],
  exposedHeaders: [
    'Content-Length', 
    'X-Total-Count', 
    'X-Pagination',
    'X-Token-Expired',
    'X-Token-Refresh-Suggested'
  ],
  maxAge: 86400, // 24 horas
  optionsSuccessStatus: 200,
  preflightContinue: false
};

export default corsOptions;