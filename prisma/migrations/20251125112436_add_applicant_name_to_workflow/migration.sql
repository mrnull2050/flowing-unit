/*
  Warnings:

  - You are about to drop the column `updatedAt` on the `Workflow` table. All the data in the column will be lost.
  - Made the column `applicant` on table `Workflow` required. This step will fail if there are existing NULL values in that column.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Workflow" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "applicant" TEXT NOT NULL,
    "applicantName" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING'
);
INSERT INTO "new_Workflow" ("applicant", "createdAt", "id", "status", "title") SELECT "applicant", "createdAt", "id", "status", "title" FROM "Workflow";
DROP TABLE "Workflow";
ALTER TABLE "new_Workflow" RENAME TO "Workflow";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
