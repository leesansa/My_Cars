import type { ReactNode } from 'react'
import type { NavKey } from '@/lib/navigation'
import { AppHeader } from './AppHeader'
import { InboxWithUnread } from './InboxWithUnread'
import { BottomTabs } from './BottomTabs'
import { SiteFooter } from './SiteFooter'

export function PageLayout({ active, className, children }: {
  active: NavKey | 'notifications'
  className: string
  children: ReactNode
}) {
  return (
    <div className={className}>
      <AppHeader active={active} inbox={<InboxWithUnread active={active === 'notifications'} />} />
      {children}
      <SiteFooter />
      <BottomTabs active={active === 'notifications' ? undefined : active} />
    </div>
  )
}
