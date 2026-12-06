import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.thansoe.habittracker.mobile',
  appName: 'Habit Tracker',
  webDir: 'native/mobile/out',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_habit',
      presentationOptions: ['badge', 'sound', 'banner', 'list'],
    },
  },
};

export default config;
