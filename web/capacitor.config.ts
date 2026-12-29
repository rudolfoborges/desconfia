import type { CapacitorConfig } from '@capacitor/cli'

/** The game in an app: the same page, with the files inside it. */
export default {
  appId: 'dev.code04.desconfia',
  appName: '(Des)Confia',
  webDir: 'dist-app',
  backgroundColor: '#1d1426',
  server: {
    // The address of the site, answered by the app itself. The API already accepts it, and the invitation comes out with the right link.
    hostname: 'desconfia.code04.dev',
    androidScheme: 'https',
  },
  plugins: {
    SystemBars: { hidden: true, initialViewportFitValueHint: 'cover' },
  },
} satisfies CapacitorConfig
