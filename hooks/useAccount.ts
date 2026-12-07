import { useWallet } from './useWallet';

export function useAccount() {
  const { address, displayName } = useWallet();
  return address && displayName ? { address, displayName } : null;
}
