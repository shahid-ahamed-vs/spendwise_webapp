import { Category } from '../models/Category.js';
import { DEFAULT_CATEGORIES } from '../utils/defaultCategories.js';

export async function seedDefaultCategoriesForUser(userId) {
  const existingCount = await Category.countDocuments({ userId });
  if (existingCount > 0) return;

  const docs = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    userId,
    isDefault: true,
  }));

  await Category.insertMany(docs, { ordered: false }).catch(() => {});
}

