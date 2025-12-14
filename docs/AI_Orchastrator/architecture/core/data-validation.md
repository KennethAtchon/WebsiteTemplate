# Data Validation - Core Architecture

## Overview

Input validation patterns using Zod for type-safe runtime validation.

**Key Concepts:**
- Schema-based validation
- Type inference
- Custom validators
- Sanitization

---

## Table of Contents

1. [Zod Basics](#zod-basics)
2. [API Validation](#api-validation)
3. [Form Validation](#form-validation)
4. [Custom Validators](#custom-validators)
5. [Best Practices](#best-practices)

---

## Zod Basics

### Defining Schemas

```typescript
import { z } from 'zod';

// Basic types
const emailSchema = z.string().email();
const ageSchema = z.number().int().min(0).max(150);
const urlSchema = z.string().url();

// Objects
const userSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  age: z.number().int().min(18).optional(),
});

// Arrays
const tagsSchema = z.array(z.string());

// Enums
const roleSchema = z.enum(['user', 'admin']);

// Type inference
type User = z.infer<typeof userSchema>;
// { email: string; name: string; age?: number }
```

---

## API Validation

### API Request Validation Flow

```mermaid
sequenceDiagram
    participant Client
    participant API as API Route
    participant Zod as Zod Schema
    participant Handler as Route Handler
    participant Response
    
    Client->>API: POST /api/users<br/>{ email, name, role }
    API->>API: await request.json()
    API->>Zod: schema.safeParse(body)
    
    Zod->>Zod: Validate email format
    Zod->>Zod: Validate name length
    Zod->>Zod: Validate role enum
    
    alt Validation Success
        Zod-->>API: { success: true, data: {...} }
        API->>API: Type-safe data available<br/>(TypeScript inference)
        API->>Handler: Process with validated data
        Handler->>Handler: Create user in database
        Handler-->>API: User created
        API->>Response: 201 { data: user }
        Response-->>Client: Success response
    else Validation Fails
        Zod-->>API: { success: false, error: {...} }
        API->>API: Extract error details
        API->>Response: 422 {<br/>  error: 'Validation failed',<br/>  details: [<br/>    { path: 'email', message: 'Invalid email' },<br/>    { path: 'name', message: 'Required' }<br/>  ]<br/>}
        Response-->>Client: Validation error response
    end
```

### Form Validation Flow (Client-Side)

```mermaid
sequenceDiagram
    participant User
    participant Form as React Form
    participant RHF as React Hook Form
    participant Zod as Zod Schema
    participant API as API Route
    
    User->>Form: Enter email, password
    Form->>RHF: handleSubmit(onSubmit)
    RHF->>Zod: Validate form data<br/>(via zodResolver)
    
    alt Client Validation Passes
        Zod-->>RHF: Valid data
        RHF->>Form: onSubmit(data)
        Form->>API: POST /api/auth/sign-in<br/>{ email, password }
        API->>API: Server-side validation
        API-->>Form: Success/Error response
    else Client Validation Fails
        Zod-->>RHF: Validation errors
        RHF->>Form: Set formState.errors
        Form->>User: Display field errors<br/>(errors.email.message)
        Note over User: User sees immediate feedback<br/>No API call made
    end
```

### Validating Request Body

```typescript
// app/api/users/route.ts
import { z } from 'zod';

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  role: z.enum(['user', 'admin']).default('user'),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  // Validate
  const result = createUserSchema.safeParse(body);
  
  if (!result.success) {
    return NextResponse.json(
      {
        error: 'Validation failed',
        details: result.error.errors
      },
      { status: 422 }
    );
  }
  
  // Type-safe data
  const validData = result.data;
  // validData.email is string
  // validData.name is string
  // validData.role is 'user' | 'admin'
  
  const user = await createUser(validData);
  
  return NextResponse.json({ data: user }, { status: 201 });
}
```

---

## Form Validation

### Client-Side with React Hook Form

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const formSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormData = z.infer<typeof formSchema>;

export function LoginForm() {
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(formSchema),
  });
  
  const onSubmit = async (data: FormData) => {
    // data is validated
    await login(data.email, data.password);
  };
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('email')} />
      {errors.email && <span>{errors.email.message}</span>}
      
      <input {...register('password')} type="password" />
      {errors.password && <span>{errors.password.message}</span>}
      
      <button type="submit">Sign In</button>
    </form>
  );
}
```

---

## Custom Validators

### Custom Validation Logic

```typescript
const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (val) => /[A-Z]/.test(val),
    'Password must contain at least one uppercase letter'
  )
  .refine(
    (val) => /[a-z]/.test(val),
    'Password must contain at least one lowercase letter'
  )
  .refine(
    (val) => /[0-9]/.test(val),
    'Password must contain at least one number'
  );
```

### Async Validation

```typescript
const emailSchema = z.string().email().refine(
  async (email) => {
    const exists = await checkEmailExists(email);
    return !exists;
  },
  { message: 'Email already exists' }
);
```

---

## Best Practices

### 1. Validate All User Input

```typescript
// ✅ CORRECT
const result = schema.safeParse(userInput);
if (!result.success) {
  return error422;
}

// ❌ WRONG: Trusting user input
const data = userInput; // No validation
```

### 2. Use Type Inference

```typescript
// ✅ CORRECT
const schema = z.object({ ... });
type Data = z.infer<typeof schema>;

// ❌ WRONG: Manual types can drift
const schema = z.object({ ... });
type Data = { ... }; // Separate definition
```

### 3. Provide Clear Error Messages

```typescript
// ✅ CORRECT
z.string().min(8, 'Password must be at least 8 characters')

// ❌ WRONG: Vague message
z.string().min(8, 'Invalid')
```

---

## Related Documentation

- [API Architecture](./api-architecture.md)
- [Error Handling](./error-handling.md)
- [Security Implementation](./security.md)

---

*Last Updated: December 2025*

