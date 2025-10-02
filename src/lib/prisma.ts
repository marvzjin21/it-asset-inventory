import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// Note: Prisma v5+ removed the $use middleware API
// Soft delete filtering is now handled manually in queries using the excludeDeleted helper
// See src/lib/softDelete.ts for soft delete utility functions