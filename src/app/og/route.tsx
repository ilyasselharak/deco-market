import { ImageResponse } from "next/og";

// Fallback social sharing image (used when no image is set in Admin → SEO).
// Served as a plain route instead of the `opengraph-image` file convention, because that
// convention overrides every page's own og:image (product and category photos).
const size = { width: 1200, height: 630 };

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 76, background: "#eef1ec", color: "#1b2436" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <svg width="96" height="96" viewBox="0 0 64 64"><path d="M12 58V30a20 20 0 0 1 40 0v28z" fill="#0f5b4e"/><path d="M20 58V31a12 12 0 0 1 24 0v27" fill="none" stroke="#dcebe4" strokeWidth="3"/><circle cx="32" cy="40" r="6.5" fill="#e0a42b" stroke="#fff" strokeWidth="2.5"/></svg>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 60, fontWeight: 700, color: "#0a4239" }}>Deco Casa</div>
            <div style={{ fontSize: 26, color: "#56606f" }}>présenté par DECOR STYLE</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.1, maxWidth: 1000 }}>Choisissez la pièce, puis les appareils.</div>
        <div style={{ fontSize: 30 }}>Cuisine, buanderie, salon, chambre · paiement à la livraison</div>
      </div>
    ),
    size,
  );
}
