# Fonts for the chart image

`lib/chart-image.tsx` draws the shareable birth chart image with these fonts (`next/og` needs TTF, OTF or WOFF files). They are subsets, made with `pyftsubset` from fontTools, so the server reads less:

| File                                    | Font                                            | Characters                                             |
| --------------------------------------- | ----------------------------------------------- | ------------------------------------------------------ |
| `Newsreader-Light.ttf`                  | Newsreader Light (300), the site's display face | Latin, Latin-1, Latin Extended-A, punctuation          |
| `Inter-Regular.ttf`, `Inter-Medium.ttf` | Inter 400 and 500, the site's text face         | the same, plus ℞                                       |
| `NotoSansSymbols-Astro.ttf`             | Noto Sans Symbols                               | the planet, sign, node and aspect glyphs (U+2609–2653) |
| `NotoSansSymbols2-Sun.ttf`              | Noto Sans Symbols 2                             | ☉ (U+2609), which Noto Sans Symbols lacks              |

All four families are from Google Fonts under the [SIL Open Font License 1.1](https://openfontlicense.org), which allows subsetting and bundling them. A name with letters outside these subsets is still drawn: `next/og` fetches the missing glyphs from Google Fonts.

To add characters, download the full TTF from Google Fonts and subset it again, e.g.:

```bash
pyftsubset Inter-Regular-full.ttf --unicodes="U+0020-007E,U+00A0-017F,U+2010-2027,U+2030-203A,U+20AC,U+2122,U+2212,U+211E" \
  --layout-features='kern' --output-file=assets/fonts/Inter-Regular.ttf
```
