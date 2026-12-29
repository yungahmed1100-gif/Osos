import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

import { IS_PLATFORM } from '@/lib/constants'

export const Route = createFileRoute('/_auth')({
  // The gateway signs people in when self-hosted, so these account pages have nothing behind them.
  beforeLoad: () => {
    if (!IS_PLATFORM) throw redirect({ to: '/' })
  },
  component: AuthShell,
})

// No shared layout here. Only the sign-in route wraps itself in
// AuthenticationLayout at the leaf; every other auth route renders just its
// own inner layout (SignInLayout / ForgotPasswordLayout / InterstitialLayout)
// without AuthenticationLayout.
function AuthShell() {
  return <Outlet />
}
