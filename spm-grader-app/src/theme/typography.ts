/** Plus Jakarta Sans is loaded as separate font families per weight (the
 * Google Fonts package convention), not weight variants of one family --
 * so headline/emphasis text needs the exact matching family name below
 * rather than relying on `fontWeight` to pick the right file. */
export const fontFamily = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
};

const WEIGHT_TO_FAMILY: Record<string, string> = {
  "400": fontFamily.regular,
  normal: fontFamily.regular,
  "500": fontFamily.medium,
  "600": fontFamily.semibold,
  "700": fontFamily.bold,
  bold: fontFamily.bold,
  "800": fontFamily.extrabold,
};

/** Every screen's styles already declare `fontWeight` (700, 800, etc.) to
 * express hierarchy. Since each Plus Jakarta Sans weight is its own font
 * family rather than a variant React Native can pick automatically, this
 * walks a style object and adds the matching `fontFamily` wherever a
 * `fontWeight` is set and no `fontFamily` was already given -- so every
 * screen gets correctly-weighted headings without editing each style by
 * hand. Call it around the object passed to StyleSheet.create. */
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
      result[key] = { ...style, fontFamily: WEIGHT_TO_FAMILY[weight] ?? fontFamily.regular };
    } else {
      result[key] = style;
    }
  }
  return result as T;
}
