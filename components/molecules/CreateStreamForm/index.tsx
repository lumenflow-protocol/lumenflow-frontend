import { useState, useId } from 'react';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Networks, StrKey } from '@stellar/stellar-sdk';
import { ledgerTimestamp } from '../../../lib/stream-reads';
import { formatUnits, streamSchedule } from '../../../lib/stream-amounts';
import { useAssetInfo } from '../../../hooks/useStreamBalance';
import { contract } from '../../../lib/contract';
import { NETWORK_PASSPHRASE, STREAM_TOKEN_CONTRACTS } from '../../../lib/constants';
import { useWallet } from '../../../hooks/useWallet';

interface Props {
  onSuccess: (txHash: string) => void;
}

export function CreateStreamForm({ onSuccess }: Props) {
  const { address, connected, sign } = useWallet();
  const recipientId = useId();
  const titleId = useId();
  const depositId = useId();
  const durationId = useId();
  const cliffDaysId = useId();

  const [form, setForm] = useState({
    title: '',
    recipient: '',
    deposit: '',
    durationDays: '30',
    hasCliff: false,
    cliffDays: '7',
  });

  const [tokenType, setTokenType] = useState<keyof typeof STREAM_TOKEN_CONTRACTS | 'Custom'>('XLM');
  const [customToken, setCustomToken] = useState('');
  const tokenAddress = tokenType === 'Custom' ? customToken.trim() : STREAM_TOKEN_CONTRACTS[tokenType];
  const asset = useAssetInfo(tokenAddress);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
  };

  let schedule: ReturnType<typeof streamSchedule> | null = null;
  let scheduleError = '';
  if (asset && form.deposit && form.durationDays) {
    try {
      schedule = streamSchedule(form.deposit, asset.decimals, form.durationDays, form.hasCliff ? form.cliffDays : null);
    } catch (err) {
      scheduleError = err instanceof Error ? err.message : 'Invalid schedule.';
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address || !connected || !tokenAddress || !schedule) return;
    setError(null);
    setLoading(true);
    try {
      const { deposit, rate: ratePerSecond, duration, cliffOffset } = schedule;
      const now = await ledgerTimestamp();
      if (now + duration >= (1n << 64n)) throw new Error('End time exceeds the contract range.');
      const cliffTime = cliffOffset ? now + cliffOffset : 0n;

      const result = await contract.createStream(
        address,
        form.recipient.trim(),
        tokenAddress,
        deposit,
        ratePerSecond,
        duration,
        cliffTime,
        form.title.trim() || 'Contributor Stream',
        sign,
      );
      onSuccess(result.hash);
    } catch (err: any) {
      setError(err?.message ?? 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" aria-busy={loading}>
      {/* Title / GitHub Issue Memo */}
      <div>
        <label htmlFor={titleId} className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-300">
          <span>Stream title</span>
          <span className="text-xs text-slate-400">Issue or milestone</span>
        </label>
        <Input
          id={titleId}
          type="text"
          placeholder="Issue #42: Build indexer pagination & retry logic"
          value={form.title}
          onChange={set('title')}
          required
          className="mt-1"
        />
      </div>

      {/* Recipient Address */}
      <div>
        <label htmlFor={recipientId} className="mb-1.5 block text-sm font-medium text-slate-300">
          Recipient address
        </label>
        <Input
          id={recipientId}
          type="text"
          placeholder="G..."
          value={form.recipient}
          onChange={set('recipient')}
          required
          className="mt-1"
        />
      </div>

      {/* Token & Amount Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-300">
            Token Asset
          </label>
          <div className="flex gap-2">
            {(['XLM', 'USDC', 'Custom'] as const).map((t) => (
              <Button
                type="button"
                key={t}
                aria-pressed={tokenType === t}
                onClick={() => setTokenType(t)}
                variant={tokenType === t ? 'default' : 'outline'}
                className="flex-1"
              >
                {t}
              </Button>
            ))}
          </div>
          {tokenType === 'Custom' && (
            <label className="mt-2 block text-xs text-slate-300">
              Token contract address
              <Input value={customToken} onChange={e => setCustomToken(e.target.value)} required
                className="mt-1 font-mono" />
            </label>
          )}
          <p aria-live="polite" className="mt-2 break-all text-xs text-slate-400">
            {tokenAddress && StrKey.isValidContract(tokenAddress)
              ? <>Token contract <code>{tokenAddress}</code>{asset === undefined ? ' · Reading token metadata…' : !asset ? ' · Token metadata unavailable.' : ''}</>
              : tokenType === 'Custom' ? 'Enter a valid contract address.' : 'USDC is unavailable on this network. Select another asset.'}
          </p>
        </div>

        <div>
          <label htmlFor={depositId} className="mb-1.5 block text-sm font-medium text-slate-300">
            Total Deposit ({asset?.symbol ?? tokenType})
          </label>
          <Input
            id={depositId}
            type="number"
            min="0"
            step="any"
            placeholder="259.2"
            value={form.deposit}
            onChange={set('deposit')}
            required
            className="mt-1"
          />
        </div>
      </div>

      {/* Duration */}
      <div>
        <label htmlFor={durationId} className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-300">
          <span>Duration</span>
          <span className="text-xs text-slate-300">Days</span>
        </label>
        <div className="grid grid-cols-4 gap-2">
          {['7', '14', '30', '90'].map((d) => (
            <Button
              type="button"
              key={d}
              onClick={() => setForm((f) => ({ ...f, durationDays: d }))}
              variant={form.durationDays === d ? 'default' : 'outline'}
              aria-pressed={form.durationDays === d}
            >
              {d} Days
            </Button>
          ))}
        </div>
        <Input
          id={durationId}
          type="number"
          min="0.1"
          step="any"
          placeholder="Custom days"
          value={form.durationDays}
          onChange={set('durationDays')}
          required
          className="mt-1"
        />
      </div>

      {/* Milestone Cliff Vesting Toggle */}
      <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-4">
        <label className="flex cursor-pointer items-center justify-between">
          <div>
            <span className="text-sm font-semibold text-slate-200">Milestone Review Cliff</span>
            <p className="mt-0.5 text-xs text-slate-400">
              Lock funds until a review date before contributor can withdraw
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.hasCliff}
            onChange={set('hasCliff')}
            className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-violet-600 focus:ring-violet-500"
          />
        </label>

        {form.hasCliff && (
          <div className="mt-4 border-t border-slate-800 pt-3">
            <label htmlFor={cliffDaysId} className="mb-1 block text-xs font-medium text-slate-300">
              Cliff Duration (Days before initial withdrawal unlocks)
            </label>
            <Input
              id={cliffDaysId}
              type="number"
              min="0.1"
              max={form.durationDays || '365'}
              step="any"
              placeholder="7"
              value={form.cliffDays}
              onChange={set('cliffDays')}
              className="mt-1"
            />
            <p className="mt-1 text-xs text-slate-400">
              Contributor can claim full accrued amount once {form.cliffDays || '0'} days elapse.
            </p>
          </div>
        )}
      </div>

      {/* Live Budget Breakdown Preview */}
      {schedule && asset && (
        <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Streaming schedule
          </p>
          <p className="mt-1 break-all text-xs text-slate-300">
            {asset.symbol} · {NETWORK_PASSPHRASE === Networks.PUBLIC ? 'Mainnet' : 'Testnet'}
            {form.recipient.trim() && <> · To {form.recipient.trim()}</>}
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Per Second</p>
              <p className="mt-0.5 break-all text-sm font-bold text-white tabular-nums">
                {formatUnits(schedule.rate, asset.decimals)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Total Deposit</p>
              <p className="mt-0.5 break-all text-sm font-bold text-white tabular-nums">
                {formatUnits(schedule.deposit, asset.decimals)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Duration (seconds)</p>
              <p className="mt-0.5 break-all text-sm font-bold text-white tabular-nums">
                {schedule.duration.toString()}
              </p>
            </div>
          </div>
        </div>
      )}

      {(error || scheduleError) && (
        <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400 ring-1 ring-red-500/20">
          {scheduleError || error}
        </p>
      )}

      <Button
        type="submit"
        disabled={loading || !connected || !schedule}
        className="w-full"
      >
        {loading ? 'Waiting for wallet and ledger…' : 'Start Contributor Stream'}
      </Button>

      {!connected && (
        <p className="text-center text-xs text-slate-400">Connect Freighter to create a stream</p>
      )}
    </form>
  );
}
