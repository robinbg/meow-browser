module.exports = {
  packagerConfig: {
    asar: {
      unpack: '*.node'  // Unpack native modules from asar
    },
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32'],
    },
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'meow_browser',
        setupIcon: './public/icon.ico',
        loadingGif: './public/loading.gif'
      },
    }
  ],
  plugins: [],
};
