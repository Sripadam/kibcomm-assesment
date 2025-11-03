const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { saveFile, getFileMeta, listFiles } = require('../services/fileService');
const { uploadLimiter, downloadLimiter, genericLimiter } = require('../middleware/rateLimit');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const tempDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

const upload = multer({ dest: tempDir, limits: { fileSize: 10 * 1024 * 1024 * 1024 } }); // 10GB limit example

// upload file route
router.post('/upload', uploadLimiter, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file provided' });
    const meta = await saveFile(req.file);
    res.status(201).json({ file: meta });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

//  get files api
router.get('/files', genericLimiter, async (req, res) => {
  const { limit } = req.query;
  const metas = await listFiles(limit ? parseInt(limit, 10) : 100);
  res.json({ files: metas });
});

//  get download file api
router.get('/download/:id', downloadLimiter, async (req, res) => {
  try {
    const id = req.params.id;
    const meta = await getFileMeta(id);
    if (!meta) return res.status(404).json({ error: 'File not found' });

    const stat = fs.statSync(meta.path);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      // Range request (partial content)
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      if (start >= fileSize || end >= fileSize) {
        res.status(416).send('Requested range not satisfiable');
        return;
      }
      const chunkSize = (end - start) + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': meta.mimeType,
        'Content-Disposition': `attachment; filename="${meta.originalName}"`
      });
      const stream = fs.createReadStream(meta.path, { start, end });
      stream.pipe(res);
    } else {
      // Full file
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': meta.mimeType,
        'Content-Disposition': `attachment; filename="${meta.originalName}"`
      });
      const stream = fs.createReadStream(meta.path);
      stream.pipe(res);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Download failed' });
  }
});

module.exports = router;
