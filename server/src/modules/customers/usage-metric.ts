const IGNORED_TABLES = new Set(['companies', 'users', 'clients']);

export function getUsageMetric(usage: Record<string, number>) {
  const entries = Object.entries(usage);
  const usedTables = entries
    .filter(([, rows]) => rows > 0)
    .map(([table, rows]) => ({ table, rows }))
    .sort((a, b) => a.table.localeCompare(b.table));
  const unusedTables = entries
    .filter(([, rows]) => rows === 0)
    .map(([table]) => table)
    .sort();
  const total = entries.length;

  return {
    total,
    used: usedTables.length,
    percentage: total ? Math.round((usedTables.length / total) * 100) : 0,
    usedTables,
    unusedTables,
  };
}
