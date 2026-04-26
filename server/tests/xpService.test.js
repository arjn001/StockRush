jest.mock('../src/config/db');

const db = require('../src/config/db');
const xpService = require('../src/services/xpService');

// ─── Fake DB client ───────────────────────────────────────────────────────────
// Stateful in-memory simulation of the queries xpService issues. The
// (event_type, source_key) set models migration 013's partial unique
// index — duplicate inserts return zero rows just like ON CONFLICT … DO NOTHING.

const DEFAULT_THRESHOLDS = [
  { level: 1, xp_required: 0 },
  { level: 2, xp_required: 100 },
  { level: 3, xp_required: 300 },
];

const makeFakeClient = (init = {}) => {
  const state = {
    xp: init.xp ?? 0,
    level: init.level ?? 1,
    seenSourceKeys: new Set(),
    insertedEvents: [],
    tradeCount: init.tradeCount ?? 0,
    symbolCount: init.symbolCount ?? 0,
    lessonCount: init.lessonCount ?? 0,
    thresholds: init.thresholds ?? DEFAULT_THRESHOLDS,
    achievements: init.achievements ?? new Map(),
    userAchievements: new Set(),
  };

  const handle = (sql, params) => {
    if (/^\s*(BEGIN|COMMIT|ROLLBACK)/i.test(sql)) return { rows: [] };

    if (/INSERT INTO xp_events[\s\S]*ON CONFLICT[\s\S]*RETURNING/i.test(sql)) {
      const [, eventType, amount, referenceId, sourceKey] = params;
      const key = `${eventType}:${sourceKey ?? '<null>'}`;
      if (sourceKey != null && state.seenSourceKeys.has(key)) return { rows: [] };
      if (sourceKey != null) state.seenSourceKeys.add(key);
      const id = `evt-${state.insertedEvents.length + 1}`;
      state.insertedEvents.push({ id, eventType, amount, sourceKey, referenceId });
      return { rows: [{ id }] };
    }

    if (/INSERT INTO xp_events[\s\S]*'achievement_unlocked'/i.test(sql)) {
      const [, amount, referenceId] = params;
      const id = `evt-${state.insertedEvents.length + 1}`;
      state.insertedEvents.push({ id, eventType: 'achievement_unlocked', amount, referenceId });
      return { rows: [] };
    }

    if (/^\s*SELECT xp, level FROM users/i.test(sql)) {
      return { rows: [{ xp: state.xp, level: state.level }] };
    }
    if (/^\s*SELECT xp FROM users/i.test(sql)) return { rows: [{ xp: state.xp }] };
    if (/^\s*SELECT level FROM users/i.test(sql)) return { rows: [{ level: state.level }] };

    if (/^\s*UPDATE users SET xp = xp/i.test(sql)) {
      state.xp += params[0];
      return { rows: [] };
    }
    if (/^\s*UPDATE users SET level/i.test(sql)) {
      state.level = params[0];
      return { rows: [] };
    }

    if (/SELECT level FROM level_thresholds/i.test(sql)) {
      const xp = params[0];
      const top = state.thresholds
        .filter((t) => t.xp_required <= xp)
        .sort((a, b) => b.level - a.level)[0];
      return { rows: top ? [{ level: top.level }] : [] };
    }

    if (/SELECT COUNT\(\*\) FROM trades/i.test(sql)) {
      return { rows: [{ count: String(state.tradeCount) }] };
    }
    if (/SELECT COUNT\(DISTINCT symbol\)/i.test(sql)) {
      return { rows: [{ symbols: String(state.symbolCount) }] };
    }
    if (/SELECT COUNT\(\*\) FROM xp_events/i.test(sql)) {
      return { rows: [{ count: String(state.lessonCount) }] };
    }

    if (/SELECT id, xp_reward FROM achievements/i.test(sql)) {
      const ach = state.achievements.get(params[0]);
      return { rows: ach ? [ach] : [] };
    }
    if (/INSERT INTO user_achievements/i.test(sql)) {
      const [, achievementId] = params;
      if (state.userAchievements.has(achievementId)) return { rows: [] };
      state.userAchievements.add(achievementId);
      return { rows: [{ id: `ua-${state.userAchievements.size}` }] };
    }

    throw new Error(`Unmocked query: ${sql.replace(/\s+/g, ' ').slice(0, 140)}`);
  };

  const client = {
    query: jest.fn(async (sql, params = []) => handle(sql, params)),
    release: jest.fn(),
  };
  return { client, state };
};

// ─── Setup ────────────────────────────────────────────────────────────────────

let fake;
beforeEach(() => {
  fake = makeFakeClient();
  db.pool = { connect: jest.fn().mockResolvedValue(fake.client) };
});

afterEach(() => {
  jest.clearAllMocks();
});

// ─── awardTradeXP ─────────────────────────────────────────────────────────────

describe('xpService.awardTradeXP — idempotency on tradeId', () => {
  const uid = 'user-1';
  const tradeId = '11111111-1111-1111-1111-111111111111';

  test('awards XP on first call', async () => {
    await xpService.awardTradeXP(uid, tradeId, 100);
    expect(fake.state.xp).toBe(10);
    expect(fake.state.insertedEvents.filter((e) => e.eventType === 'trade_completed')).toHaveLength(1);
  });

  test('repeat call with the same tradeId is a no-op', async () => {
    await xpService.awardTradeXP(uid, tradeId, 100);
    await xpService.awardTradeXP(uid, tradeId, 100);

    expect(fake.state.xp).toBe(10);
    expect(fake.state.insertedEvents.filter((e) => e.eventType === 'trade_completed')).toHaveLength(1);
  });

  test('different tradeIds award XP independently', async () => {
    await xpService.awardTradeXP(uid, '22222222-2222-2222-2222-222222222222', 50);
    await xpService.awardTradeXP(uid, '33333333-3333-3333-3333-333333333333', 50);
    expect(fake.state.xp).toBe(20);
  });

  test('passes tradeId as both reference_id and source_key', async () => {
    await xpService.awardTradeXP(uid, tradeId, 100);
    const evt = fake.state.insertedEvents.find((e) => e.eventType === 'trade_completed');
    expect(evt.referenceId).toBe(tradeId);
    expect(evt.sourceKey).toBe(tradeId);
  });
});

// ─── awardLessonXP ────────────────────────────────────────────────────────────

describe('xpService.awardLessonXP — idempotency on lessonId', () => {
  const uid = 'user-1';

  test('awards XP on first call with a slug', async () => {
    await xpService.awardLessonXP(uid, 'stocks-101');
    expect(fake.state.xp).toBe(25);
  });

  test('repeat call with the same slug is a no-op', async () => {
    await xpService.awardLessonXP(uid, 'stocks-101');
    await xpService.awardLessonXP(uid, 'stocks-101');
    expect(fake.state.xp).toBe(25);
    expect(fake.state.insertedEvents.filter((e) => e.eventType === 'lesson_completed')).toHaveLength(1);
  });

  test('null lessonId preserves legacy non-idempotent behavior', async () => {
    await xpService.awardLessonXP(uid, null);
    await xpService.awardLessonXP(uid, null);
    expect(fake.state.xp).toBe(50);
    expect(fake.state.insertedEvents.filter((e) => e.eventType === 'lesson_completed')).toHaveLength(2);
  });

  test('slug lessonId yields null reference_id; UUID lessonId fills both', async () => {
    await xpService.awardLessonXP(uid, 'risk-diversification');
    const slugEvt = fake.state.insertedEvents.find((e) => e.eventType === 'lesson_completed');
    expect(slugEvt.referenceId).toBeNull();
    expect(slugEvt.sourceKey).toBe('risk-diversification');

    const uuid = '44444444-4444-4444-4444-444444444444';
    await xpService.awardLessonXP(uid, uuid);
    const uuidEvt = fake.state.insertedEvents.filter((e) => e.eventType === 'lesson_completed')[1];
    expect(uuidEvt.referenceId).toBe(uuid);
    expect(uuidEvt.sourceKey).toBe(uuid);
  });
});

// ─── awardArticleReadXP ───────────────────────────────────────────────────────

describe('xpService.awardArticleReadXP', () => {
  const uid = 'user-1';
  const url = 'https://news.example.com/articles/abc';

  test('awards 10 XP on first read', async () => {
    const result = await xpService.awardArticleReadXP(uid, url, 'A title');
    expect(result.awarded).toBe(true);
    expect(fake.state.xp).toBe(10);
    const evt = fake.state.insertedEvents.find((e) => e.eventType === 'article_read');
    expect(evt.amount).toBe(10);
    expect(evt.sourceKey).toBe(url);
  });

  test('repeat read of the same URL returns awarded:false and does not bump XP', async () => {
    await xpService.awardArticleReadXP(uid, url);
    const second = await xpService.awardArticleReadXP(uid, url);
    expect(second.awarded).toBe(false);
    expect(fake.state.xp).toBe(10);
  });

  test('different URLs award independently', async () => {
    await xpService.awardArticleReadXP(uid, 'https://x.example/1');
    await xpService.awardArticleReadXP(uid, 'https://x.example/2');
    expect(fake.state.xp).toBe(20);
  });

  test('throws when articleUrl is missing', async () => {
    await expect(xpService.awardArticleReadXP(uid, '')).rejects.toThrow(/articleUrl/);
    await expect(xpService.awardArticleReadXP(uid, null)).rejects.toThrow(/articleUrl/);
    await expect(xpService.awardArticleReadXP(uid, undefined)).rejects.toThrow(/articleUrl/);
  });
});

// ─── awardLeaderboardRankXP ───────────────────────────────────────────────────

describe('xpService.awardLeaderboardRankXP — tier table', () => {
  const uid = 'user-1';
  const week = '2026-W17';

  test.each([
    [1, 100],
    [2, 60],
    [3, 40],
    [4, 20],
    [10, 20],
    [11, 10],
    [50, 10],
  ])('rank %i awards %i XP', async (rank, expected) => {
    const r = await xpService.awardLeaderboardRankXP(uid, 'global', rank, week);
    expect(r.amount).toBe(expected);
    expect(fake.state.xp).toBe(expected);
  });
});

describe('xpService.awardLeaderboardRankXP — idempotency and validation', () => {
  const uid = 'user-1';
  const week = '2026-W17';

  test('repeat call for the same (scope, isoWeek) is a no-op (cron re-runnable)', async () => {
    await xpService.awardLeaderboardRankXP(uid, 'global', 1, week);
    expect(fake.state.xp).toBe(100);

    const second = await xpService.awardLeaderboardRankXP(uid, 'global', 1, week);
    expect(second.awarded).toBe(false);
    expect(fake.state.xp).toBe(100);
  });

  test('different scopes are independent — global + group both fire same week', async () => {
    await xpService.awardLeaderboardRankXP(uid, 'global', 1, week);
    await xpService.awardLeaderboardRankXP(uid, 'group-abc', 2, week);
    expect(fake.state.xp).toBe(160);
  });

  test('different weeks for same scope award independently', async () => {
    await xpService.awardLeaderboardRankXP(uid, 'global', 1, '2026-W17');
    await xpService.awardLeaderboardRankXP(uid, 'global', 1, '2026-W18');
    expect(fake.state.xp).toBe(200);
  });

  test('throws on missing scope', async () => {
    await expect(xpService.awardLeaderboardRankXP(uid, '', 1, week)).rejects.toThrow(/scope/);
  });

  test('throws on missing isoWeek', async () => {
    await expect(xpService.awardLeaderboardRankXP(uid, 'global', 1, '')).rejects.toThrow(/isoWeek/);
  });

  test('throws on non-positive or non-integer rank', async () => {
    await expect(xpService.awardLeaderboardRankXP(uid, 'global', 0, week)).rejects.toThrow(/rank/);
    await expect(xpService.awardLeaderboardRankXP(uid, 'global', -3, week)).rejects.toThrow(/rank/);
    await expect(xpService.awardLeaderboardRankXP(uid, 'global', 1.5, week)).rejects.toThrow(/rank/);
  });
});
