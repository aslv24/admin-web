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
        const token = session.access_token;
        if (token) {
          const platformResponse = await fetch("/api/super-admin", {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          if (platformResponse.ok) {
            router.replace("/super-admin");
            return;
          }
        }

        const role = await fetchUserRole(session.user.id);
        if (role === "branch_admin") {
          router.push("/admin/dashboard");
        } else if (role === "staff") {
          router.push("/staff");
        } else {
          router.replace("/login");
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
