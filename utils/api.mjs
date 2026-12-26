export async function rpc(op, payload) {
  const response = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/coldfront_api",
    {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        "x-coldfront-key": process.env.COLDFRONT_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ op, payload }),
    },
  );
  if (!response.ok) throw Error("Database request failed " + response.status);
  const row = await response.json();
  if (row.expires_at) row.expires_at = new Date(row.expires_at);
  return Object.keys(row).length ? [row] : [];
}
