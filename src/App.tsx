import { useMemo, useState } from 'react';
import { generateData } from './lib/dataGenerator';
import Controls from './components/Controls';
import Section2D from './components/Section2D';
import type { MarArray, TemArray } from './lib/types';
import './App.css';

function App() {
  const { mar, tem } = useMemo<{ mar: MarArray; tem: TemArray }>(() => generateData(), []);
  const [sliceI, setSliceI] = useState(50);
  const [mode, setMode] = useState<'markers' | 'temperatures'>('markers');
  const [smooth, setSmooth] = useState(false);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto 320px', gap: 24, padding: 16 }}>
      <Section2D mar={mar[sliceI]} tem={tem[sliceI]} mode={mode} smooth={smooth} />
      <Controls
        sliceI={sliceI}
        setSliceI={setSliceI}
        mode={mode}
        setMode={setMode}
        smooth={smooth}
        setSmooth={setSmooth}
      />
    </div>
  );
}

export default App;
