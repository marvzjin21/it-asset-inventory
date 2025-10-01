-- CreateIndex
CREATE INDEX "assets_assetTag_idx" ON "assets"("assetTag");

-- CreateIndex
CREATE INDEX "assets_status_idx" ON "assets"("status");

-- CreateIndex
CREATE INDEX "assets_category_idx" ON "assets"("category");

-- CreateIndex
CREATE INDEX "assets_condition_idx" ON "assets"("condition");

-- CreateIndex
CREATE INDEX "assets_name_idx" ON "assets"("name");

-- CreateIndex
CREATE INDEX "assets_brand_idx" ON "assets"("brand");

-- CreateIndex
CREATE INDEX "assets_serialNumber_idx" ON "assets"("serialNumber");

-- CreateIndex
CREATE INDEX "assets_createdById_idx" ON "assets"("createdById");

-- CreateIndex
CREATE INDEX "assets_createdAt_idx" ON "assets"("createdAt");

-- CreateIndex
CREATE INDEX "assets_warrantyExpiration_idx" ON "assets"("warrantyExpiration");

-- CreateIndex
CREATE INDEX "assets_purchaseDate_idx" ON "assets"("purchaseDate");

-- CreateIndex
CREATE INDEX "assignments_assetId_idx" ON "assignments"("assetId");

-- CreateIndex
CREATE INDEX "assignments_assigneeId_idx" ON "assignments"("assigneeId");

-- CreateIndex
CREATE INDEX "assignments_status_idx" ON "assignments"("status");

-- CreateIndex
CREATE INDEX "assignments_startDate_idx" ON "assignments"("startDate");

-- CreateIndex
CREATE INDEX "assignments_endDate_idx" ON "assignments"("endDate");

-- CreateIndex
CREATE INDEX "assignments_createdAt_idx" ON "assignments"("createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_userId_idx" ON "audit_logs"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs"("entity");

-- CreateIndex
CREATE INDEX "audit_logs_entityId_idx" ON "audit_logs"("entityId");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");

-- CreateIndex
CREATE INDEX "repairs_assetId_idx" ON "repairs"("assetId");

-- CreateIndex
CREATE INDEX "repairs_status_idx" ON "repairs"("status");

-- CreateIndex
CREATE INDEX "repairs_priority_idx" ON "repairs"("priority");

-- CreateIndex
CREATE INDEX "repairs_reportedById_idx" ON "repairs"("reportedById");

-- CreateIndex
CREATE INDEX "repairs_assignedToId_idx" ON "repairs"("assignedToId");

-- CreateIndex
CREATE INDEX "repairs_createdAt_idx" ON "repairs"("createdAt");

-- CreateIndex
CREATE INDEX "repairs_completionDate_idx" ON "repairs"("completionDate");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_isActive_idx" ON "users"("isActive");

-- CreateIndex
CREATE INDEX "users_department_idx" ON "users"("department");

-- CreateIndex
CREATE INDEX "users_managerId_idx" ON "users"("managerId");

-- CreateIndex
CREATE INDEX "users_createdAt_idx" ON "users"("createdAt");
