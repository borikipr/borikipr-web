# Twemoji brochure graphics

The brochure PDF renderer embeds five 72×72 PNG graphics from [Twemoji](https://github.com/jdecked/twemoji), pinned to the repository content as of 2026-12-03: location pin (`1f4cd`), seedling (`1f331`), money bag (`1f4b0`), sparkles (`2728`), and hot beverage (`2615`). They are stored as base64 in `lib/brochures/twemoji-assets.ts` so the Vercel function has no runtime asset-path or network dependency.

Twemoji graphics are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution: Twemoji graphics by [jdecked/twemoji contributors](https://github.com/jdecked/twemoji), CC BY 4.0. The graphics are used without modification. The Twemoji code library is not included.
