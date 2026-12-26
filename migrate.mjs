import { createHash } from "node:crypto";
import { sql } from "./utils/db.mjs";
import { readFile } from "node:fs/promises";
try {
  let schema = await readFile("schema.sql", "utf8");
  if (process.env.COLDFRONT_API_KEY) {
    const hash = createHash("sha256")
      .update(process.env.COLDFRONT_API_KEY)
      .digest("hex");
    schema +=
      "\n" +
      (await readFile("api.sql", "utf8")).replace("SERVER_KEY_SHA256", hash);
  }
  await sql.begin((tx) => tx.unsafe(schema));
  console.log("Schema applied");
} catch (e) {
  console.error(e.code, e.cause?.code);
  process.exitCode = 1;
} finally {
  await sql?.end();
}
