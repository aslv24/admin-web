"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentSession } from "@/services/auth.service";
import { fetchUserRole } from "@/services/users.service";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const dispatch = async () => {
      const session = await getCurrentSession();

      if (!session) {
        router.push("/login");
      } else {
        let role = session.user.app_metadata?.role as string | undefined;

        if (!role) {
          role = (await fetchUserRole(session.user.id)) ?? "staff";
        }

        if (role === "admin") {
          router.push("/admin/dashboard");
        } else {
          router.push("/staff");
        }
      }
    };
    dispatch();
  }, [router]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-accent border-t-transparent" />
    </div>
  );
}
