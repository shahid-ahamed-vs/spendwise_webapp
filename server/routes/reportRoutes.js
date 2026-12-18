import { Router } from 'express';
import { downloadPdfReport, downloadExcelReport } from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();
router.use(protect);
router.get('/pdf', downloadPdfReport);
router.get('/excel', downloadExcelReport);

export default router;

