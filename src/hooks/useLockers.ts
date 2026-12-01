"use client";

import { useEffect, useState, useRef } from "react";
import {
  fetchLockers as fetchLockersFromService,
  subscribeToLockers,
} from "@/services/lockers.service";
import type { Locker } from "@/types/locker";

export const useLockers = () => {
  const [lockers, setLockers] = useState<Locker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isMounted = useRef(true);

  const fetchLockers = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchLockersFromService();
      if (!isMounted.current) return;
      setLockers(data);
    } catch (serviceError) {
      if (!isMounted.current) return;
      const message =
        serviceError instanceof Error ? serviceError.message : "Failed to fetch lockers";
      setError(message);
    }

    if (isMounted.current) {
      setLoading(false);
    }
  };

  useEffect(() => {
    isMounted.current = true;

    fetchLockers();

    const unsubscribe = subscribeToLockers({
      onInsert: (newData) => {
        setLockers((prev) =>
          [...prev, newData].sort((a, b) => a.locker_number - b.locker_number)
        );
      },
      onUpdate: (newData) => {
        setLockers((prev) =>
          prev.map((item) => (item.id === newData.id ? { ...item, ...newData } : item))
        );
      },
      onDelete: (oldData) => {
        setLockers((prev) => prev.filter((item) => item.id !== oldData.id));
      },
    });

    return () => {
      isMounted.current = false;
      unsubscribe();
    };
  }, []);

  return {
    lockers,
    loading,
    error,
    refresh: fetchLockers,
  };
};
