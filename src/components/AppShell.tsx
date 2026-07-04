'use client'

import { usePathname } from 'next/navigation'
import Header from '@/components/Header'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const hideHeader = pathname === '/login' || pathname.startsWith('/login/')

  if (hideHeader) return <main className="flex-1">{children}</main>

  return (
    <>
      <Header />
      <main className="flex-1 pt-24 sm:pt-16">{children}</main>
    </>
  )
}
