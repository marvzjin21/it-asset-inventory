import {
  createAssetSchema,
  updateAssetSchema,
  assetQuerySchema,
  createUserSchema,
  updateUserSchema,
  createAssignmentSchema,
  createRepairSchema,
  createDisposalSchema,
  approvalDecisionSchema,
} from '@/lib/validations';

describe('Asset Validations', () => {
  describe('createAssetSchema', () => {
    it('should validate a valid asset creation', () => {
      const validAsset = {
        name: 'MacBook Pro',
        category: 'LAPTOP',
        type: 'Laptop',
        condition: 'NEW',
        purchasePrice: 2499.99,
        purchaseDate: new Date().toISOString(),
      };

      const result = createAssetSchema.safeParse(validAsset);
      expect(result.success).toBe(true);
    });

    it('should reject asset with missing required fields', () => {
      const invalidAsset = {
        // Missing name
        category: 'LAPTOP',
        condition: 'NEW',
      };

      const result = createAssetSchema.safeParse(invalidAsset);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.length).toBeGreaterThan(0);
        expect(result.error.issues.some(err => err.path.includes('name'))).toBe(true);
      }
    });

    it('should reject invalid category', () => {
      const invalidAsset = {
        name: 'Test Asset',
        category: 'INVALID_CATEGORY',
        type: 'Test',
        condition: 'NEW',
      };

      const result = createAssetSchema.safeParse(invalidAsset);
      expect(result.success).toBe(false);
    });

    it('should reject negative purchase price', () => {
      const invalidAsset = {
        name: 'Test Asset',
        category: 'LAPTOP',
        type: 'Test',
        condition: 'NEW',
        purchasePrice: -100,
      };

      const result = createAssetSchema.safeParse(invalidAsset);
      expect(result.success).toBe(false);
    });

    it('should accept optional fields', () => {
      const validAsset = {
        name: 'MacBook Pro',
        category: 'LAPTOP',
        type: 'Laptop',
        condition: 'NEW',
        brand: 'Apple',
        model: 'M3 Pro',
        serialNumber: 'ABC123',
        notes: 'Test notes',
      };

      const result = createAssetSchema.safeParse(validAsset);
      expect(result.success).toBe(true);
    });
  });

  describe('updateAssetSchema', () => {
    it('should allow partial updates', () => {
      const partialUpdate = {
        condition: 'GOOD',
      };

      const result = updateAssetSchema.safeParse(partialUpdate);
      expect(result.success).toBe(true);
    });

    it('should validate updated fields', () => {
      const invalidUpdate = {
        purchasePrice: -500,
      };

      const result = updateAssetSchema.safeParse(invalidUpdate);
      expect(result.success).toBe(false);
    });
  });

  describe('assetQuerySchema', () => {
    it('should validate valid query parameters', () => {
      const validQuery = {
        limit: '50',
        offset: '0',
        status: 'AVAILABLE',
        category: 'LAPTOP',
      };

      const result = assetQuerySchema.safeParse(validQuery);
      expect(result.success).toBe(true);
    });

    it('should apply default values', () => {
      const query = {};
      const result = assetQuerySchema.safeParse(query);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.limit).toBe(50);
        expect(result.data.offset).toBe(0);
      }
    });

    it('should reject limit > 100', () => {
      const invalidQuery = {
        limit: '200',
      };

      const result = assetQuerySchema.safeParse(invalidQuery);
      expect(result.success).toBe(false);
    });
  });
});

describe('User Validations', () => {
  describe('createUserSchema', () => {
    it('should validate a valid user creation', () => {
      const validUser = {
        email: 'test@example.com',
        name: 'Test User',
        role: 'USER',
        department: 'IT',
      };

      const result = createUserSchema.safeParse(validUser);
      expect(result.success).toBe(true);
    });

    it('should reject invalid email', () => {
      const invalidUser = {
        email: 'not-an-email',
        name: 'Test User',
      };

      const result = createUserSchema.safeParse(invalidUser);
      expect(result.success).toBe(false);
    });

    it('should apply default role', () => {
      const user = {
        email: 'test@example.com',
        name: 'Test User',
      };

      const result = createUserSchema.safeParse(user);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.role).toBe('USER');
      }
    });

    it('should validate CUID for managerId', () => {
      const invalidUser = {
        email: 'test@example.com',
        name: 'Test User',
        managerId: 'not-a-cuid',
      };

      const result = createUserSchema.safeParse(invalidUser);
      expect(result.success).toBe(false);
    });
  });

  describe('updateUserSchema', () => {
    it('should allow partial updates', () => {
      const partialUpdate = {
        department: 'HR',
      };

      const result = updateUserSchema.safeParse(partialUpdate);
      expect(result.success).toBe(true);
    });
  });
});

describe('Assignment Validations', () => {
  describe('createAssignmentSchema', () => {
    it('should validate a valid assignment creation', () => {
      const validAssignment = {
        assetId: 'cltest123456789012',
        assigneeId: 'cltest123456789012',
        description: 'Assignment for MacBook Pro to developer',
        priority: 'NORMAL',
      };

      const result = createAssignmentSchema.safeParse(validAssignment);
      expect(result.success).toBe(true);
    });

    it('should require minimum description length', () => {
      const invalidAssignment = {
        assetId: 'cltest123456789012',
        assigneeId: 'cltest123456789012',
        description: 'Short',
      };

      const result = createAssignmentSchema.safeParse(invalidAssignment);
      expect(result.success).toBe(false);
    });

    it('should validate CUID format', () => {
      const invalidAssignment = {
        assetId: 'invalid-id',
        assigneeId: 'cltest123456789012',
        description: 'Valid description here',
      };

      const result = createAssignmentSchema.safeParse(invalidAssignment);
      expect(result.success).toBe(false);
    });
  });
});

describe('Repair Validations', () => {
  describe('createRepairSchema', () => {
    it('should validate a valid repair creation', () => {
      const validRepair = {
        assetId: 'cltest123456789012',
        issueDescription: 'Screen is cracked and needs replacement',
        repairType: 'HARDWARE',
        priority: 'HIGH',
        estimatedCost: 500,
        description: 'Repair request for broken screen',
      };

      const result = createRepairSchema.safeParse(validRepair);
      expect(result.success).toBe(true);
    });

    it('should reject negative cost', () => {
      const invalidRepair = {
        assetId: 'cltest123456789012',
        issueDescription: 'Screen is cracked',
        repairType: 'HARDWARE',
        description: 'Repair request',
        estimatedCost: -100,
      };

      const result = createRepairSchema.safeParse(invalidRepair);
      expect(result.success).toBe(false);
    });

    it('should require minimum issue description length', () => {
      const invalidRepair = {
        assetId: 'cltest123456789012',
        issueDescription: 'Broken',
        repairType: 'HARDWARE',
        description: 'Valid description',
      };

      const result = createRepairSchema.safeParse(invalidRepair);
      expect(result.success).toBe(false);
    });
  });
});

describe('Disposal Validations', () => {
  describe('createDisposalSchema', () => {
    it('should validate a valid disposal creation', () => {
      const validDisposal = {
        assetId: 'cltest123456789012',
        method: 'RECYCLED',
        reason: 'END_OF_LIFE',
        description: 'Asset has reached end of useful life',
      };

      const result = createDisposalSchema.safeParse(validDisposal);
      expect(result.success).toBe(true);
    });

    it('should validate disposal methods', () => {
      const invalidDisposal = {
        assetId: 'cltest123456789012',
        method: 'INVALID_METHOD',
        reason: 'END_OF_LIFE',
        description: 'Valid description',
      };

      const result = createDisposalSchema.safeParse(invalidDisposal);
      expect(result.success).toBe(false);
    });
  });
});

describe('Approval Validations', () => {
  describe('approvalDecisionSchema', () => {
    it('should validate approval decision', () => {
      const validDecision = {
        decision: 'APPROVE',
        comments: 'Looks good, approved!',
      };

      const result = approvalDecisionSchema.safeParse(validDecision);
      expect(result.success).toBe(true);
    });

    it('should accept decision without comments', () => {
      const validDecision = {
        decision: 'REJECT',
      };

      const result = approvalDecisionSchema.safeParse(validDecision);
      expect(result.success).toBe(true);
    });

    it('should reject invalid decision', () => {
      const invalidDecision = {
        decision: 'MAYBE',
      };

      const result = approvalDecisionSchema.safeParse(invalidDecision);
      expect(result.success).toBe(false);
    });
  });
});
