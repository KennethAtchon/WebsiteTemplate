# Project Setup Instructions

## Prerequisites

- Node.js (v16 or later)
- npm (v8 or later) or yarn
- Git

## Getting Started

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd project
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Environment Setup**
   - Copy `.env.example` to `.env`
   - Update environment variables as needed

4. **Development Server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```
   The application will be available at `http://localhost:3000`

## Available Scripts

- `dev` - Start development server
- `build` - Build for production
- `start` - Start production server
- `test` - Run tests
- `lint` - Run linter

## Code Style

- Use Prettier for code formatting
- Follow ESLint rules
- Write meaningful commit messages

## Deployment

1. Build the application:
   ```bash
   npm run build
   ```
2. Deploy the contents of the `out` directory to your hosting provider

## Prisma Database Commands

- Run migrations in development:
  ```bash
  npx prisma migrate dev
  ```
- Deploy migrations in production:
  ```bash
  npx prisma migrate deploy
  ```
- Generate the Prisma client (after changing schema):
  ```bash
  npx prisma generate
  ```
- Open Prisma Studio (GUI for DB):
  ```bash
  npx prisma studio
  ```

## Generating a Secure Encryption Key

To generate a strong 32-character (256-bit) base64 secret for ENCRYPTION_KEY, run this in your terminal:

```bash
openssl rand -base64 32 | cut -c1-32
```

Copy the output and set it as your ENCRYPTION_KEY in your .env file:

```
ENCRYPTION_KEY=your-generated-secret-here
```

## Contributing

1. Create a new branch for your feature
2. Make your changes
3. Submit a pull request
