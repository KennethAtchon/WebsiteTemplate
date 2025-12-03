# TypeScript Patterns - Core Architecture

## Overview

TypeScript best practices and patterns for type safety.

---

## Type Definitions

### Interface vs Type

```typescript
// Use interface for objects
interface User {
  id: string;
  email: string;
  name: string;
}

// Use type for unions, primitives
type Status = 'pending' | 'completed' | 'cancelled';
type ID = string | number;
```

### Generics

```typescript
// Generic function
function identity<T>(arg: T): T {
  return arg;
}

// Generic component
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => ReactNode;
}

function List<T>({ items, renderItem }: ListProps<T>) {
  return <>{items.map(renderItem)}</>;
}
```

---

## Type Guards

```typescript
function isUser(obj: any): obj is User {
  return obj && typeof obj.email === 'string';
}

if (isUser(data)) {
  // TypeScript knows data is User
  console.log(data.email);
}
```

---

## Best Practices

1. Enable strict mode in `tsconfig.json`
2. Avoid `any` - use `unknown` if unsure
3. Use type inference when possible
4. Define types for all API responses
5. Use Zod for runtime validation + type inference

---

*Last Updated: December 2025*

