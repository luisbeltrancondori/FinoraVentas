const multer = require('multer');
const { ApiError } = require('../utils/http');

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const uploadProductImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 4, fields: 24, fieldSize: 32 * 1024 },
  fileFilter(_req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      callback(new ApiError(400, 'La imagen debe ser JPG, PNG o WebP.'));
      return;
    }
    callback(null, true);
  },
});

module.exports = { uploadProductImage };
