import type { MarArray, TemArray } from './types';

/**
 * Генерация тестовых данных для массивов `Mar` (маркеры материалов) и `Tem` (температуры)
 * с упрощённой физической моделью сварочного шва.
 *
 * Логика генерации:
 *  - k = 0..kBase — базовый металл (маркер = 2).
 *  - Над базой — валик наплавленного металла (маркер = 3) с гауссовым профилем по оси j (ширина регулируется sigmaJ).
 *  - Высота валика слегка модулируется по оси i, чтобы сечения были не одинаковыми.
 *  - Температура задаётся экспоненциальным спадом от горячей точки в центре валика.
 *
 * Структура данных:
 *  - `MarArray`: трёхмерный массив размера [i][j][k], где:
 *      1 — воздух,
 *      2 — базовый металл,
 *      3 — наплавленный металл (валик).
 *  - `TemArray`: трёхмерный массив того же размера, температура в °C в соответствующей точке.
 *
 * @param {number} [imax=100]  Размерность по оси i (длина шва в ячейках).
 * @param {number} [jmax=60]   Размерность по оси j (ширина сечения в ячейках).
 * @param {number} [kmax=25]   Размерность по оси k (высота сечения в ячейках).
 * @param {object} [options]   Параметры генерации.
 * @param {number} [options.kBase=10]          Уровень базового металла (индекс по k).
 * @param {number} [options.beadMaxHeight=5]   Максимальная высота валика (ячейки).
 * @param {number} [options.sigmaJ=10]         Параметр ширины гауссового профиля по j.
 * @param {number} [options.maxTemp=2000]      Максимальная температура в центре валика (°C).
 * @param {number} [options.ambient=20]        Температура воздуха/окружения (°C).
 * @param {number} [options.tempScale=20]      Длина затухания температуры (чем больше, тем плавнее спад).
 *
 * @returns {{ mar: MarArray, tem: TemArray }}
 *   Объект с двумя трёхмерными массивами:
 *   - `mar[i][j][k]`: материал (1 — воздух, 2 — база, 3 — валик);
 *   - `tem[i][j][k]`: температура в °C.
 *
 * @example
 * const { mar, tem } = generateData(50, 40, 20, { beadMaxHeight: 4 });
 * console.log(mar[10][20][5]); // например, 3 — точка валика
 * console.log(tem[10][20][5]); // температура в этой точке
 */
export function generateData(
  imax = 100,
  jmax = 60,
  kmax = 25,
  {
    kBase = 10,
    beadMaxHeight = 5,
    sigmaJ = 10,
    maxTemp = 2000,
    ambient = 20,
    tempScale = 20,
  } = {}
): { mar: MarArray; tem: TemArray } {
  const mar: MarArray = Array.from({ length: imax }, () =>
    Array.from({ length: jmax }, () => Array(kmax).fill(1)) // 1 — воздух
  );
  const tem: TemArray = Array.from({ length: imax }, () =>
    Array.from({ length: jmax }, () => Array(kmax).fill(ambient))
  );

  const jCenter = (jmax - 1) / 2;
  const iCenter = (imax - 1) / 2;
  const hotK = kBase + beadMaxHeight * 0.6; // горячая зона примерно в верхней части шва

  for (let i = 0; i < imax; i++) {
    // Модуляция высоты валика вдоль шва
    const beadHeightI = beadMaxHeight * (0.85 + 0.15 * Math.cos(((i - iCenter) / imax) * Math.PI));

    for (let j = 0; j < jmax; j++) {
      const gaussH = beadHeightI * Math.exp(-((j - jCenter) ** 2) / (2 * sigmaJ ** 2));

      for (let k = 0; k < kmax; k++) {
        if (k <= kBase) mar[i][j][k] = 2; // база
        if (k > kBase && k <= kBase + gaussH) mar[i][j][k] = 3; // валик

        if (mar[i][j][k] > 1) {
          const dist = Math.hypot(j - jCenter, k - hotK, (i - iCenter) * 0.6);
          tem[i][j][k] = ambient + maxTemp * Math.exp(-dist / tempScale);
        }
      }
    }
  }

  return { mar, tem };
}
