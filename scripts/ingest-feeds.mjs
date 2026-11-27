import { createRequire } from "node:module";
import fs from "node:fs/promises";
import path from "node:path";

const require = createRequire(import.meta.url);
const sources = JSON.parse(await fs.readFile(path.join(process.cwd(), "data", "sources.json"), "utf8"));

if (!process.env.DATABASE_URL) {
  console.log(`Dry run: ${sources.length} source records ready to sync. No offers were checked.`);
  process.exit(0);
}

const { Client } = require("pg");
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false }
});

await client.connect();
try {
  for (const source of sources) {
    await client.query(
      `insert into sources (name, url, category, source_type, auto_publish_threshold, enabled)
       values ($1, $2, $3, $4, $5, true)
       on conflict (url) do update
       set name = excluded.name,
           category = excluded.category,
           source_type = excluded.source_type,
           auto_publish_threshold = excluded.auto_publish_threshold`,
      [source.name, source.url, source.category, source.source_type, source.auto_publish_threshold]
    );
  }
} finally {
  await client.end();
}

console.log(`Synced ${sources.length} source records. No offers were checked.`);
