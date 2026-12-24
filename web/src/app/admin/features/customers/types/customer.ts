export type LicenseStatus = 'active' | 'expiring' | 'grace' | 'blocked' | 'inactive';

export const STATUS_LABELS: Record<LicenseStatus, string> = {
  active: 'Ativa', expiring: 'Vence em breve', grace: 'Vencida (tolerância)', blocked: 'Bloqueada', inactive: 'Inativa',
};
export const STATUS_CLASSES: Record<LicenseStatus, string> = {
  active: 'text-success', expiring: 'text-warning', grace: 'text-warning', blocked: 'text-danger', inactive: 'text-text-muted',
};

export interface License {
  id: number; systemId: number; systemName: string; planId: number; planName: string;
  fiscal: boolean; fiscalPrice: number; customPrice: number | null; customModules: string[] | null;
  monthlyPrice: number; licenseKey: string; validUntil: string; graceDays: number;
  status: LicenseStatus; daysRemaining: number | null; active: boolean;
}
export type LicenseBody = Pick<License, 'planId' | 'validUntil' | 'graceDays' | 'fiscal' | 'fiscalPrice' | 'customPrice' | 'customModules'> & { systemId?: number };

export interface CustomerData {
  name: string; cnpj: string; contactName: string | null; phone: string | null; email: string | null; notes: string | null;
}
export interface Customer extends CustomerData { id: number; licenses: License[]; }
export interface Summary { total: number; active: number; expiring: number; expired: number; inactive: number; }
export interface Usage {
  loginAt: string; version: string; businessType: string; total: number; used: number; percentage: number;
  usedTables: { table: string; rows: number }[]; unusedTables: string[];
}

export interface Backup {
  fileName: string;
  date: string;
  size: number;
  updatedAt: string;
}
