import type { AppProps } from 'next/app';
import { Navbar } from '../components/organisms/navbar';
import { WalletContext, useWalletSession } from '../hooks/useWallet';
import '../styles/globals.css';

export default function App({ Component, pageProps }: AppProps) {
  const wallet = useWalletSession();
  return (
    <WalletContext.Provider value={wallet}>
      <div className="min-h-screen bg-slate-950 text-white">
        <Navbar />
        <main className="mx-auto max-w-6xl px-6 py-10">
          <Component {...pageProps} />
        </main>
      </div>
    </WalletContext.Provider>
  );
}
