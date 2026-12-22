-- AlterTable
ALTER TABLE `systems` ADD COLUMN `cta_url` VARCHAR(500) NULL,
    ADD COLUMN `description` TEXT NULL,
    ADD COLUMN `features` JSON NULL,
    ADD COLUMN `published` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `sort_order` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `summary` VARCHAR(160) NULL,
    ADD COLUMN `tagline` VARCHAR(120) NULL;

-- CreateTable
CREATE TABLE `system_images` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `system_id` INTEGER NOT NULL,
    `file_name` VARCHAR(191) NOT NULL,
    `alt` VARCHAR(160) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `is_cover` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `system_images_file_name_key`(`file_name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `system_images` ADD CONSTRAINT `system_images_system_id_fkey` FOREIGN KEY (`system_id`) REFERENCES `systems`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
