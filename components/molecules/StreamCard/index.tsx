import Link from 'next/link';
import { Stream } from '../../../lib/api';
import { MilestoneTimeline } from '../MilestoneTimeline';
import { Badge } from '../../atoms/badge';
import { formatUnits } from '../../../lib/stream-amounts';
import { useAssetInfo, useStreamBalance } from '../../../hooks/useStreamBalance';

function shortAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function StreamCard({ stream, role }: { stream: Stream; role: 'sender' | 'recipient' }) {
  const funds = useStreamBalance(stream);
  const asset = useAssetInfo(stream.token);
  const formatAmount = (value: string | bigint) => formatUnits(value, asset?.decimals ?? 0);
  const counterparty = role === 'sender' ? stream.recipient : stream.sender;
  const label = role === 'sender' ? 'Contributor' : 'Maintainer';
  const tokenSymbol = asset?.symbol ?? 'base units';

  return (
    <Link href={`/streams/${stream.stream_id}`}>
      <div className="group relative overflow-hidden rounded-2xl bg-slate-800/60 p-5 ring-1 ring-slate-700/60 backdrop-blur transition hover:bg-slate-800/90 hover:ring-violet-500/40 hover:shadow-xl hover:shadow-violet-500/5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 overflow-hidden">
            <h3 className="truncate text-sm font-semibold text-white group-hover:text-violet-300 transition">
              {stream.title || `Stream #${stream.stream_id}`}
            </h3>
            <p className="text-xs text-slate-400">
              <span className="text-slate-500">{label}: </span>
              <span className="font-mono">{shortAddress(counterparty)}</span>
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Badge status={stream.status} />
          </div>
        </div>

        <div className="mt-4">
          <p className="break-all text-2xl font-bold text-white tabular-nums">
            {funds ? formatAmount(funds.claimable) : '—'}
            <span className="ml-1.5 text-sm font-normal text-slate-400">{tokenSymbol}</span>
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            claimable · {formatAmount(stream.deposit)} deposited
          </p>
        </div>

        <MilestoneTimeline stream={stream} compact />
        <div className="mt-4">
          <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
            <span>{funds?.settled ? 'Settled' : funds?.accrued != null ? `${formatAmount(funds.accrued)} accrued` : funds === undefined ? 'Reading ledger balance…' : 'Ledger balance unavailable'}</span>
            <span className="font-mono text-slate-400">{formatAmount(stream.rate_per_second)}/s</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
