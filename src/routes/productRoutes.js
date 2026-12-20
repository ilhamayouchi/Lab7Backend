import { Router } from 'express';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct
} from '../controllers/productController.js';
import { authorize } from '../middleware/auth.js';
import { productValidation, idValidation, handleValidation } from '../middleware/validators.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// authenticate est appliqué dans app.js pour toutes les routes /api/products.
const router = Router();

// Lecture : tout utilisateur authentifié (USER ou ADMIN)
router.get('/', asyncHandler(listProducts));
router.get('/:id', idValidation, handleValidation, asyncHandler(getProduct));

// Écriture : ADMIN uniquement. authorize passe avant la validation : un USER reçoit 403 quel que soit le body.
router.post('/', authorize('ADMIN'), productValidation, handleValidation, asyncHandler(createProduct));
router.put('/:id', authorize('ADMIN'), idValidation, productValidation, handleValidation, asyncHandler(updateProduct));
router.delete('/:id', authorize('ADMIN'), idValidation, handleValidation, asyncHandler(deleteProduct));

export default router;
