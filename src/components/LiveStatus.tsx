"use client";

import { useEffect, useState } from "react";

type Snapshot = {
  readAt: string;
  lastSourceCheck: string | null;
  publishedHighScore: number;
  inReview: number;
  subscribers: number;
  outbound: number;
  affiliateClicks: number;
  outbound24h: number;
  enabledSources: number;
  staleSources: number;
};

const refreshMs = 15 * 60_000;
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeStyle: "long", timeZone: "UTC"
});

const metrics = [
  ["outbound", "recorded outbound clicks"],
  ["outbound24h", "outbound clicks in 24h"],
  ["affiliateClicks", "recorded affiliate clicks"],
  ["subscribers", "active newsletter subscribers"],
  ["publishedHighScore", "published high-score listings"],
  ["inReview", "listings in review"],
  ["enabledSources", "enabled sources"],
  ["staleSources", "sources without a check in 24h"]
] as const;

export function LiveStatus() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let pending: AbortController | null = null;
    let lastAttempt = 0;
    async function refresh() {
      if (pending) return;
      lastAttempt = Date.now();
      const controller = new AbortController();
      pending = controller;
      const timeout = window.setTimeout(() => controller.abort(), 10_000);
      try {
        const response = await fetch("/api/status", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Status unavailable");
        const data: Snapshot = await response.json();
        if (!Number.isFinite(Date.parse(data.readAt)) ||
            !metrics.every(([key]) => Number.isSafeInteger(data[key]) && data[key] >= 0) ||
            !(data.lastSourceCheck === null || Number.isFinite(Date.parse(data.lastSourceCheck)))) {
          throw new Error("Invalid status snapshot");
        }
        if (active) {
          setSnapshot(data);
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      } finally {
        window.clearTimeout(timeout);
        pending = null;
      }
    }

    function refreshOnReturn() {
      if (!document.hidden && Date.now() - lastAttempt >= refreshMs) void refresh();
    }

    void refresh();
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, refreshMs);
    document.addEventListener("visibilitychange", refreshOnReturn);
    return () => {
      active = false;
      pending?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshOnReturn);
    };
  }, []);

  return (
    <section aria-label="Operating metrics">
      <p role="status">
        {failed ? (snapshot ? "Refresh failed. Showing the last successful reading." : "Database metrics are unavailable.") :
          snapshot ? null : "Loading database metrics..."}
      </p>
      {snapshot ? (
        <>
          <p>Database read: <time dateTime={snapshot.readAt}>{dateFormat.format(new Date(snapshot.readAt))}</time></p>
          <p>Latest recorded source check: {snapshot.lastSourceCheck ?
            <time dateTime={snapshot.lastSourceCheck}>{dateFormat.format(new Date(snapshot.lastSourceCheck))}</time> : "Not recorded"}</p>
          <div className="metric-row">
            {metrics.map(([key, label]) => (
              <div className="metric" key={key}><strong>{snapshot[key]}</strong><span>{label}</span></div>
            ))}
          </div>
        </>
      ) : null}
      <p className="summary">Outbound clicks are recorded events, not unique visitors, purchases, or revenue.</p>
    </section>
  );
}
