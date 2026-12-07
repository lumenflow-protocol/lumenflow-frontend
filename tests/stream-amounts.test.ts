import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatUnits, parseUnits, streamSchedule } from '../lib/stream-amounts';
import { readStreamFunds } from '../lib/stream-reads';

test('token base units round-trip across precisions without floating-point conversion', () => {
  for (const decimals of [0, 2, 6, 7, 18, 38]) {
    const max = (1n << 127n) - 1n;
    assert.equal(parseUnits(formatUnits(max, decimals), decimals), max);
    assert.equal(parseUnits(formatUnits(1n, decimals), decimals), 1n);
  }
  for (const bad of ['0', '-1', '1e2', '1,000', '0.00000001', (1n << 127n).toString()]) {
    assert.throws(() => parseUnits(bad, 7));
  }
});

test('preview and contract arguments use the same exact schedule', () => {
  assert.deepEqual(streamSchedule('259.2', 7, '30', '.5'), {
    deposit: 2592000000n, rate: 1000n, duration: 2592000n, cliffOffset: 43200n,
  });
  assert.throws(() => streamSchedule('0.01', 2, '1', null), /Try 864/);
  assert.throws(() => streamSchedule('1', 7, '.000001', null), /whole number of seconds/);
  assert.throws(() => streamSchedule('259.2', 7, '30', '31'), /cliff/);
  assert.throws(() => streamSchedule('259.2', 7, '30', ''), /positive decimal/);
});

test('read ledger balances for pre-cliff, paused, resumed and settled streams', async () => {
  for (const fixture of [
    { status: 'Active', cliff: 100n, available: 0n, vested: 10n, accrued: 12n, claimable: 0n },
    { status: 'Paused', cliff: 0n, available: 5n, vested: 5n, accrued: 7n, claimable: 5n },
    { status: 'Active', cliff: 0n, available: 14n, vested: 14n, accrued: 16n, claimable: 14n },
    { status: 'Cancelled', cliff: 0n, available: 18n, vested: 18n, accrued: null, claimable: 0n },
    { status: 'Completed', cliff: 0n, available: 0n, vested: 0n, accrued: 2n, claimable: 0n },
  ]) {
    const seen: string[] = [];
    const funds = await readStreamFunds('10', async (_, method) => {
      seen.push(method);
      if (method === 'get_stream') return { status: [fixture.status], cliff_time: fixture.cliff, deposit: 20n, withdrawn: 2n };
      if (method === 'balance_of') return fixture.available;
      if (method === 'vested_of') return fixture.vested;
      throw new Error(method);
    });
    const settled = ['Cancelled', 'Completed'].includes(fixture.status);
    assert.deepEqual(funds, { claimable: fixture.claimable, accrued: fixture.accrued, settled });
    if (settled) assert.deepEqual(seen, ['get_stream']);
  }
});
