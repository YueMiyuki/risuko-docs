import { renderOgImage } from "@/lib/og";

export const alt = "Download Risuko for macOS, Windows, Linux and Android";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    section: "RELEASES",
    kicker: "02 · FREE & OPEN SOURCE",
    title: (
      <span>
        Download <span style={{ color: "#6D28D9" }}>Risuko</span>
      </span>
    ),
    titleLength: 15,
    description:
      "Native builds for macOS, Windows, Linux, and Android, plus the standalone CLI — with SHA-256 checksums for every release.",
    figureCode: "FIG. 02 — RELEASE KIT",
    figureCaption: "RELEASE ARCHIVE · CHECKSUMS",
    drawingKind: "release",
    highlight: [
      "seal",
      "macos",
      "windows",
      "linux",
      "android",
      "cli",
      "packages",
    ],
    footerLeft: [
      "MACOS · WINDOWS · LINUX · ANDROID",
      "STANDALONE CLI",
      "SHA-256 VERIFIED",
    ],
    footerRight: "risuko.app/download",
  });
}
