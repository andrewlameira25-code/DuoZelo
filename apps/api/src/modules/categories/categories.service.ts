import mongoose from 'mongoose';
import type { CreateCategoryInput } from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { CategoryModel } from './category.model.js';
import { TransactionModel } from '../transactions/transaction.model.js';

const DEFAULT_CATEGORIES: Array<{ nome: string; icone: string; tipo: 'receita' | 'despesa' | 'ambos'; sistema: boolean }> = [
  { nome: 'Moradia', icone: 'home', tipo: 'despesa', sistema: false },
  { nome: 'Mercado', icone: 'shopping-cart', tipo: 'despesa', sistema: false },
  { nome: 'Alimentação', icone: 'utensils', tipo: 'despesa', sistema: false },
  { nome: 'Transporte', icone: 'car', tipo: 'despesa', sistema: false },
  { nome: 'Saúde', icone: 'heart-pulse', tipo: 'despesa', sistema: false },
  { nome: 'Lazer', icone: 'sparkles', tipo: 'despesa', sistema: false },
  { nome: 'Assinaturas', icone: 'repeat', tipo: 'despesa', sistema: false },
  { nome: 'Educação', icone: 'book-open', tipo: 'despesa', sistema: false },
  { nome: 'Salário', icone: 'wallet', tipo: 'receita', sistema: false },
  { nome: 'Renda Extra', icone: 'trending-up', tipo: 'receita', sistema: false },
  { nome: 'Outros', icone: 'tag', tipo: 'ambos', sistema: true },
];

export async function ensureDefaultCategories(coupleId: string): Promise<void> {
  const existingCount = await CategoryModel.countDocuments({ coupleId });
  if (existingCount > 0) return;

  await CategoryModel.insertMany(
    DEFAULT_CATEGORIES.map((c) => ({ ...c, coupleId })),
    { ordered: false },
  ).catch(() => {
    // Ignora corrida paralela em seed idempotente
  });
}

export async function listCategories(coupleId: string) {
  await ensureDefaultCategories(coupleId);

  const categories = await CategoryModel.find({ coupleId })
    .sort({ sistema: 1, nome: 1 })
    .lean<Array<{ _id: mongoose.Types.ObjectId; nome: string; icone: string; tipo: string; sistema: boolean }>>();

  return categories.map((c) => ({
    id: c._id.toString(),
    nome: c.nome,
    icone: c.icone,
    tipo: c.tipo,
    sistema: c.sistema,
  }));
}

export async function createCategory(coupleId: string, input: CreateCategoryInput) {
  await ensureDefaultCategories(coupleId);

  const created = await CategoryModel.create({
    coupleId,
    nome: input.nome,
    icone: input.icone ?? 'tag',
    tipo: input.tipo,
    sistema: false,
  });

  return {
    id: created._id.toString(),
    nome: created.nome,
    icone: created.icone,
    tipo: created.tipo,
    sistema: created.sistema,
  };
}

export async function deleteCategory(coupleId: string, categoryId: string) {
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new AppError('ID de categoria inválido', 400, 'INVALID_CATEGORY_ID');
  }

  const category = await CategoryModel.findOne({ _id: categoryId, coupleId });
  if (!category) {
    throw new AppError('Categoria não encontrada', 404, 'CATEGORY_NOT_FOUND');
  }

  if (category.sistema) {
    throw new AppError('A categoria padrão "Outros" não pode ser excluída', 400, 'SYSTEM_CATEGORY');
  }

  const fallback = await CategoryModel.findOne({ coupleId, nome: 'Outros' });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // RN09: categoria excluída reatribui lançamentos para "Outros", nunca apaga histórico
      if (fallback) {
        await TransactionModel.updateMany(
          { coupleId, categoriaId: category._id },
          { $set: { categoriaId: fallback._id } },
          { session },
        );
      }
      await CategoryModel.deleteOne({ _id: category._id }, { session });
    });
  } finally {
    await session.endSession();
  }
}
