const IGNORED_TABLES = new Set(['companies', 'users', 'clients']);

export function getUsageMetric(usage: Record<string, boolean>) {
  const entries = Object.entries(usage);
  const usedTables = entries
    .filter(([, hasRows]) => hasRows)
    .map(([table]) => table)
    .sort();
  const unusedTables = entries
    .filter(([, hasRows]) => !hasRows)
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
