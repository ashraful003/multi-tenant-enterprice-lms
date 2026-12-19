import { validateEnv } from './env.config';

export default () => {
  const env = validateEnv(process.env);
  return {
    app: {
      env: env.NODE_ENV,
      port: env.PORT,
      prefix: env.API_PREFIX,
      name: env.APP_NAME,
      url: env.APP_URL,
      webUrl: env.WEB_APP_URL,
      mobileScheme: env.MOBILE_APP_SCHEME,
      corsOrigins: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
    },
    database: {
      url: env.DATABASE_URL,
    },
    redis: {
      host: env.REDIS_HOST,
      port: env.REDIS_PORT,
      password: env.REDIS_PASSWORD,
      url: env.REDIS_URL,
    },
    jwt: {
      accessSecret: env.JWT_ACCESS_SECRET,
      accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
      refreshSecret: env.JWT_REFRESH_SECRET,
      refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
      bcryptSaltRounds: env.BCRYPT_SALT_ROUNDS,
    },
    storage: {
      provider: env.STORAGE_PROVIDER,
      endpoint: env.STORAGE_ENDPOINT,
      region: env.STORAGE_REGION,
      bucket: env.STORAGE_BUCKET,
      accessKey: env.STORAGE_ACCESS_KEY,
      secretKey: env.STORAGE_SECRET_KEY,
      useSsl: env.STORAGE_USE_SSL,
      publicUrl: env.STORAGE_PUBLIC_URL,
    },
    mail: {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      from: env.SMTP_FROM,
      secure: env.SMTP_SECURE,
    },
    meta: {
      appId: env.META_APP_ID,
      appSecret: env.META_APP_SECRET,
      verifyToken: env.META_WEBHOOK_VERIFY_TOKEN,
      apiVersion: env.META_API_VERSION,
      pageAccessToken: env.META_PAGE_ACCESS_TOKEN,
    },
    sentry: {
      dsn: env.SENTRY_DSN,
      environment: env.SENTRY_ENVIRONMENT,
    },
    logger: {
      level: env.LOG_LEVEL,
      pretty: env.LOG_PRETTY,
    },
    learning: {
      serviceKey: env.LEARNING_SERVICE_KEY,
    },
    throttler: {
      ttl: env.RATE_LIMIT_TTL,
      limit: env.RATE_LIMIT_LIMIT,
    },
  };
};
