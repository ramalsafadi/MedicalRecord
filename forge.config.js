const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');

module.exports = {
  packagerConfig: {
    asar: true,
    name: 'TheRAMGhassan',
    productName: 'The RAM GHASSAN',
    executableName: 'TheRAMGhassan',
    appBundleId: 'com.ramalsafadi.theramghassan',
    appVersion: '1.0.0',
    buildVersion: '1.0.0',
    icon: './src/assets/icon', // Will look for icon.ico on Windows
    win32metadata: {
      CompanyName: 'Ram Alsafadi',
      FileDescription: 'The RAM GHASSAN - Patient Records Manager',
      ProductName: 'The RAM GHASSAN',
      InternalName: 'TheRAMGhassan',
      OriginalFilename: 'TheRAMGhassan.exe',
    },
  },
  rebuildConfig: {},
  plugins: [
    {
      name: '@electron-forge/plugin-webpack',
      config: {
        mainConfig: './webpack.main.config.js',
        renderer: {
          config: './webpack.renderer.config.js',
          entryPoints: [
            {
              html: './src/index.html',
              js: './src/app.jsx',
              name: 'main_window',
              preload: {
                js: './src/preload.js',
              },
            },
          ],
        },
      },
    },
  ],
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'TheRAMGhassan',
        setupExe: 'TheRAMGhassan-Setup.exe',
        setupIcon: './src/assets/icon.ico',
        loadingGif: './src/assets/loading.gif',
        authors: 'Ram Alsafadi',
        description: 'The RAM GHASSAN - Patient Records Manager',
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32'],
      config: {
        name: 'TheRAMGhassan-Portable',
      },
    },
  ],
};
