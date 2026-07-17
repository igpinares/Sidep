import { Router } from 'express';
import { getAuditoria, exportarAuditoria, getAccesosSensibles } from '../controllers/auditoria.controller';
import { protect } from '../../../middlewares/auth.middleware';
import { requireRoles } from '../../../middlewares/role.middleware';

const router = Router();

router.get('/', protect, requireRoles('ADMIN'), getAuditoria);
router.get('/accesos-sensibles', protect, requireRoles('ADMIN'), getAccesosSensibles);
router.get('/exportar', protect, requireRoles('ADMIN'), exportarAuditoria);

export default router;
