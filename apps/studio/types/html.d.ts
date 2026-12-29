// The landing page's HTML is loaded as text by `rawTextLoader` in vite.config.ts.
declare module '*.html' {
  const content: string
  // oxlint-disable-next-line no-restricted-exports
  export default content
}
