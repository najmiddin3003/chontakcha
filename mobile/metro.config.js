const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

// Sayt bilan umumiy fayllar (turlar, formatlash, ikonalar, matnlar) ../web/lib papkasidan olinadi.
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '../web/lib')]
config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')]

module.exports = config
