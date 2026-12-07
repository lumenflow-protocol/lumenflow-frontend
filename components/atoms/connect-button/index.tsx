import { useState } from 'react';
import { useWallet } from '../../../hooks/useWallet';
import { EXPLORER_URL } from '../../../lib/constants';

export function ConnectButton() {
  const { address, connecting, displayName, connect, disconnect, error } = useWallet();
  const [copyStatus, setCopyStatus] = useState('');
  if (connecting) return <span role="status" className="text-sm text-slate-300">Checking wallet…</span>;
  if (!address) return <div>
    <button onClick={connect} className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white">Connect Freighter</button>
    {error && <p role="alert" className="text-xs text-amber-300">{error}</p>}
  </div>;
  return <details className="relative text-sm">
    <summary className="cursor-pointer rounded-lg bg-slate-800 px-3 py-2">{displayName}</summary>
    <div className="absolute right-0 z-50 grid min-w-48 gap-3 rounded-lg border border-slate-700 bg-slate-900 p-3">
      <button className="text-left" onClick={async () => {
        try { await navigator.clipboard.writeText(address); setCopyStatus('Address copied'); }
        catch { setCopyStatus(address); }
      }}>Copy address</button>
      {copyStatus && <span role="status" className="break-all">{copyStatus}</span>}
      <a href={`${EXPLORER_URL}/account/${address}`} target="_blank" rel="noreferrer">View on Stellar Expert</a>
      <button className="text-left" onClick={() => { setCopyStatus(''); disconnect(); }}>Disconnect</button>
    </div>
  </details>;
}
