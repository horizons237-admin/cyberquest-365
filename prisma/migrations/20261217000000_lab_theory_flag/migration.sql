-- Enrich labs with theory content and server-side flag verification
ALTER TABLE "labs" ADD COLUMN IF NOT EXISTS "theory" TEXT;
ALTER TABLE "labs" ADD COLUMN IF NOT EXISTS "flagHash" TEXT;
