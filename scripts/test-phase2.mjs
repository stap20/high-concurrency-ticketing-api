const BASE_URL = 'http://localhost:3000/api/v1';
const EVENT_ID = 1;   // change to your event id
const REQUESTS = 100;

async function reserveTicket(userId) {
  const res = await fetch(`${BASE_URL}/events/${EVENT_ID}/reserve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  });
  return res.status;
}

const results = await Promise.all(
  Array.from({ length: REQUESTS }, (_, i) => reserveTicket(i + 1))
);

const success = results.filter(s => s === 200).length;
const conflict = results.filter(s => s === 409).length;
const errors   = results.filter(s => s !== 200 && s !== 409).length;

console.log(`\n--- Phase 2 Results (${REQUESTS} simultaneous requests) ---`);
console.log(`200 OK       : ${success}  (expected: 1)`);
console.log(`409 Conflict : ${conflict}  (expected: ${REQUESTS - 1})`);
console.log(`Other errors : ${errors}   (expected: 0)`);
console.log('');

if (success === 1 && conflict === REQUESTS - 1 && errors === 0) {
  console.log('PASS: Concurrency lock is working correctly.');
} else {
  console.log('FAIL: Check your locking implementation.');
}
