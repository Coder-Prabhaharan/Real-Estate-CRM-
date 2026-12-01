import { useCallback, useEffect, useRef, useState } from 'react';
import { apiMessage } from '../api/client';

/**
 * Small data-fetching hook that keeps loading / error / data states consistent
 * across every page and guards against out-of-order responses.
 */
export function useQuery(fetcher, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState('');
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const result = await fetcherRef.current();
      if (id === requestId.current) setData(result);
      return result;
    } catch (err) {
      if (id === requestId.current) setError(apiMessage(err));
      return null;
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (immediate) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, reload: run, setData };
}

/** Debounce any fast-changing value (search boxes, filters). */
export function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Wrap async submit handlers with busy + error plumbing. */
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const submit = useCallback(async (action, { onSuccess } = {}) => {
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      const result = await action();
      onSuccess?.(result);
      return result;
    } catch (err) {
      setError(apiMessage(err));
      const errors = err?.response?.data?.errors;
      if (errors && typeof errors === 'object') setFieldErrors(errors);
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, error, fieldErrors, submit, setError, setFieldErrors };
}
