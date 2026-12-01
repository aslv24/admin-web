import { supabase } from "@/lib/supabase/client";
import type { Locker } from "@/types/locker";

type LockerSubscriptionHandlers = {
  onInsert: (locker: Locker) => void;
  onUpdate: (locker: Locker) => void;
  onDelete: (locker: Locker) => void;
};

export async function fetchLockers(): Promise<Locker[]> {
  const { data, error } = await supabase
    .from("lockers")
    .select("*")
    .order("locker_number", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export function subscribeToLockers({
  onInsert,
  onUpdate,
  onDelete,
}: LockerSubscriptionHandlers): () => void {
  const channel = supabase
    .channel("lockers-realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "lockers" },
      (payload) => {
        const newData = payload.new as Locker;
        const oldData = payload.old as Locker;

        if (payload.eventType === "INSERT") {
          onInsert(newData);
        }

        if (payload.eventType === "UPDATE") {
          onUpdate(newData);
        }

        if (payload.eventType === "DELETE") {
          onDelete(oldData);
        }
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
