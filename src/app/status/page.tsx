import Link from "next/link";
import { LiveStatus } from "@/components/LiveStatus";

export const metadata = {
  title: "Live Status | Builder Deals Intel",
  description: "Public operating status for Builder Deals Intel deal coverage, sources, clicks, and newsletter growth.",
  alternates: {
    canonical: "/status"
  },
  openGraph: {
    title: "Live Status | Builder Deals Intel",
    description: "Public source coverage, deal coverage, click tracking, and newsletter growth status.",
    url: "/status",
    siteName: "Builder Deals Intel",
    type: "website"
  },
  twitter: {
    card: "summary",
    title: "Live Status | Builder Deals Intel",
    description: "Public operating status for Builder Deals Intel."
  }
};

export default function StatusPage() {
  return (
    <div className="page">
      <section className="page-title">
        <span className="eyebrow">Public operating status</span>
        <h1>Deal coverage and recorded activity</h1>
        <div className="hero-actions">
          <Link className="secondary-button" href="/commercial-proof">Commercial proof</Link>
          <Link className="secondary-button" href="/deals">Browse deals</Link>
        </div>
      </section>
      <LiveStatus />
    </div>
  );
}
