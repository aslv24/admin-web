import { getAccessToken } from "@/services/auth.service";

export class SuperAdminRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "SuperAdminRequestError";
  }
}

export async function fetchSuperAdminJson<T>(path: string): Promise<T> {
  const token = await getAccessToken();
  if (!token) throw new SuperAdminRequestError("Your session has expired. Please sign in again.", 401);

  const response = await fetch(path, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new SuperAdminRequestError(
      typeof body.error === "string" ? body.error : "Super Admin data could not be loaded.",
      response.status
    );
  }
  return body as T;
}
