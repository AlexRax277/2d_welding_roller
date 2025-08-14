import type { MarSlice } from './types';

/**
 * Вычисляет сглаженный гауссовый профиль валика по срезу материала,
 * сохраняя исходную площадь поперечного сечения.
 *
 * Алгоритм:
 *  1. Для каждого j (ширина среза) считаем высоту валика в ячейках над базой (`heights`).
 *  2. Находим максимальную высоту (`hMax`) и исходную площадь (`areaOrig` = сумма высот).
 *  3. Подбираем параметр `sigma` для гауссовой кривой так, чтобы площадь под кривой
 *     совпадала с исходной (баланс площади). Для этого используем бинарный поиск.
 *  4. Строим итоговую кривую:
 *       g(j) = Hmax * exp(-0.5 * ((j - jc) / sigma)^2)
 *     где `jc` — центр по j, `sigma` — найденная ширина кривой.
 *  5. Обрезаем высоты, чтобы они не превышали максимальную допустимую (`maxAllowed`).
 *
 * Назначение:
 *  - Используется для плавной отрисовки контура валика в 2D-режиме с включённым сглаживанием.
 *  - В отличие от «сырых» данных, возвращает **непрерывные** (float) значения высоты.
 *
 * @param {MarSlice} marSlice — Двумерный срез массива материалов [j][k] для фиксированного i.
 *   Значения:
 *     1 — воздух,
 *     2 — базовый металл,
 *     3 — наплавленный металл (валик).
 * @param {object} [options] — Параметры.
 * @param {number} [options.kBase=10] — Высота базового металла (индекс по k).
 *
 * @returns {number[]} Массив длины `jmax`, где каждый элемент — высота валика (float) в ячейках над базой.
 *
 * @example
 * const heights = smoothBalancedGauss(mar[50], { kBase: 10 });
 * console.log(heights[30]); // например, 4.7 — высота валика в центре среза
 */
export function smoothBalancedGauss(
  marSlice: MarSlice,
  { kBase = 10 }: { kBase?: number } = {}
): number[] {
  const jmax = marSlice.length;
  const kmax = marSlice[0].length;

  const heights: number[] = Array.from({ length: jmax }, (_, j) => {
    let h = 0;
    for (let k = kBase + 1; k < kmax; k++) {
      if (marSlice[j][k] === 3) h++;
    }
    return h;
  });

  const areaOrig = heights.reduce((a, b) => a + b, 0);
  const hMax = Math.max(...heights);
  const maxAllowed = kmax - kBase - 1;

  if (areaOrig === 0 || hMax === 0) return heights.map(() => 0);

  const jc = (jmax - 1) / 2;

  const areaFor = (sigma: number) => {
    let s = 0;
    for (let j = 0; j < jmax; j++) {
      const g = hMax * Math.exp(-0.5 * ((j - jc) / sigma) ** 2);
      s += Math.min(g, maxAllowed);
    }
    return s;
  };

  let lo = 0.5;
  let hi = jmax * 2;
  const target = areaOrig;
  for (let iter = 0; iter < 60; iter++) {
    const mid = (lo + hi) / 2;
    const a = areaFor(mid);
    if (a > target) hi = mid;
    else lo = mid;
  }
  const sigma = (lo + hi) / 2;

  const smoothed = Array.from({ length: jmax }, (_, j) => {
    const g = hMax * Math.exp(-0.5 * ((j - jc) / sigma) ** 2);
    return Math.min(g, maxAllowed);
  });

  return smoothed;
}
