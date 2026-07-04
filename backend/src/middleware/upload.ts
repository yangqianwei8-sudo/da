import multer from 'multer';

const maxFileSizeMb = Number(process.env.FILE_UPLOAD_MAX_SIZE_MB ?? '50');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxFileSizeMb * 1024 * 1024,
  },
});

export const uploadSingleFile = upload.single('file');

