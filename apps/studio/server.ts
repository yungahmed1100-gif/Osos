// wrapFetchWithSentry only adds a span, trace meta tags, and a flush. errors
// are captured in start.ts, because only the sentry middleware sees handler throws.
import './instrument.server.mjs'

import { wrapFetchWithSentry } from '@sentry/tanstackstart-react'
import handler, { createServerEntry, type ServerEntry } from '@tanstack/react-start/server-entry'

import { isLandingPageRequest } from '@/lib/landing-page'
import landingPageHtml from '@/public/landing/index.html'

const requestHandler: ServerEntry = wrapFetchWithSentry({
  fetch(request: Request) {
    // On Vercel the CDN serves this page; see scripts/vercel-spa-routes.ts.
    if (isLandingPageRequest(request)) {
      return new Response(request.method === 'HEAD' ? null : landingPageHtml, {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })
    }
    return handler.fetch(request)
  },
})

// oxlint-disable-next-line no-restricted-exports
export default createServerEntry(requestHandler)
