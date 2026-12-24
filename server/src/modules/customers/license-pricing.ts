import { License, System, SystemBusinessType, SystemPlan } from '../../../generated/prisma/client.js';
import { FISCAL_MODULE } from '../systems/dto/system-module.dto.js';

export type LicenseWithRelations = License & {
  system: System;
  plan: SystemPlan & { businessType: SystemBusinessType | null };
};

/** Módulos negociados ou do plano; o fiscal só entra pelo adicional. */
export function getModules(license: LicenseWithRelations): string[] {
  const base = (license.customModules ?? license.plan.modules) as string[];
  const modules = base.filter((key) => key !== FISCAL_MODULE);
  return license.fiscal ? [...modules, FISCAL_MODULE] : modules;
}

export function getMonthlyPrice(license: LicenseWithRelations): number {
  const base = Number(license.customPrice ?? license.plan.price);
  const fiscal = license.fiscal ? Number(license.fiscalPrice) : 0;
  return Math.round((base + fiscal) * 100) / 100;
}
