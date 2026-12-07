import assert from 'node:assert/strict';
import { test } from 'node:test';
import { confirmTransaction } from '../lib/confirmation';

const hash = 'test-hash';
test('an accepted transaction waits for a ledger receipt', async () => {
  let calls = 0;
  const result = await confirmTransaction({ hash, status: 'PENDING' }, async id => {
    assert.equal(id, hash);
    return { status: ++calls === 1 ? 'NOT_FOUND' : 'SUCCESS' };
  });
  assert.deepEqual(result, { hash });
  assert.equal(calls, 2);
});

test('duplicate submissions still report the ledger outcome', async () => {
  await assert.rejects(confirmTransaction({ hash, status: 'DUPLICATE' },
    async () => ({ status: 'FAILED', failureCode: 'txFailed' })), /test-hash.*txFailed/);
});

test('rejected or temporarily unavailable submissions do not initiate polling', async () => {
  for (const status of ['ERROR', 'TRY_AGAIN_LATER']) {
    await assert.rejects(confirmTransaction({ hash, status }, () => assert.fail()), new RegExp(status));
  }
});

test('a stalled lookup returns the hash for reconciliation', async () => {
  await assert.rejects(confirmTransaction({ hash, status: 'PENDING' },
    () => new Promise(() => {}), 10), /still unknown.*test-hash/);
});
