import { notFound } from "next/navigation";

/**
 * Catch-all for unknown URLs inside a locale (e.g. /vi/does-not-exist).
 * Rendering the styled not-found inside the site layout instead of Next's
 * global default 404 (which can't use the locale root layout).
 */
export default function CatchAllPage() {
  notFound();
}
