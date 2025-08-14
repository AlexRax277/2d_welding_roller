import * as d3 from 'd3';
import { useEffect, useRef } from 'react';
import type { MarSlice, TemSlice } from '../lib/types';
import { smoothBalancedGauss } from '../lib/smoothing';

type Mode = 'markers' | 'temperatures';

interface Props {
  mar: MarSlice;
  tem: TemSlice;
  mode: Mode;
  smooth: boolean;
  kBase?: number;
  cellSize?: number;
}

/**
 * Отрисовывает 2D-сечение сварочного шва в виде SVG.
 *
 * Поддерживает два режима:
 *  - `'markers'` — заливка по типам материала (`mar`):
 *       1 — воздух (прозрачно),
 *       2 — базовый металл (серый),
 *       3 — валик (светло-серый).
 *  - `'temperatures'` — цветовая заливка по температуре (`tem`) с использованием шкалы d3.interpolateInferno.
 *
 * Поддерживает два варианта отображения:
 *  - `smooth = false` — «клеточная» отрисовка без сглаживания.
 *  - `smooth = true` — использование сглаженной геометрии валика (через smoothBalancedGauss) и кривых d3.
 *
 * @param {MarSlice} mar — Двумерный срез массива материалов [j][k] для выбранного i.
 * @param {TemSlice} tem — Двумерный срез температур [j][k] для выбранного i.
 * @param {Mode} mode — Режим отображения: 'markers' или 'temperatures'.
 * @param {boolean} smooth — Флаг сглаживания.
 * @param {number} [kBase=10] — Индекс слоя базы (ось k).
 * @param {number} [cellSize=10] — Размер клетки в пикселях.
 *
 * @returns {JSX.Element} SVG-элемент с отрисованным сечением.
 *
 * @example
 * <Section2D
 *   mar={mar[i]}
 *   tem={tem[i]}
 *   mode="temperatures"
 *   smooth={true}
 *   kBase={10}
 *   cellSize={12}
 * />
 */
const Section2D: React.FC<Props> = ({
  mar,
  tem,
  mode,
  smooth,
  kBase = 10,
  cellSize = 10,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const jmax = mar.length;
    const kmax = mar[0].length;
    const width = jmax * cellSize;
    const height = kmax * cellSize;

    const colorMarkers: Record<number, string> = {
      2: '#6c6c6c',
      3: '#b7b7b7',
    };

    let minT = Infinity;
    let maxT = -Infinity;
    if (mode === 'temperatures') {
      for (let j = 0; j < jmax; j++) {
        for (let k = 0; k < kmax; k++) {
          if (mar[j][k] === 1) continue;
          const t = tem[j][k];
          if (t < minT) minT = t;
          if (t > maxT) maxT = t;
        }
      }
      if (!isFinite(minT) || !isFinite(maxT) || minT === maxT) {
        minT = 20;
        maxT = 2000;
      }
    }
    const colorTemp = d3.scaleSequential(d3.interpolateInferno).domain([minT, maxT]);

    const g = svg.append('g');

    svg
      .append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', width)
      .attr('height', height)
      .attr('rx', 8)
      .attr('ry', 8)
      .attr('fill', 'none')
      .attr('stroke', '#ddd');

    const drawBase = (fill: string) => {
      g.append('rect')
        .attr('x', 0)
        .attr('y', (kmax - (kBase + 1)) * cellSize)
        .attr('width', width)
        .attr('height', (kBase + 1) * cellSize)
        .attr('fill', fill);
    };

    if (!smooth) {
      for (let j = 0; j < jmax; j++) {
        for (let k = 0; k < kmax; k++) {
          const m = mar[j][k];
          if (m === 1) continue;
          const fill =
            mode === 'markers' ? (colorMarkers[m] ?? '#999') : colorTemp(tem[j][k]);
          g.append('rect')
            .attr('x', j * cellSize)
            .attr('y', (kmax - k - 1) * cellSize)
            .attr('width', cellSize)
            .attr('height', cellSize)
            .attr('fill', fill);
        }
      }
    } else {
      drawBase(mode === 'markers' ? colorMarkers[2] : '#5d5d5d');
      const heights = smoothBalancedGauss(mar, { kBase });

      if (mode === 'markers') {
        const yFromHeight = (h: number) => height - (kBase + h + 1) * cellSize;
        const line = d3
          .line<number>()
          .x((_, j) => j * cellSize)
          .y((h) => yFromHeight(h))
          .curve(d3.curveNatural);
        const pathD =
          (line(heights) as string) + ` L ${width},${height} L 0,${height} Z`;
        g.append('path')
          .attr('d', pathD)
          .attr('fill', colorMarkers[3])
          .attr('stroke', 'none');
      } else {
        const yFromHeight = (h: number) => height - (kBase + h + 1) * cellSize;
        const line = d3
          .line<number>()
          .x((_, j) => j * cellSize)
          .y((h) => yFromHeight(h))
          .curve(d3.curveNatural);
        const clipId = `clip-${Math.random().toString(36).slice(2)}`;
        svg
          .append('defs')
          .append('clipPath')
          .attr('id', clipId)
          .append('path')
          .attr(
            'd',
            (line(heights) as string) + ` L ${width},${height} L 0,${height} Z`,
          );
        const heat = g.append('g').attr('clip-path', `url(#${clipId})`);
        for (let j = 0; j < jmax; j++) {
          for (let k = 0; k <= Math.min(kmax - 1, kBase + 1 + Math.ceil(heights[j])); k++) {
            const m = k <= kBase ? 2 : 3;
            const fill = colorTemp(tem[j][k]);
            heat
              .append('rect')
              .attr('x', j * cellSize)
              .attr('y', (kmax - k - 1) * cellSize)
              .attr('width', cellSize)
              .attr('height', cellSize)
              .attr('fill', fill)
              .attr('opacity', m === 2 ? 0.92 : 1);
          }
        }
        g.append('path')
          .attr('d', line(heights) as string)
          .attr('fill', 'none')
          .attr('stroke', 'rgba(255,255,255,0.75)')
          .attr('stroke-width', 1.25);
      }
    }
  }, [mar, tem, mode, smooth, kBase, cellSize]);

  return (
    <svg
      ref={svgRef}
      width={mar.length * cellSize}
      height={mar[0].length * cellSize}
      style={{
        borderRadius: 8,
        boxShadow: '0 0 0 1px rgba(255,255,255,0.15)',
        background: 'transparent',
        display: 'block',
      }}
    />
  );
};

export default Section2D;
