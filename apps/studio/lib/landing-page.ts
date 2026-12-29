/**
 * The public landing page is one static file (`public/landing/index.html`), served for documents
 * requested at `/`. In-app links to `/` keep going to the default project, through
 * `SELF_HOSTED_REDIRECTS`.
 */
export const LANDING_PAGE_PATH = '/landing/index.html'

/** Sent by TanStack Start when it prerenders the SPA shell, which it also requests at `/`. */
const SHELL_REQUEST_HEADER = 'X-TSS_SHELL'

/** Reads `process.env` on each call: `vercel.ts` and `vite.config.ts` run before Vite's defines. */
export function isLandingPageEnabled() {
  return (
    process.env.NEXT_PUBLIC_IS_PLATFORM !== 'true' &&
    process.env.MAINTENANCE_MODE !== 'true' &&
    !process.env.NEXT_PUBLIC_BASE_PATH
  )
}

export function isLandingPageRequest(request: Request) {
  return (
    isLandingPageEnabled() &&
    (request.method === 'GET' || request.method === 'HEAD') &&
    new URL(request.url).pathname === '/' &&
    !request.headers.has(SHELL_REQUEST_HEADER)
  )
}
