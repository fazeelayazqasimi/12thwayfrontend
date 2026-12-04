import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';

export default function useLookups(fields = []) {
  const endpoints = useMemo(() => {
    const set = new Set();
    fields.forEach((field) => {
      if ((field.type === 'relation') && field.endpoint) set.add(field.endpoint);
    });
    return Array.from(set);
  }, [fields]);

  const key = endpoints.join('|');
  const [lookups, setLookups] = useState({});
  const [loading, setLoading] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!endpoints.length) {
      setLookups({});
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all(
      endpoints.map((endpoint) =>
        api
          .get(endpoint)
          .then(({ data }) => {
            const payload = data?.data;
            const items = Array.isArray(payload) ? payload : payload?.items || [];
            return [endpoint, items];
          })
          .catch(() => [endpoint, []])
      )
    ).then((entries) => {
      if (cancelled) return;
      setLookups(Object.fromEntries(entries));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  const refresh = useCallback(() => setTick((value) => value + 1), []);

  return { lookups, loading, refresh };
}
