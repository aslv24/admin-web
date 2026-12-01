const { createServiceClient, getEnv } = require("./_supabase");

const supabase = createServiceClient();

async function createStaffUser() {
  const email = getEnv("SEED_STAFF_EMAIL");
  const password = getEnv("SEED_STAFF_PASSWORD");
  const venueId = getEnv("DEFAULT_VENUE_ID");

  console.log("--- Creating Staff User ---");

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: "Test Staff" },
    app_metadata: { role: "staff" },
  });

  if (error) {
    if (error.message.includes("already been registered")) {
      console.log(`User ${email} already exists.`);
      return;
    }
    console.error("Error creating staff user:", error.message);
    return;
  }

  const { error: profileError } = await supabase.from("users").upsert({
    id: data.user.id,
    name: "Test Staff",
    email,
    role: "staff",
    venue_id: venueId,
  });

  if (profileError) {
    console.error("Error creating staff profile:", profileError.message);
    return;
  }

  console.log(`Created staff user: ${email}`);
}

createStaffUser().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
