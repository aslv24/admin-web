const { createServiceClient } = require("./_supabase");

const supabase = createServiceClient();

async function runSetup() {
  console.log("--- Step 1: Seeding Lockers ---");
  const lockers = [
    { locker_number: 101, status: "available" },
    { locker_number: 102, status: "available" },
    { locker_number: 103, status: "occupied" },
    { locker_number: 104, status: "available" },
    { locker_number: 105, status: "maintenance" },
    { locker_number: 106, status: "available" },
  ];

  const { data: seededLockers, error: lockerError } = await supabase
    .from("lockers")
    .upsert(lockers, { onConflict: "locker_number" })
    .select();

  if (lockerError) {
    console.error("Error seeding lockers:", lockerError.message);
  } else {
    console.log("Seeded lockers:");
    console.table(seededLockers);
  }

  console.log("\n--- Step 2: Checking Profiles Table ---");
  const { error: profileError } = await supabase.from("profiles").select("*").limit(1);

  if (profileError && profileError.message.includes("not find the table")) {
    console.log("Profiles table does not exist yet.");
    console.log("Run required SQL in Supabase SQL Editor.");
  } else {
    console.log("Profiles table exists.");
  }
}

runSetup().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
