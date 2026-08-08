/** Two Google Font families are loaded, each for a distinct role in the
 * "Soft Pastel" visual language:
 *  - Quicksand: rounded/geometric display text (screen titles, card
 *    titles, tab labels, buttons, badges, stat numbers, the score hero).
 *  - Nunito: rounded humanist body text and data (paragraphs,
 *    descriptions, dates, list items, form input) -- the app-wide
 *    default.
 *
 * Like the fonts before it, each weight of each family ships as its own
 * font family name (the Google Fonts package convention) rather than a
 * weight variant of one family -- so anything that needs a specific
 * weight needs the exact matching family name, not just a `fontWeight`
 * number. */
export const fontFamily = {
  quicksand: {
    medium: "Quicksand_500Medium",
    semibold: "Quicksand_600SemiBold",
    bold: "Quicksand_700Bold",
  },
  nunito: {
    regular: "Nunito_400Regular",
    semibold: "Nunito_600SemiBold",
    bold: "Nunito_700Bold",
    extrabold: "Nunito_800ExtraBold",
  },
};

// Nunito is the app-wide default body/data family -- every screen's
// styles already declare `fontWeight` (600, 800, etc.) to express
// hierarchy, so this maps those weights onto the matching Nunito family.
// Styles that need Quicksand instead set `fontFamily` explicitly, which
// withFontFamily() below leaves untouched.
const WEIGHT_TO_FAMILY: Record<string, string> = {
  "400": fontFamily.nunito.regular,
  normal: fontFamily.nunito.regular,
  "500": fontFamily.nunito.semibold,
  "600": fontFamily.nunito.semibold,
  "700": fontFamily.nunito.bold,
  bold: fontFamily.nunito.bold,
  "800": fontFamily.nunito.extrabold,
};

/** Every screen's styles already declare `fontWeight` (700, 800, etc.) to
 * express hierarchy. Since each font weight is its own font family rather
 * than a variant React Native can pick automatically, this walks a style
 * object and adds the matching Nunito `fontFamily` wherever a
 * `fontWeight` is set and no `fontFamily` was already given -- so every
 * screen gets correctly-weighted body text without editing each style by
 * hand. Styles that need Quicksand set `fontFamily` explicitly ahead of
 * time, so this pass skips them. Call it around the object passed to
 * StyleSheet.create. */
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
      result[key] = { ...style, fontFamily: WEIGHT_TO_FAMILY[weight] ?? fontFamily.nunito.regular };
    } else {
      result[key] = style;
    }
  }
  return result as T;
}
