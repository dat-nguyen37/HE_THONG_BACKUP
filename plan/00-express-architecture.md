# Kiến trúc Backend Express.js - WebBackupManager

## 1. Cấu trúc thư mục tổng thể

```
server/
├── src/
│   ├── app.js                      # Express app setup
│   ├── server.js                   # Server entry point
│   │
│   ├── config/
│   │   ├── database.js             # PostgreSQL connection pool
│   │   ├── redis.js                # Redis client
│   │   ├── s3.js                   # AWS S3 client
│   │   ├── agenda.js               # Job scheduler
│   │   └── env.js                  # Environment variables validation
│   │
│   ├── routes/
│   │   ├── index.js                # Route aggregator
│   │   ├── auth.routes.js          # /api/auth (login, logout, refresh)
│   │   ├── user.routes.js          # /api/users (CRUD)
│   │   ├── connection.routes.js    # /api/connections
│   │   ├── backup.routes.js        # /api/backups
│   │   ├── schedule.routes.js      # /api/schedules
│   │   ├── file.routes.js          # /api/files
│   │   ├── restore.routes.js       # /api/restores
│   │   └── dashboard.routes.js     # /api/dashboard
│   │
│   ├── controllers/
│   │   ├── auth.controller.js      # Login, logout, refresh, forgot-password
│   │   ├── user.controller.js      # User CRUD
│   │   ├── connection.controller.js
│   │   ├── backup.controller.js
│   │   ├── schedule.controller.js
│   │   ├── file.controller.js
│   │   ├── restore.controller.js
│   │   └── dashboard.controller.js
│   │
│   ├── services/
│   │   ├── auth.service.js         # Authentication logic
│   │   ├── user.service.js         # User management
│   │   ├── token.service.js        # JWT generate/verify
│   │   ├── password.service.js     # Bcrypt hash/verify
│   │   ├── connection.service.js
│   │   ├── encryption.service.js
│   │   ├── database-tester.service.js
│   │   ├── backup.service.js
│   │   ├── dump.service.js
│   │   ├── compress.service.js
│   │   ├── s3-upload.service.js
│   │   ├── s3.service.js
│   │   ├── schedule.service.js
│   │   ├── cron.service.js
│   │   ├── retention.service.js
│   │   ├── restore.service.js
│   │   ├── safety-snapshot.service.js
│   │   ├── restore-executor.service.js
│   │   ├── notification.service.js
│   │   ├── dashboard.service.js
│   │   └── stats.service.js
│   │
│   ├── repositories/
│   │   ├── user.repository.js      # User queries
│   │   ├── token.repository.js     # Refresh token queries
│   │   ├── connection.repository.js
│   │   ├── backup.repository.js
│   │   ├── schedule.repository.js
│   │   ├── file-metadata.repository.js
│   │   ├── restore.repository.js
│   │   └── dashboard.repository.js
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.js       # JWT authentication
│   │   ├── role.middleware.js       # Role authorization (admin/viewer)
│   │   ├── validate.middleware.js   # Request validation (Joi/Zod)
│   │   ├── error.middleware.js      # Global error handler
│   │   ├── async.middleware.js      # Async wrapper
│   │   └── rate-limit.middleware.js # Rate limiting
│   │
│   ├── validators/
│   │   ├── auth.validator.js       # Login, register, reset password
│   │   ├── user.validator.js       # User CRUD
│   │   ├── connection.validator.js
│   │   ├── backup.validator.js
│   │   ├── schedule.validator.js
│   │   ├── restore.validator.js
│   │   └── common.validator.js
│   │
│   ├── jobs/
│   │   ├── backup.job.js           # Scheduled backup job
│   │   ├── retention.job.js        # Retention policy job
│   │   └── notification.job.js     # Email notification job
│   │
│   ├── templates/
│   │   └── emails/
│   │       ├── reset-password.html # Email template reset password
│   │       └── welcome.html        # Email template welcome
│   │
│   ├── events/
│   │   ├── backup.events.js        # Backup event emitters
│   │   ├── restore.events.js       # Restore event emitters
│   │   └── index.js                # Event bus setup
│   │
│   ├── utils/
│   │   ├── crypto.utils.js         # Encryption helpers
│   │   ├── file.utils.js           # File operations
│   │   ├── dump-command.utils.js   # Generate dump commands
│   │   ├── logger.js               # Winston logger
│   │   └── response.js             # Standardized response
│   │
│   └── types/
│       └── index.js                # JSDoc type definitions
│
├── tests/
│   ├── unit/
│   │   ├── services/
│   │   └── utils/
│   ├── integration/
│   │   └── routes/
│   └── e2e/
│
├── database/
│   ├── migrations/
│   └── seeds/
│
├── .env.example
├── .eslintrc.js
├── jest.config.js
├── package.json
└── README.md
```

---

## 2. Tech Stack

| Component | Technology | Version |
|-----------|------------|---------|
| Runtime | Node.js | 18+ |
| Framework | Express.js | 4.x |
| Database | PostgreSQL | 15+ |
| ORM/Query | Knex.js | 3.x |
| Cache | Redis | 7.x |
| Job Queue | Agenda.js | 7.x |
| Validation | Joi | 17.x |
| Logging | Winston | 3.x |
| Testing | Jest + Supertest | 29.x |
| Auth | JWT (jsonwebtoken) | 9.x |
| Encryption | Node.js crypto | Built-in |
| AWS SDK | @aws-sdk/client-s3 | 3.x |

---

## 3. Express App Setup

### 3.1 app.js

```javascript
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const { errorHandler } = require('./middlewares/error.middleware');
const routes = require('./routes');

const app = express();

// Security
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const rateLimit = require('express-rate-limit');
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Compression
app.use(compression());

// Logging
app.use(morgan('combined'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api', routes);

// Error handling
app.use(errorHandler);

module.exports = app;
```

### 3.2 server.js

```javascript
const app = require('./app');
const { connectDB } = require('./config/database');
const { connectRedis } = require('./config/redis');
const { setupAgenda } = require('./config/agenda');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Connect to PostgreSQL
    await connectDB();
    logger.info('PostgreSQL connected');

    // Connect to Redis
    await connectRedis();
    logger.info('Redis connected');

    // Setup job scheduler
    await setupAgenda();
    logger.info('Agenda scheduler started');

    // Start server
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
```

---

## 4. Database Setup (Knex.js)

### 4.1 knexfile.js

```javascript
module.exports = {
  development: {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'webbackupmanager'
    },
    pool: { min: 2, max: 10 },
    migrations: {
      directory: './database/migrations',
      tableName: 'knex_migrations'
    },
    seeds: {
      directory: './database/seeds'
    }
  },
  production: {
    client: 'pg',
    connection: {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    },
    pool: { min: 2, max: 20 },
    migrations: {
      directory: './database/migrations',
      tableName: 'knex_migrations'
    }
  }
};
```

### 4.2 config/database.js

```javascript
const knex = require('knex');
const knexfile = require('../knexfile');

const env = process.env.NODE_ENV || 'development';
const db = knex(knexfile[env]);

async function connectDB() {
  await db.raw('SELECT 1');
  return db;
}

module.exports = { db, connectDB };
```

---

## 5. Middleware Patterns

### 5.1 Async Wrapper (try-catch)

```javascript
// middlewares/async.middleware.js
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { asyncHandler };
```

### 5.2 Auth Middleware (JWT Verification)

```javascript
// middlewares/auth.middleware.js
const jwt = require('jsonwebtoken');
const { AppError } = require('./error.middleware');
const { db } = require('../config/database');

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided', 401);
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if user still exists
    const user = await db('users')
      .where({ id: decoded.userId })
      .first();

    if (!user) {
      throw new AppError('User no longer exists', 401);
    }

    // Check if user is active
    if (user.status !== 'active') {
      throw new AppError('User account is locked', 403);
    }

    // Attach user to request
    req.user = {
      userId: user.id,
      username: user.username,
      role: user.role
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401));
    }
    next(error);
  }
};

module.exports = { authMiddleware };
```

### 5.3 Role Middleware (Authorization)

```javascript
// middlewares/role.middleware.js
const { AppError } = require('./error.middleware');

const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authenticated', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('Not authorized', 403));
    }

    next();
  };
};

// Convenience middleware
const adminOnly = roleMiddleware('admin');
const viewerOrAdmin = roleMiddleware('admin', 'viewer');

module.exports = { roleMiddleware, adminOnly, viewerOrAdmin };
```

### 5.4 Validation Middleware

```javascript
// middlewares/validate.middleware.js
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      return res.status(400).json({ errors });
    }

    req[property] = value;
    next();
  };
};

module.exports = { validate };
```

### 5.3 Error Handler

```javascript
// middlewares/error.middleware.js
const logger = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  logger.error(err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    error = new AppError('Resource not found', 404);
  }

  // Mongoose duplicate key
  if (err.code === '23505') {
    error = new AppError('Duplicate field value entered', 409);
  }

  // Validation error
  if (err.name === 'ValidationError') {
    error = new AppError('Validation Error', 400);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error'
  });
};

module.exports = { AppError, errorHandler };
```

### 5.4 Standardized Response

```javascript
// utils/response.js
const successResponse = (res, data, statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    data
  });
};

const errorResponse = (res, message, statusCode = 500) => {
  res.status(statusCode).json({
    success: false,
    error: message
  });
};

module.exports = { successResponse, errorResponse };
```

---

## 6. Route Pattern Example

### 6.1 Auth Routes (Public)

```javascript
// routes/auth.routes.js
const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middlewares/async.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { authMiddleware } = require('../middlewares/auth.middleware');
const authController = require('../controllers/auth.controller');
const { loginSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema } = require('../validators/auth.validator');

// Public routes
router.post('/login', validate(loginSchema), asyncHandler(authController.login));
router.post('/refresh', asyncHandler(authController.refreshToken));
router.post('/forgot-password', validate(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
router.post('/reset-password', validate(resetPasswordSchema), asyncHandler(authController.resetPassword));

// Protected routes
router.post('/logout', authMiddleware, asyncHandler(authController.logout));
router.put('/change-password', authMiddleware, validate(changePasswordSchema), asyncHandler(authController.changePassword));
router.get('/me', authMiddleware, asyncHandler(authController.getCurrentUser));

module.exports = router;
```

### 6.2 Protected Routes with Role

```javascript
// routes/connection.routes.js
const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middlewares/async.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { authMiddleware } = require('../middlewares/auth.middleware');
const { roleMiddleware } = require('../middlewares/role.middleware');
const connectionController = require('../controllers/connection.controller');
const { createConnectionSchema, updateConnectionSchema } = require('../validators/connection.validator');

// All routes require authentication
router.use(authMiddleware);

// Admin only routes
router.get('/', roleMiddleware('admin'), asyncHandler(connectionController.getAll));
router.post('/', roleMiddleware('admin'), validate(createConnectionSchema), asyncHandler(connectionController.create));
router.put('/:id', roleMiddleware('admin'), validate(updateConnectionSchema), asyncHandler(connectionController.update));
router.delete('/:id', roleMiddleware('admin'), asyncHandler(connectionController.delete));
router.post('/:id/test', roleMiddleware('admin'), asyncHandler(connectionController.testConnection));

// Admin and Viewer routes
router.get('/:id', asyncHandler(connectionController.getById));
router.get('/:id/stats', asyncHandler(connectionController.getStats));

module.exports = router;
```

### 6.3 Routes Index

```javascript
// routes/index.js
const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const connectionRoutes = require('./connection.routes');
const backupRoutes = require('./backup.routes');
const scheduleRoutes = require('./schedule.routes');
const fileRoutes = require('./file.routes');
const restoreRoutes = require('./restore.routes');
const dashboardRoutes = require('./dashboard.routes');

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/connections', connectionRoutes);
router.use('/backups', backupRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/files', fileRoutes);
router.use('/restores', restoreRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
```

---

## 7. Controller Pattern Example

```javascript
// controllers/connection.controller.js
const connectionService = require('../services/connection.service');
const { successResponse } = require('../utils/response');

const connectionController = {
  async getAll(req, res) {
    const connections = await connectionService.getAll();
    successResponse(res, connections);
  },

  async getById(req, res) {
    const connection = await connectionService.getById(req.params.id);
    successResponse(res, connection);
  },

  async create(req, res) {
    const connection = await connectionService.create(req.body);
    successResponse(res, connection, 201);
  },

  async update(req, res) {
    const connection = await connectionService.update(req.params.id, req.body);
    successResponse(res, connection);
  },

  async delete(req, res) {
    await connectionService.delete(req.params.id);
    successResponse(res, { message: 'Connection deleted' });
  },

  async testConnection(req, res) {
    const result = await connectionService.testConnection(req.params.id);
    successResponse(res, result);
  },

  async getStats(req, res) {
    const stats = await connectionService.getStats(req.params.id);
    successResponse(res, stats);
  }
};

module.exports = connectionController;
```

---

## 8. Service Pattern Example

```javascript
// services/connection.service.js
const connectionRepo = require('../repositories/connection.repository');
const encryptionService = require('./encryption.service');
const databaseTester = require('./database-tester.service');
const { AppError } = require('../middlewares/error.middleware');

const connectionService = {
  async getAll() {
    return connectionRepo.findAll();
  },

  async getById(id) {
    const connection = await connectionRepo.findById(id);
    if (!connection) {
      throw new AppError('Connection not found', 404);
    }
    return connection;
  },

  async create(data) {
    // Check duplicate
    const existing = await connectionRepo.findByHostPortDb(
      data.host, data.port, data.databaseName
    );
    if (existing) {
      throw new AppError('Connection already exists', 409);
    }

    // Encrypt password
    const { encrypted, iv, tag } = encryptionService.encrypt(data.password);

    // Create connection
    return connectionRepo.create({
      ...data,
      passwordEncrypted: encrypted,
      encryptionIv: iv,
      encryptionTag: tag
    });
  },

  async update(id, data) {
    const connection = await this.getById(id);

    // Re-encrypt password if changed
    let updateData = { ...data };
    if (data.password) {
      const { encrypted, iv, tag } = encryptionService.encrypt(data.password);
      updateData = {
        ...updateData,
        passwordEncrypted: encrypted,
        encryptionIv: iv,
        encryptionTag: tag
      };
      delete updateData.password;
    }

    return connectionRepo.update(id, updateData);
  },

  async delete(id) {
    const connection = await this.getById(id);

    // Check for running backups
    const hasRunningBackups = await connectionRepo.hasRunningBackups(id);
    if (hasRunningBackups) {
      throw new AppError('Cannot delete connection with running backups', 400);
    }

    return connectionRepo.delete(id);
  },

  async testConnection(id) {
    const connection = await this.getById(id);
    const password = encryptionService.decrypt(
      connection.passwordEncrypted,
      connection.encryptionIv,
      connection.encryptionTag
    );

    return databaseTester.test({
      type: connection.type,
      host: connection.host,
      port: connection.port,
      username: connection.username,
      password,
      database: connection.databaseName
    });
  }
};

module.exports = connectionService;
```

---

## 9. Validator Pattern (Joi)

```javascript
// validators/connection.validator.js
const Joi = require('joi');

const createConnectionSchema = Joi.object({
  name: Joi.string().min(1).max(255).required(),
  type: Joi.string().valid('postgresql', 'mysql', 'mongodb').required(),
  host: Joi.string().hostname().required(),
  port: Joi.number().integer().min(1).max(65535).required(),
  username: Joi.string().min(1).max(255).required(),
  password: Joi.string().min(1).required(),
  databaseName: Joi.string().min(1).max(255).required()
});

const updateConnectionSchema = Joi.object({
  name: Joi.string().min(1).max(255),
  host: Joi.string().hostname(),
  port: Joi.number().integer().min(1).max(65535),
  username: Joi.string().min(1).max(255),
  password: Joi.string().min(1),
  databaseName: Joi.string().min(1).max(255)
}).min(1);

module.exports = { createConnectionSchema, updateConnectionSchema };
```

---

## 10. Logger (Winston)

```javascript
// utils/logger.js
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

---

## 11. Package.json

```json
{
  "name": "webbackupmanager-server",
  "version": "1.0.0",
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "migrate": "knex migrate:latest",
    "migrate:rollback": "knex migrate:rollback",
    "seed": "knex seed:run",
    "lint": "eslint src/"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "helmet": "^7.1.0",
    "compression": "^1.7.4",
    "morgan": "^1.10.0",
    "express-rate-limit": "^7.1.4",
    "knex": "^3.0.1",
    "pg": "^8.11.3",
    "redis": "^4.6.10",
    "agenda": "^7.0.0",
    "joi": "^17.11.0",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "winston": "^3.11.0",
    "@aws-sdk/client-s3": "^3.450.0",
    "@aws-sdk/s3-request-presigner": "^3.450.0",
    "bullmq": "^5.1.0",
    "nodemailer": "^6.9.7",
    "cron-parser": "^4.9.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.1",
    "jest": "^29.7.0",
    "supertest": "^6.3.3",
    "eslint": "^8.53.0"
  }
}
```

---

## 12. Environment Variables (.env.example)

```env
# Server
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=webbackupmanager

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# AWS S3
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
S3_BUCKET_NAME=webbackupmanager-backups

# Encryption
ENCRYPTION_KEY=your-32-byte-encryption-key

# JWT
JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=24h

# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Logging
LOG_LEVEL=info
```
