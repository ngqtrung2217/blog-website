/** Diacritic-insensitive, lowercase text for in-memory search. */
export function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}
