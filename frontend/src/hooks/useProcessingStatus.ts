import { useState, useEffect, useRef } from 'react';
import { getContentStatus, MaterialStatus, ProcessingStatus } from '../services/content-service';

const TERMINAL_STATES: ProcessingStatus[] = ['completed', 'failed'];
const POLL_INTERVAL_MS = 4000;

interface UseProcessingStatusResult {
  status: ProcessingStatus | null;
  title: string | null;
  errorMessage: string | null;
  isLoading: boolean;
}

export function useProcessingStatus(materialId: number | null): UseProcessingStatusResult {
  const [data, setData]       = useState<MaterialStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (materialId === null) return;

    let cancelled = false;

    async function fetchStatus() {
      try {
        const result = await getContentStatus(materialId!);
        if (!cancelled) {
          setData(result);
          setIsLoading(false);
          // Stop polling once a terminal state is reached
          if (TERMINAL_STATES.includes(result.processing_status)) {
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
          }
        }
      } catch {
        if (!cancelled) setIsLoading(false);
      }
    }

    setIsLoading(true);
    fetchStatus();

    intervalRef.current = setInterval(fetchStatus, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [materialId]);

  return {
    status:       data?.processing_status ?? null,
    title:        data?.title ?? null,
    errorMessage: data?.error_message ?? null,
    isLoading,
  };
}
