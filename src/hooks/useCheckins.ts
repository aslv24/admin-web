"use client";

import { useEffect, useState, useRef } from "react";
import {
  fetchCheckins as fetchCheckinsFromService,
  subscribeToCheckins,
} from "@/services/checkins.service";
import type { Checkin } from "@/types/checkin";

export const useCheckins = () => {
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isMounted = useRef(true);

  const fetchCheckins = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchCheckinsFromService();
      if (!isMounted.current) return;
      setCheckins(data);
    } catch (serviceError) {
      if (!isMounted.current) return;
      const message =
        serviceError instanceof Error ? serviceError.message : "Failed to fetch check-ins";
      setError(message);
    }

    if (isMounted.current) {
      setLoading(false);
    }
  };

  useEffect(() => {
    isMounted.current = true;

    fetchCheckins();

    const unsubscribe = subscribeToCheckins({
      onInsert: (newData) => {
        setCheckins((prev) => [newData, ...prev]);
      },
      onUpdate: (newData) => {
        setCheckins((prev) =>
          prev.map((item) => (item.id === newData.id ? { ...item, ...newData } : item))
        );
      },
      onDelete: (oldData) => {
        setCheckins((prev) => prev.filter((item) => item.id !== oldData.id));
      },
    });

    return () => {
      isMounted.current = false;
      unsubscribe();
    };
  }, []);

  return {
    checkins,
    loading,
    error,
    refresh: fetchCheckins,
  };
};
