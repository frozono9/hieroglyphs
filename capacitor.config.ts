import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.hieroglyphs.jeroglificos',
  appName: 'Jeroglíficos',
  webDir: 'dist-ios',
  ios: {
    contentInset: 'never',
    backgroundColor: '#ffffff',
    scrollEnabled: false,
    preferredContentMode: 'mobile',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
    LocalNotifications: {
      iconColor: '#ff732c',
    },
  },
}

export default config
