/** Converts a snake_case jenis value (e.g. "ayat_tidak_jelas") into a
 * readable label ("Ayat Tidak Jelas"). Shared between StrukturItem and
 * HighlightedEssay's struktur tap alerts. */
export function formatJenis(jenis: string): string {
  return jenis
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
