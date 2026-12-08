import { notFound } from "next/navigation";
import { docsOgPreset, renderOgImage } from "@/lib/og";
import { getPageImage, source } from "@/lib/source";

export const revalidate = false;

export async function GET(
  _req: Request,
  { params }: RouteContext<"/og/docs/[...slug]">,
) {
  const { slug } = await params;
  const page = source.getPage(slug.slice(0, -1));
  if (!page) notFound();

  const preset = docsOgPreset(page.slugs);
  const pathDisplay = `risuko.app${page.url}`;

  return renderOgImage({
    section: preset.section,
    kicker: preset.kicker,
    title: page.data.title,
    description: page.data.description,
    figureCode: preset.figureCode,
    figureCaption: preset.figureCaption,
    drawingKind: preset.drawingKind,
    highlight: preset.highlight,
    footerLeft: [pathDisplay],
    footerRight: "MIT · OPEN SOURCE",
  });
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({
    lang: page.locale,
    slug: getPageImage(page).segments,
  }));
}
