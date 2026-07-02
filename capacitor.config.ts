import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'cc.sdir.spotted.app',
  appName: 'Spotted Enroute',
  webDir: 'dist/icon-hunt/browser',
  ios: {
    scheme: 'SpottedEnroute'
  }
};

export default config;
