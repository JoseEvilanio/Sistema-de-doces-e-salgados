// Core types for the recipe management system
import { z } from 'zod';

// Database enums
export type UnitType = 'g' | 'kg' | 'ml' | 'l' | 'unidade' | 'colher_sopa' | 'colher_cha' | 'xicara';
export type DifficultyLevel = 'facil' | 'medio' | 'dificil';
export type HistoryAction = 'created' | 'updated' | 'deleted' | 'duplicated';

// Core interfaces matching database schema
export interface RecipeCategory {
  id: string;
  name: string;
  description?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface Ingredient {
  id: string;
  user_id: string;
  name: string;
  unit: UnitType;
  cost_per_unit: number;
  supplier?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Recipe {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  category_id?: string;
  prep_time?: number;
  cook_time?: number;
  total_time?: number;
  servings: number;
  difficulty?: DifficultyLevel;
  instructions?: string;
  notes?: string;
  image_url?: string;
  total_cost: number;
  cost_per_serving: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Relations
  category?: RecipeCategory;
  ingredients?: RecipeIngredient[];
}

export interface RecipeIngredient {
  id: string;
  recipe_id: string;
  ingredient_id: string;
  quantity: number;
  unit: string;
  cost: number;
  notes?: string;
  created_at: string;
  // Relations
  ingredient?: Ingredient;
}

export interface RecipeHistory {
  id: string;
  recipe_id: string;
  user_id: string;
  action: HistoryAction;
  changes: Record<string, any>;
  created_at: string;
}

// Form data types
export interface RecipeFormIngredient {
  ingredient_id: string;
  quantity: number;
  unit: string;
  notes?: string;
}

export interface RecipeFormData {
  name: string;
  description?: string;
  category_id?: string;
  prep_time?: number;
  cook_time?: number;
  servings: number;
  difficulty?: DifficultyLevel;
  instructions?: string;
  notes?: string;
  ingredients: RecipeFormIngredient[];
}

export interface IngredientFormData {
  name: string;
  unit: UnitType;
  cost_per_unit: number;
  supplier?: string;
  notes?: string;
}

// Filter and search types
export interface RecipeFilters {
  category_id?: string;
  difficulty?: DifficultyLevel;
  min_cost?: number;
  max_cost?: number;
  search?: string;
  is_active?: boolean;
}

export interface IngredientFilters {
  search?: string;
  unit?: UnitType;
  min_cost?: number;
  max_cost?: number;
}

// API response types
export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface RecipeWithDetails extends Recipe {
  category: RecipeCategory | null;
  ingredients: (RecipeIngredient & { ingredient: Ingredient })[];
}

// Cost calculation types
export interface CostBreakdown {
  ingredient_id: string;
  ingredient_name: string;
  quantity: number;
  unit: string;
  cost_per_unit: number;
  total_cost: number;
  percentage: number;
}

export interface RecipeCostAnalysis {
  total_cost: number;
  cost_per_serving: number;
  breakdown: CostBreakdown[];
  suggested_price?: number;
  profit_margin?: number;
}

// Scaling types
export interface ScaledRecipe extends Recipe {
  original_servings: number;
  scale_factor: number;
  scaled_ingredients: (RecipeIngredient & { 
    original_quantity: number;
    scaled_quantity: number;
  })[];
}

// Validation schemas using Zod
export const unitSchema = z.enum(['g', 'kg', 'ml', 'l', 'unidade', 'colher_sopa', 'colher_cha', 'xicara']);
export const difficultySchema = z.enum(['facil', 'medio', 'dificil']).optional();

export const ingredientFormSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100, 'Nome muito longo'),
  unit: unitSchema,
  cost_per_unit: z.number().min(0, 'Custo deve ser positivo'),
  supplier: z.string().max(100, 'Nome do fornecedor muito longo').optional(),
  notes: z.string().max(500, 'Notas muito longas').optional(),
});

export const recipeFormIngredientSchema = z.object({
  ingredient_id: z.string().uuid('ID do ingrediente inválido'),
  quantity: z.number().min(0.001, 'Quantidade deve ser maior que zero'),
  unit: z.string().min(1, 'Unidade é obrigatória'),
  notes: z.string().max(200, 'Notas muito longas').optional(),
});

export const recipeFormSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100, 'Nome muito longo'),
  description: z.string().max(500, 'Descrição muito longa').optional().or(z.literal('')),
  category_id: z.string().optional().or(z.literal('')),
  prep_time: z.number().min(0, 'Tempo de preparo deve ser positivo').optional(),
  cook_time: z.number().min(0, 'Tempo de cozimento deve ser positivo').optional(),
  servings: z.number().min(1, 'Deve servir pelo menos 1 pessoa').max(1000, 'Muitas porções'),
  difficulty: difficultySchema,
  instructions: z.string().max(5000, 'Instruções muito longas').optional().or(z.literal('')),
  notes: z.string().max(1000, 'Notas muito longas').optional().or(z.literal('')),
  ingredients: z.array(recipeFormIngredientSchema).min(1, 'Pelo menos um ingrediente é necessário'),
});

// Type guards
export const isValidUnit = (unit: string): unit is UnitType => {
  return ['g', 'kg', 'ml', 'l', 'unidade', 'colher_sopa', 'colher_cha', 'xicara'].includes(unit);
};

export const isValidDifficulty = (difficulty: string): difficulty is DifficultyLevel => {
  return ['facil', 'medio', 'dificil'].includes(difficulty);
};

// Utility types for API operations
export type CreateRecipeData = Omit<Recipe, 'id' | 'user_id' | 'total_cost' | 'cost_per_serving' | 'created_at' | 'updated_at'>;
export type UpdateRecipeData = Partial<CreateRecipeData>;
export type CreateIngredientData = Omit<Ingredient, 'id' | 'user_id' | 'created_at' | 'updated_at'>;
export type UpdateIngredientData = Partial<CreateIngredientData>;

// Export validation schemas for use in components
export type RecipeFormValues = z.infer<typeof recipeFormSchema>;
export type IngredientFormValues = z.infer<typeof ingredientFormSchema>;
export type RecipeFormIngredientValues = z.infer<typeof recipeFormIngredientSchema>;