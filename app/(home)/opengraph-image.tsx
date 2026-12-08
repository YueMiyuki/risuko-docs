import { renderOgImage } from "@/lib/og";

export const alt = "Risuko, an open-source download manager built in Rust";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    section: "DOWNLOAD MANAGER",
    kicker: "00 · OPEN SOURCE · RUST + GPUI",
    title: (
      <div style={{ display: "flex", flexDirection: "column" }}>
        <span>Your next internet</span>
        <span>download manager,</span>
        <span style={{ color: "#6D28D9" }}>in Rust.</span>
      </div>
    ),
    titleSize: 58,
    description:
      "HTTP, BitTorrent, Usenet, ED2K, HLS and FTP in one queue — desktop app, Android, CLI, and Node.js API.",
    figureCode: "FIG. 01 — ENGINE STACK",
    figureCaption: "06 LAYERS · ENGINE STACK",
    drawingKind: "engine",
    highlight: ["core"],
    footerLeft: ["17.8 MB NATIVE", "10 PROTOCOLS", "ARIA2 RPC", "MIT LICENSE"],
    footerRight: "risuko.app",
  });
}
