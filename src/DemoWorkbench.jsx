import { useState } from 'react';
import { AuthFlow } from './AuthFlow.jsx';
import { EntropyOnboarding } from './EntropyOnboarding.jsx';
import { HomeIndicator } from './components.jsx';
import { domAnimation, LazyMotion } from 'motion/react';
import { demoAuth } from './demoAuth.js';
import './demo-workbench.css';

const devices = [
  { id: 'compact', label: 'Компактный · 320 × 568', width: 320, height: 568 },
  { id: 'figma', label: 'Макет Figma · 375 × 812', width: 375, height: 812 },
  { id: 'standard', label: 'Стандартный · 390 × 844', width: 390, height: 844 },
  { id: 'large', label: 'Большой · 430 × 932', width: 430, height: 932 },
];

function DeviceControls({ device, onChange }) {
  const [width, setWidth] = useState(String(device.width));
  const [height, setHeight] = useState(String(device.height));

  return <form className="demo-size" onSubmit={event => {
    event.preventDefault();
    onChange({ id: 'custom', width: Number(width), height: Number(height) });
  }}>
    <div className="demo-field">
      <label htmlFor="demo-device-size">Размер устройства</label>
      <div className="demo-select">
        <select id="demo-device-size" value={device.id} onChange={event => {
          const next = devices.find(item => item.id === event.target.value);
          if (!next) return;
          setWidth(String(next.width));
          setHeight(String(next.height));
          onChange(next);
        }}>
          {devices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          {device.id === 'custom' && <option value="custom">Свой размер</option>}
        </select>
      </div>
    </div>
    <div className="demo-dimensions">
      <label className="demo-field">Ширина, px
        <input type="number" min="280" max="480" required value={width} onChange={event => setWidth(event.target.value)} />
      </label>
      <label className="demo-field">Высота, px
        <input type="number" min="480" max="1200" required value={height} onChange={event => setHeight(event.target.value)} />
      </label>
    </div>
    <button type="submit">Применить размер</button>
  </form>;
}

export function DemoWorkbench() {
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const [device, setDevice] = useState(devices[1]);
  const [dialogHost, setDialogHost] = useState(null);

  function reset() {
    setNotice('');
    setRevision(current => current + 1);
  }

  async function copy(code, label) {
    try {
      await navigator.clipboard.writeText(code);
      setNotice(`${label} скопирован.`);
    } catch {
      setNotice(`${label} для ввода: ${code}`);
    }
  }

  return <div className="demo-workbench" style={{
    '--demo-device-width': `${device.width}px`,
    '--demo-device-height': `${device.height}px`,
  }}>
    <div className="demo-phone" role="region" aria-label={`Демо устройства, ${device.width} × ${device.height} пикселей`}>
      <div className="demo-phone-scroll">
        <AuthFlow key={revision} auth={demoAuth} dialogHost={dialogHost} />
      </div>
      <div className="auth-dialog-host" ref={setDialogHost} />
    </div>

    <div className="demo-phone demo-animation-phone" role="region" aria-label="Превью анимации сбора энтропии">
      <LazyMotion features={domAnimation} strict>
        <div className="auth-flow demo-animation-canvas" inert>
          <div className="auth-screen auth-flow--entropy">
            <EntropyOnboarding onBack={() => {}} onContinue={() => {}} />
          </div>
          <HomeIndicator />
        </div>
      </LazyMotion>
    </div>

    <aside className="demo-panel demo-panel--tools" aria-labelledby="demo-tools">
      <h2 id="demo-tools">Управление демо</h2>
      <DeviceControls device={device} onChange={setDevice} />
      <div className="demo-actions">
        <button type="button" className="demo-reset" onClick={reset}>Сбросить сценарий</button>
      </div>

      <h3>Тестовый код</h3>
      <div className="demo-actions demo-codes">
        <button type="button" aria-label="Скопировать СМС-код 123456" onClick={() => copy('123456', 'СМС-код')}>
          <span>СМС</span><code>123456</code>
        </button>
      </div>
      <div className="demo-notice" role="status">{notice}</div>
    </aside>
  </div>;
}
