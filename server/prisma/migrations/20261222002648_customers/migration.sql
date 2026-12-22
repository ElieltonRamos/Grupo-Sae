/*
  Warnings:

  - You are about to drop the column `max_offline_days` on the `customers` table. All the data in the column will be lost.
  - You are about to alter the column `phone` on the `customers` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `VarChar(20)`.
  - A unique constraint covering the columns `[license_key]` on the table `customers` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `customers` DROP COLUMN `max_offline_days`,
    ADD COLUMN `grace_days` INTEGER NOT NULL DEFAULT 5,
    MODIFY `phone` VARCHAR(20) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `customers_license_key_key` ON `customers`(`license_key`);
