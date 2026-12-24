/*
  Warnings:

  - You are about to drop the column `plan` on the `licenses` table. All the data in the column will be lost.
  - Added the required column `plan_id` to the `licenses` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `licenses` DROP COLUMN `plan`,
    ADD COLUMN `custom_modules` JSON NULL,
    ADD COLUMN `custom_price` DECIMAL(10, 2) NULL,
    ADD COLUMN `fiscal` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `fiscal_price` DECIMAL(10, 2) NOT NULL DEFAULT 80,
    ADD COLUMN `plan_id` INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE `licenses` ADD CONSTRAINT `licenses_plan_id_fkey` FOREIGN KEY (`plan_id`) REFERENCES `plans`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
