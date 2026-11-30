import path from 'path'
import { fileURLToPath } from 'url'
import webpack from 'webpack'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const config = {
    entry: {
        employees: './src/employees.jsx',
    },
    output: {
        filename: '[name].bundle.js',
        path: path.resolve(__dirname, 'public'),
    },
    // Allows you to leave off .js and .jsx extensions when importing files
    resolve: {
        extensions: ['.js', '.jsx'],
    },
    module: {
        rules: [
            {
                test: /\.jsx?$/,
                exclude: /node_modules/,
                loader: 'babel-loader',                
            },
            {
                // Handles image files
                test: /\.(png|svg|jpg|jpeg|gif)$/i,
                type: 'asset/resource',
            },
            {
                // Stylesheets go into the code (style-loader). Their source maps would too, so production leaves them out (below)
                test: /\.css$/i,
                use: ['style-loader', { loader: 'css-loader', options: { sourceMap: true } }],
            },
            {
                // Handles video and audio files (including your new logo!)
                test: /\.(mp4|webm|ogg|mp3|wav|flac|aac)(\?.*)?$/,
                type: 'asset/resource',
                generator: {
                    filename: 'assets/media/[name].[hash:8][ext]'
                }
            },
        ],
    },
    optimization: {
        splitChunks: {
            name: 'vendor',
            chunks: 'all',
        },
    },
    devtool: 'source-map',
    // The game code is big on purpose (every game in one file); webpack's size warnings would only be noise
    performance: { hints: false },
}

// Webpack passes the environment variables and CLI arguments (argv) here.
// 🚀 Builds are production builds (minified, about a third of the download) unless `--mode development` is passed,
// as `npm run watch` does. The live site and the iPhone app load whatever is built here, so a plain `npx webpack`
// or `npm run compile` must give the fast version. A production build also changes vendor.bundle.js: upload it
// together with employees.bundle.js, never one without the other.
export default function(env, argv) {
    const production = argv.mode !== 'development'
    config.mode = production ? 'production' : 'development'
    // Stylesheet source maps baked into the code: about 400 KB the phone would download for nothing
    config.module.rules.find((rule) => String(rule.test) === String(/\.css$/i)).use[1].options.sourceMap = !production
    return config
}