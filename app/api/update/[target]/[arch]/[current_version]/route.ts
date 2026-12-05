import { NextResponse } from "next/server";

// Desktop updater endpoint

const MANIFEST_URL =
  "https://github.com/YueMiyuki/Risuko/releases/latest/download/latest.json";

const MANIFEST_TTL_SECONDS = 300;

type Platform = { signature: string; url: string };
type Manifest = {
  version: string;
  notes?: string;
  pub_date?: string;
  platforms?: Record<string, Platform>;
};

const ARCH_ALIASES: Record<string, string> = {
  x86: "i686",
  x64: "x86_64",
  arm64: "aarch64",
};

type ParsedVersion = {
  core: [number, number, number];
  pre: string[] | null;
};

function parseVersion(raw: string): ParsedVersion | null {
  const trimmed = raw.trim().replace(/^v/i, "");
  const withoutBuild = trimmed.split("+", 1)[0];
  const dashIdx = withoutBuild.indexOf("-");
  let corePart = withoutBuild;
  let prePart: string | null = null;
  if (dashIdx !== -1) {
    corePart = withoutBuild.slice(0, dashIdx);
    prePart = withoutBuild.slice(dashIdx + 1);
    if (!prePart) return null;
  }
  const parts = corePart.split(".");
  if (parts.length !== 3 || !parts.every((p) => /^\d+$/.test(p))) {
    return null;
  }
  const core: [number, number, number] = [
    Number.parseInt(parts[0], 10),
    Number.parseInt(parts[1], 10),
    Number.parseInt(parts[2], 10),
  ];
  const pre = prePart ? prePart.split(".") : null;
  return { core, pre };
}

function comparePreIdent(a: string, b: string): number {
  const aNum = /^\d+$/.test(a);
  const bNum = /^\d+$/.test(b);
  if (aNum && bNum) {
    const na = BigInt(a);
    const nb = BigInt(b);
    return na < nb ? -1 : na > nb ? 1 : 0;
  }
  if (aNum) return -1;
  if (bNum) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** True when `latest` is a strictly higher semver version than `current`. */
function isNewer(latest: string, current: string): boolean {
  const cand = parseVersion(latest);
  const cur = parseVersion(current);
  if (!cand || !cur) return false;
  for (let i = 0; i < 3; i++) {
    if (cand.core[i] !== cur.core[i]) return cand.core[i] > cur.core[i];
  }
  if (!cur.pre && !cand.pre) return false;
  if (cur.pre && !cand.pre) return true;
  if (!cur.pre && cand.pre) return false;
  const curIds = cur.pre as string[];
  const candIds = cand.pre as string[];
  const len = Math.min(curIds.length, candIds.length);
  for (let i = 0; i < len; i++) {
    const ord = comparePreIdent(candIds[i], curIds[i]);
    if (ord !== 0) return ord > 0;
  }
  return candIds.length > curIds.length;
}

// 204 = "you're up to date" in the desktop updater protocol.
const upToDate = () => new NextResponse(null, { status: 204 });

const manifestUnavailable = () =>
  NextResponse.json(
    { error: "Update manifest temporarily unavailable" },
    { status: 502, headers: { "Cache-Control": "no-store" } },
  );

export async function GET(
  _req: Request,
  {
    params,
  }: {
    params: Promise<{ target: string; arch: string; current_version: string }>;
  },
) {
  const { target, arch, current_version } = await params;

  let manifest: Manifest;
  try {
    const res = await fetch(MANIFEST_URL, {
      headers: { "User-Agent": "risuko-updater" },
      next: { revalidate: MANIFEST_TTL_SECONDS },
    });
    // 404 = no published release yet → nothing to update to. Other upstream
    // failures are transient errors and must not look like a successful check.
    if (res.status === 404) return upToDate();
    if (!res.ok) return manifestUnavailable();
    try {
      manifest = (await res.json()) as Manifest;
    } catch {
      return manifestUnavailable();
    }
  } catch {
    return manifestUnavailable();
  }

  if (!manifest?.version || !isNewer(manifest.version, current_version)) {
    return upToDate();
  }

  const mappedArch = ARCH_ALIASES[arch.toLowerCase()];
  const platform =
    manifest.platforms?.[`${target}-${arch}`] ??
    (mappedArch ? manifest.platforms?.[`${target}-${mappedArch}`] : undefined);
  if (!platform?.url || !platform?.signature) {
    // Newer version exists, but not for this platform/arch.
    return upToDate();
  }

  // Flat per-platform response shape the desktop updater expects.
  return NextResponse.json(
    {
      version: manifest.version,
      notes: manifest.notes ?? "",
      pub_date: manifest.pub_date,
      url: platform.url,
      signature: platform.signature,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
}
