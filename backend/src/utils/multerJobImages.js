const path = require("path");
const fs = require("fs");
const multer = require("multer");

const uploadDir = process.env.UPLOAD_DIR || "uploads";

function ensureUploadDir() {
  const dir = path.join(process.cwd(), uploadDir);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, ensureUploadDir());
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname) || ".jpg";
    const base = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    cb(null, `${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const ok = /^image\/(jpeg|png|gif|webp)$/i.test(file.mimetype);
    if (!ok) {
      return cb(new Error("仅支持 jpeg/png/gif/webp 图片"));
    }
    cb(null, true);
  },
});

module.exports = { upload, uploadDir };
