import Redis from 'ioredis';

export interface RedisOptions {
  host: string;
  port: number;
  password?: string;
}

/** A connected client, or null when no Redis answers (a developer machine without one). */
export async function connectRedis(options: RedisOptions): Promise<Redis | null> {
  const client = new Redis({
    ...options,
    lazyConnect: true,
    connectTimeout: 1000,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });
  client.on('error', () => undefined);
  try {
    await client.connect();
    await client.ping();
    return client;
  } catch {
    client.disconnect();
    return null;
  }
}
