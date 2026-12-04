import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../lib/api';

let cache = { items: null, promise: null };
const listeners = new Set();

function load(force = false) {
  if (force) cache = { items: null, promise: null };
  if (cache.items) return Promise.resolve(cache.items);
  if (cache.promise) return cache.promise;
  cache.promise = api
    .get('/account-heads', { params: { limit: 500, sort: 'name' } })
    .then(({ data }) => {
      const items = data?.data || [];
      cache.items = items;
      return items;
    })
    .catch(() => {
      cache.promise = null;
      return [];
    });
  return cache.promise;
}

export function invalidateAccountHeads() {
  cache = { items: null, promise: null };
  listeners.forEach((listener) => listener());
}

export function headParentId(item) {
  return item?.parentId?._id || item?.parentId || null;
}

export default function useAccountHeads() {
  const [items, setItems] = useState(cache.items || []);
  const [loading, setLoading] = useState(!cache.items);

  useEffect(() => {
    let cancelled = false;

    const sync = () => {
      setLoading(!cache.items);
      load().then((list) => {
        if (cancelled) return;
        setItems(list);
        setLoading(false);
      });
    };

    listeners.add(sync);
    sync();

    return () => {
      cancelled = true;
      listeners.delete(sync);
    };
  }, []);

  const refresh = useCallback(async () => {
    invalidateAccountHeads();
    return load();
  }, []);

  const heads = useMemo(() => items.filter((item) => !headParentId(item)), [items]);

  const childrenOf = useCallback(
    (parentId) => {
      if (!parentId) return [];
      return items.filter((item) => String(headParentId(item)) === String(parentId));
    },
    [items]
  );

  const byId = useMemo(() => {
    const map = new Map();
    items.forEach((item) => map.set(String(item._id), item));
    return map;
  }, [items]);

  return {
    items,
    heads,
    loading,
    childrenOf,
    getById: (id) => byId.get(String(id)) || null,
    refresh,
  };
}
