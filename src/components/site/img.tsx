import Image, { getImageProps } from "next/image";

// Intrinsic sizes of the photos shipped with the site, so next/image can build srcsets
// and reserve space. Unknown (admin) photos get a 3:2 default: CSS sets their box anyway.
const SIZES: Record<string, [number, number]> = {
  "acacia.webp": [1344, 890], "art.webp": [1340, 866], "aube-ciel-m.webp": [1080, 1190],
  "aube-ciel.webp": [2560, 892], "aube-dunes-m.webp": [1080, 1920], "aube-dunes.webp": [2560, 1440],
  "camels.webp": [1500, 844], "caravan.webp": [1125, 1500], "cliff.webp": [1000, 1333],
  "dawn.webp": [1000, 1333], "dune.webp": [1463, 818], "dunes.webp": [960, 1280],
  "dusk.webp": [900, 1200], "fire.webp": [900, 1200], "group.webp": [960, 1280],
  "guelta.webp": [1125, 1500], "guides.webp": [820, 1458], "jour.webp": [2560, 1440],
  "logol.png": [396, 348], "man.webp": [940, 1333], "nuit-ciel-m.webp": [1080, 1012],
  "nuit-ciel.webp": [2560, 752], "nuit-dunes.webp": [2560, 681], "palms.webp": [900, 1200],
  "petro.webp": [1200, 800], "soir.webp": [2560, 1440], "swim.webp": [900, 1200],
  "tea.webp": [1000, 1333], "towers.webp": [1340, 890], "trek.webp": [1200, 800],
  "walker.webp": [1400, 810],
};

export const DESERT = (name: string) => `/images/desert/${name}`;

function sizeOf(src: string): [number, number] {
  if (src.startsWith("/images/desert/")) {
    const s = SIZES[src.slice("/images/desert/".length)];
    if (s) return s;
  }
  return [1600, 1067];
}

/** Hosts next/image may optimise (see next.config.ts). Anything else is shown as is. */
export function canOptimize(src: string): boolean {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const u = new URL(src);
    return u.protocol === "https:" && (u.hostname.endsWith(".supabase.co") || u.hostname === "images.pexels.com");
  } catch {
    return false;
  }
}

type Props = {
  src: string;
  alt?: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  draggable?: boolean;
};

/** next/image with the site's defaults: lazy, real srcset, never crashing on an unknown host. */
export function Img({ src, alt = "", sizes, className, priority = false, draggable }: Props) {
  const [width, height] = sizeOf(src);
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      className={className}
      preload={priority}
      fetchPriority={priority ? "high" : undefined}
      loading={priority ? undefined : "lazy"}
      unoptimized={!canOptimize(src)}
      draggable={draggable}
    />
  );
}

/** <picture> with a separate image under a media query (art direction). */
export function ArtImg({
  src,
  mobileSrc,
  media = "(max-width:700px)",
  alt = "",
  sizes,
  className,
  priority = false,
}: Props & { mobileSrc: string; media?: string }) {
  // No preload here: it would fetch the desktop file on phones too. High priority instead.
  const common = {
    alt,
    sizes,
    loading: priority ? ("eager" as const) : ("lazy" as const),
    fetchPriority: priority ? ("high" as const) : undefined,
  };
  const [dw, dh] = sizeOf(src);
  const [mw, mh] = sizeOf(mobileSrc);
  const {
    props: { srcSet: mobileSet },
  } = getImageProps({ ...common, src: mobileSrc, width: mw, height: mh, unoptimized: !canOptimize(mobileSrc) });
  const { props } = getImageProps({ ...common, src, width: dw, height: dh, unoptimized: !canOptimize(src) });
  return (
    <picture>
      <source media={media} srcSet={mobileSet} sizes={sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img {...props} className={className} />
    </picture>
  );
}
