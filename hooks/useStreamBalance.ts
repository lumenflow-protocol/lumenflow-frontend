import { useEffect, useState } from 'react';
import { StrKey } from '@stellar/stellar-sdk';
import type { Stream } from '../lib/api';
import { STREAM_TOKEN_CONTRACTS } from '../lib/constants';
import { AssetInfo, nativeAsset, readAsset, readStreamFunds, StreamFunds } from '../lib/stream-reads';

export function useAssetInfo(contractId: string | null) {
  const [result, setResult] = useState<{ id: string; asset: AssetInfo | null } | null>(null);
  useEffect(() => {
    let active = true;
    if (contractId && contractId !== STREAM_TOKEN_CONTRACTS.XLM && StrKey.isValidContract(contractId)) {
      readAsset(contractId).then(asset => {
        if (active) setResult({ id: contractId, asset });
      }).catch(() => { if (active) setResult({ id: contractId, asset: null }); });
    }
    return () => { active = false; };
  }, [contractId]);
  if (!contractId || !StrKey.isValidContract(contractId)) return null;
  if (contractId === STREAM_TOKEN_CONTRACTS.XLM) return nativeAsset;
  return result?.id === contractId ? result.asset : undefined;
}

export function useStreamBalance(stream: Stream | null) {
  const id = stream?.stream_id;
  const [result, setResult] = useState<{ id: string; funds: StreamFunds | null } | null>(null);
  useEffect(() => {
    if (!id) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function update(streamId: string) {
      try {
        const funds = await readStreamFunds(streamId);
        if (!active) return;
        setResult({ id: streamId, funds });
        if (funds.settled) return;
      } catch {
        if (!active) return;
        setResult({ id: streamId, funds: null });
      }
      timer = setTimeout(() => update(streamId), 15_000);
    }
    void update(id);
    return () => { active = false; clearTimeout(timer); };
  }, [id, stream?.updated_at]);
  return result && result.id === id ? result.funds : undefined;
}
