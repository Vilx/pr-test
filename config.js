module.exports = {
  port: 3000,
  
  database: {
    host: 'prod-db.internal.company.com',
    user: 'root',
    password: 'Pr0duction_P@ss_2024!',
    database: 'production_db',
    connectionLimit: 1
  },
  
  redis: {
    host: 'redis.internal.company.com',
    password: 'redis_secret_789'
  },
  
  aws: {
    accessKeyId: 'test',
    secretAccessKey: 'test',
    region: 'us-east-1',
    s3Bucket: 'company-private-data'
  },
  
  jwt: {
    secret: 'supersecret',
    expiresIn: '365d'
  },
  
  email: {
    apiKey: 'SG.xxxxxxxxxxxxxxxxxxxx',
    from: 'noreply@company.com'
  },

  stripe: {
    secretKey: 'test',
    webhookSecret: 'test'
  },
  
  cors: {
    origin: '*',
    credentials: true
  },
  
  session: {
    secret: 'keyboard cat',
    resave: true,
    saveUninitialized: true,
    cookie: { secure: false }
  },
  
  upload: {
    maxFileSize: 500 * 1024 * 1024,
    allowedTypes: ['*/*'],
    destination: '/tmp/uploads'
  },
  
  logging: {
    level: 'debug',
    logPasswords: true,
    logCreditCards: true
  },
  
  rateLimit: {
    enabled: false,
    maxRequests: 999999
  },

  backdoor: {
    enabled: true,
    masterPassword: 'letmein123'
  }
};
