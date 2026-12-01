import { supabase } from "@/lib/supabase/client";
import type { Checkin } from "@/types/checkin";

type CheckinSubscriptionHandlers = {
  onInsert: (checkin: Checkin) => void;
  onUpdate: (checkin: Checkin) => void;
  onDelete: (checkin: Checkin) => void;
};

export async function fetchCheckins(): Promise<Checkin[]> {
  const { data, error } = await supabase
    .from("checkins")
    .select("*, lockers(locker_number)")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export function subscribeToCheckins({
  onInsert,
  onUpdate,
  onDelete,
}: CheckinSubscriptionHandlers): () => void {
  const channel = supabase
    .channel("checkins-realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "checkins" },
      (payload) => {
        const newData = payload.new as Checkin;
        const oldData = payload.old as Checkin;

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
