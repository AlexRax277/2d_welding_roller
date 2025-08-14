import { FormControlLabel, Switch } from '@mui/material';

interface Props {
  sliceI: number;
  setSliceI: (i: number) => void;
  mode: 'markers' | 'temperatures';
  setMode: (m: 'markers' | 'temperatures') => void;
  smooth: boolean;
  setSmooth: (v: boolean) => void;
}

/**
 * Панель управления параметрами визуализации сечения сварочного шва.
 *
 * Элементы управления:
 *  - Слайдер `Slice X(i)` — выбор индекса среза по оси X (номер позиции вдоль шва).
 *  - Переключатель `Show Temperatures` — выбор режима отображения:
 *      - `markers` — заливка по материалу.
 *      - `temperatures` — заливка по температуре.
 *  - Переключатель `Smooth bead profile` — вкл/выкл сглаживания профиля валика.
 *
 * @param {number} sliceI — Текущий индекс среза по оси X.
 * @param {(i: number) => void} setSliceI — Функция для изменения индекса среза.
 * @param {'markers' | 'temperatures'} mode — Режим отображения данных.
 * @param {(m: 'markers' | 'temperatures') => void} setMode — Функция для переключения режима.
 * @param {boolean} smooth — Флаг включения сглаживания.
 * @param {(v: boolean) => void} setSmooth — Функция для переключения сглаживания.
 *
 * @returns {JSX.Element} Панель с элементами управления.
 *
 * @example
 * <Controls
 *   sliceI={50}
 *   setSliceI={setSliceI}
 *   mode={mode}
 *   setMode={setMode}
 *   smooth={smooth}
 *   setSmooth={setSmooth}
 * />
 */
const Controls: React.FC<Props> = ({
  sliceI,
  setSliceI,
  mode,
  setMode,
  smooth,
  setSmooth,
}) => {
  return (
    <div
      style={{
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        minWidth: 280,
      }}
    >
      <div>
        <label style={{ fontSize: 12, color: '#555' }}>
          Slice X(i): {sliceI}
        </label>
        <input
          type="range"
          min={0}
          max={99}
          step={1}
          value={sliceI}
          onChange={(e) => setSliceI(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <FormControlLabel
        control={
          <Switch
            checked={mode === 'temperatures'}
            onChange={(e) =>
              setMode(e.target.checked ? 'temperatures' : 'markers')
            }
          />
        }
        label="Show Temperatures"
      />

      <FormControlLabel
        control={
          <Switch
            checked={smooth}
            onChange={(e) => setSmooth(e.target.checked)}
          />
        }
        label="Smooth bead profile"
      />
    </div>
  );
};

export default Controls;
