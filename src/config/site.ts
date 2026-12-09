export const siteConfig = {
  name: "Trung's Notes",
  shortName: "TN",
  author: "Trung",
  tagline: "Tech & Security",
  // Có thể đồng bộ với NEXT_PUBLIC_SITE_URL; fallback cho môi trường dev.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  avatar: "/avatar.svg",
  social: {
    github: "",
    x: "",
  },
  localeNames: {
    vi: "Tiếng Việt",
    en: "English",
  },
} as const;

export function getSiteUrl(): string {
  return siteConfig.url.replace(/\/+$/, "");
}
