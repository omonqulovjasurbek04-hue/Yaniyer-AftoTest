import defaults from '../../../Data/web/settings.json';
export const APP = {
  version: '1.1.0',
  api: (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, ''),
  checkEveryHours: 6,
  wipeOnLock: false,
  get contentBase() { return this.api + '/content/'; },
  ...defaults,
  devSkipLicense: false,
};

export default APP;
