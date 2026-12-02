const multer = require('multer');
const path = require('node:path');

const allowedTypes = new Map([
    ['application/pdf', '.pdf'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.docx'],
]);

const receiveResume = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
    fileFilter(req, file, callback) {
        if (allowedTypes.get(file.mimetype) !== path.extname(file.originalname).toLowerCase()) {
            return callback(new Error('Select a PDF or DOCX file with the matching extension'));
        }
        callback(null, true);
    },
}).single('resume');

module.exports = (req, res, next) => {
    receiveResume(req, res, (error) => {
        if (!error) return next();
        const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return res.status(status).json({ success: false, message: error.message });
    });
};
