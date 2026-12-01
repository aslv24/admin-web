const { createServiceClient } = require("./_supabase");

const supabase = createServiceClient();

async function analyzeDatabase() {
  const commonTables = [
    "venues",
    "lockers",
    "checkins",
    "profiles",
    "payments",
    "staff",
    "users",
    "logs",
    "transactions",
    "notifications",
    "settings",
  ];

  console.log("--- Table Discovery ---");
  const existingTables = [];

  for (const table of commonTables) {
    const { error } = await supabase.from(table).select("*").limit(0);
    if (!error) {
      existingTables.push(table);
      console.log(`Table found: ${table}`);
    } else if (error.code !== "42P01") {
      console.log(`Table ${table} returned error: ${error.message}`);
    }
  }

  console.log("\n--- Deep Dive into Found Tables ---");
  for (const table of existingTables) {
    const { data, error } = await supabase.from(table).select("*").limit(1);
    if (data && data.length > 0) {
      console.log(`\n[${table.toUpperCase()}]`);
      console.log("Columns:", Object.keys(data[0]));
      console.log("Sample Row:", data[0]);
    } else {
      console.log(`\n[${table.toUpperCase()}] - Empty or error: ${error?.message}`);
    }
  }
}

analyzeDatabase().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
