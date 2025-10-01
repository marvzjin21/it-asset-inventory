# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Development
npm run dev          # Start development server on localhost:3000
npm run build        # Build production application
npm run start        # Start production server
npm run lint         # Run ESLint

# Database operations
npx prisma migrate dev    # Run database migrations in development
npx prisma db push       # Push schema changes to database
npx prisma studio        # Open Prisma Studio for database inspection
npx prisma generate      # Generate Prisma client after schema changes
```

## Architecture Overview

This is a Next.js 15 IT Asset Inventory system using the App Router with the following key architectural components:

### Database & ORM
- **SQLite** database with **Prisma ORM**
- Database schema in `prisma/schema.prisma` defines the complete data model
- Core entities: User, Asset, Assignment, AccountabilityForm, DisposalRecord, AuditLog, Repair
- User roles: USER, IT_STAFF, ADMIN with hierarchical permissions
- Complex relationships including manager-subordinate hierarchy and comprehensive audit trails

### Authentication & Authorization
- **NextAuth.js** with Google OAuth provider support
- Role-based access control (RBAC) system
- Authentication configuration in `src/lib/auth.ts`
- Protected API routes and pages based on user roles

### API Structure
- RESTful API routes in `src/app/api/`
- Key endpoints:
  - `/api/assets` - Asset CRUD operations
  - `/api/assignments` - Assignment management
  - `/api/users` - User management (admin only)
  - `/api/repairs` - Repair tracking
  - `/api/dashboard/stats` - Dashboard statistics

### Frontend Organization
- **React components** in `src/components/`
- **Page components** in `src/app/` (App Router structure)
- Key components: Dashboard, AssetForm, AssignmentManager, UserManagement
- Tailwind CSS for styling

### Key Business Logic
- **Asset lifecycle management**: Available → Assigned → In Repair → Disposed
- **Assignment tracking** with accountability forms for handover documentation
- **Repair workflow** with status tracking and vendor management
- **Comprehensive audit logging** for all system activities
- **Disposal management** with proper documentation and compliance

### Environment Setup
Required environment variables in `.env`:
- `DATABASE_URL` - SQLite database file path
- `NEXTAUTH_URL` - Application URL for NextAuth
- `NEXTAUTH_SECRET` - Secret for NextAuth session encryption
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` - Optional for Google OAuth

### Development Workflow
1. Always run `npx prisma generate` after schema changes
2. Use `npx prisma migrate dev` for database schema updates
3. The system includes comprehensive seed data and migration history
4. All API endpoints expect proper authentication and role-based authorization

## Key Files to Reference

- `prisma/schema.prisma` - Complete database schema and business rules
- `src/lib/auth.ts` - Authentication configuration and role management
- `src/lib/prisma.ts` - Database client configuration
- `src/lib/assetHelpers.ts` - Business logic utilities for asset operations