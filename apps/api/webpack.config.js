const nodeExternals = require('webpack-node-externals')
const path = require('node:path')

module.exports = config => ({
  ...config,
  externals: [
    nodeExternals({
      modulesDir: path.resolve(__dirname, '../../node_modules'),
      allowlist: [/^@workspace\//],
    }),
  ],
})
