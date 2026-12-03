import mongoose from "mongoose";
import SafetyReport from "../models/SafetyReport.js";
import BlockedDevice from "../models/BlockedDevice.js";
import { blockDevice, unblockDevice } from "../sockets/safety.js";

// 🚩 The Reports tab (owner only): what players reported, and the phones that are blocked

const MAX_SHOWN = 200;

const safeReport = (r, blocked) => ({
    id: String(r._id),
    game: r.game,
    roomCode: r.roomCode,
    reason: r.reason,
    note: r.note,
    reportedName: r.reportedName,
    reporterName: r.reporterName,
    recentTexts: r.recentTexts || [],
    canBlock: !!r.reportedDevice,
    isBlocked: !!r.reportedDevice && blocked.has(r.reportedDevice),
    status: r.status,
    createdAt: r.createdAt,
});

// ---------- GET /api/admin/reports ----------
export const listReports = async (req, res) => {
    const [reports, devices] = await Promise.all([
        SafetyReport.find().sort({ status: -1, createdAt: -1 }).limit(MAX_SHOWN).lean(),   // open ones first, newest first
        BlockedDevice.find().sort({ createdAt: -1 }).lean(),
    ]);
    const blocked = new Set(devices.map((d) => d.device));
    res.json({
        reports: reports.map((r) => safeReport(r, blocked)),
        blocked: devices.map((d) => ({ id: String(d._id), name: d.name, createdAt: d.createdAt })),
    });
};

// ---------- PATCH /api/admin/reports/:id { status?: 'open'|'done', blocked?: true|false } ----------
export const updateReport = async (req, res) => {
    const { id } = req.params;
    const { status, blocked } = req.body || {};
    const report = mongoose.isValidObjectId(id) ? await SafetyReport.findById(id) : null;
    if (!report) return res.status(404).json({ message: "That report doesn't exist any more." });

    if (blocked !== undefined) {
        if (!report.reportedDevice) return res.status(400).json({ message: "That report doesn't say which phone it was, so it can't be blocked." });
        if (blocked) await blockDevice(report.reportedDevice, report.reportedName);
        else await unblockDevice(report.reportedDevice);
    }
    if (status === 'open' || status === 'done') {
        report.status = status;
        await report.save();
    }
    return listReports(req, res);
};

// ---------- DELETE /api/admin/blocked/:id (let a phone play again) ----------
export const unblock = async (req, res) => {
    const { id } = req.params;
    const device = mongoose.isValidObjectId(id) ? await BlockedDevice.findById(id).lean() : null;
    if (device) await unblockDevice(device.device);
    return listReports(req, res);
};
