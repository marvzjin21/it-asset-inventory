import { generateNextAssetTag } from '@/lib/assetHelpers';
import { prisma } from '@/lib/prisma';

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    asset: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
    },
  },
}));

describe('Asset Helpers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateNextAssetTag', () => {
    it('should generate AT-0001 when no assets exist', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.asset.findUnique as jest.Mock).mockResolvedValue(null);

      const tag = await generateNextAssetTag();

      expect(tag).toBe('AT-0001');
      expect(prisma.asset.findFirst).toHaveBeenCalledWith({
        where: { assetTag: { startsWith: 'AT-' } },
        orderBy: { assetTag: 'desc' },
        select: { assetTag: true },
      });
    });

    it('should increment from existing asset tag', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue({
        assetTag: 'AT-0042',
      });
      (prisma.asset.findUnique as jest.Mock).mockResolvedValue(null);

      const tag = await generateNextAssetTag();

      expect(tag).toBe('AT-0043');
    });

    it('should handle non-sequential tags correctly', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue({
        assetTag: 'AT-9999',
      });
      (prisma.asset.findUnique as jest.Mock).mockResolvedValue(null);

      const tag = await generateNextAssetTag();

      expect(tag).toBe('AT-10000');
    });

    it('should retry when proposed tag already exists (race condition)', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue({
        assetTag: 'AT-0050',
      });

      // First attempt: tag exists (race condition occurred)
      // Second attempt: tag doesn't exist
      (prisma.asset.findUnique as jest.Mock)
        .mockResolvedValueOnce({ id: 'existing-id' }) // Tag AT-0051 exists
        .mockResolvedValueOnce(null); // Tag AT-0051 now free

      const tag = await generateNextAssetTag();

      expect(tag).toBe('AT-0051');
      expect(prisma.asset.findUnique).toHaveBeenCalledTimes(2);
    });

    it('should handle multiple retries for race conditions', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue({
        assetTag: 'AT-0100',
      });

      // Simulate multiple concurrent requests creating conflicts
      (prisma.asset.findUnique as jest.Mock)
        .mockResolvedValueOnce({ id: 'id1' }) // Conflict
        .mockResolvedValueOnce({ id: 'id2' }) // Conflict
        .mockResolvedValueOnce(null); // Success

      const tag = await generateNextAssetTag();

      expect(tag).toBe('AT-0101');
      expect(prisma.asset.findUnique).toHaveBeenCalledTimes(3);
    });

    it('should return fallback format after max retries', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue({
        assetTag: 'AT-0200',
      });

      // Always return existing (simulate persistent race condition)
      (prisma.asset.findUnique as jest.Mock).mockResolvedValue({
        id: 'existing',
      });

      const tag = await generateNextAssetTag();

      // Should use timestamp + random suffix as fallback
      expect(tag).toMatch(/^AT-\d+-[A-Z0-9]{4}$/);
      expect(prisma.asset.findUnique).toHaveBeenCalledTimes(5); // Max retries
    });

    it('should handle database errors gracefully', async () => {
      (prisma.asset.findFirst as jest.Mock).mockRejectedValueOnce(
        new Error('Database connection failed')
      );

      const tag = await generateNextAssetTag();

      // Should return fallback format on error
      expect(tag).toMatch(/^AT-\d+-[A-Z0-9]{4}$/);
    });

    it('should pad numbers with leading zeros correctly', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue({
        assetTag: 'AT-0001',
      });
      (prisma.asset.findUnique as jest.Mock).mockResolvedValue(null);

      const tag = await generateNextAssetTag();

      expect(tag).toBe('AT-0002');
      expect(tag.length).toBe(7); // AT-XXXX format
    });

    it('should handle malformed asset tags', async () => {
      (prisma.asset.findFirst as jest.Mock).mockResolvedValue({
        assetTag: 'INVALID-TAG',
      });
      (prisma.asset.findUnique as jest.Mock).mockResolvedValue(null);

      const tag = await generateNextAssetTag();

      // Should start from 1 when regex doesn't match
      expect(tag).toBe('AT-0001');
    });
  });
});
