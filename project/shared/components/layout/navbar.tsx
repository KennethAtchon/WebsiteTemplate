"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from '@/shared/components/ui/button';
import { CartModal } from "@/shared/components/layout/cart-modal";
import Image from "next/image";
import UserButton from "@/features/auth/components/user-button";
import { useAuth } from '@/features/auth/components/firebase-provider';

// Constants
const LOGO_PATH = "/logo.png";
const LOGO_ALT = "[BUSINESS_NAME] Logo";
const LOGO_HEIGHT = 12;
const NAVBAR_HEIGHT = 16;
const BRAND_COLOR = "teal-600";
const BRAND_COLOR_LIGHT = "teal-300";

// Navigation configuration - customize as needed
const PUBLIC_NAVIGATION_LINKS = [
  { href: "/", label: "Home" },
  // Add your navigation links here
  // { href: "/products", label: "Products" },
  // { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
  // { href: "/faq", label: "FAQ" },
] as const;

const USER_ONLY_LINKS = [
  { href: "/account", label: "My Account" },
] as const;

/**
 * Navigation types for better type safety.
 */
type NavigationLink = {
  href: string;
  label: string;
};

/**
 * Main navigation bar component with responsive design and user authentication.
 * Features mobile menu, cart integration, and dynamic navigation based on auth state.
 */
export default function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();

  // Build navigation links based on authentication state
  const navigationLinks: readonly NavigationLink[] = user 
    ? [...PUBLIC_NAVIGATION_LINKS, ...USER_ONLY_LINKS]
    : PUBLIC_NAVIGATION_LINKS;

  /**
   * Determines if a navigation link is currently active.
   */
  const isLinkActive = (href: string): boolean => {
    if (href === "/") {
      return pathname === "/";
    }
    if (href === "/account") {
      return pathname.startsWith("/account");
    }
    return pathname === href;
  };

  /**
   * Generates CSS classes for navigation links with active state styling.
   */
  const getLinkClass = (href: string): string => {
    const baseClass = "text-lg font-medium transition-all duration-200 relative ";
    const activeClass = `text-${BRAND_COLOR} after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-${BRAND_COLOR}`;
    const inactiveClass = `text-gray-700 hover:text-${BRAND_COLOR} hover:after:absolute hover:after:bottom-0 hover:after:left-0 hover:after:w-full hover:after:h-0.5 hover:after:bg-${BRAND_COLOR_LIGHT}`;
    
    return baseClass + (isLinkActive(href) ? activeClass : inactiveClass);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur-md shadow-sm">
      <div className={`container flex h-${NAVBAR_HEIGHT} items-center justify-between`}>
        <Link href="/" className="transition-transform hover:scale-105">
          <Image 
            src={LOGO_PATH}
            alt={LOGO_ALT}
            width={0}
            height={0}
            sizes="100vw"
            className={`w-auto h-${LOGO_HEIGHT}`}
          />
        </Link>
        <nav className="hidden md:flex items-center gap-6">
          {navigationLinks.map(({ href, label }) => (
            <Link key={href} href={href} className={getLinkClass(href)}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <CartModal />
          <UserButton />
          <MobileMenuButton 
            isOpen={menuOpen}
            onToggle={() => setMenuOpen((prev) => !prev)}
          />
        </div>
      </div>
      <MobileMenu
        isOpen={menuOpen}
        navigationLinks={navigationLinks}
        isAuthenticated={!!user}
        onLinkClick={() => setMenuOpen(false)}
        getLinkClass={getLinkClass}
      />
    </header>
  );
}

/**
 * Props for the MobileMenuButton component.
 */
interface MobileMenuButtonProps {
  /** Whether the mobile menu is currently open */
  isOpen: boolean;
  /** Callback to toggle the mobile menu */
  onToggle: () => void;
}

/**
 * Mobile hamburger menu button component.
 */
function MobileMenuButton({ isOpen, onToggle }: MobileMenuButtonProps) {
  return (
    <Button
      className="md:hidden cursor-pointer"
      size="icon"
      variant="ghost"
      onClick={onToggle}
      aria-label={isOpen ? "Close menu" : "Open menu"}
      aria-expanded={isOpen}
    >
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
        className="h-6 w-6"
      >
        <line x1="4" x2="20" y1="12" y2="12" />
        <line x1="4" x2="20" y1="6" y2="6" />
        <line x1="4" x2="20" y1="18" y2="18" />
      </svg>
      <span className="sr-only">{isOpen ? "Close menu" : "Open menu"}</span>
    </Button>
  );
}

/**
 * Props for the MobileMenu component.
 */
interface MobileMenuProps {
  /** Whether the mobile menu is open */
  isOpen: boolean;
  /** Array of navigation links to display */
  navigationLinks: readonly NavigationLink[];
  /** Whether the user is authenticated */
  isAuthenticated: boolean;
  /** Callback when a link is clicked */
  onLinkClick: () => void;
  /** Function to get CSS classes for links */
  getLinkClass: (href: string) => string;
}

/**
 * Mobile navigation menu component with authentication options.
 */
function MobileMenu({ 
  isOpen, 
  navigationLinks, 
  isAuthenticated, 
  onLinkClick, 
  getLinkClass 
}: MobileMenuProps) {
  if (!isOpen) return null;

  return (
    <nav className="md:hidden absolute top-16 left-0 w-full bg-white/95 backdrop-blur-md border-t border-b shadow-lg z-50">
      <div className="flex flex-col p-6 space-y-6">
        {navigationLinks.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={getLinkClass(href)}
            onClick={onLinkClick}
          >
            {label}
          </Link>
        ))}
        {!isAuthenticated && (
          <div className="flex flex-col space-y-4 pt-4 border-t border-gray-200">
            <Button variant="ghost" asChild className="w-full justify-start">
              <Link href="/sign-in" onClick={onLinkClick}>
                Sign In
              </Link>
            </Button>
            <Button asChild className="w-full">
              <Link href="/sign-up" onClick={onLinkClick}>
                Sign Up
              </Link>
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
}
