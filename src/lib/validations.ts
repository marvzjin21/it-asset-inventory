import { z } from 'zod';

// ============================================================================
// Asset Validations
// ============================================================================

export const createAssetSchema = z.object({
  name: z.string().min(1, 'Asset name is required').max(200),
  description: z.string().max(1000).optional(),
  category: z.enum([
    'COMPUTER',
    'LAPTOP',
    'MONITOR',
    'PRINTER',
    'PHONE',
    'TABLET',
    'ACCESSORY',
    'NETWORK',
    'SERVER',
    'OTHER',
  ]),
  type: z.string().min(1, 'Type is required').max(100),
  brand: z.string().max(100).optional(),
  model: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  condition: z.enum(['NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED']),
  status: z
    .enum(['AVAILABLE', 'ASSIGNED', 'IN_REPAIR', 'DISPOSED', 'LOST'])
    .default('AVAILABLE')
    .optional(),
  location: z.string().max(200).optional(),
  purchaseDate: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  purchasePrice: z.number().positive('Purchase price must be positive').optional(),
  currency: z.string().length(3).default('PHP').optional(),
  warranty: z.string().max(500).optional(),
  warrantyExpiration: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  depreciationMethod: z
    .enum(['STRAIGHT_LINE', 'DECLINING_BALANCE', 'DOUBLE_DECLINING', 'SUM_OF_YEARS_DIGITS'])
    .default('STRAIGHT_LINE')
    .optional(),
  usefulLifeYears: z.number().int().positive().max(50).default(5).optional(),
  salvageValue: z.number().min(0).default(0).optional(),
  depreciationRate: z.number().min(0).max(1).optional(),
  notes: z.string().max(2000).optional(),
});

export const updateAssetSchema = createAssetSchema.partial();

export const assetQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(50).optional(),
  offset: z.coerce.number().int().min(0).default(0).optional(),
  status: z
    .enum(['AVAILABLE', 'ASSIGNED', 'IN_REPAIR', 'DISPOSED', 'LOST'])
    .optional(),
  category: z
    .enum([
      'COMPUTER',
      'LAPTOP',
      'MONITOR',
      'PRINTER',
      'PHONE',
      'TABLET',
      'ACCESSORY',
      'NETWORK',
      'SERVER',
      'OTHER',
    ])
    .optional(),
  condition: z
    .enum(['NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR', 'DAMAGED'])
    .optional(),
  search: z.string().max(200).optional(),
});

// ============================================================================
// Assignment Validations
// ============================================================================

export const createAssignmentSchema = z.object({
  assetId: z.string().cuid('Invalid asset ID'),
  assigneeId: z.string().cuid('Invalid assignee ID'),
  startDate: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  endDate: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  notes: z.string().max(1000).optional(),
  requestType: z.enum(['ASSIGNMENT']).default('ASSIGNMENT').optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL').optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000),
  justification: z.string().max(2000).optional(),
});

export const updateAssignmentSchema = z.object({
  status: z.enum(['ACTIVE', 'RETURNED', 'TERMINATED']).optional(),
  endDate: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  returnNotes: z.string().max(1000).optional(),
  notes: z.string().max(1000).optional(),
});

// ============================================================================
// User Validations
// ============================================================================

export const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required').max(200),
  employeeId: z.string().max(50).optional(),
  department: z.enum(['IT', 'FINANCE', 'HR', 'OPERATIONS']).optional(),
  role: z.enum(['USER', 'IT_STAFF', 'ADMIN']).default('USER').optional(),
  isActive: z.boolean().default(true).optional(),
  managerId: z.string().cuid('Invalid manager ID').optional(),
});

export const updateUserSchema = createUserSchema.partial();

export const userQuerySchema = z.object({
  role: z.enum(['USER', 'IT_STAFF', 'ADMIN']).optional(),
  department: z.enum(['IT', 'FINANCE', 'HR', 'OPERATIONS']).optional(),
  isActive: z.coerce.boolean().optional(),
  search: z.string().max(200).optional(),
});

// ============================================================================
// Repair Validations
// ============================================================================

export const createRepairSchema = z.object({
  assetId: z.string().cuid('Invalid asset ID'),
  issueDescription: z
    .string()
    .min(10, 'Issue description must be at least 10 characters')
    .max(2000),
  repairType: z.enum([
    'HARDWARE',
    'SOFTWARE',
    'PREVENTIVE_MAINTENANCE',
    'CALIBRATION',
    'CLEANING',
    'UPGRADE',
    'OTHER',
  ]),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM').optional(),
  vendor: z.string().max(200).optional(),
  estimatedCost: z.number().min(0).optional(),
  estimatedCompletion: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  warranty: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  requestType: z.enum(['REPAIR']).default('REPAIR').optional(),
  description: z.string().min(10).max(1000),
  justification: z.string().max(2000).optional(),
  requestAmount: z.number().min(0).optional(),
});

export const updateRepairSchema = z.object({
  status: z
    .enum([
      'PENDING',
      'IN_PROGRESS',
      'WAITING_PARTS',
      'WAITING_APPROVAL',
      'COMPLETED',
      'CANCELLED',
    ])
    .optional(),
  actualCost: z.number().min(0).optional(),
  completionDate: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  repairNotes: z.string().max(2000).optional(),
  notes: z.string().max(2000).optional(),
  assignedToId: z.string().cuid('Invalid assignee ID').optional(),
});

// ============================================================================
// Disposal Validations
// ============================================================================

export const createDisposalSchema = z.object({
  assetId: z.string().cuid('Invalid asset ID'),
  method: z.enum(['SOLD', 'DONATED', 'RECYCLED', 'DESTROYED', 'TRANSFERRED']),
  reason: z.enum([
    'END_OF_LIFE',
    'DAMAGED_BEYOND_REPAIR',
    'OBSOLETE',
    'SECURITY_RISK',
    'POLICY_VIOLATION',
  ]),
  disposalDate: z
    .string()
    .datetime()
    .or(z.date())
    .transform((val) => new Date(val))
    .optional(),
  notes: z.string().max(2000).optional(),
  requestType: z.enum(['DISPOSAL']).default('DISPOSAL').optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL').optional(),
  description: z.string().min(10).max(1000),
  justification: z.string().max(2000).optional(),
});

// ============================================================================
// Approval Validations
// ============================================================================

export const createApprovalSchema = z.object({
  requestType: z.enum(['ASSIGNMENT', 'REPAIR', 'DISPOSAL', 'PURCHASE', 'TRANSFER']),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL').optional(),
  requestAmount: z.number().min(0).optional(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000),
  justification: z.string().max(2000).optional(),
  metadata: z.record(z.any()).optional(),
  assetId: z.string().cuid().optional(),
  assignmentId: z.string().cuid().optional(),
  repairId: z.string().cuid().optional(),
  disposalId: z.string().cuid().optional(),
});

export const approvalDecisionSchema = z.object({
  decision: z.enum(['APPROVE', 'REJECT', 'REQUEST_CHANGES']),
  comments: z.string().max(2000).optional(),
});

// ============================================================================
// Notification Validations
// ============================================================================

export const createNotificationSchema = z.object({
  userId: z.string().cuid('Invalid user ID'),
  type: z.enum([
    'WARRANTY_EXPIRING',
    'MAINTENANCE_DUE',
    'REPAIR_STATUS_UPDATE',
    'ASSIGNMENT_EXPIRING',
    'ASSET_RETURNED',
    'LOW_STOCK',
    'APPROVAL_REQUIRED',
    'SYSTEM_ALERT',
  ]),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL').optional(),
  relatedEntity: z.string().max(50).optional(),
  relatedEntityId: z.string().cuid().optional(),
  metadata: z.record(z.any()).optional(),
});

// ============================================================================
// Document Validations
// ============================================================================

export const createDocumentSchema = z.object({
  assetId: z.string().cuid('Invalid asset ID'),
  fileType: z.enum(['PHOTO', 'RECEIPT', 'WARRANTY', 'MANUAL', 'CERTIFICATE', 'OTHER']),
  description: z.string().max(500).optional(),
});

// ============================================================================
// Accountability Form Validations
// ============================================================================

export const createAccountabilityFormSchema = z.object({
  userId: z.string().cuid('Invalid user ID'),
  assetId: z.string().cuid('Invalid asset ID'),
  formType: z.enum(['assignment', 'return']),
  acknowledgment: z.string().min(10, 'Acknowledgment must be at least 10 characters').max(2000),
  signature: z.string().optional(),
});

// ============================================================================
// Query Parameter Validations
// ============================================================================

export const paginationSchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(50).optional(),
  offset: z.coerce.number().int().min(0).default(0).optional(),
});

export const idParamSchema = z.object({
  id: z.string().cuid('Invalid ID format'),
});

// ============================================================================
// Type Exports
// ============================================================================

export type CreateAssetInput = z.infer<typeof createAssetSchema>;
export type UpdateAssetInput = z.infer<typeof updateAssetSchema>;
export type AssetQuery = z.infer<typeof assetQuerySchema>;

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentSchema>;

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UserQuery = z.infer<typeof userQuerySchema>;

export type CreateRepairInput = z.infer<typeof createRepairSchema>;
export type UpdateRepairInput = z.infer<typeof updateRepairSchema>;

export type CreateDisposalInput = z.infer<typeof createDisposalSchema>;

export type CreateApprovalInput = z.infer<typeof createApprovalSchema>;
export type ApprovalDecisionInput = z.infer<typeof approvalDecisionSchema>;

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;
export type CreateAccountabilityFormInput = z.infer<typeof createAccountabilityFormSchema>;
