import mongoose from "mongoose";

// 🚫 A phone the owner has blocked from every game (collection `blockeddevices`), from the admin site's Reports tab
const BlockedDeviceSchema = new mongoose.Schema({
    device: { type: String, required: true, unique: true, maxlength: 80 },
    name: { type: String, default: '', maxlength: 40 },   // the name it was using when it was reported
}, {
    collection: 'blockeddevices',
    timestamps: true,
});

export default mongoose.model('BlockedDevice', BlockedDeviceSchema);
