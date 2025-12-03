# Component Architecture - Core Architecture

## Overview

React component design patterns and architecture using Next.js App Router, Server Components, and Client Components.

**Key Concepts:**
- Server Components vs Client Components
- Component composition
- Props patterns
- State management
- Component organization

---

## Table of Contents

1. [Server vs Client Components](#server-vs-client-components)
2. [Component Patterns](#component-patterns)
3. [Component Organization](#component-organization)
4. [Props Patterns](#props-patterns)
5. [Composition Patterns](#composition-patterns)
6. [Best Practices](#best-practices)

---

## Server vs Client Components

### Server Components (Default)

```tsx
// app/page.tsx
// No 'use client' directive = Server Component

export default async function HomePage() {
  // Can fetch data directly
  const data = await fetchData();
  
  return (
    <div>
      <h1>{data.title}</h1>
      <ClientComponent data={data} />
    </div>
  );
}
```

**Benefits:**
- Zero JavaScript to client
- Direct database access
- Async/await support
- Better performance
- SEO-friendly

**Limitations:**
- No state (useState, useReducer)
- No effects (useEffect)
- No event handlers
- No browser APIs

### Client Components

```tsx
// components/counter.tsx
'use client';

import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  
  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
}
```

**When to Use:**
- Interactive elements (onClick, onChange)
- State management (useState, useReducer)
- Effects (useEffect, useLayoutEffect)
- Browser APIs (localStorage, navigator)
- React hooks

---

## Component Patterns

### 1. Container/Presenter Pattern

```tsx
// Container (handles logic)
'use client';

export function UserListContainer() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchUsers().then(setUsers).finally(() => setLoading(false));
  }, []);
  
  if (loading) return <LoadingSpinner />;
  
  return <UserListPresenter users={users} />;
}

// Presenter (handles display)
interface UserListPresenterProps {
  users: User[];
}

export function UserListPresenter({ users }: UserListPresenterProps) {
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

### 2. Compound Components

```tsx
// Parent component with context
const TabsContext = createContext<TabsContextType>(null!);

export function Tabs({ children, defaultValue }: TabsProps) {
  const [value, setValue] = useState(defaultValue);
  
  return (
    <TabsContext.Provider value={{ value, setValue }}>
      <div className="tabs">{children}</div>
    </TabsContext.Provider>
  );
}

// Child components
export function TabsList({ children }: TabsListProps) {
  return <div className="tabs-list">{children}</div>;
}

export function TabsTrigger({ value, children }: TabsTriggerProps) {
  const { value: activeValue, setValue } = useContext(TabsContext);
  
  return (
    <button
      className={activeValue === value ? 'active' : ''}
      onClick={() => setValue(value)}
    >
      {children}
    </button>
  );
}

// Usage
<Tabs defaultValue="tab1">
  <TabsList>
    <TabsTrigger value="tab1">Tab 1</TabsTrigger>
    <TabsTrigger value="tab2">Tab 2</TabsTrigger>
  </TabsList>
  <TabsContent value="tab1">Content 1</TabsContent>
  <TabsContent value="tab2">Content 2</TabsContent>
</Tabs>
```

### 3. Render Props

```tsx
interface DataFetcherProps<T> {
  url: string;
  children: (data: T | null, loading: boolean, error: Error | null) => ReactNode;
}

export function DataFetcher<T>({ url, children }: DataFetcherProps<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    fetch(url)
      .then(res => res.json())
      .then(setData)
      .catch(setError)
      .finally(() => setLoading(false));
  }, [url]);
  
  return <>{children(data, loading, error)}</>;
}

// Usage
<DataFetcher<User> url="/api/users/me">
  {(user, loading, error) => {
    if (loading) return <Spinner />;
    if (error) return <Error message={error.message} />;
    if (!user) return <NotFound />;
    return <UserProfile user={user} />;
  }}
</DataFetcher>
```

---

## Component Organization

### Directory Structure

```
shared/components/
├── ui/               # Base UI components (buttons, inputs)
├── layout/           # Layout components (navbar, footer)
├── forms/            # Form components
└── common/           # Shared components

features/[feature]/components/
└── [feature-specific-components]
```

### File Naming

```
ComponentName.tsx      # PascalCase for components
component-name.tsx     # kebab-case acceptable
index.ts               # Export barrel
```

---

## Props Patterns

### TypeScript Interfaces

```typescript
// Basic props
interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}

// Extending HTML elements
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
}

// Generic components
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => ReactNode;
  keyExtractor: (item: T) => string;
}
```

### Prop Destructuring

```tsx
// ✅ CORRECT: Destructure with defaults
export function Button({ 
  children, 
  variant = 'primary', 
  disabled = false,
  ...rest 
}: ButtonProps) {
  return (
    <button 
      className={`btn btn-${variant}`}
      disabled={disabled}
      {...rest}
    >
      {children}
    </button>
  );
}
```

---

## Composition Patterns

### Component Composition

```tsx
// Compose small components into larger ones
export function UserCard({ user }: { user: User }) {
  return (
    <Card>
      <CardHeader>
        <Avatar src={user.avatar} alt={user.name} />
        <CardTitle>{user.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <p>{user.bio}</p>
      </CardContent>
      <CardFooter>
        <Button>Follow</Button>
      </CardFooter>
    </Card>
  );
}
```

### Slots Pattern

```tsx
interface PageLayoutProps {
  header: ReactNode;
  sidebar: ReactNode;
  content: ReactNode;
  footer: ReactNode;
}

export function PageLayout({ header, sidebar, content, footer }: PageLayoutProps) {
  return (
    <div className="page-layout">
      <header>{header}</header>
      <aside>{sidebar}</aside>
      <main>{content}</main>
      <footer>{footer}</footer>
    </div>
  );
}

// Usage
<PageLayout
  header={<NavBar />}
  sidebar={<Sidebar />}
  content={<MainContent />}
  footer={<Footer />}
/>
```

---

## Best Practices

### 1. Keep Components Small and Focused

```tsx
// ✅ CORRECT: Single responsibility
export function UserAvatar({ src, alt }: { src: string; alt: string }) {
  return <img src={src} alt={alt} className="avatar" />;
}

export function UserName({ name }: { name: string }) {
  return <h3>{name}</h3>;
}

// ❌ WRONG: Too many responsibilities
export function UserComponent({ user }) {
  // Handles display, editing, deletion, etc.
  // 500 lines of code
}
```

### 2. Use 'use client' Only When Necessary

```tsx
// ✅ CORRECT: Only interactive component is client
export default function Page() {
  return (
    <div>
      <StaticHeader />
      <InteractiveCounter />  {/* Client component */}
      <StaticFooter />
    </div>
  );
}

// ❌ WRONG: Entire page is client
'use client';
export default function Page() {
  // Everything ships to client
}
```

### 3. Extract Reusable Logic to Hooks

```tsx
// ✅ CORRECT
function useUserData(userId: string) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchUser(userId)
      .then(setUser)
      .finally(() => setLoading(false));
  }, [userId]);
  
  return { user, loading };
}

// Use in components
export function UserProfile({ userId }) {
  const { user, loading } = useUserData(userId);
  if (loading) return <Spinner />;
  return <div>{user.name}</div>;
}
```

---

## Related Documentation

- [State Management](./state-management.md)
- [Code Organization](./code-organization.md)
- [TypeScript Patterns](./typescript-patterns.md)

---

*Last Updated: December 2025*

