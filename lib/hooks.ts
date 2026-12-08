"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";

/** Carga un endpoint GET y expone {data, loading, error, reload}. path=null no carga. */
export function useApi<T = any>(path: string | null, initial: T = [] as any) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    setError(null);
    try {
      setData(await api<T>(path));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, loading, error, reload };
}
