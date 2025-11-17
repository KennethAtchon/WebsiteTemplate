# Website Template - Project Overview

A comprehensive Next.js website template with pre-configured authentication (Firebase) and payment processing (Stripe). This template provides a solid foundation for building modern web applications with user management, e-commerce capabilities, and admin dashboards.

## Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Database Schema](#database-schema)
- [API Routes](#api-routes)
- [Security Features](#security-features)
- [Services & Utilities](#services--utilities)
- [Configuration](#configuration)
- [Deployment](#deployment)

---

## Architecture

### Project Structure

```
project/
├── app/                          # Next.js App Router pages
│   ├── (auth)/                   # Authentication routes (sign-in, sign-up)
│   ├── (customer)/               # Customer-facing routes
│   │   ├── account/              # User account management
│   │   ├── cart/                 # Shopping cart
│   │   ├── checkout/             # Checkout process
│   │   └── payment/              # Payment handling (success/cancel)
│   ├── (public)/                 # Public pages
│   │   ├── contact/              # Contact form
│   │   ├── faq/                  # FAQ page
│   │   ├── privacy/              # Privacy policy
│   │   └── terms/                # Terms of service
│   ├── admin/                    # Admin dashboard
│   │   ├── dashboard/            # Main dashboard
│   │   ├── customers/            # Customer management
│   │   ├── orders/               # Order management
│   │   ├── contactmessages/      # Contact message management
│   │   ├── settings/             # Admin settings
│   │   └── developer/            # Developer tools
│   └── api/                      # API routes
│       ├── admin/                # Admin-only endpoints
│       ├── customer/             # Customer endpoints
│       ├── public/               # Public endpoints
│       └── shared/               # Shared endpoints
├── features/                     # Feature modules
│   ├── auth/                     # Authentication feature
│   ├── customers/                # Customer management
│   ├── orders/                   # Order management
│   └── payments/                 # Payment processing
├── shared/                       # Shared utilities and components
│   ├── components/               # Reusable React components
│   ├── services/                 # Service layer
│   ├── utils/                    # Utility functions
│   ├── middleware/               # Middleware functions
│   └── constants/                # Application constants
├── infrastructure/               # Infrastructure code
│   └── database/                 # Database configuration
│       └── prisma/               # Prisma schema and migrations
└── public/                       # Static assets
```

### Design Patterns

- **Feature-based Architecture**: Code organized by features (auth, payments, orders)
- **Service Layer Pattern**: Business logic separated into service modules
- **Middleware Pattern**: Authentication, authorization, and security handled via middleware
- **API Route Protection**: Comprehensive protection wrapper for API routes

---

## Tech Stack

### Core Framework
- **Next.js 15.3.1** - React framework with App Router
- **React 19** - UI library
- **TypeScript** - Type safety

### Authentication
- **Firebase Authentication** - User authentication (email/password, Google OAuth)
- **Firebase Admin SDK** - Server-side authentication verification

### Database & ORM
- **PostgreSQL** - Primary database
- **Prisma 6.7.0** - ORM and database toolkit
- **Redis** (via ioredis) - Caching and rate limiting

### Payment Processing
- **Stripe** - Payment processing
- **@invertase/firestore-stripe-payments** - Stripe integration with Firestore

### UI Components
- **Radix UI** - Headless UI components
- **Tailwind CSS 4.1.6** - Utility-first CSS framework
- **shadcn/ui** - Component library built on Radix UI
- **Framer Motion** - Animation library
- **Lucide React** - Icon library

### Form Handling
- **React Hook Form** - Form state management
- **Zod** - Schema validation

### Email
- **Resend** - Email delivery service

### Storage
- **AWS S3 / Cloudflare R2** - File storage

### Testing
- **Jest** - Unit and integration testing
- **Playwright** - End-to-end testing
- **Testing Library** - React component testing

### Development Tools
- **ESLint** - Code linting
- **pnpm** - Package manager

---

## Features

### Authentication System

#### Client-Side Authentication
- **Firebase Provider** (`features/auth/components/firebase-provider.tsx`)
  - Email/password authentication
  - Google OAuth sign-in
  - User state management via React Context
  - Automatic token refresh

#### Server-Side Authentication
- **Firebase Middleware** (`features/auth/services/firebase-middleware.ts`)
  - `requireAuth()` - Verifies Firebase ID token and syncs with database
  - `requireAdmin()` - Verifies admin role from database
  - Automatic user creation in database on first login
  - Timezone detection and storage
  - Role synchronization between Firebase and database

#### Authentication Flow
1. User signs in via Firebase (client-side)
2. Client obtains Firebase ID token
3. API requests include token in `Authorization: Bearer <token>` header
4. Server verifies token using Firebase Admin SDK
5. Server syncs user data with PostgreSQL database
6. Database user record created/updated automatically

### Payment Processing

#### Stripe Integration
- **Payment Service** (`features/payments/services/payment-service.ts`)
  - Creates Stripe checkout sessions
  - Handles customer profile updates
  - Manages cart items and line items
  - Processes payment redirects

#### Payment Flow
1. Customer adds items to cart (stored in user's `cartItems` JSON field)
2. Customer proceeds to checkout
3. Payment service creates Stripe checkout session
4. Customer redirected to Stripe hosted checkout
5. On success, order created in database
6. Order confirmation email sent

#### Order Management
- Orders stored in PostgreSQL with Stripe session ID
- Duplicate order prevention via session ID tracking
- Order status tracking
- Soft delete support for orders

### Admin Dashboard

#### Features
- **Dashboard Overview**
  - Customer count metrics
  - Conversion analytics
  - Revenue tracking
  - Month-over-month comparisons

- **Customer Management** (`app/admin/customers/`)
  - View all customers
  - Customer details and order history
  - Customer search and filtering

- **Order Management** (`app/admin/orders/`)
  - View all orders
  - Order details and status
  - Order filtering and search
  - Order deletion (soft delete)

- **Contact Messages** (`app/admin/contactmessages/`)
  - View contact form submissions
  - Message management

- **Developer Tools** (`app/admin/developer/`)
  - Database introspection
  - Schema visualization
  - API endpoint testing

#### Admin Authentication
- Admin role stored in database (`User.role = 'admin'`)
- Admin verification endpoint (`/api/admin/verify`)
- Admin guard components protect admin routes
- Role synchronization with Firebase custom claims

### Customer Features

#### Account Management
- User profile management
- Order history
- Account settings

#### Shopping Features
- Shopping cart (stored in user's database record)
- Checkout process
- Payment processing
- Order tracking

### Public Pages

#### Contact Form
- Form submission handling
- Email notifications
- Message storage in database

#### FAQ Page
- Frequently asked questions
- Searchable content

#### Legal Pages
- Privacy policy
- Terms of service

---

## Database Schema

### Models

#### User Model
```prisma
model User {
  id          String   @id @default(uuid())
  firebaseUid String?  @unique
  name        String
  email       String   @unique
  phone       String?
  address     String?
  notes       String?
  cartItems   Json?    // Cart sync: stores {id: string, quantity: number}[]
  timezone    String?  @default("UTC")
  role        String   @default("user") // "user", "admin"
  isActive    Boolean  @default(true)
  isDeleted   Boolean  @default(false)
  deletedAt   DateTime?
  lastLogin   DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  Orders      Order[]
  
  @@index([firebaseUid])
  @@index([email])
  @@index([role, isActive, isDeleted])
}
```

#### Order Model
```prisma
model Order {
  id              String    @id @default(uuid())
  userId          String
  user            User      @relation(fields: [userId], references: [id])
  totalAmount     Decimal   @db.Decimal(10, 2)
  status          String?
  stripeSessionId String?  @unique // Prevents replay attacks
  skipPayment     Boolean   @default(false)
  
  // Soft delete fields
  isDeleted       Boolean   @default(false)
  deletedAt       DateTime?
  deletedBy       String?
  
  createdAt       DateTime  @default(now())
  
  @@index([userId, createdAt])
  @@index([isDeleted, status, createdAt])
}
```

#### ContactMessage Model
```prisma
model ContactMessage {
  id        String   @id @default(uuid())
  name      String
  email     String
  phone     String?
  subject   String
  message   String
  createdAt DateTime @default(now())
}
```

### Database Operations

- **Prisma Client**: Generated client for type-safe database access
- **Migrations**: Prisma migrations for schema changes
- **Introspection**: Dynamic schema introspection for admin tools

---

## API Routes

### Admin Routes (`/api/admin/`)

#### Authentication & Verification
- `POST /api/admin/verify` - Verify admin access

#### Analytics
- `GET /api/admin/analytics` - Dashboard analytics (conversion rates, customer metrics)

#### Customer Management
- `GET /api/admin/customers` - List all customers
- `GET /api/admin/customers/:id` - Get customer details

#### Order Management
- `GET /api/admin/orders` - List all orders
- `GET /api/admin/orders/:id` - Get order details
- `DELETE /api/admin/orders/:id` - Soft delete order

#### Database & Schema
- `GET /api/admin/schema` - Get Prisma schema information
- `GET /api/admin/database/health` - Database health check
- `POST /api/admin/sync-firebase` - Sync Firebase users with database

### Customer Routes (`/api/customer/`)

#### Profile
- `GET /api/customer/profile` - Get customer profile
- `PUT /api/customer/profile` - Update customer profile

#### Orders
- `GET /api/customer/orders` - Get customer's orders
- `GET /api/customer/orders/:orderId` - Get specific order
- `POST /api/customer/orders/create` - Create new order
- `GET /api/customer/orders/by-session` - Get order by Stripe session ID
- `GET /api/customer/orders/total-revenue` - Get total revenue

### Public Routes (`/api/public/`)

- `GET /api/public/system` - System information

### Shared Routes (`/api/shared/`)

#### Contact Messages
- `POST /api/shared/contact-messages` - Submit contact form

#### Email
- `POST /api/shared/emails` - Send email

#### File Upload
- `POST /api/shared/upload` - Upload files

### User Routes (`/api/users/`)

- `GET /api/users/me` - Get current user
- `GET /api/users/customers-count` - Get customer count
- `DELETE /api/users/delete-account` - Delete user account

### Analytics Routes (`/api/analytics/`)

- `POST /api/analytics/web-vitals` - Web vitals tracking
- `POST /api/analytics/form-completion` - Form completion tracking
- `POST /api/analytics/form-progress` - Form progress tracking
- `POST /api/analytics/search-performance` - Search performance tracking

### Health & Monitoring Routes

- `GET /api/health` - Application health check
- `GET /api/health/error-monitoring` - Error monitoring endpoint
- `GET /api/live` - Liveness probe
- `GET /api/ready` - Readiness probe

### Security Routes

- `GET /api/csrf` - Get CSRF token

---

## Security Features

### Authentication & Authorization

#### Firebase Authentication
- ID token verification on all protected routes
- Token expiration handling
- Automatic token refresh

#### Role-Based Access Control
- Database-driven roles (`user`, `admin`)
- Admin verification middleware
- Role synchronization with Firebase custom claims

### API Protection

#### Middleware Protection (`shared/middleware/api-route-protection.ts`)
- **CORS Validation**: Origin whitelist validation
- **Rate Limiting**: Redis-based rate limiting
- **CSRF Protection**: Token-based CSRF protection
- **Authentication Checks**: Optional auth requirement

#### Security Headers (`middleware.ts`)
- **Content Security Policy (CSP)**: XSS protection
- **X-Frame-Options**: Clickjacking protection
- **X-Content-Type-Options**: MIME sniffing protection
- **Strict-Transport-Security**: HTTPS enforcement
- **Permissions Policy**: Feature restriction

### Input Validation

#### Security Validation (`shared/middleware/security-validation.ts`)
- SQL injection detection
- XSS attack detection
- Suspicious pattern detection
- Query parameter validation
- Request body validation
- Header validation

#### Data Validation Utilities
- `shared/utils/api-validation.ts` - API input validation
- `shared/utils/checkout-validation.ts` - Checkout validation
- `shared/utils/contact-validation.ts` - Contact form validation
- `shared/utils/data-validation.ts` - General data validation
- `shared/utils/file-validation.ts` - File upload validation
- `shared/utils/search-validation.ts` - Search query validation

### PII Protection

#### PII Sanitization (`shared/utils/pii-sanitization.ts`)
- Personal information sanitization for logs
- Email masking
- Phone number masking
- Address masking

### Rate Limiting

#### Redis-Based Rate Limiting (`shared/services/rate-limit/`)
- Per-IP rate limiting
- Per-user rate limiting
- Configurable limits per endpoint type
- Rate limit headers in responses

### CSRF Protection

#### CSRF Service (`shared/services/csrf/csrf-protection.ts`)
- Token generation
- Token validation
- Double-submit cookie pattern

---

## Services & Utilities

### Database Services

#### Prisma Client (`shared/services/db/prisma.ts`)
- Type-safe database access
- Connection pooling
- Query logging

#### Redis (`shared/services/db/redis.ts`)
- Caching layer
- Rate limiting storage
- Session storage

#### Performance Monitor (`shared/services/db/performance-monitor.ts`)
- Query performance tracking
- Slow query detection

### Firebase Services

#### Firebase Admin (`shared/services/firebase/admin.ts`)
- Server-side Firebase operations
- User management
- Custom claims management

#### Firebase Config (`shared/services/firebase/config.ts`)
- Client-side Firebase configuration

#### Firebase Sync (`shared/services/firebase/sync.ts`)
- User synchronization between Firebase and database
- Batch user operations

#### Stripe Payments (`shared/services/firebase/stripe-payments.ts`)
- Stripe integration via Firestore
- Checkout session management

### Email Service

#### Resend (`shared/services/email/resend.ts`)
- Email sending
- Template support
- Order confirmation emails

### Storage Services

#### S3/R2 Storage (`shared/services/storage/`)
- File upload handling
- Presigned URLs
- Cloudflare R2 support

### API Services

#### Authenticated Fetch (`shared/services/api/authenticated-fetch.ts`)
- Automatic token injection
- Retry logic
- Error handling

### SEO Services

#### Metadata (`shared/services/seo/metadata.ts`)
- Dynamic metadata generation
- Open Graph tags
- Twitter cards

#### Structured Data (`shared/services/seo/structured-data.ts`)
- JSON-LD schema generation
- Organization schema
- Website schema

#### Medical Schema (`shared/services/seo/medical-schema.ts`)
- Local business schema
- Medical professional schema

### Session Management

#### Session Manager (`shared/services/session/session-manager.ts`)
- Session storage
- Session validation

### Timezone Service

#### Time Service (`shared/services/timezone/TimeService.ts`)
- Timezone detection
- Timezone conversion
- User timezone management

### Utilities

#### Debug Logging (`shared/utils/debug.ts`)
- Structured logging
- Log levels
- Service tagging

#### Error Handling (`shared/utils/global-error-handler.ts`)
- Global error handler
- Error reporting

#### API Error Wrapper (`shared/utils/api-error-wrapper.ts`)
- Consistent error responses
- Error formatting

#### Pagination (`shared/utils/pagination.ts`)
- Pagination utilities
- Cursor-based pagination

#### Date Utilities (`shared/utils/date.ts`)
- Date formatting
- Timezone handling

#### Encryption (`shared/utils/encryption.ts`)
- Data encryption utilities

#### Environment Utilities (`shared/utils/envUtil.ts`)
- Environment variable validation
- Type-safe env access

---

## Configuration

### Environment Variables

#### Required Variables

**Firebase Configuration**
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

**Database**
- `DATABASE_URL` - PostgreSQL connection string

**Stripe**
- Stripe keys configured via Firebase/Stripe extension

**Redis**
- `REDIS_URL` - Redis connection string

**Email**
- `RESEND_API_KEY` - Resend API key

**Storage (Optional)**
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_PUBLIC_URL`
- `R2_ENABLED`

**Security**
- `CSRF_SECRET` - CSRF token secret
- `ENCRYPTION_KEY` - Data encryption key
- `ADMIN_SPECIAL_CODE_HASH` - Admin verification hash

**Application**
- `NEXT_PUBLIC_BASE_URL` - Application base URL
- `NEXT_PUBLIC_BUSINESS_NAME` - Business name
- `NEXT_PUBLIC_BUSINESS_DESCRIPTION` - Business description
- `NEXT_PUBLIC_BUSINESS_EMAIL` - Support email
- `CORS_ALLOWED_ORIGINS` - Comma-separated allowed origins

### Application Constants

Constants defined in `shared/constants/app.constants.ts`:
- `APP_NAME`
- `APP_DESCRIPTION`
- `APP_URL`
- `SUPPORT_EMAIL`

### Next.js Configuration

Key configurations in `next.config.ts`:
- React strict mode enabled
- Image optimization configured
- CORS headers configured
- Package imports optimized
- OpenTelemetry disabled (for Prisma compatibility)

---

## Deployment

### Docker Deployment

#### Dockerfile
- Multi-stage build
- Node.js 20 Alpine base
- pnpm package manager
- Prisma client generation
- Production dependencies only

#### Build Process
1. Install dependencies
2. Generate Prisma client
3. Build Next.js application
4. Copy production files
5. Run database migrations on startup

### Database Migrations

#### Development
```bash
pnpm db:migrate
```

#### Production
```bash
pnpm db:deploy
```

Migrations run automatically on container startup.

### Health Checks

- `/api/health` - Application health
- `/api/live` - Liveness probe
- `/api/ready` - Readiness probe

### Environment Setup

1. Set all required environment variables
2. Configure Firebase project
3. Set up Stripe account and Firebase extension
4. Configure PostgreSQL database
5. Set up Redis instance
6. Configure email service (Resend)
7. Set up file storage (S3/R2) if needed

---

## Development

### Getting Started

1. **Install Dependencies**
   ```bash
   cd project
   pnpm install
   ```

2. **Set Up Environment Variables**
   - Copy `.env.example` to `.env.local`
   - Fill in all required variables

3. **Set Up Database**
   ```bash
   pnpm db:migrate
   pnpm db:generate
   ```

4. **Run Development Server**
   ```bash
   pnpm dev
   ```

### Available Scripts

- `pnpm dev` - Start development server with Turbopack
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm test` - Run Jest tests
- `pnpm test:e2e` - Run Playwright tests
- `pnpm db:generate` - Generate Prisma client
- `pnpm db:migrate` - Run database migrations
- `pnpm db:studio` - Open Prisma Studio

### Testing

#### Unit Tests
- Jest configuration in `jest.config.js`
- Test files in `__tests__/` directory

#### Integration Tests
- API route testing
- Service testing

#### E2E Tests
- Playwright configuration in `playwright.config.ts`
- E2E test files

---

## Key Design Decisions

### Authentication Architecture
- **Hybrid Approach**: Firebase for authentication, PostgreSQL for user data
- **Automatic Sync**: Users created in database on first login
- **Role Management**: Roles stored in database, synced to Firebase custom claims

### Payment Processing
- **Stripe Integration**: Uses Stripe checkout sessions
- **Order Tracking**: Orders stored in database with Stripe session IDs
- **Duplicate Prevention**: Session ID uniqueness prevents duplicate orders

### Security
- **Defense in Depth**: Multiple layers of security (middleware, validation, headers)
- **Rate Limiting**: Redis-based rate limiting on all API routes
- **CSRF Protection**: Token-based CSRF protection
- **Input Validation**: Comprehensive validation at multiple layers

### Database Design
- **Soft Deletes**: `isDeleted` flags instead of hard deletes
- **Indexing**: Strategic indexes for performance
- **Relationships**: Proper foreign key relationships

### Code Organization
- **Feature-Based**: Code organized by feature domain
- **Shared Utilities**: Common utilities in shared directory
- **Service Layer**: Business logic in service modules
- **Type Safety**: Full TypeScript coverage

---

## Future Enhancements

Potential areas for expansion:
- Multi-tenant support
- Advanced analytics
- Email templates customization
- Webhook handling
- Advanced payment methods
- Inventory management
- Product catalog management
- Advanced search functionality
- Real-time notifications
- Mobile app support

---

## Support & Documentation

- **Prisma Docs**: https://www.prisma.io/docs
- **Next.js Docs**: https://nextjs.org/docs
- **Firebase Docs**: https://firebase.google.com/docs
- **Stripe Docs**: https://stripe.com/docs

---

*Last Updated: Generated from codebase analysis*

