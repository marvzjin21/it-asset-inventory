import { prisma } from './prisma'

export async function generateNextAssetTag(): Promise<string> {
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
    return `AT-${nextNumber.toString().padStart(4, '0')}`
  } catch (error) {
    console.error('Error generating asset tag:', error)
    // Fallback to timestamp-based tag if there's an error
    return `AT-${Date.now().toString().slice(-4)}`
  }
}