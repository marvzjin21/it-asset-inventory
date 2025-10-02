import { NextRequest } from 'next/server';
import { requireAuth, requireRole, requireAdmin, requireITStaff } from '@/lib/middleware';
import { getServerSession } from 'next-auth';
import { AuthenticationError, AuthorizationError } from '@/lib/errors';

// Mock next-auth
jest.mock('next-auth', () => ({
  getServerSession: jest.fn(),
}));

describe('Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requireAuth', () => {
    it('should return user when authenticated', async () => {
      const mockSession = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
          role: 'USER',
          name: 'Test User',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      const result = await requireAuth();

      expect(result).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        role: 'USER',
        name: 'Test User',
      });
    });

    it('should throw AuthenticationError when not authenticated', async () => {
      (getServerSession as jest.Mock).mockResolvedValue(null);

      await expect(requireAuth()).rejects.toThrow(AuthenticationError);
      await expect(requireAuth()).rejects.toThrow('Authentication required');
    });

    it('should throw AuthenticationError when user id is missing', async () => {
      (getServerSession as jest.Mock).mockResolvedValue({
        user: { email: 'test@example.com' },
      });

      await expect(requireAuth()).rejects.toThrow(AuthenticationError);
    });

    it('should handle missing email gracefully', async () => {
      const mockSession = {
        user: {
          id: 'user-123',
          role: 'USER',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      const result = await requireAuth();

      expect(result.email).toBe('');
    });
  });

  describe('requireRole', () => {
    it('should return user when user has required role', async () => {
      const mockSession = {
        user: {
          id: 'admin-123',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      const result = await requireRole(['ADMIN', 'IT_STAFF']);

      expect(result.role).toBe('ADMIN');
    });

    it('should throw AuthorizationError when user lacks required role', async () => {
      const mockSession = {
        user: {
          id: 'user-123',
          email: 'user@example.com',
          role: 'USER',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      await expect(requireRole(['ADMIN'])).rejects.toThrow(AuthorizationError);
      await expect(requireRole(['ADMIN'])).rejects.toThrow(
        'This action requires one of the following roles: ADMIN'
      );
    });

    it('should allow IT_STAFF when required', async () => {
      const mockSession = {
        user: {
          id: 'staff-123',
          email: 'staff@example.com',
          role: 'IT_STAFF',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      const result = await requireRole(['IT_STAFF', 'ADMIN']);

      expect(result.role).toBe('IT_STAFF');
    });

    it('should throw when not authenticated (chained from requireAuth)', async () => {
      (getServerSession as jest.Mock).mockResolvedValue(null);

      await expect(requireRole(['ADMIN'])).rejects.toThrow(AuthenticationError);
    });
  });

  describe('requireAdmin', () => {
    it('should return user when user is admin', async () => {
      const mockSession = {
        user: {
          id: 'admin-123',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      const result = await requireAdmin();

      expect(result.role).toBe('ADMIN');
    });

    it('should throw AuthorizationError when user is not admin', async () => {
      const mockSession = {
        user: {
          id: 'user-123',
          email: 'user@example.com',
          role: 'USER',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      await expect(requireAdmin()).rejects.toThrow(AuthorizationError);
    });

    it('should reject IT_STAFF (admin only)', async () => {
      const mockSession = {
        user: {
          id: 'staff-123',
          email: 'staff@example.com',
          role: 'IT_STAFF',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      await expect(requireAdmin()).rejects.toThrow(AuthorizationError);
    });
  });

  describe('requireITStaff', () => {
    it('should return user when user is IT_STAFF', async () => {
      const mockSession = {
        user: {
          id: 'staff-123',
          email: 'staff@example.com',
          role: 'IT_STAFF',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      const result = await requireITStaff();

      expect(result.role).toBe('IT_STAFF');
    });

    it('should return user when user is ADMIN', async () => {
      const mockSession = {
        user: {
          id: 'admin-123',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      const result = await requireITStaff();

      expect(result.role).toBe('ADMIN');
    });

    it('should throw AuthorizationError when user is regular USER', async () => {
      const mockSession = {
        user: {
          id: 'user-123',
          email: 'user@example.com',
          role: 'USER',
        },
      };

      (getServerSession as jest.Mock).mockResolvedValue(mockSession);

      await expect(requireITStaff()).rejects.toThrow(AuthorizationError);
      await expect(requireITStaff()).rejects.toThrow(
        'This action requires one of the following roles: IT_STAFF, ADMIN'
      );
    });
  });
});
