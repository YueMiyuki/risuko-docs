import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "takumi-js/response";
import { DRAWING as ENGINE_STACK } from "@/components/landing/teardown/engine-stack.generated";
import type { Drawing } from "@/components/landing/teardown/figure";
import { DRAWING as RELEASE_KIT } from "@/components/landing/teardown/release-kit.generated";
import { appName } from "@/lib/shared";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

type OgFont = {
  name: string;
  data: Buffer;
  weight: 400 | 500 | 600;
  style: "normal";
};

let cachedOgFonts: OgFont[] | null = null;

function getOgFonts(): OgFont[] {
  if (!cachedOgFonts) {
    cachedOgFonts = [
      {
        name: "Geist Pixel Line",
        data: readFileSync(
          join(
            process.cwd(),
            "node_modules/geist/dist/fonts/geist-pixel/GeistPixel-Line.woff2",
          ),
        ),
        weight: 500,
        style: "normal",
      },
      {
        name: "Geist",
        data: readFileSync(
          join(
            process.cwd(),
            "node_modules/geist/dist/fonts/geist-sans/Geist-Regular.woff2",
          ),
        ),
        weight: 400,
        style: "normal",
      },
      {
        name: "Geist",
        data: readFileSync(
          join(
            process.cwd(),
            "node_modules/geist/dist/fonts/geist-sans/Geist-Medium.woff2",
          ),
        ),
        weight: 500,
        style: "normal",
      },
      {
        name: "Geist",
        data: readFileSync(
          join(
            process.cwd(),
            "node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.woff2",
          ),
        ),
        weight: 600,
        style: "normal",
      },
      {
        name: "Geist Mono",
        data: readFileSync(
          join(
            process.cwd(),
            "node_modules/geist/dist/fonts/geist-mono/GeistMono-Regular.woff2",
          ),
        ),
        weight: 400,
        style: "normal",
      },
      {
        name: "Geist Mono",
        data: readFileSync(
          join(
            process.cwd(),
            "node_modules/geist/dist/fonts/geist-mono/GeistMono-Medium.woff2",
          ),
        ),
        weight: 500,
        style: "normal",
      },
    ];
  }
  return cachedOgFonts;
}

const PALETTE = {
  paper: "#FAF9F5",
  paperSubtle: "#F4F2EC",
  ink: "#18171D",
  inkBody: "#4D4B58",
  inkMuted: "#6C6A78",
  inkDim: "#747182",
  inkFaint: "#9491A0",
  rule: "#E3E1DA",
  ruleStrong: "#18171D",
  violet: "#6D28D9",
  violetBright: "#7C3AED",
  violetTint: "#EFE9FE",
  trail: "#A6A3B4",
} as const;

const RISUKO_MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <defs>
    <linearGradient id="rg" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
      <stop stop-color="#6366f1"/>
      <stop offset=".5" stop-color="#7c3aed"/>
      <stop offset="1" stop-color="#a855f7"/>
    </linearGradient>
  </defs>
  <g transform="translate(0, 4)">
    <path d="M22 8c3-2 6-1 7 2s0 6-2 8c-1.5 1.5-3 2-5 2" stroke="url(#rg)" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M24 12c1.5 0 3 1 3 2.5S26 17 24.5 17" stroke="url(#rg)" stroke-width="1.5" stroke-linecap="round" opacity=".6"/>
    <circle cx="12" cy="14" r="8" stroke="url(#rg)" stroke-width="2.5"/>
    <path d="M6 8C5 6 6 4 8 4s3 2 2 4" stroke="url(#rg)" stroke-width="2" stroke-linecap="round"/>
    <path d="M14 6c0-2 1-4 3-4s3 2 2 4" stroke="url(#rg)" stroke-width="2" stroke-linecap="round"/>
    <circle cx="9" cy="13" r="1.5" fill="url(#rg)"/>
    <circle cx="15" cy="13" r="1.5" fill="url(#rg)"/>
    <circle cx="12" cy="16" r="1" fill="url(#rg)"/>
    <path d="M6 16c-1 .5-2 .5-2 .5" stroke="url(#rg)" stroke-linecap="round" opacity=".5"/>
    <path d="M18 16c1 .5 2 .5 2 .5" stroke="url(#rg)" stroke-linecap="round" opacity=".5"/>
  </g>
</svg>`;

const RISUKO_MARK_URI = `data:image/svg+xml;base64,${Buffer.from(RISUKO_MARK_SVG).toString("base64")}`;

const spriteCache = new Map<string, Map<string, string>>();

function extractSpriteParts(drawing: Drawing): Map<string, string> {
  const cached = spriteCache.get(drawing.id);
  if (cached) return cached;

  const map = new Map<string, string>();
  const prefix = `<g id="td-${drawing.id}-`;
  const parts = drawing.sprite.split(prefix);
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    const quoteEnd = chunk.indexOf('">');
    if (quoteEnd < 0) continue;
    const partId = chunk.slice(0, quoteEnd);
    const body = chunk.slice(quoteEnd + 2);
    const trimmed = body.endsWith("</g>") ? body.slice(0, -4) : body;
    map.set(partId, trimmed);
  }
  spriteCache.set(drawing.id, map);
  return map;
}

function scaleStrokeWidths(svgBody: string, scale: number): string {
  return svgBody
    .replaceAll(' vector-effect="non-scaling-stroke"', "")
    .replace(/stroke-width="([0-9.]+)"/g, (_, raw: string) => {
      const w = Number.parseFloat(raw) / scale;
      return `stroke-width="${w.toFixed(3)}"`;
    });
}

function composeTeardownDataUri(options: {
  drawing: Drawing;
  explosion: number;
  highlight?: readonly string[];
  targetWidth: number;
  targetHeight: number;
}): { uri: string; width: number; height: number } {
  const {
    drawing,
    explosion: t,
    highlight = [],
    targetWidth,
    targetHeight,
  } = options;
  const partsById = extractSpriteParts(drawing);
  const highlightSet = new Set(highlight);
  const isHighlighting = highlightSet.size > 0;

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const layer of drawing.layers) {
    const [bx, by, bw, bh] = layer.box;
    const dy = t * layer.dy;
    minX = Math.min(minX, bx);
    minY = Math.min(minY, by + dy);
    maxX = Math.max(maxX, bx + bw);
    maxY = Math.max(maxY, by + bh + dy);
  }

  const pad = 2.5;
  const vx = minX - pad;
  const vy = minY - pad;
  const vw = maxX - minX + pad * 2;
  const vh = maxY - minY + pad * 2;

  const scale = Math.min(targetWidth / vw, targetHeight / vh);
  const width = Math.round(vw * scale);
  const height = Math.round(vh * scale);

  const chunks: string[] = [];

  for (const layerId of drawing.paint) {
    const layer = drawing.layers.find((l) => l.id === layerId);
    if (!layer) continue;

    const dy = t * layer.dy;
    const partGroups: string[] = [];

    for (const part of layer.parts) {
      const rawBody = partsById.get(part.id);
      if (!rawBody) continue;

      const isOn = highlightSet.has(part.id);
      const stroke = isOn
        ? PALETTE.violet
        : isHighlighting
          ? PALETTE.inkDim
          : PALETTE.ink;
      const fill = isOn ? PALETTE.violetTint : PALETTE.paper;
      const strokeBoost = isOn ? 1.24 : 1.04;
      const scaled = scaleStrokeWidths(rawBody, scale / strokeBoost);

      partGroups.push(`<g stroke="${stroke}" fill="${fill}">${scaled}</g>`);
    }

    chunks.push(
      `<g transform="translate(0 ${dy.toFixed(2)})">${partGroups.join("")}</g>`,
    );

    const trails = drawing.trails.filter((tr) => tr.below === layer.id);
    for (const tr of trails) {
      const y1 = tr.y + tr.shift * t;
      const y2 = y1 + tr.length + tr.grow * t;
      const dashA = (6 / scale).toFixed(2);
      const dashB = (3 / scale).toFixed(2);
      const dashC = (1.5 / scale).toFixed(2);
      const strokeW = (1 / scale).toFixed(3);
      chunks.push(
        `<line x1="${tr.x}" y1="${y1.toFixed(2)}" x2="${tr.x}" y2="${y2.toFixed(2)}" stroke="${PALETTE.trail}" stroke-width="${strokeW}" stroke-dasharray="${dashA} ${dashB} ${dashC} ${dashB}"/>`,
      );
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}">${chunks.join("")}</svg>`;
  return {
    uri: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
    width,
    height,
  };
}

export type OgKind = "engine" | "release";

export interface OgCardProps {
  section: string;
  kicker: string;
  title: ReactNode;
  titleLength?: number;
  titleSize?: number;
  description?: string;
  figureCode: string;
  figureCaption: string;
  drawingKind?: OgKind;
  highlight?: readonly string[];
  explosion?: number;
  footerLeft: readonly string[];
  footerRight?: string;
}

function titleFontSize(length: number): number {
  if (length <= 14) return 66;
  if (length <= 20) return 58;
  if (length <= 28) return 52;
  if (length <= 42) return 48;
  return 42;
}

const TRAILING_STOP_WORDS = /\s+(?:and|or|with|for|of|the|a|an|to|in|on|by)$/i;

function clampDescription(text: string, maxChars = 215): string {
  if (text.length <= maxChars) return text;
  const cut = text.slice(0, maxChars - 1);
  const lastSpace = cut.lastIndexOf(" ");
  let candidate = (
    lastSpace > maxChars * 0.6 ? cut.slice(0, lastSpace) : cut
  ).replace(/[.,;:\s—–-]+$/, "");
  while (TRAILING_STOP_WORDS.test(candidate)) {
    candidate = candidate
      .replace(TRAILING_STOP_WORDS, "")
      .replace(/[.,;:\s—–-]+$/, "");
  }
  return `${candidate}…`;
}

export function renderOgImage(props: OgCardProps) {
  const {
    section,
    kicker,
    title,
    titleLength,
    titleSize,
    description,
    figureCode,
    figureCaption,
    drawingKind = "engine",
    highlight = [],
    explosion = drawingKind === "release" ? 0.85 : 0.68,
    footerLeft,
    footerRight = "risuko.app",
  } = props;

  const drawing = drawingKind === "release" ? RELEASE_KIT : ENGINE_STACK;
  const plate = composeTeardownDataUri({
    drawing,
    explosion,
    highlight,
    targetWidth: drawingKind === "release" ? 316 : 292,
    targetHeight: drawingKind === "release" ? 330 : 390,
  });

  const inferredLen =
    titleLength ?? (typeof title === "string" ? title.length : 34);
  const fontSize = titleSize ?? titleFontSize(inferredLen);
  const trimmedDescription = description ? clampDescription(description) : null;

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        backgroundColor: PALETTE.paper,
        backgroundImage:
          "radial-gradient(circle at 84% 52%, rgba(124, 58, 237, 0.065) 0%, rgba(124, 58, 237, 0.015) 38%, rgba(250, 249, 245, 0) 68%)",
        color: PALETTE.ink,
        fontFamily: "Geist",
        padding: "36px 56px 34px",
        position: "relative",
      }}
    >
      {/* Top editorial rule & masthead */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1.5px solid ${PALETTE.ruleStrong}`,
          paddingTop: "16px",
          paddingBottom: "16px",
          borderBottom: `1px solid ${PALETTE.rule}`,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: "12px",
          }}
        >
          {/* biome-ignore lint/performance/noImgElement: rendered server-side by Takumi ImageResponse */}
          <img
            src={RISUKO_MARK_URI}
            width={30}
            height={30}
            alt=""
            style={{ width: "30px", height: "30px" }}
          />
          <span
            style={{
              fontSize: "21px",
              fontWeight: 600,
              letterSpacing: "-0.025em",
              color: PALETTE.ink,
            }}
          >
            {appName}
          </span>
          <span
            style={{
              fontFamily: "Geist Mono",
              fontSize: "13px",
              color: PALETTE.inkDim,
              marginLeft: "2px",
            }}
          >
            /
          </span>
          <span
            style={{
              fontFamily: "Geist Mono",
              fontSize: "13px",
              fontWeight: 500,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: PALETTE.inkMuted,
            }}
          >
            {section}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <div
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "9999px",
              backgroundColor: PALETTE.violetBright,
            }}
          />
          <span
            style={{
              fontFamily: "Geist Mono",
              fontSize: "13px",
              fontWeight: 500,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: PALETTE.inkMuted,
            }}
          >
            {figureCode}
          </span>
        </div>
      </div>

      {/* Main two-column architectural body */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Left editorial copy column */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            paddingRight: "44px",
            paddingTop: "12px",
            paddingBottom: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: "10px",
              marginBottom: "18px",
            }}
          >
            <div
              style={{
                width: "18px",
                height: "1.5px",
                backgroundColor: PALETTE.violetBright,
              }}
            />
            <span
              style={{
                fontFamily: "Geist Mono",
                fontSize: "13px",
                fontWeight: 500,
                letterSpacing: "0.09em",
                textTransform: "uppercase",
                color: PALETTE.violet,
              }}
            >
              {kicker}
            </span>
          </div>

          <div
            style={{
              fontFamily: "Geist Pixel Line",
              fontSize: `${fontSize}px`,
              fontWeight: 500,
              lineHeight: 1.08,
              color: PALETTE.ink,
              letterSpacing: "-0.01em",
            }}
          >
            {title}
          </div>

          {trimmedDescription ? (
            <div
              style={{
                marginTop: "22px",
                fontSize: "21px",
                fontWeight: 400,
                lineHeight: 1.48,
                color: PALETTE.inkBody,
                maxWidth: "630px",
              }}
            >
              {trimmedDescription}
            </div>
          ) : null}
        </div>

        {/* Right isometric teardown plate */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            width: "366px",
            borderLeft: `1px solid ${PALETTE.rule}`,
            paddingLeft: "34px",
            paddingTop: "14px",
            paddingBottom: "10px",
          }}
        >
          <div
            style={{
              display: "flex",
              flex: 1,
              width: "100%",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* biome-ignore lint/performance/noImgElement: rendered server-side by Takumi ImageResponse */}
            <img
              src={plate.uri}
              width={plate.width}
              height={plate.height}
              alt=""
              style={{
                width: `${plate.width}px`,
                height: `${plate.height}px`,
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              width: "100%",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: "8px",
              fontFamily: "Geist Mono",
              fontSize: "11px",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: PALETTE.inkMuted,
            }}
          >
            <span>{figureCaption}</span>
            <span style={{ color: PALETTE.inkFaint }}>ILLUSTRATIVE</span>
          </div>
        </div>
      </div>

      {/* Bottom architectural spec footer */}
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1px solid ${PALETTE.rule}`,
          paddingTop: "16px",
          fontFamily: "Geist Mono",
          fontSize: "13px",
          color: PALETTE.inkMuted,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: "12px",
          }}
        >
          {footerLeft.map((item, idx) => (
            <div
              key={item}
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "12px",
              }}
            >
              {idx > 0 ? (
                <span style={{ color: PALETTE.inkDim }}>·</span>
              ) : null}
              <span>{item}</span>
            </div>
          ))}
        </div>

        <span
          style={{
            fontWeight: 500,
            color: PALETTE.ink,
            letterSpacing: "0.02em",
          }}
        >
          {footerRight}
        </span>
      </div>
    </div>,
    {
      ...OG_SIZE,
      format: "png",
      fonts: getOgFonts(),
    },
  );
}

export function docsOgPreset(slugs: string[]): {
  section: string;
  kicker: string;
  figureCode: string;
  figureCaption: string;
  drawingKind: OgKind;
  highlight: readonly string[];
} {
  const [group, leaf] = slugs;

  if (!group) {
    return {
      section: "DOCS",
      kicker: "00 · DOCUMENTATION",
      figureCode: "FIG. 01 — ENGINE STACK",
      figureCaption: "06 LAYERS · CORE ACTIVE",
      drawingKind: "engine",
      highlight: ["core"],
    };
  }

  if (group === "getting-started") {
    if (leaf === "installation") {
      return {
        section: "DOCS / GETTING STARTED",
        kicker: "01 · GETTING STARTED",
        figureCode: "FIG. 02 — RELEASE KIT",
        figureCaption: "06 PLATFORM TARGETS",
        drawingKind: "release",
        highlight: ["macos", "windows", "linux", "android", "cli", "packages"],
      };
    }
    return {
      section: "DOCS / GETTING STARTED",
      kicker: "01 · GETTING STARTED",
      figureCode: "FIG. 01.1 — CONSUMERS",
      figureCaption: "LAYER 01 · DESKTOP / CLI / NODE",
      drawingKind: "engine",
      highlight: ["desktop", "cli", "node"],
    };
  }

  if (group === "configuration") {
    return {
      section: "DOCS / CONFIGURATION",
      kicker: "02 · CONFIGURATION",
      figureCode: "FIG. 01.5 — ENGINE CORE",
      figureCaption: "LAYER 05 · ENGINE CORE",
      drawingKind: "engine",
      highlight: ["core"],
    };
  }

  if (group === "cli") {
    return {
      section: "DOCS / CLI",
      kicker: "03 · COMMAND LINE",
      figureCode: "FIG. 01.1 — CLI",
      figureCaption: "LAYER 01 · STANDALONE CLI",
      drawingKind: "engine",
      highlight: ["cli"],
    };
  }

  if (group === "node-api") {
    return {
      section: "DOCS / NODE.JS API",
      kicker: "04 · NODE.JS API",
      figureCode: "FIG. 01.1 — NODE.JS API",
      figureCaption: "LAYER 01 · @RISUKO/RISUKO-JS",
      drawingKind: "engine",
      highlight: ["node"],
    };
  }

  if (group === "guides") {
    switch (leaf) {
      case "desktop-app":
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.1 — DESKTOP",
          figureCaption: "LAYER 01 · GPUI APP & FLYOUT",
          drawingKind: "engine",
          highlight: ["desktop", "flyout"],
        };
      case "headless-server":
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.2 — JSON-RPC",
          figureCaption: "LAYER 02 · JSON-RPC SERVER",
          drawingKind: "engine",
          highlight: ["rpc"],
        };
      case "batch-downloads":
      case "completion-scripts":
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.3 — QUEUE",
          figureCaption: "LAYER 03 · ENGINE MANAGER",
          drawingKind: "engine",
          highlight: ["queue"],
        };
      case "task-routing":
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.3–6 — ROUTING",
          figureCaption: "LAYERS 03 & 06 · QUEUE & DISK",
          drawingKind: "engine",
          highlight: ["queue", "disk"],
        };
      case "cloud-uploads":
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.6 — CLOUD SINKS",
          figureCaption: "LAYER 06 · UPLOAD SINKS",
          drawingKind: "engine",
          highlight: ["cloud"],
        };
      case "share":
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.6 — SHARE",
          figureCaption: "LAYER 06 · RISUKO SHARE",
          drawingKind: "engine",
          highlight: ["share"],
        };
      case "health-checks":
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.5 — DIAGNOSTICS",
          figureCaption: "LAYER 05 · CORE & STATS",
          drawingKind: "engine",
          highlight: ["core", "stats"],
        };
      default:
        return {
          section: "DOCS / GUIDES",
          kicker: "05 · GUIDES",
          figureCode: "FIG. 01.4 — HANDLERS",
          figureCaption: "LAYER 04 · PROTOCOL HANDLERS",
          drawingKind: "engine",
          highlight: ["handlers"],
        };
    }
  }

  if (group === "architecture") {
    if (leaf === "rpc") {
      return {
        section: "DOCS / ARCHITECTURE",
        kicker: "06 · ARCHITECTURE",
        figureCode: "FIG. 01.2 — JSON-RPC",
        figureCaption: "LAYER 02 · JSON-RPC SERVER",
        drawingKind: "engine",
        highlight: ["rpc"],
      };
    }
    if (leaf === "protocols") {
      return {
        section: "DOCS / ARCHITECTURE",
        kicker: "06 · ARCHITECTURE",
        figureCode: "FIG. 01.4 — PROTOCOLS",
        figureCaption: "LAYER 04 · 10 HANDLERS",
        drawingKind: "engine",
        highlight: ["handlers"],
      };
    }
    return {
      section: "DOCS / ARCHITECTURE",
      kicker: "06 · ARCHITECTURE",
      figureCode: "FIG. 01.5 — CORE",
      figureCaption: "LAYER 05 · RUST ENGINE CORE",
      drawingKind: "engine",
      highlight: ["core"],
    };
  }

  return {
    section: "DOCS / REFERENCE",
    kicker: "07 · REFERENCE",
    figureCode: "FIG. 01.5 — REFERENCE",
    figureCaption: "LAYER 05 · ENGINE CORE",
    drawingKind: "engine",
    highlight: ["core"],
  };
}
