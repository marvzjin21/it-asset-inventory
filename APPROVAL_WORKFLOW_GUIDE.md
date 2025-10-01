# Approval Workflow System - Complete Guide

## Overview

The Approval Workflow System provides a comprehensive, multi-level approval process for critical asset management operations. It supports configurable approval chains, role-based routing, auto-approval thresholds, and real-time notifications.

## Features

### ✅ Core Capabilities
- **Multi-level approval chains** - Sequential approval steps with configurable requirements
- **Role-based routing** - Automatic assignment to users by role (IT_STAFF, ADMIN)
- **Manager-based routing** - Automatic assignment to user's manager
- **Auto-approval thresholds** - Bypass approvals for low-value/low-risk requests
- **Amount-based routing** - Different approval levels based on cost
- **Real-time notifications** - Notify approvers and requestors at each stage
- **Audit trail** - Complete history of all approval decisions

### 📋 Supported Request Types
1. **ASSIGNMENT** - Asset assignment requests (requires manager approval)
2. **REPAIR** - Repair requests with cost-based routing
3. **DISPOSAL** - Asset disposal requests (requires multi-level approval)
4. **PURCHASE** - Asset purchase requests (future enhancement)
5. **TRANSFER** - Asset transfer between locations (future enhancement)

## Database Schema

### ApprovalRequest Model
```prisma
model ApprovalRequest {
  id                String             @id @default(cuid())
  requestType       ApprovalRequestType
  status            ApprovalStatus     @default(PENDING)
  priority          ApprovalPriority   @default(NORMAL)

  // Request details
  requestAmount     Float?
  description       String
  justification     String?
  metadata          Json?

  // Auto-approval
  autoApproved      Boolean            @default(false)
  autoApprovalReason String?

  // Timestamps
  createdAt         DateTime           @default(now())
  submittedAt       DateTime?
  completedAt       DateTime?

  // Relations
  requestedById     String
  approvalSteps     ApprovalStep[]

  // Entity relations
  assetId           String?
  assignmentId      String?
  repairId          String?
  disposalId        String?
}
```

### ApprovalStep Model
```prisma
model ApprovalStep {
  id                String             @id @default(cuid())
  stepOrder         Int                // Order in chain (1, 2, 3...)
  status            ApprovalStepStatus @default(PENDING)

  // Approver
  approverRole      Role?              // Required role
  approverId        String?            // Specific approver

  // Decision
  decision          ApprovalDecision?
  comments          String?
  decidedAt         DateTime?

  // Relations
  approvalRequestId String
}
```

## Configuration

### Default Approval Configurations

```typescript
// ASSIGNMENT: All assignments require manager approval
ASSIGNMENT: {
  autoApprovalThreshold: 0,
  requiresManagerApproval: true,
  requiresITApproval: false,
  requiresAdminApproval: false,
}

// REPAIR: Cost-based routing
REPAIR: {
  autoApprovalThreshold: 5000,  // Auto-approve < ₱5,000
  requiresManagerApproval: true,
  requiresITApproval: true,
  requiresAdminApproval: false,
  amountThresholds: {
    manager: 0,      // Always require manager
    it: 5000,        // Require IT if > ₱5,000
    admin: 50000,    // Require admin if > ₱50,000
  },
}

// DISPOSAL: Critical action - always requires full approval chain
DISPOSAL: {
  autoApprovalThreshold: 0,
  requiresManagerApproval: true,
  requiresITApproval: true,
  requiresAdminApproval: true,
}
```

### Customizing Configuration

Edit `/src/lib/approvalHelpers.ts` to modify approval rules:

```typescript
export const APPROVAL_CONFIGS: Record<ApprovalRequestType, ApprovalConfig> = {
  REPAIR: {
    requestType: ApprovalRequestType.REPAIR,
    autoApprovalThreshold: 10000,  // Change threshold
    // ... other settings
  },
}
```

## API Endpoints

### 1. Create Approval Request
```http
POST /api/approvals
```

**Request Body:**
```json
{
  "requestType": "REPAIR",
  "description": "Laptop screen replacement",
  "justification": "Screen is cracked and affecting productivity",
  "requestAmount": 15000,
  "priority": "HIGH",
  "assetId": "clx123456",
  "metadata": {
    "vendor": "TechRepair Inc",
    "estimatedCompletion": "2024-02-15"
  }
}
```

**Response:**
```json
{
  "id": "clx789012",
  "requestType": "REPAIR",
  "status": "PENDING",
  "description": "Laptop screen replacement",
  "autoApproved": false,
  "approvalSteps": [
    {
      "id": "step1",
      "stepOrder": 1,
      "status": "PENDING",
      "approverId": "manager123"
    },
    {
      "id": "step2",
      "stepOrder": 2,
      "status": "PENDING",
      "approverRole": "IT_STAFF"
    }
  ]
}
```

### 2. Get Pending Approvals
```http
GET /api/approvals/pending
```

**Response:**
```json
[
  {
    "id": "step1",
    "stepOrder": 1,
    "status": "PENDING",
    "approvalRequest": {
      "id": "req123",
      "requestType": "REPAIR",
      "description": "Laptop screen replacement",
      "requestedBy": {
        "name": "John Doe",
        "email": "john@example.com"
      },
      "asset": {
        "assetTag": "LAP-001",
        "name": "Dell Latitude 5420"
      }
    }
  }
]
```

### 3. Approve/Reject Step
```http
POST /api/approvals/{stepId}/approve
```

**Request Body:**
```json
{
  "decision": "APPROVE",  // or "REJECT", "REQUEST_CHANGES"
  "comments": "Approved - within budget"
}
```

**Response:**
```json
{
  "step": {
    "id": "step1",
    "status": "APPROVED",
    "decision": "APPROVE",
    "comments": "Approved - within budget"
  },
  "approvalStatus": "IN_REVIEW",  // Overall request status
  "message": "Approval approve processed successfully"
}
```

### 4. Get Approval History
```http
GET /api/approvals?limit=20
```

### 5. Get Approval Statistics
```http
GET /api/approvals/statistics
```

**Response:**
```json
{
  "total": 150,
  "pending": 12,
  "approved": 120,
  "rejected": 15,
  "inReview": 3,
  "averageApprovalTimeHours": 4.5
}
```

### 6. Cancel Approval Request
```http
DELETE /api/approvals/{requestId}
```

## Frontend Components

### 1. ApprovalQueue Component

Display pending approvals for the current user:

```tsx
import ApprovalQueue from '@/components/ApprovalQueue'

export default function ApprovalsPage() {
  return (
    <div>
      <h1>My Approvals</h1>
      <ApprovalQueue />
    </div>
  )
}
```

**Features:**
- Shows all pending approvals requiring user's action
- Approve/Reject with comments
- Priority and amount indicators
- Asset details display

### 2. ApprovalHistory Component

Display user's approval request history:

```tsx
import ApprovalHistory from '@/components/ApprovalHistory'

export default function MyRequestsPage() {
  return (
    <div>
      <h1>My Requests</h1>
      <ApprovalHistory />
    </div>
  )
}
```

### 3. ApprovalStatusBadge Component

Display approval status with color coding:

```tsx
import ApprovalStatusBadge from '@/components/ApprovalStatusBadge'

<ApprovalStatusBadge status="APPROVED" size="md" />
```

## Integration Examples

### Example 1: Assignment with Approval

```typescript
// Create assignment with approval
const response = await fetch('/api/assignments', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    assetId: 'asset123',
    assigneeId: 'user456',
    notes: 'New employee onboarding',
    requireApproval: true  // Trigger approval workflow
  })
})

// Response includes approval request
const result = await response.json()
console.log(result.approvalRequest.id)  // Track approval status
```

### Example 2: Repair with Cost-Based Routing

```typescript
// Low-cost repair (< ₱5,000) - auto-approved
await fetch('/api/repairs', {
  method: 'POST',
  body: JSON.stringify({
    assetId: 'asset123',
    issueDescription: 'Replace mouse',
    repairType: 'HARDWARE',
    estimatedCost: 500,  // Auto-approved
  })
})

// High-cost repair (> ₱5,000) - requires approval
await fetch('/api/repairs', {
  method: 'POST',
  body: JSON.stringify({
    assetId: 'asset123',
    issueDescription: 'Replace motherboard',
    repairType: 'HARDWARE',
    estimatedCost: 25000,  // Requires manager + IT approval
  })
})

// Very high-cost repair (> ₱50,000) - requires admin approval
await fetch('/api/repairs', {
  method: 'POST',
  body: JSON.stringify({
    assetId: 'asset123',
    issueDescription: 'Complete hardware replacement',
    repairType: 'HARDWARE',
    estimatedCost: 75000,  // Requires manager + IT + admin approval
  })
})
```

### Example 3: Disposal Workflow

```typescript
// Disposal always requires full approval chain
const response = await fetch('/api/disposals', {
  method: 'POST',
  body: JSON.stringify({
    assetIds: ['asset1', 'asset2'],
    method: 'RECYCLED',
    reason: 'END_OF_LIFE',
    notes: 'Assets beyond useful life',
    requireApproval: true  // Always true for disposals
  })
})

// This creates approval request with 3 steps:
// 1. Manager approval
// 2. IT_STAFF approval
// 3. ADMIN approval (final)
```

## Notification System

### Automatic Notifications

The system sends notifications at key points:

1. **Request Created** → Notify first approver
2. **Step Approved** → Notify next approver (if multi-step)
3. **Request Approved/Rejected** → Notify requestor
4. **24-hour Reminder** → Remind pending approvers (via cron)

### Notification Types

```typescript
// Notification structure
{
  type: 'APPROVAL_REQUIRED',
  priority: 'HIGH',
  title: 'New Approval Request',
  message: 'John Doe submitted a REPAIR request...',
  relatedEntity: 'approval_request',
  relatedEntityId: 'req123'
}
```

### Reminder Cron Job

Set up a cron job to send reminders for pending approvals:

```typescript
// pages/api/cron/approval-reminders/route.ts
import { sendApprovalReminders } from '@/lib/approvalNotifications'

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const count = await sendApprovalReminders()

  return NextResponse.json({
    success: true,
    remindersSent: count
  })
}
```

Configure in Vercel/Railway/cron-job.org:
```
Schedule: 0 9 * * *  (Every day at 9 AM)
URL: https://your-domain.com/api/cron/approval-reminders
Headers: Authorization: Bearer YOUR_CRON_SECRET
```

## Approval Workflow States

### Request Status Flow

```
DRAFT → PENDING → IN_REVIEW → APPROVED
                            ↘ REJECTED
                            ↘ CANCELLED
                            ↘ EXPIRED
```

### Step Status Flow

```
PENDING → APPROVED
       ↘ REJECTED
       ↘ SKIPPED (optional steps or auto-approved)
```

## Business Rules

### Manager Approval
- Automatically routes to user's manager (if assigned)
- Manager field must be set in User model
- Skipped if user has no manager

### Role-Based Approval
- Routes to all users with specified role
- First user with role to approve claims the step
- Supports IT_STAFF and ADMIN roles
- ADMIN can approve IT_STAFF steps (role hierarchy)

### Auto-Approval Rules
- Amount <= threshold → Auto-approved
- Creates approval record with `autoApproved: true`
- Skips all approval steps
- Immediate completion

### Amount-Based Routing
- Different thresholds trigger different approval levels
- Repairs: ₱5k (IT), ₱50k (Admin)
- Configurable per request type

## Testing the System

### 1. Database Migration

```bash
# Generate Prisma client
npx prisma generate

# Create and apply migration
npx prisma migrate dev --name add_approval_workflow

# Verify schema
npx prisma studio
```

### 2. Test Auto-Approval

```bash
# Low-cost repair (should auto-approve)
curl -X POST http://localhost:3000/api/repairs \
  -H "Content-Type: application/json" \
  -d '{
    "assetId": "asset123",
    "issueDescription": "Minor fix",
    "repairType": "HARDWARE",
    "estimatedCost": 1000
  }'
```

### 3. Test Approval Chain

```bash
# High-cost repair (requires approvals)
curl -X POST http://localhost:3000/api/repairs \
  -H "Content-Type: application/json" \
  -d '{
    "assetId": "asset123",
    "issueDescription": "Major repair",
    "repairType": "HARDWARE",
    "estimatedCost": 30000
  }'

# Check pending approvals
curl http://localhost:3000/api/approvals/pending

# Approve step
curl -X POST http://localhost:3000/api/approvals/{stepId}/approve \
  -H "Content-Type: application/json" \
  -d '{"decision": "APPROVE", "comments": "Approved"}'
```

## Best Practices

### 1. Setting Up Manager Relationships
```typescript
// Ensure users have managers assigned for proper routing
await prisma.user.update({
  where: { id: 'user123' },
  data: { managerId: 'manager456' }
})
```

### 2. Approval Thresholds
- Set thresholds based on your organization's policies
- Lower thresholds for stricter control
- Higher thresholds for faster processing

### 3. Priority Levels
- **URGENT**: Critical requests (24-hour SLA)
- **HIGH**: Important requests (3-day SLA)
- **NORMAL**: Standard requests (1-week SLA)
- **LOW**: Non-urgent requests (2-week SLA)

### 4. Comments and Justification
- Require justification for high-value requests
- Encourage detailed comments from approvers
- Use comments for audit trail documentation

## Troubleshooting

### Issue: Approvals not appearing in queue
**Solution:** Check user role and manager assignment
```sql
SELECT id, name, role, managerId FROM users WHERE id = 'user123';
```

### Issue: Auto-approval not working
**Solution:** Verify threshold configuration and request amount
```typescript
console.log('Threshold:', APPROVAL_CONFIGS[requestType].autoApprovalThreshold)
console.log('Amount:', requestAmount)
```

### Issue: Notifications not sent
**Solution:** Check notification creation in database
```sql
SELECT * FROM notifications WHERE userId = 'user123' ORDER BY createdAt DESC;
```

## Future Enhancements

### Planned Features
- [ ] Parallel approval steps (multiple approvers at same level)
- [ ] Conditional routing (if-then approval logic)
- [ ] Email notifications (in addition to in-app)
- [ ] Approval templates
- [ ] Delegated approvals (assign to alternate approver)
- [ ] Approval deadline/expiration
- [ ] Batch approvals
- [ ] Mobile app notifications

### Integration Points
- **Email Service**: SendGrid, AWS SES for email notifications
- **SMS Service**: Twilio for urgent approvals
- **Slack/Teams**: Webhook notifications
- **Calendar**: Auto-block time for high-priority approvals

## Summary

The Approval Workflow System provides enterprise-grade approval capabilities with:

✅ Flexible multi-level approval chains
✅ Role-based and manager-based routing
✅ Auto-approval for low-risk requests
✅ Real-time notifications
✅ Complete audit trail
✅ Configurable business rules

Use this system to enforce proper authorization for all critical asset operations while maintaining efficiency through smart automation.
