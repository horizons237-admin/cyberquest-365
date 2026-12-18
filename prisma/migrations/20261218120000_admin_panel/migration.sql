-- Admin panel: disabled accounts + audit log (additive only)

-- Disabled accounts: null = active, timestamp = when the account was disabled
ALTER TABLE "users" ADD COLUMN "disabledAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "admin_audit" (
    "id" TEXT NOT NULL,
    "adminId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_audit_createdAt_idx" ON "admin_audit"("createdAt");

-- CreateIndex
CREATE INDEX "admin_audit_adminId_idx" ON "admin_audit"("adminId");

-- CreateIndex
CREATE INDEX "admin_audit_target_idx" ON "admin_audit"("targetType", "targetId");

-- AddForeignKey
-- SET NULL (not CASCADE): audit entries must survive the deletion of the admin who performed the action
ALTER TABLE "admin_audit" ADD CONSTRAINT "admin_audit_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
