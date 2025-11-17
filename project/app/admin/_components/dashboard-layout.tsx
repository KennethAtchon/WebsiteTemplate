"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from '@/features/auth/components/firebase-provider';
import UserButton from "@/features/auth/components/user-button";
import {
  CalendarClock,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Code,
  Mail,
  Menu,
  X,
  MessageSquare,
} from "lucide-react";

import { Button } from '@/shared/components/ui/button';
import { HelpModal } from "@/app/admin/_components/HelpModal";
import { Dialog } from '@/shared/components/ui/dialog';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { debugLog } from '@/shared/utils/debug';

interface AdminNavItem {
  href: string
  icon: React.ElementType
  label: string
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { href: "/admin/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/admin/orders", icon: ShoppingCart, label: "Orders" },
  { href: "/admin/customers", icon: Users, label: "Customers" },
  { href: "/admin/contactmessages", icon: Mail, label: "Contact Messages" },
  { href: "/admin/developer", icon: Code, label: "Developer" },
];

const BRAND_CONFIG = {
  name: "Admin",
  icon: LayoutDashboard,
} as const;

function findNavItemByPath(pathname: string): AdminNavItem | undefined {
  return ADMIN_NAV_ITEMS.find((item) => item.href === pathname)
}

function findParentNavItem(pathname: string): AdminNavItem | undefined {
  const parentMatches = ADMIN_NAV_ITEMS
    .filter((item) => {
      const normalizedHref = item.href.endsWith("/") ? item.href : `${item.href}/`
      return pathname.startsWith(normalizedHref) && item.href !== pathname
    })
    .sort((a, b) => b.href.length - a.href.length)

  return parentMatches[0]
}

function capitalizeWords(text: string): string {
  return text
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

function createSubPageTitle(parentLabel: string, subPath: string): string {
  const cleanSubPath = subPath
    .replace(/^\//, "")
    .replace(/-/g, " ")

  const capitalizedSubPath = capitalizeWords(cleanSubPath)

  return capitalizedSubPath ? `${parentLabel}: ${capitalizedSubPath}` : parentLabel
}

function getPageTitle(pathname: string): string {
  const exactMatch = findNavItemByPath(pathname)
  if (exactMatch) {
    return exactMatch.label
  }

  const parentMatch = findParentNavItem(pathname)
  if (parentMatch && pathname.startsWith(parentMatch.href)) {
    const subPath = pathname.substring(parentMatch.href.length)
    return createSubPageTitle(parentMatch.label, subPath)
  }

  if (pathname === "/admin/" || pathname === "/admin") {
    return "Dashboard"
  }

  const pathParts = pathname.split("/")
  const lastPart = pathParts.pop() || ""
  const cleanPath = lastPart.replace(/-/g, " ")

  return capitalizeWords(cleanPath) || "Dashboard"
}

interface SidebarProps {
  pathname: string
}

function BrandHeader() {
  const BrandIcon = BRAND_CONFIG.icon

  return (
    <div className="flex h-16 items-center border-b px-6">
      <Link href="/" className="flex items-center gap-3 font-bold">
        <BrandIcon className="h-5 w-5" />
        <span className="text-lg">{BRAND_CONFIG.name}</span>
      </Link>
    </div>
  )
}

function NavigationLink({ item, isActive }: { item: AdminNavItem; isActive: boolean }) {
  const Icon = item.icon

  return (
    <Link
      href={item.href}
      className={`flex items-center gap-3 rounded px-3 py-2 text-sm ${
        isActive
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{item.label}</span>
    </Link>
  )
}

function DesktopSidebar({ pathname }: SidebarProps) {
  return (
    <div className="hidden w-64 flex-col border-r bg-white md:flex">
      <BrandHeader />
      <div className="flex-1 overflow-auto py-4">
        <nav className="grid gap-2 px-3">
          {ADMIN_NAV_ITEMS.map((item) => (
            <NavigationLink
              key={item.href}
              item={item}
              isActive={pathname === item.href}
            />
          ))}
        </nav>
      </div>
      <div className="border-t p-4">
        <UserButton />
      </div>
    </div>
  )
}

interface MobileSidebarProps {
  isOpen: boolean
  onClose: () => void
  pathname: string
}

function MobileBrandHeader({ onClose }: { onClose: () => void }) {
  const BrandIcon = BRAND_CONFIG.icon

  return (
    <div className="flex h-16 items-center justify-between border-b px-6">
      <Link href="/" className="flex items-center gap-3 font-bold">
        <BrandIcon className="h-4 w-4" />
        <span className="text-lg">{BRAND_CONFIG.name}</span>
      </Link>
      <Button variant="ghost" size="icon" onClick={onClose}>
        <X className="h-5 w-5" />
      </Button>
    </div>
  )
}

function MobileSidebar({ isOpen, onClose, pathname }: MobileSidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={onClose}
        />
      )}
      <div
        className={`fixed top-0 left-0 bottom-0 w-3/4 max-w-[270px] z-30 transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } flex flex-col border-r bg-white shadow-lg md:hidden`}
      >
        <MobileBrandHeader onClose={onClose} />
        <div className="flex-1 overflow-y-auto py-4">
          <nav className="grid gap-2 px-3">
            {ADMIN_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded px-3 py-2 text-sm ${
                  pathname === item.href
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
                onClick={onClose}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
        <div className="border-t p-4">
          <UserButton />
        </div>
      </div>
    </>
  )
}

interface DashboardLayoutProps {
  children: React.ReactNode
}

interface LayoutState {
  helpOpen: boolean
  mobileNavOpen: boolean
  isCheckingAuth: boolean
}

const INITIAL_LAYOUT_STATE: LayoutState = {
  helpOpen: false,
  mobileNavOpen: false,
  isCheckingAuth: true,
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [layoutState, setLayoutState] = useState<LayoutState>(INITIAL_LAYOUT_STATE)
  const pathname = usePathname()
  const { user, loading } = useAuth()
  const router = useRouter()
  const { authenticatedFetch } = useAuthenticatedFetch()

  const updateLayoutState = (updates: Partial<LayoutState>) => {
    setLayoutState(prev => ({ ...prev, ...updates }))
  }

  useEffect(() => {
    const checkAdminAccess = async () => {
      if (loading) return

      if (!user) {
        debugLog.info('No user found, redirecting to home', { service: 'dashboard-layout' })
        router.push('/')
        return
      }

      try {
        const response = await authenticatedFetch('/api/admin/verify')

        if (response.ok) {
          debugLog.info('Admin access verified', {
            service: 'dashboard-layout',
            userId: user.uid
          })
          updateLayoutState({ isCheckingAuth: false })
        } else {
          debugLog.warn('Admin verification failed', {
            service: 'dashboard-layout',
            status: response.status,
            userId: user.uid
          })
          router.push('/')
        }
      } catch (error) {
        debugLog.error('Error checking admin status', {
          service: 'dashboard-layout',
          userId: user.uid
        }, error)
        router.push('/')
      }
    }

    checkAdminAccess()
  }, [loading, user, router])

  useEffect(() => {
    updateLayoutState({ mobileNavOpen: false })
  }, [pathname])

  useEffect(() => {
    const bodyStyle = document.body.style
    bodyStyle.overflow = layoutState.mobileNavOpen ? "hidden" : "unset"

    return () => {
      bodyStyle.overflow = "unset"
    }
  }, [layoutState.mobileNavOpen])

  if (loading || layoutState.isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto" />
          <p className="text-sm text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen relative overflow-x-hidden">
      <DesktopSidebar pathname={pathname} />
      <MobileSidebar
        isOpen={layoutState.mobileNavOpen}
        onClose={() => updateLayoutState({ mobileNavOpen: false })}
        pathname={pathname}
      />

      <div className="flex flex-col overflow-auto w-full">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-white px-4 md:px-6">
          <Button
            variant="outline"
            size="icon"
            className="shrink-0 md:hidden"
            onClick={() => updateLayoutState({ mobileNavOpen: true })}
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle navigation menu</span>
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold">{getPageTitle(pathname)}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => updateLayoutState({ helpOpen: true })}
            >
              <span className="sr-only">Help</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <path d="M12 17h.01" />
              </svg>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>

      <Dialog open={layoutState.helpOpen} onOpenChange={(open) => updateLayoutState({ helpOpen: open })}>
        <HelpModal />
      </Dialog>
    </div>
  )
}
