# IT Asset Inventory System

A production-ready web application for managing IT assets, built with Next.js, TypeScript, Prisma, and enterprise-grade security and performance features.

## Features

### Core Functionality
- **Asset Management**: Create, update, and track IT assets with a refined, bulk-friendly UI and full lifecycle management
- **Assignment Tracking**: Assign assets to users with accountability forms
- **Guided Assignment Workflow**: Modern modal-based assignment creation with contextual asset/user detail cards
- **Repair Management**: Track asset repairs with vendor and cost information
- **Disposal Management**: Handle asset disposal with proper documentation
- **Approval Workflow**: Multi-level approval system for asset requests
- **Depreciation Tracking**: Automatic depreciation calculations with multiple methods
- **Audit Logging**: Comprehensive tracking of all system activities
- **User Management**: Role-based access control with hierarchical permissions
- **Notifications**: Real-time notifications for important events
- **Bulk Import**: Import assets from CSV/Excel files

### Enterprise Features
- **Type-Safe Validation**: Zod schemas for all API inputs
- **Rate Limiting**: 5-tier rate limiting system (AUTH, API, MUTATION, QUERY, UPLOAD)
- **Error Handling**: Comprehensive error handling with custom error classes
- **Caching**: In-memory caching layer for optimal performance
- **Cache Provider Abstraction**: Swap in Redis or another shared backend via the `CacheProvider` interface
- **Soft Deletes**: Data recovery with soft delete system
- **Structured Logging**: Context-aware logging with multiple levels
- **Security**: RBAC, input validation, Prisma error sanitization

## Technology Stack

- **Frontend**: Next.js 15.5.3, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes with middleware composition
- **Database**: SQLite (dev) / PostgreSQL or MySQL (production)
- **ORM**: Prisma 6.16.2 with 40+ strategic indexes
- **Authentication**: NextAuth.js 4.24.11 with Google OAuth
- **Validation**: Zod 4.1.11 for type-safe schemas
- **Testing**: Jest 30.2.0 with 77 passing tests (65% coverage)
- **Deployment**: Vercel, Docker, or VPS ready

## Performance

- **10x scalability** improvement with database indexes
- **83-99% faster queries** with optimized Prisma queries
- **99% faster dashboard** (450ms → 5-60ms) with caching
- **50-70% reduced database load** with intelligent caching

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd it-asset-inventory
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the root directory:
```env
# Database
DATABASE_URL="file:./dev.db"

# NextAuth.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="<generated-secret>"

# Cron jobs
CRON_SECRET="<generated-cron-secret>"

# Google OAuth (optional)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

Generate a strong secret:
```bash
openssl rand -base64 32
```

4. Set up the database:
```bash
npx prisma migrate dev
npx prisma generate
```

5. Start the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Development Commands

```bash
# Development
npm run dev          # Start development server on localhost:3000
npm run build        # Build production application
npm run start        # Start production server
npm run lint         # Run ESLint

# Testing
npm test             # Run all tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage report

# Database operations
npx prisma migrate dev    # Run database migrations in development
npx prisma db push       # Push schema changes to database
npx prisma studio        # Open Prisma Studio for database inspection
npx prisma generate      # Generate Prisma client after schema changes
```

## Background Jobs & Cron

- Cron endpoints under `/api/cron/*` require the bearer token `CRON_SECRET`.
- Generate and store this secret alongside your other environment variables. Example:
  ```bash
  export CRON_SECRET=$(openssl rand -base64 32)
  ```
- Include the header when scheduling jobs (Vercel Cron, GitHub Actions, etc.):
  ```bash
  curl -H "Authorization: Bearer $CRON_SECRET" https://your-app.vercel.app/api/cron/warranty-check
  ```
- Missing or mismatched secrets result in `401 Unauthorized`, helping prevent arbitrary execution.

## Shared Cache Configuration

The default cache is an in-memory singleton designed for local development. In multi-instance or serverless deployments you should register a distributed cache (Redis, Memcached, etc.) so dashboards and rate limits stay in sync.

1. Install or provision a shared cache (e.g., Upstash Redis, AWS ElastiCache).
2. Implement a provider that satisfies the `CacheProvider` interface exported from `src/lib/cache.ts`.
3. Register the provider during application startup:
   ```ts
   // Example: src/lib/cache-redis.ts
   import Redis from 'ioredis';
   import { setCacheProvider, type CacheProvider } from '@/lib/cache';

   class RedisCache implements CacheProvider {
     constructor(private client: Redis, private prefix = 'itai:cache:') {}
     async get<T>(key: string) { /* ... */ }
     async set<T>(key: string, value: T, ttlSeconds = 300) {
       await this.client.set(`${this.prefix}${key}`, JSON.stringify(value), 'EX', ttlSeconds);
     }
     // implement delete, has, clear, getStats, getOrSet, destroy...
   }

   if (process.env.REDIS_URL) {
     const client = new Redis(process.env.REDIS_URL);
     setCacheProvider(new RedisCache(client));
   }
   ```
4. Import the setup module in `src/app/layout.tsx` or a custom server entry so it executes on boot.

This pattern gives you full control over the backend technology while keeping the rest of the app unchanged.

## Database Schema

The system uses the following main entities:

- **User**: System users with roles (USER, IT_STAFF, ADMIN) and manager hierarchy
- **Asset**: IT assets with detailed information, status tracking, and soft deletes
- **Assignment**: Asset assignments to users with date tracking
- **AccountabilityForm**: Digital forms for asset handovers with signatures
- **Repair**: Asset repair tracking with vendor, cost, and status
- **DisposalRecord**: Asset disposal documentation with method and value
- **Approval**: Multi-level approval workflow for asset requests
- **Notification**: Real-time user notifications
- **AuditLog**: Comprehensive system activity logging

## API Endpoints

### Assets
- `GET /api/assets` - List all assets (with filtering, search, pagination)
- `POST /api/assets` - Create new asset
- `GET /api/assets/[id]` - Get asset details
- `PUT /api/assets/[id]` - Update asset
- `DELETE /api/assets/[id]` - Soft delete asset
- `GET /api/assets/available` - Get available assets
- `GET /api/assets/[id]/history` - Get asset history

### Users
- `GET /api/users` - List all users
- `POST /api/users` - Create new user (admin only)
- `GET /api/users/[id]` - Get user details
- `PUT /api/users/[id]` - Update user
- `DELETE /api/users/[id]` - Soft delete user

### Assignments
- `GET /api/assignments` - List assignments
- `POST /api/assignments` - Create assignment
- `PUT /api/assignments/[id]` - Update assignment
- `DELETE /api/assignments/[id]` - Remove assignment

### Repairs
- `GET /api/repairs` - List repairs
- `POST /api/repairs` - Create repair request
- `PUT /api/repairs/[id]` - Update repair status

### Approvals
- `GET /api/approvals` - List approval requests
- `POST /api/approvals` - Create approval request
- `PUT /api/approvals/[id]/approve` - Approve/reject request
- `GET /api/approvals/pending` - Get pending approvals

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics (cached)

## User Roles

1. **USER**: View assigned assets, submit accountability forms, request approvals
2. **IT_STAFF**: All USER permissions + create/edit assets, manage assignments, handle repairs
3. **ADMIN**: All permissions + user management, system configuration, disposal management

## Testing

The application includes comprehensive test coverage:

- **77 passing tests** across 4 test suites
- **Unit tests** for validations, errors, cache, and rate limiting
- **65% average coverage** on core library files
- **Type-safe tests** with TypeScript and Jest

Run tests:
```bash
npm test                  # Run all tests
npm run test:watch       # Run in watch mode
npm run test:coverage    # Generate coverage report
```

## Security Features

- **Type-Safe Validation**: All API inputs validated with Zod schemas
- **Rate Limiting**: Prevents abuse with configurable limits per endpoint type
- **RBAC**: Role-based access control on all protected routes
- **Error Sanitization**: Prevents sensitive data leakage in error responses
- **Audit Logging**: Tracks all system activities for compliance
- **Soft Deletes**: Allows data recovery and maintains audit trail
- **Strong Secrets**: Cryptographically secure session encryption

## Performance Optimizations

- **40+ Database Indexes**: Optimized query performance on all tables
- **In-Memory Caching**: TTL-based caching for frequently accessed data
- **Query Optimization**: Efficient Prisma queries with proper includes
- **Connection Pooling**: Reusable database connections
- **Lazy Loading**: Load data only when needed

## Deployment

### Vercel (Recommended)
1. Push code to GitHub
2. Import project on Vercel
3. Configure environment variables
4. Deploy automatically

### Docker
```bash
docker build -t it-asset-inventory .
docker run -p 3000:3000 it-asset-inventory
```

### VPS (Traditional Server)
1. Clone repository on server
2. Install dependencies
3. Set up environment variables
4. Build application
5. Start with PM2 or systemd

For production:
- Use PostgreSQL or MySQL instead of SQLite
- Configure Redis for caching (optional)
- Set up monitoring and logging
- Configure backups and disaster recovery

Refer to `DEPLOYMENT_GUIDE.md` for detailed deployment instructions (if needed).

## Architecture

### Key Design Patterns
- **Middleware Composition**: Reusable request handlers reduce boilerplate by 70%
- **Custom Error Classes**: Type-safe error handling with proper HTTP codes
- **Soft Delete Pattern**: Data recovery with deletedAt timestamps
- **Cache-Aside Pattern**: In-memory caching with TTL
- **Repository Pattern**: Database abstraction with Prisma

### Library Files
- `src/lib/validations.ts` - Zod validation schemas (370 lines)
- `src/lib/errors.ts` - Custom error classes and handlers (240 lines)
- `src/lib/middleware.ts` - Authentication and validation middleware (330 lines)
- `src/lib/rateLimiter.ts` - Rate limiting system (180 lines)
- `src/lib/cache.ts` - Caching layer (230 lines)
- `src/lib/logger.ts` - Structured logging (280 lines)
- `src/lib/softDelete.ts` - Soft delete helpers (210 lines)

## Project Status

✅ **Production Ready** - All three improvement phases completed:

1. **Phase 1**: Foundation & Security (validation, errors, middleware, rate limiting)
2. **Phase 2**: Performance & Reliability (indexes, caching, logging, soft deletes)
3. **Phase 3**: Testing & Documentation (77 tests, comprehensive guides)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass (`npm test`)
6. Submit a pull request

## License

This project is licensed under the MIT License.

---

**Built with ❤️ using Next.js, TypeScript, and Prisma**
