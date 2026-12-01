const { createServiceClient } = require("./_supabase");

const supabase = createServiceClient();

async function seedLockers() {
  console.log("--- Seeding Lockers (Insert Mode) ---");
  const lockers = [
    { locker_number: 101, status: "available" },
    { locker_number: 102, status: "available" },
    { locker_number: 103, status: "occupied" },
    { locker_number: 104, status: "available" },
    { locker_number: 105, status: "maintenance" },
    { locker_number: 106, status: "available" },
  ];

  await supabase.from("lockers").delete().neq("locker_number", 0);

  const { data, error } = await supabase.from("lockers").insert(lockers).select();

  if (error) {
    console.error("Error seeding lockers:", error.message);
    return;
  }

  console.log("Successfully seeded lockers:");
  console.table(data);
}

seedLockers().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
