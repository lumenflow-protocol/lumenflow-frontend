import { useEffect, useState } from 'react';
import type { Stream } from '../../../lib/api';

function deadlineLabel(seconds: number) {
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ${minutes % 60}m` : `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

const dateFormat = new Intl.DateTimeFormat('en', {
  timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export function MilestoneTimeline({ stream, compact = false }: { stream: Stream; compact?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  const cliff = Number(stream.cliff_time);
  const end = Number(stream.stop_time);
  const terminal = stream.status === 'Completed' || stream.status === 'Cancelled';
  useEffect(() => {
    const update = () => setNow(Math.floor(Date.now() / 1000));
    update();
    if (terminal || stream.status === 'Paused' || Math.max(cliff, end) <= Date.now() / 1000) return;
    const clock = setInterval(update, 10_000);
    return () => clearInterval(clock);
  }, [terminal, cliff, end, stream.status]);
  const untilCliff = now === null ? null : cliff - now;
  const phase = terminal || stream.status === 'Paused' ? stream.status :
    cliff && untilCliff === null ? 'Checking cliff' :
    untilCliff !== null && untilCliff > 0 ? `Cliff unlocks in ${deadlineLabel(untilCliff)}` : now !== null && now >= end ? 'Schedule ended' : 'Streaming';

  if (compact) return <p className="mt-3 text-xs font-medium text-slate-300">{phase}</p>;
  const steps: [string, number][] = [['Start', Number(stream.start_time)]];
  if (cliff) steps.push(['Review cliff', cliff]);
  steps.push(['Scheduled end', end]);
  return <section aria-label="Stream timeline" className="rounded-xl border border-slate-700 px-5 py-4">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="font-semibold text-white">Stream timeline</h2>
      <span className="text-sm text-violet-300">{phase}</span>
    </div>
    <ol className="mt-4 flex flex-col gap-3 sm:flex-row">
      {steps.map(([label, timestamp]) => {
        const date = new Date(timestamp * 1000);
        const valid = Number.isFinite(date.getTime());
        return <li className="flex-1 border-t border-slate-600 pt-2" key={label}>
          <span className="block text-sm font-medium text-slate-100">{label}</span>
          {valid ? <time className="text-xs text-slate-300" dateTime={date.toISOString()}>{dateFormat.format(date)} UTC</time> : 'Unavailable'}
        </li>;
      })}
    </ol>
  </section>;
}
