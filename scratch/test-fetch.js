
async function testFetch() {
  try {
    const url = "https://bldeeekxecdtxqmzmysm.supabase.co/auth/v1/health";
    console.log(`Fetching ${url}...`);
    const res = await fetch(url);
    console.log(`Status: ${res.status}`);
    const data = await res.json();
    console.log("Data:", data);
  } catch (err) {
    console.error("Fetch failed:", err);
  }
}

testFetch();
