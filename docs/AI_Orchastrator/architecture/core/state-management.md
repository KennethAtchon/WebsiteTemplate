# State Management - Core Architecture

## Overview

State management patterns using React hooks, Context API, and local state.

---

## State Types

### 1. Local State (useState)

```tsx
function Counter() {
  const [count, setCount] = useState(0);
  
  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
}
```

### 2. Global State (Context)

```tsx
const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  
  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

### 3. Server State (React Query)

```tsx
const { data, isLoading, error } = useQuery({
  queryKey: ['user'],
  queryFn: fetchUser,
});
```

---

## Best Practices

1. Keep state as local as possible
2. Use Context for global app state (auth, theme)
3. Use React Query for server state
4. Avoid prop drilling with composition

---

## Related Documentation

- [Component Architecture](./component-architecture.md)

---

*Last Updated: December 2025*

