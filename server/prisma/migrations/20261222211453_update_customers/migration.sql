/*
  Warnings:

  - You are about to drop the column `active` on the `customers` table. All the data in the column will be lost.
  - You are about to drop the column `grace_days` on the `customers` table. All the data in the column will be lost.
  - You are about to drop the column `license_key` on the `customers` table. All the data in the column will be lost.
  - You are about to drop the column `plan` on the `customers` table. All the data in the column will be lost.
  - You are about to drop the column `valid_until` on the `customers` table. All the data in the column will be lost.
  - You are about to drop the column `customer_id` on the `usage_reports` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[license_id]` on the table `usage_reports` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `license_id` to the `usage_reports` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `usage_reports` DROP FOREIGN KEY `usage_reports_customer_id_fkey`;

-- DropIndex
DROP INDEX `customers_license_key_key` ON `customers`;

-- DropIndex
DROP INDEX `usage_reports_customer_id_key` ON `usage_reports`;

-- AlterTable
ALTER TABLE `customers` DROP COLUMN `active`,
    DROP COLUMN `grace_days`,
    DROP COLUMN `license_key`,
    DROP COLUMN `plan`,
    DROP COLUMN `valid_until`;

-- AlterTable
ALTER TABLE `usage_reports` DROP COLUMN `customer_id`,
    ADD COLUMN `license_id` INTEGER NOT NULL;

-- CreateTable
CREATE TABLE `licenses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `customer_id` INTEGER NOT NULL,
    `system_id` INTEGER NOT NULL,
    `license_key` VARCHAR(191) NOT NULL,
    `plan` ENUM('basic', 'pro') NOT NULL,
    `valid_until` DATETIME(3) NOT NULL,
    `grace_days` INTEGER NOT NULL DEFAULT 5,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `licenses_license_key_key`(`license_key`),
    UNIQUE INDEX `licenses_customer_id_system_id_key`(`customer_id`, `system_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `usage_reports_license_id_key` ON `usage_reports`(`license_id`);

-- AddForeignKey
ALTER TABLE `licenses` ADD CONSTRAINT `licenses_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `licenses` ADD CONSTRAINT `licenses_system_id_fkey` FOREIGN KEY (`system_id`) REFERENCES `systems`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `usage_reports` ADD CONSTRAINT `usage_reports_license_id_fkey` FOREIGN KEY (`license_id`) REFERENCES `licenses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
