import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getAddress, getNetworkDetails, isConnected, requestAccess, signTransaction } from '@stellar/freighter-api';
import { NETWORK_PASSPHRASE } from '../lib/constants';

const disconnectedKey = 'lumenflow-wallet-disconnected';

export function useWalletSession() {
  const [address, setAddress] = useState<string | null>(null);
  const [network, setNetwork] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0);

  const refresh = useCallback(async (interactive = false) => {
    const current = ++generation.current;
    try {
      if (!interactive && sessionStorage.getItem(disconnectedKey)) return;
      if (!(await isConnected()).isConnected) throw new Error('Open Freighter to connect a wallet.');
      const account = interactive ? await requestAccess() : await getAddress();
      if (account.error) throw new Error(account.error.message);
      const details = await getNetworkDetails();
      if (details.error) throw new Error(details.error.message);
      if (current !== generation.current) return;
      if (interactive) sessionStorage.removeItem(disconnectedKey);
      setAddress(account.address || null);
      setNetwork(details.networkPassphrase);
      setError('');
    } catch (cause) {
      if (current === generation.current) {
        setAddress(null);
        setNetwork(null);
        if (interactive) setError(cause instanceof Error ? cause.message : 'Could not connect Freighter.');
      }
    } finally {
      if (current === generation.current) setConnecting(false);
    }
  }, []);

  useEffect(() => {
    const onFocus = () => { void refresh(); };
    onFocus();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  const sign = async (xdr: string) => {
    const [account, details] = await Promise.all([getAddress(), getNetworkDetails()]);
    if (!address || account.error || account.address !== address) throw new Error('The wallet account changed. Reconnect before signing.');
    if (details.error || details.networkPassphrase !== NETWORK_PASSPHRASE) throw new Error('Switch Freighter to the selected LumenFlow network before signing.');
    const result = await signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE, address });
    if (result.error || !result.signedTxXdr) throw new Error(result.error?.message || 'Wallet signing was cancelled.');
    return result.signedTxXdr;
  };

  return {
    address, connected: Boolean(address), connecting, error, sign,
    displayName: address && `${address.slice(0, 4)}…${address.slice(-4)}`,
    mismatch: Boolean(address && network !== NETWORK_PASSPHRASE),
    connect: () => { setConnecting(true); void refresh(true); },
    disconnect: () => {
      generation.current++;
      sessionStorage.setItem(disconnectedKey, '1');
      setAddress(null); setNetwork(null); setError(''); setConnecting(false);
    },
  };
}

export const WalletContext = createContext<ReturnType<typeof useWalletSession> | null>(null);

export function useWallet() {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error('Wallet provider is missing.');
  return wallet;
}
