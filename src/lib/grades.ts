// Оценки электронного дневника: допустимые значения и расчёты для аналитики успеваемости.

/** Оценки в порядке отображения (от лучшей к худшей). */
export const GRADE_VALUES = [5, 4, 3, 2] as const;

export const isGradeValue = (v: number): boolean => Number.isInteger(v) && v >= 2 && v <= 5;

/** Средний балл; null, если оценок нет. */
export function average(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** Средний балл для показа: 4.25 -> «4,3»; null -> «—». */
export const formatAverage = (avg: number | null): string =>
  avg === null ? "—" : avg.toFixed(1).replace(".", ",");

/** Распределение по значениям: { 5: n, 4: n, 3: n, 2: n }. */
export function gradeDistribution(values: readonly number[]): Record<number, number> {
  const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0 };
  for (const v of values) if (v in dist) dist[v] += 1;
  return dist;
}
