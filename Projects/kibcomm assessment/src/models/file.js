const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({
  fileId: { type: String, required: true, unique: true },
  originalName: String,
  filename: String,
  size: Number,
  mimeType: String,
  path: String,
  uploadedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("File", fileSchema);
