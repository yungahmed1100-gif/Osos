import { getRouteApi, useLocation, useNavigate } from '@tanstack/react-router'
import { LOCAL_STORAGE_KEYS, useFlag, useIsMFAEnabled, useMountEffect, useParams } from 'common'
import { isUndefined } from 'lodash'
import {
  BlocksIcon,
  BoxesIcon,
  ChartAreaIcon,
  LayoutGridIcon,
  PanelLeftDashedIcon,
  ReceiptIcon,
  SettingsIcon,
  UsersIcon,
} from 'lucide-react'
import { AnimatePresence, motion, MotionProps } from 'motion/react'
import { ComponentProps, ComponentPropsWithoutRef, FC, Fragment, ReactNode, useEffect } from 'react'
import {
  Badge,
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  SidebarContent as SidebarContentPrimitive,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  Sidebar as SidebarPrimitive,
  useSidebar,
} from 'ui'

import { Shortcut } from '../ui/Shortcut'
import { Route } from '../ui/ui.types'
import { HomeIcon } from '@/components/layouts/Navigation/LayoutHeader/HomeIcon'
import {
  generateProductRoutes,
  generateSettingsRoutes,
  useGenerateOtherRoutes,
  useGenerateToolRoutes,
} from '@/components/layouts/Navigation/NavigationBar/NavigationBar.utils'
import { groupNavigationRoutes } from '@/components/layouts/Navigation/NavigationBar/NavigationGroups.utils'
import { useSidebarMenuSlot } from '@/components/layouts/Navigation/SidebarMenuSlot'
import { ORG_SETTINGS_ROUTES } from '@/components/layouts/OrganizationLayout/OrganizationLayout.utils'
import { DynamicLink } from '@/components/ui/DynamicLink'
import { ProjectIndexPageLink } from '@/data/prefetchers/project.$ref'
import { useHideSidebar } from '@/hooks/misc/useHideSidebar'
import { useIsFeatureEnabled } from '@/hooks/misc/useIsFeatureEnabled'
import { useLints } from '@/hooks/misc/useLints'
import { useLocalStorage, useLocalStorageQuery } from '@/hooks/misc/useLocalStorage'
import { useSelectedOrganizationQuery } from '@/hooks/misc/useSelectedOrganization'
import { useSelectedProjectQuery } from '@/hooks/misc/useSelectedProject'
import { navigateToUrl } from '@/lib/navigation'
import { useTrack } from '@/lib/telemetry/track'
import { SHORTCUT_IDS } from '@/state/shortcuts/registry'

export const ICON_SIZE = 32
export const ICON_STROKE_WIDTH = 1.5
const SIDEBAR_BEHAVIORS = ['expandable', 'open', 'closed'] as const
export type SidebarBehaviourType = (typeof SIDEBAR_BEHAVIORS)[number]
export const isSidebarBehavior = (value: string): value is SidebarBehaviourType =>
  SIDEBAR_BEHAVIORS.some((behavior) => behavior === value)
export const DEFAULT_SIDEBAR_BEHAVIOR = 'open'

const SidebarMotion = motion.create(SidebarPrimitive) as FC<
  ComponentProps<typeof SidebarPrimitive> & {
    transition?: MotionProps['transition']
  }
>

export interface SidebarProps extends ComponentPropsWithoutRef<typeof SidebarPrimitive> {}

export const Sidebar = ({ className, ...props }: SidebarProps) => {
  const { setOpen } = useSidebar()
  const hideSideBar = useHideSidebar()
  const track = useTrack()

  // useLocalStorageQuery returns data after the first render, so seed it with the stored value
  const [storedBehavior] = useLocalStorage(
    LOCAL_STORAGE_KEYS.SIDEBAR_BEHAVIOR,
    DEFAULT_SIDEBAR_BEHAVIOR
  )
  const [sidebarBehaviour, setSidebarBehaviour] = useLocalStorageQuery(
    LOCAL_STORAGE_KEYS.SIDEBAR_BEHAVIOR,
    storedBehavior
  )

  const handleSidebarBehaviorChange = (value: string) => {
    if (!isSidebarBehavior(value) || value === sidebarBehaviour) return
    setSidebarBehaviour(value)
    track('sidebar_behavior_updated', { behavior: value, source: 'sidebar' })
  }

  // account pages keep the provider but not this component, so a hover-expand choice made there must close it here
  useMountEffect(() => {
    if (sidebarBehaviour === 'expandable') setOpen(false)
  })

  useEffect(() => {
    // logic to toggle sidebar open based on sidebarBehaviour state
    if (sidebarBehaviour === 'open') setOpen(true)
    if (sidebarBehaviour === 'closed') setOpen(false)
  }, [sidebarBehaviour, setOpen])

  return (
    <AnimatePresence>
      {!hideSideBar && (
        <SidebarMotion
          {...props}
          className={cn('z-50', className)}
          transition={{ delay: 0.4, duration: 0.4 }}
          overflowing={sidebarBehaviour === 'expandable'}
          collapsible="icon"
          variant="floating"
          onMouseEnter={() => {
            if (sidebarBehaviour === 'expandable') setOpen(true)
          }}
          onMouseLeave={() => {
            if (sidebarBehaviour === 'expandable') setOpen(false)
          }}
        >
          <SidebarHeader className="px-4 pt-4 pb-1 group-data-[collapsible=icon]:px-2.5">
            <HomeIcon showName className="justify-start" />
          </SidebarHeader>
          <SidebarContent
            hasNestedMenus={sidebarBehaviour === 'open'}
            footer={
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="text"
                    className="w-min px-1.5 mx-0.5"
                    icon={<PanelLeftDashedIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />}
                    aria-label="Sidebar control"
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent side="top" align="start" className="w-40">
                  <DropdownMenuRadioGroup
                    value={sidebarBehaviour}
                    onValueChange={handleSidebarBehaviorChange}
                  >
                    <DropdownMenuLabel>Sidebar control</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioItem value="open">Expanded</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="closed">Collapsed</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="expandable">
                      Expand on hover
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            }
          />
        </SidebarMotion>
      )}
    </AnimatePresence>
  )
}

interface SidebarContentProps {
  footer?: ReactNode
  /** Show the current section's page links under its main link */
  hasNestedMenus?: boolean
}

export const SidebarContent = ({ footer, hasNestedMenus = false }: SidebarContentProps) => {
  const { ref: projectRef } = useParams()

  return (
    <>
      <AnimatePresence mode="wait">
        <SidebarContentPrimitive>
          {projectRef ? (
            <motion.nav key="project-links">
              <ProjectLinks hasNestedMenus={hasNestedMenus} />
            </motion.nav>
          ) : (
            <motion.nav
              key="org-links"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <OrganizationLinks />
            </motion.nav>
          )}
        </SidebarContentPrimitive>
      </AnimatePresence>
      <SidebarFooter>
        <SidebarGroup className="p-0">{footer}</SidebarGroup>
      </SidebarFooter>
    </>
  )
}

export function SideBarNavLink({
  route,
  active,
  onClick,
  ...props
}: {
  route: Route
  active?: boolean
  onClick?: () => void
} & ComponentPropsWithoutRef<typeof SidebarMenuButton>) {
  const navigate = useNavigate()
  const { state: sidebarState } = useSidebar()

  const isActiveLink = !!(route.link && !route.disabled)
  const hasShortcut = !!(route.shortcutId && isActiveLink)

  // Collapsed: show immediately (replaces the old label-only tooltip
  // that used to surface the name of an icon-only item). Expanded:
  // slight delay so the tooltip doesn't flash while skimming the nav.
  const shortcutPopoverDelay = sidebarState === 'collapsed' ? 0 : 1000

  const buttonProps = {
    disabled: route.disabled,
    isActive: active,
    className:
      'h-9 rounded-lg px-2 gap-3 text-sm [&>svg]:size-4 data-[active=true]:bg-linear-to-r data-[active=true]:from-primary/20 data-[active=true]:to-primary/5 data-[active=true]:[&>svg]:text-primary-bright',
    size: 'default' as const,
    onClick: onClick,
  }

  const content = props.children ? (
    props.children
  ) : (
    <>
      {route.icon}
      <span>{route.label}</span>
      {route.isNew && (
        <Badge
          variant="success"
          className="ml-auto shrink-0 px-1.5 py-0.5 text-[9px] uppercase tracking-wider"
        >
          New
        </Badge>
      )}
    </>
  )

  const button = isActiveLink ? (
    <SidebarMenuButton {...buttonProps} asChild>
      <DynamicLink href={route.link!}>{content}</DynamicLink>
    </SidebarMenuButton>
  ) : (
    <SidebarMenuButton {...buttonProps}>{content}</SidebarMenuButton>
  )

  return (
    <SidebarMenuItem>
      {hasShortcut ? (
        <Shortcut
          label={
            route.shortcutId === SHORTCUT_IDS.NAV_ADVISORS || route.key === 'explorer'
              ? `Go to ${route.label}`
              : undefined
          }
          id={route.shortcutId!}
          onTrigger={() => navigateToUrl(navigate, route.link!)}
          side="right"
          delayDuration={shortcutPopoverDelay}
        >
          {button}
        </Shortcut>
      ) : (
        button
      )}
    </SidebarMenuItem>
  )
}

const ActiveDot = ({ hasErrors, hasWarnings }: { hasErrors: boolean; hasWarnings: boolean }) => {
  return (
    <div
      className={cn(
        'absolute pointer-events-none flex h-2 w-2 top-2 left-4.5 z-10 rounded-full',
        hasErrors ? 'bg-destructive-600' : hasWarnings ? 'bg-warning-600' : 'bg-transparent'
      )}
    />
  )
}

const ProjectLinks = ({ hasNestedMenus }: { hasNestedMenus: boolean }) => {
  const { slot, setSlot } = useSidebarMenuSlot()

  useEffect(() => {
    // Sections near the bottom would otherwise open their links below the fold
    slot?.scrollIntoView({ block: 'nearest' })
  }, [slot])

  const pathname = useLocation({ select: (location) => location.pathname })
  const track = useTrack()
  const { ref } = useParams()
  const { data: project } = useSelectedProjectQuery()
  const { securityLints, errorLints } = useLints()

  const activeRoute = pathname.replace(/\/$/, '').split('/')[3]

  const {
    projectAuthAll: authEnabled,
    projectEdgeFunctionAll: edgeFunctionsEnabled,
    projectStorageAll: storageEnabled,
    realtimeAll: realtimeEnabled,
  } = useIsFeatureEnabled([
    'project_auth:all',
    'project_edge_function:all',
    'project_storage:all',
    'realtime:all',
  ])

  const authOverviewPageEnabled = useFlag('authOverviewPage')
  const computeEnabled = useFlag('compute')

  const toolRoutes = useGenerateToolRoutes()
  const productRoutes = generateProductRoutes(ref, project, {
    auth: authEnabled,
    edgeFunctions: edgeFunctionsEnabled,
    storage: storageEnabled,
    realtime: realtimeEnabled,
    authOverviewPage: authOverviewPageEnabled,
    compute: computeEnabled,
  })
  const otherRoutes = useGenerateOtherRoutes()
  const settingsRoutes = generateSettingsRoutes(ref)

  const groups = groupNavigationRoutes([
    ...toolRoutes,
    ...productRoutes,
    ...otherRoutes,
    ...settingsRoutes,
  ])

  const isRouteActive = (key: string) =>
    activeRoute === key || (key === 'issues' && activeRoute === 'advisors')

  return (
    <>
      <SidebarGroup>
        <SidebarMenu>
          <SideBarNavLink
            active={isUndefined(activeRoute) && !isUndefined(ref)}
            route={{
              key: 'HOME',
              label: 'Overview',
              icon: <LayoutGridIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />,
              link: `/project/${ref}`,
              linkElement: <ProjectIndexPageLink projectRef={ref} />,
              shortcutId: SHORTCUT_IDS.NAV_HOME,
            }}
          />
        </SidebarMenu>
      </SidebarGroup>
      {groups.map((group) => (
        <SidebarGroup key={group.key} className="pt-0">
          <SidebarGroupLabel className="text-xs text-foreground-lighter">
            {group.label}
          </SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            {group.routes.map((route) => {
              const isActive = isRouteActive(route.key)
              const isAdvisor = route.key === 'issues' || route.key === 'advisors'

              return (
                <Fragment key={route.key}>
                  <SideBarNavLink
                    route={route}
                    active={isActive}
                    onClick={
                      route.key === 'explorer' && activeRoute === 'sql'
                        ? () => track('sql_editor_back_explorer_clicked')
                        : undefined
                    }
                  >
                    {isAdvisor && (
                      <>
                        {route.icon}
                        <span>{route.label}</span>
                        {!route.disabled && (
                          <ActiveDot
                            hasErrors={errorLints.length > 0}
                            hasWarnings={securityLints.length > 0}
                          />
                        )}
                      </>
                    )}
                  </SideBarNavLink>
                  {isActive && hasNestedMenus && (
                    <li ref={setSlot} className="ml-4 border-l pl-1 empty:hidden" />
                  )}
                </Fragment>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  )
}

const rootRouteApi = getRouteApi('__root__')

const OrganizationLinks = () => {
  const pathname = useLocation({ select: (location) => location.pathname })
  const { slug } = useParams()
  const orgSlug = rootRouteApi.useSearch({ select: (s) => s.orgSlug })

  const organizationSlug: string = slug ?? orgSlug ?? ''

  const { data: org } = useSelectedOrganizationQuery()
  const isUserMFAEnabled = useIsMFAEnabled()
  const disableAccessMfa = org?.organization_requires_mfa && !isUserMFAEnabled

  const showBilling = useIsFeatureEnabled('billing:all')

  const activeRoute = pathname.replace(/\/$/, '').split('/')[3]
  const navMenuItems = [
    {
      label: 'Projects',
      href: `/org/${organizationSlug}`,
      key: 'projects',
      icon: <BoxesIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />,
      shortcutId: SHORTCUT_IDS.NAV_ORG_PROJECTS,
    },
    {
      label: 'Team',
      href: `/org/${organizationSlug}/team`,
      key: 'team',
      icon: <UsersIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />,
      shortcutId: SHORTCUT_IDS.NAV_ORG_TEAM,
    },
    {
      label: 'Integrations',
      href: `/org/${organizationSlug}/integrations`,
      key: 'integrations',
      icon: <BlocksIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />,
      shortcutId: SHORTCUT_IDS.NAV_ORG_INTEGRATIONS,
    },
    {
      label: 'Usage',
      href: `/org/${organizationSlug}/usage`,
      key: 'usage',
      icon: <ChartAreaIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />,
      shortcutId: SHORTCUT_IDS.NAV_ORG_USAGE,
    },
    ...(showBilling
      ? [
          {
            label: 'Billing',
            href: `/org/${organizationSlug}/billing`,
            key: 'billing',
            icon: <ReceiptIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />,
            shortcutId: SHORTCUT_IDS.NAV_ORG_BILLING,
          },
        ]
      : []),
    {
      label: 'Organization Settings',
      href: `/org/${organizationSlug}/general`,
      key: 'settings',
      icon: <SettingsIcon size={ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />,
      shortcutId: SHORTCUT_IDS.NAV_ORG_SETTINGS,
    },
  ]

  if (!organizationSlug) return null

  return (
    <SidebarGroup className="gap-0.5">
      <SidebarMenu className="flex flex-col gap-1">
        {navMenuItems.map((item, i) => (
          <SideBarNavLink
            key={item.key}
            active={
              i === 0
                ? activeRoute === undefined
                : item.key === 'settings'
                  ? ORG_SETTINGS_ROUTES.includes(activeRoute ?? '')
                  : activeRoute === item.key
            }
            route={{
              label: item.label,
              link: item.href,
              key: item.label,
              icon: item.icon,
              disabled: disableAccessMfa,
              shortcutId: item.shortcutId,
            }}
          />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
