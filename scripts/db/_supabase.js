const { createClient } = require("@supabase/supabase-js");

function getEnv(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

function getSupabaseUrl() {
  return getEnv("SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
}

function createServiceClient() {
  return createClient(getSupabaseUrl(), getEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function createAnonClient() {
  return createClient(
    getSupabaseUrl(),
    getEnv("SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

module.exports = {
  createServiceClient,
  createAnonClient,
  getEnv,
};
