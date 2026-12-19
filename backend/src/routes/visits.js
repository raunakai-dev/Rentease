import express from 'express';
import { createVisit, getMyVisits, updateVisitStatus } from '../controllers/visitController.js';

const router = express.Router();

router.get('/', getMyVisits);
router.post('/', createVisit);
router.patch('/:id/status', updateVisitStatus);

export default router;
