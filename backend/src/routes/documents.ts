import { Router } from 'express';
import multer from 'multer';
import { prisma } from '../config/database';
import { AppError } from '../middleware/auth';
import { checkTierLimit } from '../middleware/tierLimits';
import { cloudinary } from '../config/cloudinary';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/jpeg', 'image/png', 'image/webp', 'text/plain'
    ];
    cb(null, allowed.includes(file.mimetype));
  }
});

const getFileType = (mimetype: string): string => {
  if (mimetype === 'application/pdf') return 'PDF';
  if (mimetype.includes('wordprocessing')) return 'DOCX';
  if (mimetype.includes('presentation')) return 'PPTX';
  if (mimetype.startsWith('image/')) return 'IMAGE';
  return 'TXT';
};

// GET all documents
router.get('/', async (req: any, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const where: any = { userId: req.user!.id };
    if (search) where.title = { contains: search as string, mode: 'insensitive' };

    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where, orderBy: { createdAt: 'desc' },
        skip, take: Number(limit),
        select: {
          id: true, title: true, description: true, fileType: true,
          fileSize: true, pageCount: true, status: true, subject: true,
          tags: true, embeddingsCount: true, createdAt: true, processedText: true,
          _count: { select: { summaries: true, flashcardSets: true, quizzes: true } }
        }
      }),
      prisma.document.count({ where }),
    ]);

    res.json({ documents, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) { next(err); }
});

// POST upload document
router.post('/upload',
  checkTierLimit('upload'),
  upload.single('file'),
  async (req: any, res, next) => {
    try {
      if (!req.file) throw new AppError('No file uploaded', 400);

      const { title, description, subject } = req.body;
      const fileType = getFileType(req.file.mimetype);

      // Upload to Cloudinary
      const uploadResult = await new Promise<any>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: `study-companion/${req.user!.id}`, resource_type: 'raw' },
          (error, result) => { if (error) reject(error); else resolve(result); }
        );
        stream.end(req.file!.buffer);
      });

      // Extract text based on file type
      let rawText = '';
      if (fileType === 'TXT') {
        rawText = req.file.buffer.toString('utf-8');
      } else if (fileType === 'PDF') {
        try {
          const pdfParse = require('pdf-parse');
          const data = await pdfParse(req.file.buffer);
          rawText = data.text;
        } catch (e) { rawText = ''; }
      } else if (fileType === 'DOCX') {
        try {
          const mammoth = require('mammoth');
          const result = await mammoth.extractRawText({ buffer: req.file.buffer });
          rawText = result.value;
        } catch (e) { rawText = ''; }
      }

      const document = await prisma.document.create({
        data: {
          userId: req.user!.id,
          title: title || req.file.originalname.replace(/\.[^/.]+$/, ''),
          description,
          fileType: fileType as any,
          fileUrl: uploadResult.secure_url,
          fileKey: uploadResult.public_id,
          fileSize: req.file.size,
          rawText,
          processedText: rawText,
          status: rawText ? 'COMPLETED' : 'PENDING',
          subject,
          tags: [],
        }
      });

      await prisma.user.update({
        where: { id: req.user!.id },
        data: { uploadCount: { increment: 1 } }
      });

      res.status(201).json(document);
    } catch (err) { next(err); }
  }
);

// GET single document
router.get('/:id', async (req: any, res, next) => {
  try {
    const document = await prisma.document.findUnique({
      where: { id: req.params.id, userId: req.user!.id },
      include: {
        summaries: { orderBy: { createdAt: 'desc' }, take: 1 },
        flashcardSets: { include: { _count: { select: { cards: true } } } },
        quizzes: { include: { _count: { select: { attempts: true } } } },
      }
    });
    if (!document) throw new AppError('Document not found', 404);
    res.json(document);
  } catch (err) { next(err); }
});

// DELETE document
router.delete('/:id', async (req: any, res, next) => {
  try {
    const doc = await prisma.document.findUnique({
      where: { id: req.params.id, userId: req.user!.id }
    });
    if (!doc) throw new AppError('Document not found', 404);
    await cloudinary.uploader.destroy(doc.fileKey, { resource_type: 'raw' });
    await prisma.document.delete({ where: { id: doc.id } });
    res.json({ message: 'Document deleted' });
  } catch (err) { next(err); }
});

export default router;