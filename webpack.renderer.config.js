
const rules = require('./webpack.rules');
const plugins = require('./webpack.plugins');

module.exports = {
  module: {
    rules,
  },
  plugins: plugins,
  resolve: {
    extensions: [".js", ".ts", ".jsx", ".tsx", ".css"],
  },
  output: {
    path: require("path").resolve(__dirname, ".webpack/renderer"),
    filename: "index.js",
  },
};


