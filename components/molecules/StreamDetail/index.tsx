import { useState, useId, useRef } from 'react';
import { Stream } from '../../../lib/api';
import { Networks } from '@stellar/stellar-sdk';
import { EXPLORER_URL, NETWORK_PASSPHRASE } from '../../../lib/constants';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../../ui/dialog';
import { MilestoneTimeline } from '../MilestoneTimeline';
import { Badge } from '../../atoms/badge';
import { formatUnits, parseUnits } from '../../../lib/stream-amounts';
import { readStreamFunds } from '../../../lib/stream-reads';
import { useAssetInfo, useStreamBalance } from '../../../hooks/useStreamBalance';
import { useStreamEvents } from '../../../hooks/useStream';
import { useWallet } from '../../../hooks/useWallet';
import { contract } from '../../../lib/contract';

function shortAddress(addr: string) {
  return `${addr.slice(0, 8)}...${addr.slice(-6)}`;
}

interface Props {
  stream: Stream;
  onRefetch: () => void;
}

export function StreamDetail({ stream, onRefetch }: Props) {
  const funds = useStreamBalance(stream);
  const asset = useAssetInfo(stream.token);
  const formatAmount = (value: string | bigint) => formatUnits(value, asset?.decimals ?? 0);
  const { events, refetchEvents } = useStreamEvents(stream.stream_id);
  const { address, sign } = useWallet();

  const [txLoading, setTxLoading] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);

  type Action = 'Withdraw' | 'Top up' | 'Transfer' | 'Cancel';
  const [action, setAction] = useState<Action | null>(null);
  const [confirmed, setConfirmed] = useState('');
  const trigger = useRef<HTMLButtonElement | null>(null);
  const closeButton = useRef<HTMLButtonElement | null>(null);
  const review = (next: Action, button: HTMLButtonElement) => {
    trigger.current = button;
    setTxError(null);
    setConfirmed('');
    setAction(next);
  };
  const [topUpAmount, setTopUpAmount] = useState('');
  const [newRecipient, setNewRecipient] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const topUpInputId = useId();
  const transferInputId = useId();

  const isSender = address === stream.sender;
  const isRecipient = address === stream.recipient;
  const streamId = BigInt(stream.stream_id);
  const tokenSymbol = asset?.symbol ?? 'base units';

  const network = NETWORK_PASSPHRASE === Networks.PUBLIC ? 'Mainnet' : 'Testnet';

  const run = async (label: string, fn: () => Promise<unknown>) => {
    setConfirmed('');
    setTxLoading(label);
    setTxError(null);
    try {
      await fn();
      setAction(null);
      setConfirmed(`${label} confirmed on ${network}. Indexed history may take a moment to update.`);
      onRefetch();
      refetchEvents();
    } catch (err: any) {
      setTxError(err?.message ?? 'Transaction failed');
    } finally {
      setTxLoading(null);
    }
  };

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset || !address) return;

    await run('Top Up', async () => {
      const rawAmount = parseUnits(topUpAmount, asset.decimals);
      if (rawAmount % BigInt(stream.rate_per_second)) throw new Error('Use a multiple of the per-second rate to extend by whole seconds.');
      await contract.depositMore(streamId, rawAmount, address, sign);
      setTopUpAmount('');
    });
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipient || !address) return;

    await run('Transfer', async () => {
      await contract.transferRecipient(streamId, newRecipient.trim(), address, sign);
      setNewRecipient('');
    });
  };

  const copyShareLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Share Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mt-0.5 text-2xl font-bold text-white">
            {stream.title || 'Contributor Stream'}
          </h1>
          <p className="mt-1 text-sm text-slate-300">Stream #{stream.stream_id} · {network}</p>
        </div>
        <button
          onClick={copyShareLink}
          className="flex items-center gap-2 rounded-xl bg-slate-800/80 px-4 py-2 text-xs font-medium text-slate-300 ring-1 ring-slate-700/60 transition hover:bg-slate-700 hover:text-white active:scale-95"
        >
          {copiedLink ? (
            <>
              <svg className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span>Link Copied!</span>
            </>
          ) : (
            <>
              <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              <span>Share Stream Link</span>
            </>
          )}
        </button>
      </div>

      {/* Balance Hero Card */}
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 sm:p-6">
        <div className="relative">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-400">
              Claimable at last ledger check
            </p>
            <Badge status={stream.status} />
          </div>

          <p className="mt-3 break-all text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
            {funds ? formatAmount(funds.claimable) : '—'}
            <span className="ml-3 text-2xl font-normal text-slate-400">{tokenSymbol}</span>
          </p>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
            <span>{funds?.settled ? 'Settled' : funds?.accrued != null ? `${formatAmount(funds.accrued)} ${tokenSymbol} accrued` : funds === undefined ? 'Reading ledger balance…' : 'Ledger balance unavailable'}</span>
            <span>{formatAmount(stream.rate_per_second)} {tokenSymbol}/sec</span>
          </div>
        </div>
      </div>

      {(isSender || isRecipient) && !funds?.settled && stream.status !== 'Cancelled' && stream.status !== 'Completed' && (
        <div className="flex flex-wrap gap-2">
          {isRecipient && <>
            <Button onClick={e => review('Withdraw', e.currentTarget)} disabled={!!txLoading || !funds?.claimable || !asset}>Review withdrawal</Button>
            <Button variant="outline" onClick={e => review('Transfer', e.currentTarget)} disabled={!!txLoading}>Rotate wallet</Button>
          </>}
          {isSender && <>
            <Button onClick={e => review('Top up', e.currentTarget)} disabled={!!txLoading || !asset}>Top up stream</Button>
            {stream.status === 'Paused'
              ? <Button variant="outline" disabled={!!txLoading} onClick={() => run('Resume', () => contract.resumeStream(streamId, address!, sign))}>Resume stream</Button>
              : <Button variant="outline" disabled={!!txLoading} onClick={() => run('Pause', () => contract.pauseStream(streamId, address!, sign))}>Pause stream</Button>}
            <Button variant="outline" disabled={!!txLoading} onClick={e => review('Cancel', e.currentTarget)}>Cancel stream</Button>
          </>}
        </div>
      )}
      {!action && txLoading && <p role="status" className="text-sm text-slate-300">Waiting for wallet and ledger confirmation…</p>}
      {confirmed && <p role="status" className="text-sm text-emerald-300">{confirmed}</p>}
      {!action && txError && <p role="alert" className="break-words text-sm text-red-300">{txError}</p>}

      <MilestoneTimeline stream={stream} />

      {/* Details Grid */}
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-y border-slate-700 py-5 sm:grid-cols-2">
        {[
          { label: 'Maintainer (Sender)', value: stream.sender, mono: true },
          { label: 'Contributor (Recipient)', value: stream.recipient, mono: true },
          { label: 'Token Contract', value: stream.token },
          { label: 'Total Deposit', value: `${formatAmount(stream.deposit)} ${tokenSymbol}` },
          { label: 'Indexed Withdrawals', value: `${formatAmount(stream.withdrawn)} ${tokenSymbol}` },
          { label: 'Rate per Second', value: `${formatAmount(stream.rate_per_second)} ${tokenSymbol}` },
        ].map(({ label, value, mono }) => (
          <div key={label} className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className={`mt-1 break-all text-sm text-slate-200 ${mono ? 'font-mono' : 'font-medium'}`}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* On-Chain Contributor Payout Audit Trail */}
      <div className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-6">
        <h3 className="text-base font-bold text-white">On-Chain Payout & Event Ledger</h3>
        <p className="mt-1 text-xs text-slate-400">
          Immutable audit trail of all contributor withdrawals, maintainer top-ups, and state changes.
        </p>

        {events.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-700/60 py-8 text-center text-xs text-slate-500">
            No events indexed yet. Events poll from Soroban RPC every 5 seconds.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-700 text-slate-400">
                <tr>
                  <th className="py-2.5 font-medium">Event</th>
                  <th className="py-2.5 font-medium">Actor</th>
                  <th className="py-2.5 font-medium">Amount</th>
                  <th className="py-2.5 font-medium">Date</th>
                  <th className="py-2.5 font-medium">Transaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {events.map((ev) => (
                  <tr key={ev.id} className="text-slate-300">
                    <td className="py-3 font-semibold">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] ${
                          ev.event_type === 'WITHDRAW'
                            ? 'bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20'
                            : ev.event_type === 'TOP_UP'
                            ? 'bg-cyan-500/10 text-cyan-400 ring-1 ring-cyan-500/20'
                            : ev.event_type === 'CREATED'
                            ? 'bg-violet-500/10 text-violet-400 ring-1 ring-violet-500/20'
                            : 'bg-slate-700/40 text-slate-300'
                        }`}
                      >
                        {ev.event_type}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-slate-400">
                      {ev.actor ? shortAddress(ev.actor) : '—'}
                    </td>
                    <td className="py-3 tabular-nums font-medium text-white">
                      {ev.amount !== '0' ? `${formatAmount(ev.amount)} ${tokenSymbol}` : '—'}
                    </td>
                    <td className="py-3 text-slate-400">{new Date(ev.created_at).toLocaleString()}</td>
                    <td className="py-3">
                      {ev.tx_hash ? (
                        <a
                          href={`${EXPLORER_URL}/tx/${ev.tx_hash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-violet-400 hover:underline"
                        >
                          {ev.tx_hash.slice(0, 8)}…
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={!!action} onOpenChange={open => { if (!open && !txLoading) setAction(null); }}>
        <DialogContent
          role={action === 'Cancel' ? 'alertdialog' : 'dialog'}
          onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus(); }}
          onOpenAutoFocus={event => {
            if (action === 'Cancel') { event.preventDefault(); closeButton.current?.focus(); }
          }}>
          <DialogTitle className="text-xl font-semibold">
            {action === 'Cancel' ? 'Cancel and settle this stream?' : action === 'Top up' ? 'Top up stream' :
              action === 'Transfer' ? 'Rotate payout wallet' : 'Review withdrawal'}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-slate-300">
            {action === 'Cancel' ? 'The contract pays accrued funds to the recipient and returns the remainder to the sender. This ends the stream.' :
             action === 'Withdraw' ? 'Withdraw all funds claimable when the transaction executes. The amount may increase as the stream accrues.' :
             action === 'Transfer' ? 'The new recipient will have the right to withdraw from this stream.' :
             'Add a deposit at the current rate to extend the end date by whole seconds.'}
          </DialogDescription>
          <dl className="space-y-2 rounded-lg bg-slate-950 p-3 text-sm">
            {[
              ['Network', network], ['Token', `${tokenSymbol} · ${stream.token}`], ['Recipient', stream.recipient],
              ...(action === 'Withdraw' ? [['Currently claimable', funds ? `${formatAmount(funds.claimable)} ${tokenSymbol}` : 'Unavailable']] : []),
              ...(action === 'Cancel' ? [['Refund address', stream.sender]] : []),
            ].map(([name, value]) => <div key={name}>
              <dt className="text-xs text-slate-400">{name}</dt><dd className="break-all">{value}</dd>
            </div>)}
          </dl>
          <form className="grid gap-4" onSubmit={event => {
            event.preventDefault();
            if (!address || txLoading) return;
            if (action === 'Top up') void handleTopUp(event);
            if (action === 'Transfer') void handleTransfer(event);
            if (action === 'Cancel') void run('Cancellation', () => contract.cancelStream(streamId, address, sign));
            if (action === 'Withdraw') void run('Withdrawal', async () => {
              if (!(await readStreamFunds(stream.stream_id)).claimable) throw new Error('No funds are currently claimable.');
              await contract.withdraw(streamId, address, sign);
            });
          }}>
            {action === 'Top up' && <div>
              <label htmlFor={topUpInputId} className="mb-1 block text-sm">Additional deposit ({tokenSymbol})</label>
              <Input id={topUpInputId} inputMode="decimal" value={topUpAmount} onChange={e => setTopUpAmount(e.target.value)} required />
            </div>}
            {action === 'Transfer' && <div>
              <label htmlFor={transferInputId} className="mb-1 block text-sm">New recipient address</label>
              <Input id={transferInputId} value={newRecipient} onChange={e => setNewRecipient(e.target.value)} required />
            </div>}
            {txError && <p role="alert" className="break-words text-sm text-red-300">{txError}</p>}
            {txLoading && <p role="status" className="text-sm text-slate-300">Waiting for wallet and ledger confirmation…</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <Button ref={closeButton} variant="outline" onClick={() => setAction(null)} disabled={!!txLoading}>Back</Button>
              <Button type="submit" variant={action === 'Cancel' ? 'destructive' : 'default'} disabled={!!txLoading || (action === 'Withdraw' && !funds?.claimable)}>
                {action === 'Cancel' ? 'Cancel and settle' : action === 'Transfer' ? 'Transfer rights' : action === 'Withdraw' ? 'Withdraw all' : 'Deposit and extend'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
