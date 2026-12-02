const express = require('express');
const path = require('path');
const fs = require('fs/promises');

const { randomUUID } = require('node:crypto');
const { isObjectIdOrHexString } = require('mongoose');
const Resume = require('../models/Resume');

const {
    authenticate,
    authorize,
} = require('../middleware/authMiddleware');

const upload = require('../middleware/uploadMiddleware');

const {
    parseResume,
} = require('../services/resumeParser');

const {
    extractSkills,
} = require('../services/skillExtractor');

const router = express.Router();
const uploadDirectory = path.join(__dirname, '..', 'uploads');

router.get('/:id/file', authenticate, authorize('candidate'), async (req, res, next) => {
    if (!isObjectIdOrHexString(req.params.id)) return res.sendStatus(404);
    const resume = await Resume.findOne({ _id: req.params.id, user: req.user.userId });
    if (!resume) return res.sendStatus(404);

    // Existing records retain their original on-disk name.
    res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.download(path.basename(resume.fileUrl), resume.fileName, { root: uploadDirectory }, next);
});


/*
|--------------------------------------------------------------------------
| Get my resumes
|--------------------------------------------------------------------------
|
| Candidate can see all resumes belonging to their account.
|
*/
router.get(
    '/my',
    authenticate,
    async (req, res) => {
        try {
            if (req.user.role !== 'candidate') {
                return res.status(403).json({
                    success: false,
                    message:
                        'Only candidates can view resumes',
                });
            }

            const resumes =
                await Resume.find({
                    user: req.user.userId,
                }).sort({
                    createdAt: -1,
                });

            return res.json({
                success: true,
                count: resumes.length,

                resumes: resumes.map(
                    (resume) => ({
                        id: resume._id,
                        fileName:
                            resume.fileName,
                        fileType:
                            resume.fileType,
                        fileUrl:
                            `/api/resumes/${resume._id}/file`,
                        skills:
                            resume.skills,
                        createdAt:
                            resume.createdAt,
                    })
                ),
            });
        } catch (error) {
            console.error(
                'Get resumes error:',
                error
            );

            return res.status(500).json({
                success: false,
                message:
                    'Unable to fetch resumes',
            });
        }
    }
);


/*
|--------------------------------------------------------------------------
| Upload resume
|--------------------------------------------------------------------------
|
| Candidate uploads a PDF or DOCX resume.
| The file is parsed and skills are extracted.
|
*/
router.post(
    '/upload',
    authenticate,
    authorize('candidate'),
    upload,
    async (req, res) => {
        let storedPath;
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message:
                        'Resume file is required',
                });
            }

            let parsedText;
            try {
                parsedText = await parseResume(req.file.buffer, req.file.mimetype);
            } catch {
                return res.status(422).json({ success: false, message: 'Unable to read this PDF or DOCX' });
            }

            const extension = req.file.mimetype === 'application/pdf' ? '.pdf' : '.docx';
            const filename = randomUUID() + extension;
            await fs.mkdir(uploadDirectory, { recursive: true });
            const destination = path.join(uploadDirectory, filename);
            const handle = await fs.open(destination, 'wx', 0o600);
            storedPath = destination;
            try {
                await handle.writeFile(req.file.buffer);
            } finally {
                await handle.close();
            }

            const skills =
                extractSkills(
                    parsedText
                );

            const resume =
                await Resume.create({
                    user:
                        req.user.userId,

                    fileName:
                        req.file.originalname,

                    fileUrl:
                        `/uploads/${filename}`,

                    fileType:
                        req.file.mimetype,

                    parsedText,

                    skills,
                });

            return res.status(201).json({
                success: true,
                message:
                    'Resume uploaded successfully',

                resume: {
                    id: resume._id,

                    fileName:
                        resume.fileName,

                    fileType:
                        resume.fileType,

                    fileUrl:
                        `/api/resumes/${resume._id}/file`,

                    skills:
                        resume.skills,

                    parsedText:
                        resume.parsedText,

                    createdAt:
                        resume.createdAt,
                },
            });
        } catch (error) {
            console.error(
                'Resume upload error:',
                error
            );

            /*
             * If parsing/database creation fails
             * after the file was uploaded, remove
             * the physical file so orphan files
             * do not accumulate.
             */
            if (storedPath) {
                try {
                    await fs.unlink(
                        storedPath
                    );
                } catch (cleanupError) {
                    console.error(
                        'Resume cleanup error:',
                        cleanupError
                    );
                }
            }

            return res.status(500).json({
                success: false,
                message:
                    'Unable to upload and parse resume',
            });
        }
    }
);


/*
|--------------------------------------------------------------------------
| Delete resume
|--------------------------------------------------------------------------
|
| DELETE /api/v1/resumes/:id
|
| Candidate can only delete their own resume.
| Both MongoDB record and physical uploaded file
| are removed.
|
*/
router.delete(
    '/:id',
    authenticate,
    async (req, res) => {
        try {
            if (
                req.user.role !==
                'candidate'
            ) {
                return res.status(403).json({
                    success: false,
                    message:
                        'Only candidates can delete resumes',
                });
            }

            const resume =
                await Resume.findOne({
                    _id: req.params.id,
                    user: req.user.userId,
                });

            if (!resume) {
                return res.status(404).json({
                    success: false,
                    message:
                        'Resume not found',
                });
            }

            /*
             * Remove the physical uploaded file.
             *
             * fileUrl is stored as:
             * /uploads/filename.pdf
             */
            if (resume.fileUrl) {
                const fileName =
                    path.basename(
                        resume.fileUrl
                    );

                const filePath =
                    path.join(
                        __dirname,
                        '..',
                        'uploads',
                        fileName
                    );

                try {
                    await fs.unlink(
                        filePath
                    );
                } catch (fileError) {
                    /*
                     * If the physical file is
                     * already missing, we can
                     * still remove the database
                     * record.
                     */
                    if (
                        fileError.code !==
                        'ENOENT'
                    ) {
                        console.error(
                            'Resume file deletion error:',
                            fileError
                        );
                    }
                }
            }

            await Resume.deleteOne({
                _id: resume._id,
            });

            return res.json({
                success: true,
                message:
                    'Resume deleted successfully',
            });
        } catch (error) {
            console.error(
                'Delete resume error:',
                error
            );

            return res.status(500).json({
                success: false,
                message:
                    'Unable to delete resume',
            });
        }
    }
);


module.exports = router;