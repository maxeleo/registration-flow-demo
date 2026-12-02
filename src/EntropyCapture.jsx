import { useId, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { Button, Icon, StatusBar } from './components.jsx';

const sampleTarget = 20;
const columns = 8;
const rows = 10;

function cellFor(x, y) {
  const column = Math.min(columns - 1, Math.max(0, Math.floor(x * columns)));
  const row = Math.min(rows - 1, Math.max(0, Math.floor(y * rows)));
  return row * columns + column;
}

function nextKeyboardPoint(used) {
  for (let index = 0; index < columns * rows; index += 1) {
    const cell = (index * 31 + 17) % (columns * rows);
    if (used.includes(cell)) continue;
    return {
      cell,
      x: ((cell % columns) + 0.5) / columns,
      y: (Math.floor(cell / columns) + 0.5) / rows,
    };
  }
}

export function EntropyCapture({ onCancel, onComplete }) {
  const reduced = useReducedMotion();
  const [samples, setSamples] = useState([]);
  const instructionsId = useId();
  const complete = samples.length === sampleTarget;
  const percentage = Math.round(samples.length / sampleTarget * 100);

  function sample(event) {
    const area = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - area.left) / area.width;
    const y = (event.clientY - area.top) / area.height;
    const keyboard = event.detail === 0;
    setSamples(current => {
      if (current.length >= sampleTarget) return current;
      const used = current.map(point => point.cell);
      const point = keyboard ? nextKeyboardPoint(used) : { x, y, cell: cellFor(x, y) };
      if (!point || used.includes(point.cell)) return current;
      return [...current, point];
    });
  }

  return <section className="entropy-capture" aria-label="Ввод энтропии">
    <header className="entropy-capture-header">
      <StatusBar />
      <div className="entropy-nav">
        <button type="button" aria-label="Назад" onClick={onCancel}><Icon name="back" size={22} /></button>
      </div>
    </header>
    <div className="entropy-capture-content">
      <div className="entropy-progress" role="progressbar" aria-label="Прогресс сбора энтропии"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
        <svg viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r="33.5" />
          <circle className="entropy-progress-value" cx="36" cy="36" r="33.5" pathLength="100"
            style={{ strokeDashoffset: 100 - percentage, opacity: percentage ? 1 : 0 }} />
        </svg>
        <span aria-hidden="true">{percentage}%</span>
      </div>
      <h1 id={instructionsId}>Кликайте пальцем<br />по экрану</h1>
      <p>Это нужно для создания ключей<br />шифрования</p>
      <button type="button" className="entropy-touch-area" aria-label="Добавить отметку"
        aria-describedby={instructionsId} onClick={sample} disabled={complete}>
        <AnimatePresence>
          {samples.slice(-5).map(point => <m.span key={point.cell} className="entropy-touch-mark" aria-hidden="true"
            style={{ left: `${point.x * 100}%`, top: `${point.y * 100}%`, '--paw-angle': `${(point.cell * 29) % 73 - 36}deg` }}
            initial={reduced ? false : { scale: 0.55, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.18 }} />)}
        </AnimatePresence>
      </button>
    </div>
    <footer className="entropy-capture-footer">
      <Button disabled={!complete} onClick={onComplete}>Далее</Button>
    </footer>
  </section>;
}
