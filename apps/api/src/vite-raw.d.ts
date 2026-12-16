// Type declaration for Vite's `?raw` imports, used by tests that assert on
// static config files (for example `wrangler.toml`).
declare module '*?raw' {
  const content: string;
  export default content;
}
