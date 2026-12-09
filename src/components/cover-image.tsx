/* eslint-disable @next/next/no-img-element */

import { cn } from "@/lib/utils/cn";

const gradients = [
  "from-indigo-500/25 via-sky-500/10 to-emerald-500/20",
  "from-rose-500/25 via-orange-400/10 to-amber-300/20",
  "from-emerald-500/25 via-teal-500/10 to-cyan-500/20",
  "from-violet-500/25 via-fuchsia-500/10 to-rose-400/20",
  "from-sky-500/25 via-blue-500/10 to-indigo-500/20",
];

function gradientFor(tag?: string | null) {
  let hash = 0;
  const value = tag ?? "default";
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 997;
  }
  return gradients[hash % gradients.length];
}

export function CoverImage({
  src,
  alt,
  tag,
  className,
  imageClassName,
  priority = false,
}: {
  src: string | null | undefined;
  alt: string;
  tag?: string | null;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn(
          "h-full w-full object-cover transition-transform duration-500",
          imageClassName,
          className,
        )}
      />
    );
  }

  return (
    <div
      aria-hidden
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br",
        gradientFor(tag),
        className,
      )}
    >
      <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.35),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(255,255,255,0.2),transparent_40%)]" />
      <span className="relative font-mono text-[11px] uppercase tracking-[0.35em] text-foreground/50">
        {tag ? `#${tag}` : ">_"}
      </span>
    </div>
  );
}
