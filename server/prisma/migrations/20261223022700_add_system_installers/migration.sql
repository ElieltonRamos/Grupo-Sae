-- AlterTable
ALTER TABLE `systems` ADD COLUMN `install_steps` JSON NULL;

-- CreateTable
CREATE TABLE `system_installers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `system_id` INTEGER NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `stored_name` VARCHAR(191) NOT NULL,
    `version` VARCHAR(32) NULL,
    `size` INTEGER NOT NULL,
    `sha256` CHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `system_installers_stored_name_key`(`stored_name`),
    UNIQUE INDEX `system_installers_system_id_name_key`(`system_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `system_installers` ADD CONSTRAINT `system_installers_system_id_fkey` FOREIGN KEY (`system_id`) REFERENCES `systems`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
