-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('WEB', 'IA_LLM', 'AGENTS', 'CICD', 'CLOUD', 'CRYPTO_RESEAU', 'AUTRES');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "pseudo" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Lab" (
    "id" TEXT NOT NULL,
    "dayOfYear" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "dayOfMonth" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "Category" NOT NULL,
    "difficulty" INTEGER NOT NULL,
    "xp" INTEGER NOT NULL,
    "unlockAt" TIMESTAMP(3) NOT NULL,
    "maxScore" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Lab_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Submission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "labId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "xpEarned" INTEGER NOT NULL,
    "flag" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MonthlyScore" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "labsDone" INTEGER NOT NULL DEFAULT 0,
    "rank" INTEGER,
    "frozen" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "MonthlyScore_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "User_pseudo_key" ON "User"("pseudo");
CREATE UNIQUE INDEX "Lab_dayOfYear_key" ON "Lab"("dayOfYear");
CREATE UNIQUE INDEX "Submission_userId_labId_key" ON "Submission"("userId", "labId");
CREATE UNIQUE INDEX "MonthlyScore_userId_year_month_key" ON "MonthlyScore"("userId", "year", "month");
CREATE INDEX "Lab_month_idx" ON "Lab"("month");
CREATE INDEX "Lab_unlockAt_idx" ON "Lab"("unlockAt");
CREATE INDEX "Submission_userId_idx" ON "Submission"("userId");
CREATE INDEX "MonthlyScore_year_month_xp_idx" ON "MonthlyScore"("year", "month", "xp");

ALTER TABLE "Submission" ADD CONSTRAINT "Submission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_labId_fkey" FOREIGN KEY ("labId") REFERENCES "Lab"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MonthlyScore" ADD CONSTRAINT "MonthlyScore_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
