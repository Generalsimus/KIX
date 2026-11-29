const path = require("node:path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const CopyWebpackPlugin = require("copy-webpack-plugin");
const { kix } = require("kix/webpack");

module.exports = (env = {}, argv = {}) => {
  const dev = argv.mode === "development";
  return {
    entry: "./src/index.{{ext}}",
    output: {
      path: path.resolve(__dirname, env.outDir || "dist"),
      filename: dev ? "[name].js" : "[name].[contenthash].js",
      clean: true,
    },
    devtool: dev ? "eval-cheap-module-source-map" : false,
    resolve: { extensions: [".tsx", ".ts", ".jsx", ".js"] },
    module: {
      rules: [{ test: /\.css$/i, use: ["style-loader", "css-loader"] }],
    },
    plugins: [
      kix({ svg: true }),
      new HtmlWebpackPlugin({ template: "index.html", favicon: "public/favicon.ico" }),
      new CopyWebpackPlugin({ patterns: [{ from: "public", noErrorOnMissing: true, globOptions: { ignore: ["**/favicon.ico"] } }] }),
    ],
    devServer: { port: Number(env.port) || 2206, historyApiFallback: true, hot: false },
  };
};
