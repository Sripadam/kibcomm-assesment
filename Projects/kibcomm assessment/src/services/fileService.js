const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const redis = require('./redisClient');

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

async function saveFile(file) {
  const id = uuidv4();
  const ext = path.extname(file.originalname);
  const filename = `${id}${ext}`;
  const dest = path.join(UPLOAD_DIR, filename);
  fs.renameSync(file.path, dest);

  const meta = {
    id,
    originalName: file.originalname,
    filename,
    size: file.size,
    mimeType: file.mimetype,
    path: dest,
    uploadedAt: new Date().toISOString()
  };

  // save redis 
  await redis.hset('files', id, JSON.stringify(meta));
  // keep list
  await redis.lpush('files_list', id);

  return meta;
}

async function getFileMeta(id) {
  const raw = await redis.hget('files', id);
  if (raw) return JSON.parse(raw);
  // fallback: search upload dir (omitted for brevity)
  return null;
}

async function listFiles(limit = 100) {
  const ids = await redis.lrange('files_list', 0, limit - 1);
  const metas = [];
  for (const id of ids) {
    const raw = await redis.hget('files', id);
    if (raw) metas.push(JSON.parse(raw));
  }
  return metas;
}

module.exports = { saveFile, getFileMeta, listFiles };
