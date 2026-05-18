import { Router } from 'express';
import {
  getLeads,
  exportLeadsCsv,
  createLead,
  getLeadById,
  updateLead,
  deleteLead,
} from '../controllers/leadController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { UserRole } from '../types/user.types.js';
import { validateBody } from '../middleware/validateBody.js';
import {
  createLeadSchema,
  updateLeadSchema,
} from '../validators/lead.validators.js';

const router = Router();

router.use(protect);

router.get('/export/csv', requireRole(UserRole.ADMIN), exportLeadsCsv);
router.get('/', getLeads);
router.post('/', validateBody(createLeadSchema), createLead);
router.get('/:id', getLeadById);
router.put('/:id', validateBody(updateLeadSchema), updateLead);
router.delete('/:id', requireRole(UserRole.ADMIN), deleteLead);

export default router;
