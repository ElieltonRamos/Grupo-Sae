/*
  Warnings:

  - You are about to drop the column `business_type_id` on the `plans` table. All the data in the column will be lost.
  - You are about to drop the `business_types` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `business_types` DROP FOREIGN KEY `business_types_system_id_fkey`;

-- DropForeignKey
ALTER TABLE `plans` DROP FOREIGN KEY `plans_business_type_id_fkey`;

-- DropIndex
DROP INDEX `plans_business_type_id_fkey` ON `plans`;

-- AlterTable
ALTER TABLE `plans` DROP COLUMN `business_type_id`;

-- DropTable
DROP TABLE `business_types`;
