const { createAnonClient } = require("./_supabase");

const supabase = createAnonClient();

async function checkRls() {
  console.log("--- RLS Check (ANON key) ---");
  const tables = ["venues", "lockers", "checkins", "users"];

  for (const table of tables) {
    const { error } = await supabase.from(table).select("*").limit(1);
    if (error) {
      console.log(`Table ${table}: blocked or hidden (${error.message})`);
    } else {
      console.log(`Table ${table}: readable by anon`);
    }
  }
}

checkRls().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
