import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

type AdminAuthorizationResult =
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse };

function getBearerToken(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader) return null;

  const [scheme, token] = authHeader.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;

  return token;
}

async function authorizeAdmin(req: NextRequest): Promise<AdminAuthorizationResult> {
  try {
    const accessToken = getBearerToken(req);

    if (!accessToken) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      };
    }

    const role =
      user.app_metadata?.role ||
      (
        await supabaseAdmin
          .from("users")
          .select("role")
          .eq("id", user.id)
          .maybeSingle()
      ).data?.role;

    if (role !== "admin") {
      return {
        ok: false,
        response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
      };
    }

    return { ok: true, userId: user.id };
  } catch (err) {
    console.error("AUTH ERROR:", err);
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const authorization = await authorizeAdmin(req);
    if (!authorization.ok) return authorization.response;

    const { name, email, role, venue_id } = await req.json();

    if (!name || !email || !role) {
      return NextResponse.json(
        { error: "Name, Email and Role are required" },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
    }

    const allowedRoles = ["admin", "staff"];
    if (!allowedRoles.includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const { data: existingUser } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json({ error: "Email already exists" }, { status: 400 });
    }

    const password =
      email.split("@")[0].slice(0, 4) + Math.floor(1000 + Math.random() * 9000);

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
        app_metadata: { role },
      });

    if (authError) {
      console.error("AUTH ERROR:", authError);
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    const resolvedVenueId = venue_id || process.env.DEFAULT_VENUE_ID;
    if (!resolvedVenueId) {
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json({ error: "Venue ID is required" }, { status: 400 });
    }

    const { error: dbError } = await supabaseAdmin.from("users").insert({
      id: authData.user.id,
      name,
      email,
      role,
      venue_id: resolvedVenueId,
    });

    if (dbError) {
      console.error("DB ERROR:", dbError);
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json({ error: dbError.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      email,
      password,
      userId: authData.user.id,
    });
  } catch (err) {
    console.error("SERVER ERROR:", {
      message: err instanceof Error ? err.message : err,
    });

    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authorization = await authorizeAdmin(req);
    if (!authorization.ok) return authorization.response;

    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Staff ID is required" }, { status: 400 });
    }

    const { error: dbError } = await supabaseAdmin
      .from("users")
      .delete()
      .eq("id", id);

    if (dbError) {
      console.error("DB DELETE ERROR:", dbError);
      return NextResponse.json({ error: dbError.message }, { status: 400 });
    }

    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (authError) {
      console.error("AUTH DELETE ERROR:", authError);
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE ERROR:", {
      message: err instanceof Error ? err.message : err,
    });

    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
