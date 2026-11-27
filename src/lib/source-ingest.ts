import sourcesJson from "../../data/sources.json";
import { getPool, hasDatabase } from "./db";
import type { DealCategory, SourceType } from "./types";

type SourceInput = {
  name: string;
  url: string;
  category: DealCategory;
  source_type: SourceType;
  auto_publish_threshold: number;
};

const sources = sourcesJson as SourceInput[];

export async function ingestMonitoredSources() {
  if (!hasDatabase()) {
    return { sources: sources.length, candidates: 0, upserted: false };
  }

  const pool = getPool();

  for (const source of sources) {
    await pool.query(
      `insert into sources (
         name, url, category, source_type, auto_publish_threshold, enabled
       ) values ($1, $2, $3, $4, $5, true)
       on conflict (url) do update
       set name = excluded.name,
           category = excluded.category,
           source_type = excluded.source_type,
           auto_publish_threshold = excluded.auto_publish_threshold`,
      [source.name, source.url, source.category, source.source_type, source.auto_publish_threshold]
    );
  }

  return { sources: sources.length, candidates: 0, upserted: true };
}
