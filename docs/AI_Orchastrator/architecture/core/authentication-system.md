# Authentication System - Core Architecture

## Overview

Firebase Authentication with server-side token verification and session management.

See [Authorization & Roles](./authorization-roles.md) for detailed implementation.

---

## Key Components

1. **Firebase Auth** - Client-side authentication
2. **Server-side Verification** - Token validation in API routes
3. **Custom Claims** - Role-based access control
4. **AuthGuard** - Client-side route protection
5. **Middleware** - API route protection

---

## Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Client
    participant Firebase
    participant API
    participant Database
    
    User->>Client: Sign in (email/password)
    Client->>Firebase: signInWithEmailAndPassword
    Firebase-->>Client: ID Token
    
    Client->>API: Request with token
    API->>Firebase: Verify token
    Firebase-->>API: Decoded token
    
    API->>Database: Get/Create user
    Database-->>API: User data
    
    API-->>Client: Protected resource
```

---

## Related Documentation

- [Authorization & Roles](./authorization-roles.md)
- [API Route Protection](./api-route-protection.md)
- [Session Management](./session-management.md)

---

*Last Updated: December 2025*
