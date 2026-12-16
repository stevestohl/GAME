import mongoose from './mongoose.js'

const connectDB = (url) => {
    return mongoose.connect(url)
}

export default connectDB