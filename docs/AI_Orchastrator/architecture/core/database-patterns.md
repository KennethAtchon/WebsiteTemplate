# Database Patterns - Core Architecture

## Overview

Database design patterns and best practices using Prisma ORM with PostgreSQL.

**Key Patterns:**
- Schema design
- Query optimization
- Connection pooling
- Data encryption
- Soft deletes
- Performance monitoring

---

## Table of Contents

1. [Schema Design](#schema-design)
2. [Prisma Client Configuration](#prisma-client-configuration)
3. [Query Patterns](#query-patterns)
4. [Connection Pooling](#connection-pooling)
5. [Performance Monitoring](#performance-monitoring)
6. [Data Encryption](#data-encryption)
7. [Best Practices](#best-practices)

---

## Schema Design

### Model Structure

```prisma
model User {
  id          String   @id @default(uuid())
  firebaseUid String?  @unique @map("firebase_uid")
  email       String   @unique
  name        String
  role        String   @default("user")
  isActive    Boolean  @default(true)
  
  // Soft delete
  isDeleted   Boolean  @default(false) @map("is_deleted")
  deletedAt   DateTime? @map("deleted_at")
  
  // Timestamps
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt
  
  // Relations
  orders      Order[]
  
  // Indexes
  @@index([email])
  @@index([firebaseUid])
  @@index([role, isActive, isDeleted])
  
  @@map("user")
}
```

### Key Principles

**1. Use UUIDs for IDs**
```prisma
id String @id @default(uuid())
```

**2. Snake Case for Database**
```prisma
firebaseUid String @map("firebase_uid")
@@map("user")  // Table name
```

**3. Indexes for Performance**
```prisma
@@index([email])
@@index([role, isActive, isDeleted])  // Composite index
```

**4. Soft Deletes**
```prisma
isDeleted Boolean @default(false)
deletedAt DateTime?
deletedBy String?  // Audit trail
```

---

## Prisma Client Configuration

### Connection Pooling

```typescript
const getConnectionPoolConfig = (): Prisma.PrismaClientOptions => ({
  log: isProduction ? ['error'] : ['query', 'info', 'warn', 'error'],
  datasourceUrl: getDatabaseUrlWithPooling(),
  errorFormat: 'colorless',
});

function getDatabaseUrlWithPooling(): string {
  const url = new URL(process.env.DATABASE_URL);
  
  url.searchParams.set('connection_limit', '20');
  url.searchParams.set('pool_timeout', '10');
  url.searchParams.set('pool', 'true');
  
  return url.toString();
}
```

### Global Instance (Development)

```typescript
declare global {
  var prisma: PrismaClient;
}

if (APP_ENV === "production") {
  prisma = new PrismaClient(config);
} else {
  if (!global.prisma) {
    global.prisma = new PrismaClient(config);
  }
  prisma = global.prisma;
}

export { prisma };
```

---

## Query Patterns

### Database Query Flow

```mermaid
sequenceDiagram
    participant API as API Route
    participant Prisma as Prisma Client
    participant Pool as Connection Pool
    participant PostgreSQL
    participant Monitor as Query Monitor
    
    API->>Prisma: prisma.user.findUnique({ where: { id } })
    Prisma->>Pool: Request connection
    Pool->>Pool: Check available connections
    
    alt Connection Available
        Pool-->>Prisma: Connection acquired
        Prisma->>Monitor: Start query timer
        Prisma->>PostgreSQL: SELECT * FROM "user" WHERE id = $1
        PostgreSQL->>PostgreSQL: Execute query (with indexes)
        PostgreSQL-->>Prisma: Query result
        Prisma->>Monitor: Record query duration
        Prisma->>Pool: Release connection
        
        alt Query Duration > 100ms
            Monitor->>Monitor: Log slow query warning
        end
        
        Prisma-->>API: User data (typed)
        API->>API: Process response
    else No Connection Available
        Pool->>Pool: Wait for available connection<br/>(up to poolTimeout)
        
        alt Connection Available Before Timeout
            Pool-->>Prisma: Connection acquired
            Note over Prisma,PostgreSQL: Continue with query...
        else Timeout
            Pool-->>Prisma: Connection timeout error
            Prisma-->>API: Database connection error
            API->>API: Return 503 Service Unavailable
        end
    end
```

### Transaction Flow

```mermaid
sequenceDiagram
    participant API as API Route
    participant Prisma as Prisma Client
    participant PostgreSQL
    
    API->>Prisma: prisma.$transaction([...])
    Prisma->>PostgreSQL: BEGIN TRANSACTION
    
    Note over Prisma,PostgreSQL: Execute multiple operations
    
    Prisma->>PostgreSQL: UPDATE user SET ... WHERE id = $1
    PostgreSQL-->>Prisma: Updated
    Prisma->>PostgreSQL: INSERT INTO order ... VALUES (...)
    PostgreSQL-->>Prisma: Inserted
    
    alt All Operations Succeed
        Prisma->>PostgreSQL: COMMIT
        PostgreSQL-->>Prisma: Transaction committed
        Prisma-->>API: Transaction result
    else Any Operation Fails
        Prisma->>PostgreSQL: ROLLBACK
        PostgreSQL-->>Prisma: Transaction rolled back
        Prisma-->>API: Transaction error
        API->>API: Handle error (no partial updates)
    end
```

### Basic CRUD

```typescript
// Create
const user = await prisma.user.create({
  data: {
    email: 'user@example.com',
    name: 'John Doe',
  }
});

// Read
const user = await prisma.user.findUnique({
  where: { id: userId }
});

// Update
const user = await prisma.user.update({
  where: { id: userId },
  data: { name: 'Jane Doe' }
});

// Delete (soft)
const user = await prisma.user.update({
  where: { id: userId },
  data: {
    isDeleted: true,
    deletedAt: new Date(),
  }
});

// Delete (hard)
await prisma.user.delete({
  where: { id: userId }
});
```

### Pagination

```typescript
const page = 1;
const pageSize = 20;
const skip = (page - 1) * pageSize;

const [users, total] = await Promise.all([
  prisma.user.findMany({
    where: { isDeleted: false },
    skip,
    take: pageSize,
    orderBy: { createdAt: 'desc' },
  }),
  prisma.user.count({
    where: { isDeleted: false },
  }),
]);

return {
  data: users,
  total,
  page,
  pageSize,
  totalPages: Math.ceil(total / pageSize),
};
```

### Filtering

```typescript
const users = await prisma.user.findMany({
  where: {
    AND: [
      { isDeleted: false },
      { isActive: true },
      {
        OR: [
          { email: { contains: searchTerm } },
          { name: { contains: searchTerm } },
        ]
      },
    ],
  },
});
```

### Relations

```typescript
// Include related data
const user = await prisma.user.findUnique({
  where: { id: userId },
  include: {
    orders: true,
    subscriptions: true,
  },
});

// Select specific fields
const user = await prisma.user.findUnique({
  where: { id: userId },
  select: {
    id: true,
    email: true,
    name: true,
    orders: {
      where: { status: 'completed' },
      select: {
        id: true,
        totalAmount: true,
      },
    },
  },
});
```

---

## Connection Pooling

### Configuration

```typescript
const CONNECTION_POOL_CONFIG = {
  maxConnections: 20,        // Maximum concurrent connections
  poolTimeout: 10,           // Pool timeout in seconds
  queryTimeout: 5000,        // Query timeout in milliseconds
  retryAttempts: 3,          // Retry attempts
  healthCheckInterval: 30000 // Health check every 30s
};
```

### Health Checks

```typescript
async function ensureConnectionHealth(): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      if (attempt === maxRetries) {
        return false;
      }
      await sleep(retryDelay * attempt);
    }
  }
  return false;
}
```

### Graceful Shutdown

```typescript
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
```

---

## Performance Monitoring

### Query Monitoring

```typescript
// Prisma middleware for monitoring
const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const start = Date.now();
        
        const result = await query(args);
        const duration = Date.now() - start;
        
        // Alert on slow queries
        if (duration > 100) {
          debugLog.warn('Slow query detected', {
            model,
            operation,
            duration: `${duration}ms`,
          });
        }
        
        return result;
      }
    }
  }
});
```

### Metrics Collection

```typescript
// Track query performance
interface QueryMetrics {
  model: string;
  operation: string;
  duration: number;
  timestamp: Date;
}

const queryMetrics: QueryMetrics[] = [];

function recordQueryMetric(metric: QueryMetrics) {
  queryMetrics.push(metric);
  
  // Keep last 1000
  if (queryMetrics.length > 1000) {
    queryMetrics.shift();
  }
}
```

---

## Data Encryption

### Sensitive Fields

```typescript
// Encrypt sensitive data before storage
const prisma = basePrisma.$extends({
  query: {
    contactMessage: {
      async create({ args, query }) {
        // Encrypt before storing
        if (args.data.email) {
          args.data.email = encrypt(args.data.email);
        }
        if (args.data.phone) {
          args.data.phone = encrypt(args.data.phone);
        }
        
        const result = await query(args);
        
        // Decrypt for return
        if (result.email) {
          result.email = decrypt(result.email);
        }
        if (result.phone) {
          result.phone = decrypt(result.phone);
        }
        
        return result;
      },
      
      async findMany({ args, query }) {
        const results = await query(args);
        
        // Decrypt all results
        results.forEach(record => {
          if (record.email) record.email = decrypt(record.email);
          if (record.phone) record.phone = decrypt(record.phone);
        });
        
        return results;
      },
    },
  },
});
```

### Encryption Utilities

```typescript
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const algorithm = 'aes-256-gcm';
const key = Buffer.from(ENCRYPTION_KEY, 'hex'); // 32 bytes

export function encrypt(text: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv(algorithm, key, iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decrypt(encrypted: string): string {
  const [ivHex, authTagHex, ciphertext] = encrypted.split(':');
  
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = createDecipheriv(algorithm, key, iv);
  
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return decrypted;
}
```

---

## Best Practices

### 1. Use Transactions for Multiple Operations

```typescript
// ✅ CORRECT
await prisma.$transaction(async (tx) => {
  const user = await tx.user.create({ data: {...} });
  const order = await tx.order.create({
    data: { userId: user.id, ... }
  });
  return { user, order };
});

// ❌ WRONG: Separate operations (not atomic)
const user = await prisma.user.create({...});
const order = await prisma.order.create({...}); // Could fail, leaving orphan user
```

### 2. Always Filter Out Soft-Deleted Records

```typescript
// ✅ CORRECT
const users = await prisma.user.findMany({
  where: { isDeleted: false }
});

// ❌ WRONG: Returns deleted records
const users = await prisma.user.findMany();
```

### 3. Use Indexes for Frequently Queried Fields

```prisma
// ✅ CORRECT
@@index([email])
@@index([createdAt])
@@index([status, createdAt])  // Composite for common query
```

### 4. Use Select to Limit Fields

```typescript
// ✅ CORRECT: Only fetch needed fields
const users = await prisma.user.findMany({
  select: {
    id: true,
    email: true,
    name: true,
  }
});

// ❌ INEFFICIENT: Fetches all fields
const users = await prisma.user.findMany();
```

---

## Related Documentation

- [Data Validation](./data-validation.md)
- [Security Implementation](./security.md)
- [Error Handling](./error-handling.md)

---

*Last Updated: December 2025*

