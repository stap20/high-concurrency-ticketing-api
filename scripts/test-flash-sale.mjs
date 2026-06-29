/**
 * Flash Sale Simulation
 *
 * Simulates the real-world flash sale problem:
 * - N users all hit reserve at the same moment
 * - On 409 conflict (version clash), clients RETRY — this is the realistic behavior
 * - Shows the "thundering herd": retries cause another wave of conflicts
 *
 * This reveals why optimistic locking under very high contention
 * produces retry storms, while pessimistic locking queues requests instead.
 */

const BASE_URL = 'http://localhost:3000/api/v1';
const EVENT_ID = 1;       // event with limited capacity
const TOTAL_USERS = 100;  // concurrent users
const MAX_RETRIES = 5;    // how many times a client retries on conflict

let totalRequests = 0;
let totalRetries = 0;

async function reserveWithRetry(userId) {
  let attempts = 0;

  while (attempts <= MAX_RETRIES) {
    totalRequests++;
    const res = await fetch(`${BASE_URL}/events/${EVENT_ID}/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });

    if (res.status === 200) {
      return { userId, result: 'SUCCESS', attempts: attempts + 1 };
    }

    if (res.status === 409) {
      const body = await res.text();
      const isSoldOut = body.toLowerCase().includes('capacity') || body.toLowerCase().includes('sold out');

      if (isSoldOut) {
        return { userId, result: 'SOLD_OUT', attempts: attempts + 1 };
      }

      // Version conflict — retry
      attempts++;
      totalRetries++;
      continue;
    }

    return { userId, result: `ERROR_${res.status}`, attempts: attempts + 1 };
  }

  return { userId, result: 'MAX_RETRIES_EXCEEDED', attempts: MAX_RETRIES + 1 };
}

console.log(`\nFlash Sale Simulation`);
console.log(`Users: ${TOTAL_USERS} | Event: ${EVENT_ID} | Max retries per user: ${MAX_RETRIES}`);
console.log('Firing all requests simultaneously...\n');

const start = Date.now();

const results = await Promise.all(
  Array.from({ length: TOTAL_USERS }, (_, i) => reserveWithRetry(i + 1))
);

const duration = Date.now() - start;

const success          = results.filter(r => r.result === 'SUCCESS').length;
const soldOut          = results.filter(r => r.result === 'SOLD_OUT').length;
const maxRetriesExceed = results.filter(r => r.result === 'MAX_RETRIES_EXCEEDED').length;
const errors           = results.filter(r => r.result.startsWith('ERROR')).length;

console.log('--- Results ---');
console.log(`Total HTTP requests fired : ${totalRequests}  (${TOTAL_USERS} users × retries)`);
console.log(`Total retries             : ${totalRetries}`);
console.log(`Duration                  : ${duration}ms`);
console.log('');
console.log(`SUCCESS (got ticket)      : ${success}`);
console.log(`SOLD_OUT (capacity full)  : ${soldOut}`);
console.log(`MAX_RETRIES_EXCEEDED      : ${maxRetriesExceed}  ← these users gave up`);
console.log(`Other errors              : ${errors}`);
console.log('');

if (totalRetries > TOTAL_USERS) {
  console.log('THUNDERING HERD observed: retry count exceeded user count.');
  console.log('Each retry wave creates a new burst of conflicts.');
  console.log('This is the core problem with optimistic locking under high contention.');
} else {
  console.log('Low retry count — contention was manageable with optimistic locking.');
}
