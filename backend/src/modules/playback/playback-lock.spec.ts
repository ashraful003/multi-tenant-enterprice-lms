import { PlaybackLock, lockKey } from './playback-lock';

/** The two Redis commands the lock uses, in memory. */
function fakeRedis() {
  const values = new Map<string, string>();
  return {
    values,
    get: async (key: string) => values.get(key) ?? null,
    set: async (key: string, value: string) => values.set(key, value),
  };
}

describe('single active playback lock', () => {
  it('lets only the newest player keep reporting', async () => {
    const lock = new PlaybackLock({ get: () => undefined } as never);
    const redis = fakeRedis();
    Object.assign(lock, { redis });

    await lock.claim('t1', 'u1', 'first');
    expect(await lock.renew('t1', 'u1', 'first')).toBe(true);
    await lock.claim('t1', 'u1', 'second');
    expect(await lock.renew('t1', 'u1', 'first')).toBe(false);
    expect(await lock.renew('t1', 'u1', 'second')).toBe(true);
    expect(redis.values.get(lockKey('t1', 'u1'))).toBe('second');
  });
});
