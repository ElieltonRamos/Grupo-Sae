-- CreateTable
CREATE TABLE `usage_reports` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `customer_id` INTEGER NOT NULL,
    `login_at` DATETIME(3) NOT NULL,
    `version` VARCHAR(191) NOT NULL,
    `business_type` VARCHAR(191) NOT NULL,
    `usage` JSON NOT NULL,
    `received_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `usage_reports_customer_id_key`(`customer_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `usage_reports` ADD CONSTRAINT `usage_reports_customer_id_fkey` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
