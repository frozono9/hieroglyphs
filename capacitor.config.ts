import type { CapacitorConfig } from '@capacitor/cli'

// Each store gets its own build: the Android one carries the emoji font.
const android = process.argv.includes('android')

const config: CapacitorConfig = {
  appId: 'com.jeroglificos834.app',
  appName: 'Jeroglíficos',
  webDir: android ? 'dist-android' : 'dist-ios',
  ios: {
    contentInset: 'never',
    backgroundColor: '#ffffff',
    scrollEnabled: false,
    preferredContentMode: 'mobile',
  },
  android: {
    backgroundColor: '#ffffff',
  },
  plugins: {
    // Dark icons on white bars, also when the phone uses the dark theme.
    SystemBars: {
      style: 'LIGHT',
      initialViewportFitValueHint: 'cover',
    },
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
    LocalNotifications: {
      iconColor: '#ff732c',
      smallIcon: 'ic_stat_sun',
    },
  },
}

export default config
