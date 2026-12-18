import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { ApiError } from '../utils/ApiError.js';
import { toMinorUnits } from '../utils/currency.js';
import { seedDefaultCategoriesForUser } from '../services/categoryService.js';

export async function listCategories(req, res, next) {
  try {
    await seedDefaultCategoriesForUser(req.user._id);
    const filter = { userId: req.user._id };
    if (req.query.type && ['income', 'expense'].includes(req.query.type)) {
      filter.type = req.query.type;
    }

    const categories = await Category.find(filter).sort({ isDefault: -1, group: 1, name: 1 });
    res.json({
      success: true,
      categories,
    });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const { name, type, group = 'CUSTOM', icon = 'Tag', color = '#10B981', description = '', monthlyBudget = 0 } = req.body;
    const monthlyBudgetMinor = monthlyBudget ? toMinorUnits(monthlyBudget, req.user.currency) : 0;

    const category = await Category.create({
      userId: req.user._id,
      name,
      type,
      group,
      icon,
      color,
      description,
      monthlyBudgetMinor,
      isDefault: false,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully.',
      category,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const category = await Category.findOne({ _id: req.params.id, userId: req.user._id });
    if (!category) throw new ApiError(404, 'Category not found.');

    const { name, icon, color, description, group, monthlyBudget } = req.body;
    if (name !== undefined) category.name = name;
    if (icon !== undefined) category.icon = icon;
    if (color !== undefined) category.color = color;
    if (description !== undefined) category.description = description;
    if (group !== undefined) category.group = group;
    if (monthlyBudget !== undefined) {
      category.monthlyBudgetMinor = toMinorUnits(monthlyBudget, req.user.currency);
    }

    await category.save();

    // Sync categoryName on existing transactions if name changed
    if (name !== undefined) {
      await Transaction.updateMany(
        { userId: req.user._id, categoryId: category._id },
        { $set: { categoryName: category.name, categoryGroup: category.group } }
      );
      await Budget.updateMany(
        { userId: req.user._id, categoryId: category._id },
        { $set: { categoryName: category.name } }
      );
    }

    res.json({
      success: true,
      message: 'Category updated successfully.',
      category,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const category = await Category.findOne({ _id: req.params.id, userId: req.user._id });
    if (!category) throw new ApiError(404, 'Category not found.');

    const txCount = await Transaction.countDocuments({
      $or: [{ userId: req.user._id }, { addedByUserId: req.user._id }],
      categoryId: category._id,
    });

    const reassignTo = req.query.reassignTo || req.body?.reassignTo;
    if (txCount > 0) {
      if (!reassignTo) {
        throw new ApiError(
          409,
          `This category is used by ${txCount} transaction(s). Select a replacement category to reassign them before deleting.`
        );
      }

      if (String(reassignTo) === String(category._id)) {
        throw new ApiError(400, 'Cannot reassign transactions to the same category being deleted.');
      }

      const targetCategory = await Category.findOne({
        _id: reassignTo,
        userId: req.user._id,
        type: category.type,
      });

      if (!targetCategory) {
        throw new ApiError(404, 'Replacement category not found or type mismatch.');
      }

      await Transaction.updateMany(
        { categoryId: category._id },
        {
          $set: {
            categoryId: targetCategory._id,
            categoryName: targetCategory.name,
            categoryGroup: targetCategory.group,
          },
        }
      );
    }

    await category.deleteOne();

    res.json({
      success: true,
      message: txCount > 0
        ? `Category deleted and ${txCount} transaction(s) reassigned safely.`
        : 'Category deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

