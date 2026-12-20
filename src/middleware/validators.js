import { body, param, validationResult } from 'express-validator';

export const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

export const registerValidation = [
  body('username').trim().isLength({ min: 3, max: 50 }).withMessage('Username too short (3 to 50 characters)'),
  body('email').trim().toLowerCase().isEmail().withMessage('Invalid email'),
  body('password').isLength({ min: 6, max: 72 }).withMessage('Password too weak (6 to 72 characters)')
];

export const loginValidation = [
  body('email').trim().toLowerCase().isEmail().withMessage('Invalid email'),
  body('password').notEmpty().withMessage('Password is required')
];

export const productValidation = [
  body('name').trim().notEmpty().isLength({ max: 100 }).withMessage('Name is required (100 characters max)'),
  body('description').optional({ values: 'null' }).isString().withMessage('Description must be a string'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be greater than 0'),
  body('quantity').isInt({ min: 0 }).withMessage('Quantity must be an integer >= 0')
];

export const idValidation = [param('id').isInt({ min: 1 }).withMessage('Invalid id')];
