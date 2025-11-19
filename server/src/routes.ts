import express, { Request, Response } from 'express';
import multer from 'multer';
import { FootnoteService } from './footnoteService';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const footnoteService = new FootnoteService();

router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    try {
        const footnotes = await footnoteService.extractFootnotes(req.file.buffer);
        res.json({ footnotes });
    } catch (error) {
        res.status(500).json({ error: 'Failed to process file' });
    }
});

export default router;
