const DAY_MS = 24 * 60 * 60 * 1000;

// O Brasil não tem horário de verão desde 2019: America/Sao_Paulo é UTC-3 fixo
const OFFSET_MS = 3 * 60 * 60 * 1000;

/** Data (AAAA-MM-DD) de um instante, no fuso de São Paulo. */
export function toDateOnly(date: Date): string {
  return new Date(date.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

/** Último instante (23:59:59.999) de uma data AAAA-MM-DD, no fuso de São Paulo. */
export function endOfDay(dateOnly: string): Date {
  return new Date(`${dateOnly}T23:59:59.999-03:00`);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Dias de calendário entre duas datas AAAA-MM-DD (0 = mesmo dia). */
export function diffInDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Mesmo dia do mês seguinte; se o dia não existir no mês de destino, usa o último dia. */
export function addMonthsSameDay(dateOnly: string, months: number): string {
  const [year, month, day] = dateOnly.split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}
