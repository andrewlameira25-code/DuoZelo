import { Router } from 'express';
import { createCategorySchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  createCategory,
  deleteCategory,
  listCategories,
} from './categories.service.js';

export const categoriesRouter = Router({ mergeParams: true });

categoriesRouter.use(authGuard, tenantGuard);

categoriesRouter.get('/', async (req, res) => {
  const categories = await listCategories(req.coupleId!);
  res.json({ categorias: categories });
});

categoriesRouter.post('/', validate(createCategorySchema), async (req, res) => {
  const created = await createCategory(req.coupleId!, req.body);
  res.status(201).json(created);
});

categoriesRouter.delete('/:categoryId', async (req, res) => {
  const categoryId = typeof req.params.categoryId === 'string' ? req.params.categoryId : '';
  await deleteCategory(req.coupleId!, categoryId);
  res.status(204).send();
});
