import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react'

interface SidebarMenuSlotValue {
  /** The element under the active sidebar link, while the sidebar is expanded */
  slot: HTMLElement | null
  setSlot: (element: HTMLElement | null) => void
}

const SidebarMenuSlotContext = createContext<SidebarMenuSlotValue>({
  slot: null,
  setSlot: () => {},
})

/**
 * Lets a section's layout render its page links inside the main sidebar, under the active link.
 * The layout owns those links but sits outside the sidebar, so they are portaled into this slot.
 */
export const SidebarMenuSlotProvider = ({ children }: PropsWithChildren) => {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  const value = useMemo(() => ({ slot, setSlot }), [slot])

  return <SidebarMenuSlotContext.Provider value={value}>{children}</SidebarMenuSlotContext.Provider>
}

export const useSidebarMenuSlot = () => useContext(SidebarMenuSlotContext)
