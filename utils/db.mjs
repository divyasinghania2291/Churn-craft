import postgres from "postgres";
export const sql = process.env.DATABASE_URL
  ? postgres(process.env.DATABASE_URL, {
      ssl:
        new URL(process.env.DATABASE_URL).hostname === "127.0.0.1"
          ? false
          : { rejectUnauthorized: true },
      max: 4,
      connect_timeout: 6,
      idle_timeout: 20,
      prepare: false,
    })
  : null;
