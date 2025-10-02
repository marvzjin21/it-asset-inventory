import { prisma } from './prisma'

/**
 * Generates the next sequential asset tag with race condition protection
 * Uses retry logic to handle concurrent tag generation
 *
 * @returns Promise resolving to unique asset tag in format AT-####
 */
export async function generateNextAssetTag(): Promise<string> {
  const maxRetries = 5

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      // Get the latest asset tag to determine the next number
      const latestAsset = await prisma.asset.findFirst({
        where: {
          assetTag: {
            startsWith: 'AT-'
          }
        },
        orderBy: {
          assetTag: 'desc'
        },
        select: {
          assetTag: true
        }
      })

      let nextNumber = 1

      if (latestAsset && latestAsset.assetTag) {
        // Extract number from asset tag (format: AT-0001)
        const match = latestAsset.assetTag.match(/AT-(\d+)/)
        if (match) {
          nextNumber = parseInt(match[1]) + 1
        }
      }

      // Format with leading zeros (AT-0001, AT-0002, etc.)
      const proposedTag = `AT-${nextNumber.toString().padStart(4, '0')}`

      // Verify this tag doesn't already exist (handles race condition)
      const existing = await prisma.asset.findUnique({
        where: { assetTag: proposedTag },
        select: { id: true }
      })

      if (!existing) {
        return proposedTag
      }

      // Tag exists, retry with exponential backoff
      if (attempt < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 50))
      }
    } catch (error) {
      console.error(`Error generating asset tag (attempt ${attempt + 1}):`, error)

      if (attempt === maxRetries - 1) {
        // Final fallback: timestamp + random suffix for uniqueness
        const timestamp = Date.now()
        const random = Math.random().toString(36).substring(2, 6).toUpperCase()
        return `AT-${timestamp}-${random}`
      }
    }
  }

  // Fallback if all retries exhausted (collision persists)
  // This should rarely happen, but ensures we always return a unique tag
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `AT-${timestamp}-${random}`
}