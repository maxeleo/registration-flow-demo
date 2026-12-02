import { useLayoutEffect, useRef } from 'react';
import { useIsPresent, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';

const screenVariants = {
  enter: direction => ({ opacity: 0, x: direction * 24 }),
  visible: { opacity: 1, x: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } },
  exit: direction => ({ opacity: 0, x: direction * -16, transition: { duration: 0.16, ease: 'easeIn' } }),
};
const instantScreen = {
  enter: { opacity: 1 },
  visible: { opacity: 1, transition: { duration: 0 } },
  exit: { opacity: 0, transition: { duration: 0 } },
};
const buttonPress = { scale: 0.98 };
const keyPress = { scale: 0.96 };

export function FlowScreen({ step, direction, blocked, children }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  return <m.div
    className={`auth-screen auth-flow--${step}`}
    data-screen={step}
    data-exiting={!present || undefined}
    inert={!present || blocked}
    aria-hidden={!present || blocked || undefined}
    custom={direction}
    variants={reduced ? instantScreen : screenVariants}
    initial="enter"
    animate="visible"
    exit="exit"
  >{children}</m.div>;
}

export function Icon({ name, size = 24 }) {
  const paths = {
    back: 'M19 12H5m0 0 5-5m-5 5 5 5',
    close: 'M6 6l12 12M18 6 6 18',
    delete: 'M9 5h12v14H9l-7-7 7-7Zm3 4 6 6m0-6-6 6',
    keyboard: 'M3 5h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm2 4h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8m-6 6 2 2 2-2',
    face: 'M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3m5-7v2m8-2v2m-4-2v3l-1 .5m-2 2a4 4 0 0 0 6 0',
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'face' ? 1.2 : 1.7} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function StatusBar({ compact = false, time }) {
  return <div className={`status${compact ? ' status--compact' : ''}`} aria-hidden="true">
    <span>{time ?? (compact ? '9:41' : '11:40')}</span>
    <svg width="67" height="14" viewBox="0 0 67 14" fill="currentColor">
      <rect x="1" y="9" width="3" height="4" rx="1" /><rect x="5" y="7" width="3" height="6" rx="1" />
      <rect x="9" y="4" width="3" height="9" rx="1" /><rect x="13" y="2" width="3" height="11" rx="1" />
      <path d="M22 5a11 11 0 0 1 15 0l-1.5 1.5a9 9 0 0 0-12 0Zm3 3a7 7 0 0 1 9 0l-1.5 1.5a5 5 0 0 0-6 0Zm3.1 3a2 2 0 0 1 3 0l-1.5 1.5Z" />
      <rect x="43" y="3" width="21" height="10" rx="3" fill="none" stroke="currentColor" opacity=".4" /><rect x="45" y="5" width="17" height="6" rx="1" /><path d="M65 6a2 2 0 0 1 0 4Z" />
    </svg>
  </div>;
}

export function HomeIndicator() {
  return <div className="home-indicator" aria-hidden="true" />;
}

export function Button({ children, busy, disabled, className = '', ...props }) {
  const reduced = useReducedMotion();
  return <m.button type="button" className={`button ${className}`} disabled={disabled || busy} aria-busy={busy || undefined}
    whileTap={disabled || busy || reduced ? undefined : buttonPress} {...props}>
    {busy ? <span className="spinner" aria-hidden="true" /> : children}
  </m.button>;
}

export function CodeDots({ value, length = 4, variant = 'pin' }) {
  return <div className="code-slots" aria-hidden="true">
    {Array.from({ length }, (_, index) =>
      <span key={index} className={`code-slot${index < value.length ? ' is-filled' : ''}${index === value.length - 1 ? ' is-last' : ''}`}>
        {variant === 'sms' ? value[index] : ''}
      </span>)}
  </div>;
}

export function CodeInput({ value, onChange, length, label, variant, feedbackId, error, busy, locked, native = false }) {
  const reduced = useReducedMotion();
  return <m.div className={`code-input code-input--${variant}${error ? ' is-error' : ''}${busy ? ' is-verifying' : ''}`}
    animate={{ x: error && !reduced ? [0, -5, 5, -3, 3, 0] : 0 }}
    transition={{ duration: error && !reduced ? 0.25 : 0 }}>
    <CodeDots value={value} length={length} variant={variant} />
    <input aria-label={label} aria-invalid={Boolean(error)} aria-describedby={error ? feedbackId : undefined}
      type={variant === 'pin' ? 'password' : 'text'} inputMode={native ? 'numeric' : 'none'}
      autoComplete={variant === 'sms' ? 'one-time-code' : 'off'} value={value} readOnly={busy || locked}
      onChange={event => onChange(event.target.value)} />
  </m.div>;
}

const letters = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'];

export function Keypad({ variant, onDigit, onDelete, onExit, hasValue, disabled }) {
  const sms = variant === 'sms';
  const reduced = useReducedMotion();
  const digit = number => <m.button key={number} type="button" className="key key--digit" onClick={() => onDigit(String(number))} disabled={disabled}
    whileTap={disabled || reduced ? undefined : keyPress}>
    <span>{number}</span>{sms && number > 1 && <small aria-hidden="true">{letters[number - 1]}</small>}
  </m.button>;
  return <div className={`keypad keypad--${variant}`} aria-label="Цифровая клавиатура" role="group">
    {Array.from({ length: 9 }, (_, index) => digit(index + 1))}
    {sms ? <span /> : <button className="key key--action" type="button" onClick={onExit} disabled={disabled}>Выйти</button>}
    {digit(0)}
    {sms || hasValue
      ? <button className="key key--action" type="button" aria-label="Удалить цифру" onClick={onDelete} disabled={disabled || !hasValue}><Icon name="delete" size={32} /></button>
      : <span className="key key--action" aria-hidden="true"><Icon name="face" size={60} /></span>}
  </div>;
}

export function Feedback({ id, error, status }) {
  const reduced = useReducedMotion();
  const message = error || status;
  return <div id={id} className={`feedback${error ? ' feedback--error' : ''}`} role={error ? 'alert' : 'status'}>
    {message && <m.span key={message} initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16 }}>{message}</m.span>}
  </div>;
}

export function AttemptsToast({ attempts }) {
  const reduced = useReducedMotion();
  return <m.div className="attempts-toast" role="status"
    initial={reduced ? false : { opacity: 0, y: -6 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}>
    <span>Неверный код</span>
    <small>Осталось попыток: {attempts}</small>
  </m.div>;
}

export function Dialog({ title, image, children, onClose }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  const dialog = useRef(null);

  useLayoutEffect(() => {
    const previous = document.activeElement;
    const element = dialog.current;
    element.querySelector('button, a[href]')?.focus({ preventScroll: true });
    return () => {
      if (element.contains(document.activeElement)) previous?.focus({ preventScroll: true });
    };
  }, []);

  return <div className={`auth-dialog-layer${image ? ' auth-dialog-layer--illustrated' : ''}`}
    data-closing={!present || undefined}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !present) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }}>
    <m.div className="auth-dialog-shade" aria-hidden="true"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.12 }}
      onClick={onClose} />
    <m.dialog open ref={dialog} className={`dialog${image ? ' dialog--illustrated' : ''}`}
      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
      exit={{ opacity: 0, y: reduced ? 0 : 4, transition: { duration: reduced ? 0 : 0.12 } }}
      aria-label={title}
    >
      {image && <div className="dialog-art">
        <img src={image} alt="" />
        <button type="button" className="dialog-icon-close" aria-label="Закрыть диалог" onClick={onClose}><Icon name="close" size={18} /></button>
      </div>}
      <div className="dialog-content">
        <h2>{title}</h2>
        {children}
      </div>
    </m.dialog>
  </div>;
}
