import { NextResponse } from "next/server";
import { getPool, hasDatabase } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  if (hasDatabase()) {
    try {
      const { rows: [snapshot] } = await getPool().query(`
        select statement_timestamp() as "readAt",
          (select count(*)::int from deals
            where status = 'auto_published' and confidence_score >= 85
              and (expires_at is null or expires_at > statement_timestamp())) as "publishedHighScore",
          (select count(*)::int from deals where status = 'needs_review') as "inReview",
          (select count(*)::int from subscribers where status = 'active') as "subscribers",
          clicks.*, sources.*
        from (
          select count(*)::int as "outbound",
            count(*) filter (where is_affiliate)::int as "affiliateClicks",
            count(*) filter (where created_at >= statement_timestamp() - interval '24 hours'
              and created_at <= statement_timestamp())::int as "outbound24h"
          from outbound_clicks
        ) clicks cross join (
          select count(*)::int as "enabledSources",
            count(*) filter (where last_checked_at is null
              or last_checked_at < statement_timestamp() - interval '24 hours'
              or last_checked_at > statement_timestamp())::int as "staleSources",
            max(last_checked_at) filter (where last_checked_at <= statement_timestamp()) as "lastSourceCheck"
          from sources where enabled
        ) sources
      `);
      return NextResponse.json(snapshot, { headers });
    } catch (error) {
      console.error("Could not read public status snapshot", error instanceof Error ? error.message : "Unknown error");
    }
  }
  return NextResponse.json({ error: "Status data unavailable." }, { status: 503, headers });
}
