const { createServiceClient, getEnv } = require("../db/_supabase");

const supabase = createServiceClient();

async function checkAndFixTriggers() {
  console.log("--- Checking for broken triggers ---");

  const { error: rpcError } = await supabase.rpc("get_triggers");
  if (rpcError) {
    console.log("Could not list triggers using RPC; continuing with fallback checks.");
  }

  console.log("\n--- Attempting profiles table creation via RPC ---");

  const supabaseUrl = getEnv("SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sql: `CREATE TABLE IF NOT EXISTS public.profiles (
        id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
        name TEXT,
        role TEXT DEFAULT 'staff',
        venue_id UUID,
        created_at TIMESTAMP DEFAULT NOW()
      );`,
    }),
  });

  console.log("Response status:", response.status);

  console.log("\n--- Testing user creation ---");
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: `fixtest${Date.now()}@mail.com`,
    password: "test1234!",
    email_confirm: true,
    user_metadata: { name: "Fix Test" },
    app_metadata: { role: "staff" },
  });

  if (authError) {
    console.error("Still failing:", authError.message);
    console.log("\nRun this SQL in Supabase SQL Editor:");
    console.log(`
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  role TEXT DEFAULT 'staff',
  created_at TIMESTAMP DEFAULT NOW()
);
    `);
    return;
  }

  console.log("User creation check passed. User ID:", authData.user.id);
  await supabase.auth.admin.deleteUser(authData.user.id);
  console.log("Cleaned up test user.");
}

checkAndFixTriggers().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
