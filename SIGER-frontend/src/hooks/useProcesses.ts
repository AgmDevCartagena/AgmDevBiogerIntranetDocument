import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import type { Process } from '@/models/Process';

export function useProcesses() {
  const [processes, setProcesses] = useState<Process[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Process[]>('/processes')
      .then((data) => {
        if (!cancelled) setProcesses(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { processes, loading, error };
}

export function useProcess(slug: string | undefined) {
  const [processState, setProcessState] = useState<{
    slug: string;
    process: Process;
  } | null>(null);
  const [errorState, setErrorState] = useState<{
    slug: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    apiFetch<Process>(`/processes/${slug}`)
      .then((data) => {
        if (!cancelled) {
          setProcessState({ slug, process: data });
          setErrorState(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorState({ slug, message: err.message });
          console.error(err);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const process =
    processState && processState.slug === slug ? processState.process : null;
  const error =
    errorState && errorState.slug === slug ? errorState.message : null;
  const loading = Boolean(slug) && !process && !error;

  return { process, loading, error };
}
