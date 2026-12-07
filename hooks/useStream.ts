import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';

function useQuery<T>(load: () => Promise<T> | undefined) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ load: typeof load; revision: number; data?: T; failed?: boolean }>();
  useEffect(() => {
    let active = true;
    load()?.then(data => {
      if (active) setResult({ load, revision, data });
    }).catch(() => {
      if (active) setResult({ load, revision, failed: true });
    });
    return () => { active = false; };
  }, [load, revision]);
  const current = result?.load === load ? result : undefined;
  return {
    data: current?.data,
    loading: current?.revision !== revision,
    failed: current?.failed,
    refetch: useCallback(() => setRevision(value => value + 1), []),
  };
}

export function useStream(id: string | undefined) {
  const query = useQuery(useCallback(() => id ? api.getStream(id) : undefined, [id]));
  return { stream: query.data ?? null, loading: query.loading, error: query.failed ? 'Could not load this stream.' : null, refetch: query.refetch };
}

export function useStreamEvents(id: string | undefined) {
  const query = useQuery(useCallback(() => id ? api.getStreamEvents(id) : undefined, [id]));
  return { events: query.data ?? [], loading: Boolean(id) && query.loading, refetchEvents: query.refetch };
}

type Filters = { status?: string; search?: string };

export function useStreamsBySender(address: string | null, { status, search }: Filters = {}) {
  const query = useQuery(useCallback(() => address ? api.getStreamsBySender(address, { status, search }) : undefined, [address, status, search]));
  return { streams: query.data ?? [], loading: Boolean(address) && query.loading, refetch: query.refetch };
}

export function useStreamsByRecipient(address: string | null, { status, search }: Filters = {}) {
  const query = useQuery(useCallback(() => address ? api.getStreamsByRecipient(address, { status, search }) : undefined, [address, status, search]));
  return { streams: query.data ?? [], loading: Boolean(address) && query.loading, refetch: query.refetch };
}

export function useAddressStats(address: string | null) {
  const query = useQuery(useCallback(() => address ? api.getAddressStats(address) : undefined, [address]));
  return { stats: query.data ?? null, loading: Boolean(address) && query.loading };
}
