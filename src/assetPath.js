// Public files live under Vite's base URL: "/" in development and
// "/PokeAtlas/" on GitHub Pages. Falls back to "/" under plain Node (unit tests).
export const BASE = import.meta.env?.BASE_URL ?? '/';
