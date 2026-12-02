const delay = (duration = 650) => new Promise(resolve => setTimeout(resolve, duration));

export const demoAuth = {
  async verifySms(code) {
    await delay();
    if (code !== '123456') {
      throw Object.assign(new Error('Неверный код'), { code: 'INVALID_SMS_CODE' });
    }
  },
  async startSms() {
    await delay(450);
  },
  async resendSms() {
    await delay(450);
  },
  async setPin() {
    await delay(450);
  },
};
