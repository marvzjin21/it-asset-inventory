-- AlterTable
ALTER TABLE "assets" ADD COLUMN "currentBookValue" REAL;
ALTER TABLE "assets" ADD COLUMN "depreciationMethod" TEXT DEFAULT 'STRAIGHT_LINE';
ALTER TABLE "assets" ADD COLUMN "depreciationRate" REAL;
ALTER TABLE "assets" ADD COLUMN "lastDepreciationDate" DATETIME;
ALTER TABLE "assets" ADD COLUMN "salvageValue" REAL DEFAULT 0;
ALTER TABLE "assets" ADD COLUMN "usefulLifeYears" INTEGER DEFAULT 5;
