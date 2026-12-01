const { createServiceClient } = require("./_supabase");

const supabase = createServiceClient();

async function inspectSchema() {
  console.log("--- Inspecting checkins columns ---");
  const { data, error } = await supabase.from("checkins").select("*").limit(1);
  if (data && data.length > 0) {
    console.log("Columns in checkins:", Object.keys(data[0]));
    console.log("Sample data:", data[0]);
  } else {
    console.log("No checkins found or error:", error?.message);
  }

  console.log("\n--- Checking venues table ---");
  const { data: venues, error: venueError } = await supabase.from("venues").select("*");
  if (venueError) {
    console.log("Venues table check:", venueError.message);
  } else {
    console.table(venues);
  }
}

inspectSchema().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
