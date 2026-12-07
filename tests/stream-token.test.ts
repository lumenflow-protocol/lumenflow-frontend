import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Networks } from '@stellar/stellar-sdk';
import { streamTokenContracts } from '../lib/constants';

test('XLM uses the native asset contract for the transaction network', () => {
  assert.equal(streamTokenContracts(Networks.TESTNET, '').XLM, 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC');
  assert.equal(streamTokenContracts(Networks.PUBLIC, '').XLM, 'CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA');
});

test('USDC requires a configured contract address', () => {
  const contract = 'CACQKBIFAUCQKBIFAUCQKBIFAUCQKBIFAUCQKBIFAUCQKBIFAUCQLC2U';
  assert.equal(streamTokenContracts(Networks.TESTNET, contract).USDC, contract);
  for (const invalid of ['', 'invalid', 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF']) {
    assert.equal(streamTokenContracts(Networks.TESTNET, invalid).USDC, null);
  }
});
