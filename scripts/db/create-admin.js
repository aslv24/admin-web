const { createServiceClient, getEnv } = require("./_supabase");

const supabase = createServiceClient();

async function createAdminUser() {
  const email = getEnv("SEED_ADMIN_EMAIL");
  const password = getEnv("SEED_ADMIN_PASSWORD");
  const venueId = getEnv("DEFAULT_VENUE_ID");

  console.log("--- Creating Admin User ---");

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: "Super Admin" },
    app_metadata: { role: "admin" },
  });

  if (error) {
    if (error.message.includes("already been registered")) {
      console.log(`User ${email} already exists.`);
      return;
    }
    console.error("Error creating admin user:", error.message);
    return;
  }

  const { error: profileError } = await supabase.from("users").upsert({
    id: data.user.id,
    name: "Super Admin",
    email,
    role: "admin",
    venue_id: venueId,
  });

  if (profileError) {
    console.error("Error creating admin profile:", profileError.message);
    return;
  }

  console.log(`Created admin user: ${email}`);
}

createAdminUser().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
