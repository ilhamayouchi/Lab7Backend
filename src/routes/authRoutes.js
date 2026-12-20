import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { registerValidation, loginValidation, handleValidation } from '../middleware/validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.post('/register', registerValidation, handleValidation, asyncHandler(register));
router.post('/login', loginValidation, handleValidation, asyncHandler(login));
router.get('/me', authenticate, asyncHandler(getMe));

export default router;
