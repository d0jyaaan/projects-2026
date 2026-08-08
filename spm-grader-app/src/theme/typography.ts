/** Three Google Font families are loaded, each for a distinct role in the
 * "Clipboard & Red Pen" visual language -- never mixed:
 *  - Oswald: stamped/display text (screen titles, card titles, tab labels,
 *    buttons, badges, stat numbers).
 *  - Public Sans: body text and data (paragraphs, descriptions, dates,
 *    list items, form input) -- the app-wide default.
 *  - Kalam: handwriting, used ONLY for ink-annotation-feeling elements
 *    (the big score number, margin notes, handwritten-feeling badges) --
 *    never for buttons/tab labels/UI chrome.
 *
 * Like Plus Jakarta Sans before it, each weight of each family ships as
 * its own font family name (the Google Fonts package convention) rather
 * than a weight variant of one family -- so anything that needs a
 * specific weight needs the exact matching family name, not just a
 * `fontWeight` number. */
export const fontFamily = {
  oswald: {
    light: "Oswald_300Light",
    regular: "Oswald_400Regular",
    medium: "Oswald_500Medium",
    semibold: "Oswald_600SemiBold",
    bold: "Oswald_700Bold",
  },
  publicSans: {
    regular: "PublicSans_400Regular",
    medium: "PublicSans_500Medium",
    semibold: "PublicSans_600SemiBold",
    bold: "PublicSans_700Bold",
    extrabold: "PublicSans_800ExtraBold",
  },
  kalam: {
    light: "Kalam_300Light",
    regular: "Kalam_400Regular",
    bold: "Kalam_700Bold",
  },
};

// Public Sans is the app-wide default body/data family -- every screen's
// styles already declare `fontWeight` (600, 800, etc.) to express
// hierarchy, so this maps those weights onto the matching Public Sans
// family. Styles that need Oswald or Kalam instead set `fontFamily`
// explicitly, which withFontFamily() below leaves untouched.
const WEIGHT_TO_FAMILY: Record<string, string> = {
  "400": fontFamily.publicSans.regular,
  normal: fontFamily.publicSans.regular,
  "500": fontFamily.publicSans.medium,
  "600": fontFamily.publicSans.semibold,
  "700": fontFamily.publicSans.bold,
  bold: fontFamily.publicSans.bold,
  "800": fontFamily.publicSans.extrabold,
};

/** Every screen's styles already declare `fontWeight` (700, 800, etc.) to
 * express hierarchy. Since each font weight is its own font family rather
 * than a variant React Native can pick automatically, this walks a style
 * object and adds the matching Public Sans `fontFamily` wherever a
 * `fontWeight` is set and no `fontFamily` was already given -- so every
 * screen gets correctly-weighted body text without editing each style by
 * hand. Styles that need Oswald or Kalam set `fontFamily` explicitly
 * ahead of time, so this pass skips them. Call it around the object
 * passed to StyleSheet.create. */
export function withFontFamily<T extends Record<string, unknown>>(styles: T): T {
  const result: Record<string, unknown> = {};
  for (const key in styles) {
    const style = styles[key];
    if (
      style &&
      typeof style === "object" &&
      "fontWeight" in style &&
      !("fontFamily" in style)
    ) {
      const weight = String((style as { fontWeight: unknown }).fontWeight);
      result[key] = { ...style, fontFamily: WEIGHT_TO_FAMILY[weight] ?? fontFamily.publicSans.regular };
    } else {
      result[key] = style;
    }
  }
  return result as T;
}
