import { useEffect, useId, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { Button, Icon, StatusBar } from './components.jsx';

const taps = [
  { x: 20, y: 24 },
  { x: 75, y: 48 },
  { x: 44, y: 72 },
  { x: 81, y: 23 },
  { x: 25, y: 80 },
  { x: 62, y: 36 },
];
const pawAngles = [-28, 19, -12, 32, -34, 8];
const previewPressMs = 380;
const previewTapIntervalMs = 580;
const previewResultHoldMs = 850;

function EntropyIllustration({ reduced }) {
  const [phase, setPhase] = useState(0);
  const pressing = phase % 2 === 1;
  const finished = phase === taps.length * 2;
  const completedTaps = reduced ? 3 : Math.floor(phase / 2);
  const visibleTaps = completedTaps + Number(!reduced && pressing);
  const progress = Math.round(completedTaps / taps.length * 100);

  useEffect(() => {
    if (reduced) return;
    const pause = phase === 0 ? 520 : previewTapIntervalMs - previewPressMs;
    const delay = finished ? previewResultHoldMs : pressing ? previewPressMs : pause;
    const timer = setTimeout(() => setPhase(finished ? 0 : phase + 1), delay);
    return () => clearTimeout(timer);
  }, [phase, pressing, finished, reduced]);

  return <div className="entropy-device" aria-hidden="true">
    <div className="entropy-display">
      <StatusBar compact />
      <div className="entropy-preview-content">
        <div className="entropy-preview-progress">
          <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" />
            <circle className="entropy-preview-progress-value" cx="24" cy="24" r="21" pathLength="100" data-active={progress > 0 || undefined}
              style={{ strokeDashoffset: 100 - progress }} /></svg>
          <span>{progress}%</span>
        </div>
        <div className="entropy-preview-title"><span className="entropy-preview-skeleton entropy-preview-skeleton--title" /></div>
        <div className="entropy-preview-copy"><span className="entropy-preview-skeleton entropy-preview-skeleton--copy" /></div>
        <div className="entropy-preview-grid">
          <AnimatePresence>
            {taps.slice(0, visibleTaps).map((tap, index) => <span key={index} className="entropy-tap-position"
              style={{ left: `${tap.x}%`, top: `${tap.y}%` }}>
              {!reduced && <span className="entropy-tap-ring" />}
              {index < completedTaps && <m.span className="entropy-preview-tap"
                style={{ '--paw-angle': `${pawAngles[index]}deg` }}
                initial={reduced ? false : { opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0 : 0.16, ease: 'easeOut' }} />}
            </span>)}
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
      <StatusBar time="9:41" />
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
