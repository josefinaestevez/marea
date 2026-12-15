# Fonts for the chart image and the glyphs

`lib/chart-image.tsx` draws the shareable birth chart image with these fonts (`next/og` needs TTF, OTF or WOFF files). The site also uses the two Noto Sans Symbols subsets for its planet, sign and node glyphs, through `next/font/local` in `app/layout.tsx` (#308). They are subsets, made with `pyftsubset` from fontTools, so the server reads less:

| File                                    | Font                                            | Characters                                                           |
| --------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------- |
| `Newsreader-Light.ttf`                  | Newsreader Light (300), the site's display face | Latin, Latin-1, Latin Extended-A, punctuation                        |
| `Inter-Regular.ttf`, `Inter-Medium.ttf` | Inter 400 and 500, the site's text face         | the same, plus ℞                                                     |
| `NotoSansSymbols-Astro.ttf`             | Noto Sans Symbols                               | the planet, sign and node glyphs, ☌ and ☍ (U+260A–260D, U+263D–2653) |
| `NotoSansSymbols2-Sun.ttf`              | Noto Sans Symbols 2                             | ☉ (U+2609), which Noto Sans Symbols lacks                            |

All four families are from Google Fonts under the [SIL Open Font License 1.1](https://openfontlicense.org), which allows subsetting and bundling them. Characters outside these subsets are left out of the name and place before drawing (`imageText` in `lib/chart-image-copy.ts`), so `next/og` never fetches fonts for text someone typed. Adding characters here means widening that list too.

To add characters, download the full TTF from Google Fonts and subset it again, e.g.:

```bash
pyftsubset Inter-Regular-full.ttf --unicodes="U+0020-007E,U+00A0-017F,U+2010-2027,U+2030-203A,U+20AC,U+2122,U+2212,U+211E" \
  --layout-features='kern' --output-file=assets/fonts/Inter-Regular.ttf
```
