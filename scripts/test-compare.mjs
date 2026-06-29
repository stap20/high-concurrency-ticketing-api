/**
 * Locking Strategy Comparison
 *
 * Tests both optimistic and pessimistic locking under two scenarios:
 *   Scenario A — Low contention  (many tickets, few users)
 *   Scenario B — High contention (1 ticket, many users)
 *
 * BEFORE EACH RUN: reset both events in Prisma Studio
 *   Event 1: capacity = 80  (low contention event)
 *   Event 2: capacity = 1   (high contention event)
 *   Delete all tickets
 */

const BASE_URL = 'http://localhost:3000/api/v1';
const USERS = 100;
const MAX_RETRIES = 5;

// Each combination gets its own event so no reset needed between runs
// Event 1: low contention  + optimistic
// Event 2: low contention  + pessimistic
// Event 3: high contention + optimistic
// Event 4: high contention + pessimistic
const SCENARIOS = [
  {
    label: 'LOW CONTENTION  (capacity=80, 100 users)',
    optimisticEventId: 1,
    pessimisticEventId: 2,
  },
  {
    label: 'HIGH CONTENTION (capacity=1,  100 users)',
    optimisticEventId: 3,
    pessimisticEventId: 4,
  },
];

async function reserve(eventId, userId, strategy) {
  const res = await fetch(`${BASE_URL}/events/${eventId}/reserve/${strategy}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  return { status: res.status, body: await res.text() };
}

async function runWithRetries(eventId, userId, strategy) {
  let attempts = 0;
  let retries = 0;

  while (attempts <= MAX_RETRIES) {
    const { status, body } = await reserve(eventId, userId, strategy);

    if (status === 200) return { result: 'SUCCESS', retries };

    if (status === 409) {
      const lower = body.toLowerCase();
      const isFinal = lower.includes('capacity') || lower.includes('sold out') || lower.includes('already');
      if (isFinal) return { result: 'REJECTED', retries };
      attempts++;
      retries++;
      continue;
    }

    return { result: `ERROR_${status}`, retries };
  }

  return { result: 'GAVE_UP', retries };
}

async function runScenario(scenario, strategy) {
  const results = await Promise.all(
    Array.from({ length: USERS }, (_, i) =>
      runWithRetries(scenario.eventId, i + 1, strategy)
    )
  );

  const success  = results.filter(r => r.result === 'SUCCESS').length;
  const rejected = results.filter(r => r.result === 'REJECTED').length;
  const gaveUp   = results.filter(r => r.result === 'GAVE_UP').length;
  const errors   = results.filter(r => r.result.startsWith('ERROR')).length;
  const retries  = results.reduce((sum, r) => sum + r.retries, 0);
  const totalReqs = USERS + retries;

  return { success, rejected, gaveUp, errors, retries, totalReqs };
}

async function runAll() {
  for (const scenario of SCENARIOS) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`SCENARIO: ${scenario.label}`);
    console.log('='.repeat(60));

    for (const strategy of ['optimistic', 'pessimistic']) {
      const eventId = strategy === 'optimistic' ? scenario.optimisticEventId : scenario.pessimisticEventId;
      const start = Date.now();
      const r = await runScenario({ ...scenario, eventId }, strategy);
      const duration = Date.now() - start;

      console.log(`\n  [${strategy.toUpperCase()}]`);
      console.log(`  Total HTTP requests : ${r.totalReqs}`);
      console.log(`  Retries             : ${r.retries}`);
      console.log(`  Duration            : ${duration}ms`);
      console.log(`  SUCCESS             : ${r.success}`);
      console.log(`  REJECTED            : ${r.rejected}`);
      console.log(`  GAVE_UP             : ${r.gaveUp}`);
      console.log(`  Errors              : ${r.errors}`);

      if (r.gaveUp > 0) {
        console.log(`  ⚠ ${r.gaveUp} users gave up after ${MAX_RETRIES} retries (thundering herd)`);
      }
      if (r.retries === 0) {
        console.log(`  ✓ Zero retries — clean queue behavior`);
      }
    }
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log('SUMMARY');
  console.log('='.repeat(60));
  console.log('Low contention  → Optimistic wins (no lock overhead, fast)');
  console.log('High contention → Pessimistic wins (no retry storms, clean SOLD_OUT)');
}

await runAll();
