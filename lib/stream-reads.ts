import { Account, BASE_FEE, Contract, rpc, TransactionBuilder, nativeToScVal, scValToNative, xdr } from '@stellar/stellar-sdk';
import { NETWORK_PASSPHRASE, SOROBAN_RPC_URL, STREAM_CONTRACT_ID, STREAM_TOKEN_CONTRACTS } from './constants';

const server = new rpc.Server(SOROBAN_RPC_URL);

export async function ledgerTimestamp() {
  const ledger = await server.getLatestLedger();
  return BigInt(ledger.closeTime);
}

async function read(contractId: string, method: string, ...args: xdr.ScVal[]): Promise<unknown> {
  // Read-only simulation needs a syntactically valid source. It never submits or signs.
  const source = new Account('GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF', '0');
  const tx = new TransactionBuilder(source, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(new Contract(contractId).call(method, ...args)).setTimeout(30).build();
  const result = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(result) || !result.result) throw new Error(`Cannot read ${method} from the contract.`);
  return scValToNative(result.result.retval);
}

export type AssetInfo = { symbol: string; decimals: number };
export const nativeAsset = { symbol: 'XLM', decimals: 7 };
const metadata = new Map<string, Promise<AssetInfo>>();

export function readAsset(contractId: string): Promise<AssetInfo> {
  if (contractId === STREAM_TOKEN_CONTRACTS.XLM) return Promise.resolve(nativeAsset);
  const cached = metadata.get(contractId);
  if (cached) return cached;
  const request = Promise.all([read(contractId, 'symbol'), read(contractId, 'decimals')])
    .then(([symbol, decimals]) => {
      if (typeof symbol !== 'string' || !symbol.trim() || typeof decimals !== 'number' ||
          !Number.isInteger(decimals) || decimals < 0 || decimals > 255) throw new Error('Invalid token metadata.');
      if (contractId === STREAM_TOKEN_CONTRACTS.USDC && symbol !== 'USDC') throw new Error('Configured contract does not report USDC.');
      return { symbol, decimals };
    }).catch(error => { metadata.delete(contractId); throw error; });
  metadata.set(contractId, request);
  return request;
}

export type StreamFunds = { claimable: bigint; accrued: bigint | null; settled: boolean };

export async function readStreamFunds(streamId: string, call = read): Promise<StreamFunds> {
  const id = nativeToScVal(BigInt(streamId), { type: 'u64' });
  const state = await call(STREAM_CONTRACT_ID, 'get_stream', id) as {
    status: [string]; withdrawn: bigint; deposit: bigint; cliff_time: bigint;
  };
  const [status] = state.status;
  if (status === 'Cancelled' || status === 'Completed') {
    // On cancellation the indexed withdrawal total excludes the final payout.
    return { claimable: 0n, accrued: status === 'Completed' ? state.withdrawn : null, settled: true };
  }
  if (status !== 'Active' && status !== 'Paused') throw new Error('Unknown stream status.');
  const available = await call(STREAM_CONTRACT_ID, 'balance_of', id);
  const vested = state.cliff_time && available === 0n ? await call(STREAM_CONTRACT_ID, 'vested_of', id) : available;
  if (typeof available !== 'bigint' || typeof vested !== 'bigint' || available < 0n || vested < 0n ||
      state.withdrawn + vested > state.deposit) throw new Error('Cannot reconcile stream balances.');
  return { claimable: available, accrued: state.withdrawn + vested, settled: false };
}
