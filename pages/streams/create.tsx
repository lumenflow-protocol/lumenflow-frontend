import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import { CreateStreamForm } from '../../components/molecules/CreateStreamForm';

export default function CreateStream() {
  const [hash, setHash] = useState('');

  return (
    <>
      <Head>
        <title>Create Stream · LumenFlow</title>
      </Head>

      <div className="mx-auto max-w-lg">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">Create a stream</h1>
          <p className="mt-2 text-sm text-slate-400">
            Fund a recipient at a fixed rate. Add a review cliff to delay the first withdrawal.
          </p>
        </div>

        {hash ? <section role="status" className="space-y-3 rounded-xl border border-emerald-600 p-5">
          <h2 className="font-semibold text-emerald-300">Stream confirmed</h2>
          <p className="text-sm">The stream will appear on your dashboard after the indexer catches up.</p>
          <p className="break-all font-mono text-xs text-slate-300">{hash}</p>
          <Link href="/dashboard" className="inline-block text-violet-300 underline">View dashboard</Link>
        </section> : <div className="rounded-xl border border-slate-700 bg-slate-900/70 p-5 sm:p-6">
          <CreateStreamForm onSuccess={setHash} />
        </div>}
      </div>
    </>
  );
}
