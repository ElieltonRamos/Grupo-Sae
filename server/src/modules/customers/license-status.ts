import { addDays, diffInDays, toDateOnly } from '../../common/utils/date-utils';

export const LICENSE_STATUSES = ['inactive', 'active', 'expiring', 'grace', 'blocked'] as const;
export type LicenseStatus = (typeof LICENSE_STATUSES)[number];

/** Janela do status "vence em breve" no painel. */
export const EXPIRING_DAYS = 7;

export interface LicenseData {
  active: boolean;
  validUntil: Date;
  graceDays: number;
}

/** Instante a partir do qual o cliente é bloqueado (fim da tolerância). */
export function getBlockAt(validUntil: Date, graceDays: number): Date {
  return addDays(validUntil, graceDays);
}

/**
 * daysRemaining: dias de calendário até o vencimento (active/expiring) ou até o
 * bloqueio (grace); 0 = último dia. Null em inactive e blocked.
 */
export function getLicenseStatus(
  license: LicenseData,
  now: Date = new Date(),
): { status: LicenseStatus; daysRemaining: number | null } {
  if (!license.active) {
    return { status: 'inactive', daysRemaining: null };
  }

  const today = toDateOnly(now);

  if (now.getTime() <= license.validUntil.getTime()) {
    const daysRemaining = diffInDays(today, toDateOnly(license.validUntil));
    return { status: daysRemaining <= EXPIRING_DAYS ? 'expiring' : 'active', daysRemaining };
  }

  const blockAt = getBlockAt(license.validUntil, license.graceDays);

  if (now.getTime() <= blockAt.getTime()) {
    return { status: 'grace', daysRemaining: diffInDays(today, toDateOnly(blockAt)) };
  }

  return { status: 'blocked', daysRemaining: null };
}
