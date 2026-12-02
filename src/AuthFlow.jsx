import { useEffect, useId, useRef, useState } from 'react';
import { createPortal, preload } from 'react-dom';
import { AnimatePresence, domAnimation, LazyMotion } from 'motion/react';
import pinImage from './assets/pin.png';
import helpImage from './assets/sms-help.png';
import registrationImage from './assets/registration-complete.png';
import { EntropyOnboarding } from './EntropyOnboarding.jsx';
import { EntropyCapture } from './EntropyCapture.jsx';
import { AttemptsToast, Button, CodeDots, CodeInput, Dialog, Feedback, FlowScreen, HomeIndicator, Icon, Keypad, StatusBar } from './components.jsx';
import './auth-flow.css';

const cooldown = 59_000;
const steps = ['welcome', 'sms', 'entropy', 'entropy-input', 'pin-setup', 'registered'];
const smsLimit = 3;
const exhaustedMessage = 'Превышено количество попыток ввода кода. Повторите попытку авторизации';
const digits = (value, length) => value.replace(/[^0-9]/g, '').slice(0, length);
const secondsLeft = deadline => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));

export function AuthFlow({ auth, maskedPhone = '+7 926 ****5 67', firstName = 'Артём', supportPhone, onAuthenticated, onEntropyEntry, onRegistered, onExit, dialogHost }) {
  preload(pinImage, { as: 'image' });
  preload(helpImage, { as: 'image' });
  preload(registrationImage, { as: 'image' });
  const [step, setStep] = useState('sms');
  const [direction, setDirection] = useState(1);
  const [code, setCode] = useState('');
  const [draftPin, setDraftPin] = useState('');
  const [operation, setOperation] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [deadline, setDeadline] = useState(() => Date.now() + cooldown);
  const [remaining, setRemaining] = useState(() => secondsLeft(deadline));
  const [popup, setPopup] = useState('');
  const [supportNote, setSupportNote] = useState(false);
  const [attempts, setAttempts] = useState(smsLimit);
  const [smsIssue, setSmsIssue] = useState('');
  const [showAttempts, setShowAttempts] = useState(false);
  const previousRemaining = useRef(remaining);
  const pending = useRef(false);
  const flow = useRef(null);
  const instanceId = useId();
  const smsFeedbackId = `${instanceId}-sms-feedback`;
  const pinFeedbackId = `${instanceId}-pin-feedback`;
  const length = step === 'sms' ? 6 : 4;
  const locked = smsIssue === 'locked';
  const smsError = locked ? exhaustedMessage : smsIssue === 'invalid' ? 'Неверный код' : error;
  const enteringCode = step === 'sms' || step === 'pin-setup';
  const replaceCode = smsIssue === 'invalid' || (step === 'pin-setup' && Boolean(error));

  useEffect(() => {
    let timer;
    function update() {
      const seconds = secondsLeft(deadline);
      setRemaining(seconds);
      if (seconds > 0) timer = setTimeout(update, 250);
    }
    update();
    return () => clearTimeout(timer);
  }, [deadline]);

  useEffect(() => {
    const expired = previousRemaining.current > 0 && remaining === 0;
    previousRemaining.current = remaining;
    if (expired && smsIssue === 'invalid') {
      setCode('');
      setSmsIssue('');
      setShowAttempts(false);
    }
  }, [remaining, smsIssue]);

  useEffect(() => {
    if (!showAttempts) return;
    const timer = setTimeout(() => setShowAttempts(false), 4000);
    return () => clearTimeout(timer);
  }, [showAttempts, attempts]);

  useEffect(() => {
    flow.current.focus({ preventScroll: true });
  }, [step]);

  function go(next) {
    setDirection(steps.indexOf(next) > steps.indexOf(step) ? 1 : -1);
    setStep(next);
    setCode('');
    setDraftPin('');
    setError('');
    setStatus('');
    setPopup('');
    setSmsIssue('');
    setShowAttempts(false);
  }

  async function run(name, task, complete, fallback, onFailure) {
    if (pending.current) return;
    pending.current = true;
    setOperation(name);
    setError('');
    setStatus('');
    try {
      const result = await task();
      complete(result);
    } catch (failure) {
      if (!onFailure?.(failure)) {
        setError(failure instanceof Error ? failure.message : fallback);
        if (name === 'verify') setCode('');
      }
    } finally {
      pending.current = false;
      setOperation('');
    }
  }

  function authenticated(result) {
    go('entropy');
    onAuthenticated?.(result);
  }

  function enter(value) {
    if (pending.current || (step === 'sms' && locked)) return;
    const next = digits(value, length);
    if (next === code && !replaceCode) return;
    setCode(next);
    setError('');
    setStatus('');
    setSmsIssue('');
    setShowAttempts(false);
    if (next.length < length) return;
    if (step === 'sms') {
      void run('verify', () => auth.verifySms(next), authenticated, 'Не удалось подтвердить код.', failure => {
        if (failure?.code !== 'INVALID_SMS_CODE' && failure?.code !== 'SMS_ATTEMPTS_EXHAUSTED') return false;
        const left = failure.code === 'SMS_ATTEMPTS_EXHAUSTED' ? 0
          : Number.isInteger(failure.remainingAttempts) ? Math.max(0, Math.min(smsLimit, failure.remainingAttempts))
          : Math.max(0, attempts - 1);
        setAttempts(left);
        setSmsIssue(left ? 'invalid' : 'locked');
        setShowAttempts(left > 0);
        return true;
      });
    } else if (!draftPin) {
      setDraftPin(next);
      setCode('');
    } else if (next !== draftPin) {
      setError('Коды не совпадают');
    } else {
      void run('set-pin', () => auth.setPin(next), result => {
        go('registered');
        onRegistered?.(result);
      }, 'Не удалось сохранить код. Попробуйте ещё раз.');
    }
  }

  function typeDigit(digit) {
    enter(replaceCode ? digit : code + digit);
  }

  function changeCode(value) {
    const appended = replaceCode && value.length > code.length && value.startsWith(code);
    enter(appended ? value.slice(code.length) : value);
  }

  function start() {
    const request = auth.startSms ? () => auth.startSms() : () => auth.resendSms();
    void run('start', request, () => {
      setAttempts(smsLimit);
      setDeadline(Date.now() + cooldown);
      go('sms');
    }, 'Не удалось отправить код. Попробуйте ещё раз.');
  }

  function resend() {
    if (locked || secondsLeft(deadline)) return;
    setPopup('');
    void run('resend', () => auth.resendSms(), () => {
      setCode('');
      setAttempts(smsLimit);
      setSmsIssue('');
      setShowAttempts(false);
      setDeadline(Date.now() + cooldown);
      setStatus('Новый код отправлен');
    }, 'Не удалось отправить код. Попробуйте ещё раз.');
  }

  function exit() {
    setDeadline(0);
    setAttempts(smsLimit);
    go('sms');
    onExit?.();
  }

  function handleKey(event) {
    if (popup || pending.current || !enteringCode) return;
    if (event.target.tagName === 'INPUT' || event.altKey || event.metaKey || event.ctrlKey) return;
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      typeDigit(event.key);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      enter(code.slice(0, -1));
    }
  }

  const pad = variant => <Keypad variant={variant} disabled={Boolean(operation) || (variant === 'sms' && locked)} hasValue={Boolean(code)}
    onDigit={typeDigit} onDelete={() => enter(code.slice(0, -1))}
    onExit={() => setPopup('exit')} />;

  return <LazyMotion features={domAnimation} strict>
    <main ref={flow} tabIndex={-1} className="auth-flow" onKeyDown={handleKey} onPaste={event => {
        if (enteringCode && !popup) {
          event.preventDefault();
          enter(event.clipboardData.getData('text'));
        }
      }}>
      <AnimatePresence initial={false} custom={direction}>
        <FlowScreen key={step} step={step} direction={direction} blocked={Boolean(popup)}>
          {step === 'welcome' && <>
            <div className="welcome-hero"><StatusBar /></div>
            <section className="welcome-sheet">
              <h1>Добро пожаловать</h1>
              <Feedback error={error} />
              <Button busy={Boolean(operation)} onClick={start}>Войти</Button>
            </section>
          </>}

          {step === 'sms' && <>
            <div className={`sms-hero${locked ? ' sms-hero--locked' : ''}`}><StatusBar />
              <AnimatePresence>{showAttempts && <AttemptsToast attempts={attempts} />}</AnimatePresence>
            </div>
            <section className={`sms-sheet${smsIssue ? ' sms-sheet--issue' : ''}`}
              aria-label="Подтверждение по СМС">
              <h1>Введите код подтверждения</h1>
              <p className="sms-phone">Отправили на номер: {maskedPhone}</p>
              <CodeInput value={code} onChange={changeCode} length={6} variant="sms" label="Код из СМС" feedbackId={smsFeedbackId} error={smsError}
                busy={Boolean(operation)} locked={locked} />
              <Feedback id={smsFeedbackId} error={smsError} status={status} />
              {locked
                ? <Button className="sms-resend" onClick={() => go('welcome')}>Повторить авторизацию</Button>
                : <Button className="sms-resend" onClick={resend} disabled={remaining > 0}
                    busy={Boolean(operation)} aria-label={operation === 'verify' ? 'Проверяем код' : undefined}>
                    {remaining ? `Запросить код через 00:${String(remaining).padStart(2, '0')}` : 'Запросить новый код'}
                  </Button>}
              {!smsIssue && <button className="text-button sms-help" type="button" onClick={() => {
                setSupportNote(false);
                setPopup('help');
              }}>Не приходит код</button>}
            </section>
            {pad('sms')}
          </>}

          {step === 'pin-setup' && <>
            <div className="pin-hero" role="img" aria-label="РСХБ" />
            <section className={`pin-sheet${draftPin ? ' pin-sheet--confirm' : ''}`} aria-labelledby={`${instanceId}-pin-title`}>
              <h1 id={`${instanceId}-pin-title`}>Доброе утро,<br />{firstName}</h1>
              <p>Введите код для входа</p>
              {draftPin && <>
                <div className="code-input code-input--pin pin-confirmed"><CodeDots value={draftPin} /></div>
                <p className={error ? 'pin-error' : undefined} id={pinFeedbackId} role={error ? 'alert' : undefined}>
                  {error || 'Повторите код'}
                </p>
              </>}
              <CodeInput value={code} onChange={changeCode} length={4} variant="pin"
                label={draftPin ? 'Повторите код' : 'Код для входа'} feedbackId={pinFeedbackId}
                error={error} busy={Boolean(operation)} native />
              <Feedback status={operation ? 'Сохраняем код…' : ''} />
              {pad('pin')}
            </section>
          </>}

          {step === 'entropy' && <EntropyOnboarding onBack={() => go('sms')}
            onContinue={onEntropyEntry ?? (() => go('entropy-input'))} />}
          {step === 'entropy-input' && <EntropyCapture onCancel={() => go('entropy')} onComplete={() => go('pin-setup')} />}
          {step === 'registered' && <section className="registered-screen" aria-label="Регистрация завершена">
            <img src={registrationImage} alt="РСХБ" />
            <div className="registered-greeting"><h1>Доброе утро,<br />{firstName}</h1></div>
          </section>}
        </FlowScreen>
      </AnimatePresence>

      {step !== 'registered' && <HomeIndicator />}
      {renderDialogs(<AnimatePresence>
        {popup === 'help' && <Dialog key="help" title="Не приходит код" image={helpImage} onClose={() => setPopup('')}>
          <p>Попробуйте запросить код ещё раз по истечении таймера или обратитесь в службу поддержки, если проблема повторяется</p>
          {supportPhone
            ? <a className="button" href={`tel:${supportPhone}`}>Позвонить в поддержку</a>
            : <Button onClick={() => setSupportNote(true)}>Позвонить в поддержку</Button>}
          {supportNote && <p role="status">Номер поддержки в демо не настроен.</p>}
          <Button className="button--secondary" onClick={() => setPopup('')}>Закрыть</Button>
        </Dialog>}
        {popup === 'exit' && <Dialog key="exit" title="Прервать регистрацию?" onClose={() => setPopup('')}>
          <Button onClick={exit}>Выйти</Button>
          <Button className="button--secondary" onClick={() => setPopup('')}>Отмена</Button>
        </Dialog>}
      </AnimatePresence>)}
    </main>
  </LazyMotion>;

  function renderDialogs(dialogs) {
    return dialogHost ? createPortal(dialogs, dialogHost) : dialogs;
  }
}
