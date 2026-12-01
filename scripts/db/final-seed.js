const { createServiceClient, getEnv } = require("./_supabase");

const supabase = createServiceClient();

async function finalSeed() {
  const venueId = getEnv("DEFAULT_VENUE_ID");

  console.log("--- Final Locker Seeding ---");

  const lockers = [
    { locker_number: 101, status: "available", venue_id: venueId },
    { locker_number: 102, status: "available", venue_id: venueId },
    { locker_number: 103, status: "occupied", venue_id: venueId },
    { locker_number: 104, status: "available", venue_id: venueId },
    { locker_number: 105, status: "maintenance", venue_id: venueId },
    { locker_number: 106, status: "available", venue_id: venueId },
  ];

  await supabase.from("lockers").delete().eq("venue_id", venueId);

  const { data, error } = await supabase.from("lockers").insert(lockers).select();

  if (error) {
    console.error("Error seeding lockers:", error.message);
    return;
  }

  console.log("Seeded lockers for configured venue:");
  console.table(data.map((locker) => ({ number: locker.locker_number, status: locker.status })));
}

finalSeed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
