
'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

export function useFetch<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  const refetch = useCallback(() => {
    setVersion((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!path) return;

    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError('');
      setData(null);

      try {
        const result = await api<T>(path!, {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : 'Request failed',
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [path, version]);

  return { data, loading, error, refetch };
}
