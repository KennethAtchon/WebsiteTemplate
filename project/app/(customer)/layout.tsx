import { ReactNode } from 'react';

const CUSTOMER_LAYOUT_CLASSES = "min-h-screen bg-background";

interface CustomerLayoutProps {
  readonly children: ReactNode;
}

/**
 * Layout component for customer-facing pages (account, booking, cart, etc.)
 * Provides basic main wrapper with theme-aware background
 */
export default function CustomerLayout({ children }: CustomerLayoutProps) {
  return (
    <div className={CUSTOMER_LAYOUT_CLASSES}>
      <main>
        {children}
      </main>
    </div>
  );
}