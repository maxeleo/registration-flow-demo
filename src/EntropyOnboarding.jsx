import { useEffect, useId, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { Button, Icon, StatusBar } from './components.jsx';

const taps = [
  { x: 20, y: 24 },
  { x: 75, y: 48 },
  { x: 44, y: 72 },
  { x: 82, y: 19 },
  { x: 25, y: 84 },
  { x: 62, y: 36 },
];

function EntropyIllustration({ reduced }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const started = performance.now();
    const timer = setInterval(() => {
      const elapsed = (performance.now() - started) % 5600;
      setProgress(elapsed > 4800 ? 100 : Math.round(elapsed / 48));
    }, 50);
    return () => clearInterval(timer);
  }, [reduced]);
  return <div className="entropy-device" aria-hidden="true">
    <div className="entropy-display">
      <StatusBar compact />
      <div className="entropy-preview-content">
        <div className="entropy-preview-progress">
          <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" />
            <circle className="entropy-preview-progress-value" cx="24" cy="24" r="21" pathLength="100"
              style={{ strokeDashoffset: 100 - progress }} /></svg>
          <span>{progress}%</span>
        </div>
        <div className="entropy-preview-title"><span className="entropy-preview-skeleton entropy-preview-skeleton--title" /></div>
        <div className="entropy-preview-copy"><span className="entropy-preview-skeleton entropy-preview-skeleton--copy" /></div>
        <div className="entropy-preview-grid">
          <AnimatePresence>
          {!reduced && taps.slice(0, Math.min(taps.length, Math.floor(progress / 16))).map((tap, index) => <m.span key={index} className="entropy-preview-tap"
            style={{ left: `${tap.x}%`, top: `${tap.y}%` }}
            initial={{ opacity: 0, scale: 0.45, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.18 } }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }} />)}
          </AnimatePresence>
        </div>
        <div className="entropy-preview-footer"><span>Далее</span></div>
      </div>
    </div>
  </div>;
}

export function EntropyOnboarding({ onBack, onContinue }) {
  const reduced = useReducedMotion();
  const titleId = useId();

  return <section className="entropy-screen" aria-labelledby={titleId}>
    <header className="entropy-header">
      <StatusBar />
      <div className="entropy-nav">
        <button type="button" aria-label="Назад" onClick={onBack}><Icon name="back" size={22} /></button>
      </div>
    </header>
    <EntropyIllustration reduced={reduced} />
    <div className="entropy-sheet">
      <h1 id={titleId}>Кликайте пальцем по экрану</h1>
      <p>Это нужно для создания ключей<br />шифрования</p>
      <Button className="entropy-next" onClick={onContinue}>Далее</Button>
    </div>
  </section>;
}
