// Service layer for recipe management with comprehensive error handling
import { supabase } from '@/integrations/supabase/client';
import { 
  Recipe, 
  RecipeFormData, 
  RecipeFilters, 
  PaginatedResponse,
  RecipeWithDetails,
  RecipeIngredient,
  CreateRecipeData,
  UpdateRecipeData,
  RecipeHistory
} from '@/types/recipe';
import { generateDuplicateName } from '@/utils/recipeUtils';

// Enhanced error handling for service operations
class RecipeServiceError extends Error {
  constructor(
    message: string,
    public code?: string,
    public status?: number,
    public originalError?: any
  ) {
    super(message);
    this.name = 'RecipeServiceError';
  }
}

const handleServiceError = (error: any, operation: string, context?: string): never => {
  console.error(`RecipeService.${operation} error:`, error);
  
  // Supabase specific errors
  if (error?.code) {
    switch (error.code) {
      case 'PGRST116':
        throw new RecipeServiceError(
          `${context || 'Item'} não encontrado`,
          'NOT_FOUND',
          404,
          error
        );
      case 'PGRST301':
        throw new RecipeServiceError(
          'Acesso não autorizado',
          'UNAUTHORIZED',
          401,
          error
        );
      case '23505':
        throw new RecipeServiceError(
          'Já existe um item com estes dados',
          'CONFLICT',
          409,
          error
        );
      case '23503':
        throw new RecipeServiceError(
          'Dados inválidos ou referência não encontrada',
          'VALIDATION_ERROR',
          400,
          error
        );
      case '42501':
        throw new RecipeServiceError(
          'Permissões insuficientes',
          'FORBIDDEN',
          403,
          error
        );
    }
  }

  // Network errors
  if (error?.message?.includes('fetch') || error?.message?.includes('network')) {
    throw new RecipeServiceError(
      'Erro de conexão. Verifique sua internet.',
      'NETWORK_ERROR',
      0,
      error
    );
  }

  // Generic error
  throw new RecipeServiceError(
    error?.message || `Erro na operação: ${operation}`,
    'UNKNOWN_ERROR',
    500,
    error
  );
};

export class RecipeService {
  /**
   * Calculate and update recipe costs based on ingredients
   */
  private static async calculateAndUpdateRecipeCosts(recipeId: string): Promise<void> {
    try {
      // Get recipe with ingredients
      const recipe = await this.getRecipeById(recipeId);
      if (!recipe || !recipe.ingredients) {
        return;
      }

      // Calculate total cost from ingredients
      let totalCost = 0;
      for (const recipeIngredient of recipe.ingredients) {
        if (recipeIngredient.ingredient) {
          const ingredientCost = recipeIngredient.quantity * recipeIngredient.ingredient.cost_per_unit;
          totalCost += ingredientCost;
        }
      }

      // Calculate cost per serving
      const costPerServing = recipe.servings > 0 ? totalCost / recipe.servings : 0;

      // Update recipe with calculated costs
      const { error } = await supabase
        .from('recipes')
        .update({
          total_cost: totalCost,
          cost_per_serving: costPerServing
        })
        .eq('id', recipeId);

      if (error) {
        console.error('Error updating recipe costs:', error);
      }
    } catch (error) {
      console.error('Error calculating recipe costs:', error);
    }
  }

  /**
   * Get all recipes for the current user with optional filters
   */
  static async getRecipes(
    userId: string,
    filters?: RecipeFilters,
    page: number = 1,
    perPage: number = 12
  ): Promise<PaginatedResponse<Recipe>> {
    try {
      // Validate input parameters
      if (!userId) {
        throw new RecipeServiceError('ID do usuário é obrigatório', 'VALIDATION_ERROR', 400);
      }

      if (page < 1) {
        throw new RecipeServiceError('Número da página deve ser maior que 0', 'VALIDATION_ERROR', 400);
      }

      if (perPage < 1 || perPage > 100) {
        throw new RecipeServiceError('Itens por página deve estar entre 1 e 100', 'VALIDATION_ERROR', 400);
      }

      let query = supabase
        .from('recipes')
        .select(`
          *,
          category:recipe_categories(*),
          ingredients:recipe_ingredients(
            *,
            ingredient:ingredients(*)
          )
        `, { count: 'exact' })
        .eq('user_id', userId)
        .eq('is_active', filters?.is_active ?? true)
        .order('created_at', { ascending: false });

      // Apply filters with validation
      if (filters?.search) {
        const searchTerm = filters.search.trim();
        if (searchTerm.length > 0) {
          query = query.or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,instructions.ilike.%${searchTerm}%`);
        }
      }

      if (filters?.category_id) {
        query = query.eq('category_id', filters.category_id);
      }

      if (filters?.difficulty) {
        query = query.eq('difficulty', filters.difficulty);
      }

      if (filters?.min_cost !== undefined) {
        query = query.gte('total_cost', filters.min_cost);
      }

      if (filters?.max_cost !== undefined) {
        query = query.lte('total_cost', filters.max_cost);
      }

      // Apply pagination
      const from = (page - 1) * perPage;
      const to = from + perPage - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        handleServiceError(error, 'getRecipes', 'Buscar receitas');
      }

      const totalPages = count ? Math.ceil(count / perPage) : 0;

      return {
        data: data || [],
        count: count || 0,
        page,
        per_page: perPage,
        total_pages: totalPages
      };
    } catch (error) {
      if (error instanceof RecipeServiceError) {
        throw error;
      }
      handleServiceError(error, 'getRecipes', 'Buscar receitas');
    }
  }

  /**
   * Get a single recipe by ID with full details
   */
  static async getRecipeById(id: string): Promise<RecipeWithDetails | null> {
    try {
      // Validate input
      if (!id) {
        throw new RecipeServiceError('ID da receita é obrigatório', 'VALIDATION_ERROR', 400);
      }

      const { data, error } = await supabase
        .from('recipes')
        .select(`
          *,
          category:recipe_categories(*),
          ingredients:recipe_ingredients(
            *,
            ingredient:ingredients(*)
          )
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        handleServiceError(error, 'getRecipeById', `Buscar receita ${id}`);
      }

      return data as RecipeWithDetails;
    } catch (error) {
      console.error('Error in getRecipeById:', error);
      throw error;
    }
  }

  /**
   * Create a new recipe
   */
  static async createRecipe(
    userId: string,
    recipeData: RecipeFormData
  ): Promise<RecipeWithDetails> {
    try {
      // Start a transaction
      const { data: recipe, error: recipeError } = await supabase
        .from('recipes')
        .insert({
          user_id: userId,
          name: recipeData.name.trim(),
          description: recipeData.description?.trim(),
          category_id: recipeData.category_id,
          prep_time: recipeData.prep_time,
          cook_time: recipeData.cook_time,
          total_time: (recipeData.prep_time || 0) + (recipeData.cook_time || 0),
          servings: recipeData.servings,
          difficulty: recipeData.difficulty,
          instructions: recipeData.instructions?.trim(),
          notes: recipeData.notes?.trim(),
          is_active: true
        })
        .select()
        .single();

      if (recipeError) {
        console.error('Error creating recipe:', recipeError);
        throw new Error(`Erro ao criar receita: ${recipeError.message}`);
      }

      // Add ingredients
      if (recipeData.ingredients.length > 0) {
        const ingredientsToInsert = recipeData.ingredients.map(ingredient => ({
          recipe_id: recipe.id,
          ingredient_id: ingredient.ingredient_id,
          quantity: ingredient.quantity,
          unit: ingredient.unit,
          notes: ingredient.notes?.trim()
        }));

        const { error: ingredientsError } = await supabase
          .from('recipe_ingredients')
          .insert(ingredientsToInsert);

        if (ingredientsError) {
          // Rollback recipe creation
          await supabase.from('recipes').delete().eq('id', recipe.id);
          console.error('Error adding recipe ingredients:', ingredientsError);
          throw new Error(`Erro ao adicionar ingredientes: ${ingredientsError.message}`);
        }
      }

      // Calculate and update recipe costs
      await this.calculateAndUpdateRecipeCosts(recipe.id);

      // Fetch the complete recipe with details
      const completeRecipe = await this.getRecipeById(recipe.id);
      if (!completeRecipe) {
        throw new Error('Erro ao buscar receita criada');
      }

      return completeRecipe;
    } catch (error) {
      console.error('Error in createRecipe:', error);
      throw error;
    }
  }

  /**
   * Update an existing recipe
   */
  static async updateRecipe(
    id: string,
    recipeData: Partial<RecipeFormData>
  ): Promise<RecipeWithDetails> {
    try {
      // Update recipe basic info
      const updateData: UpdateRecipeData = {
        ...recipeData
      };

      if (updateData.name) {
        updateData.name = updateData.name.trim();
      }

      if (updateData.description) {
        updateData.description = updateData.description.trim();
      }

      if (updateData.instructions) {
        updateData.instructions = updateData.instructions.trim();
      }

      if (updateData.notes) {
        updateData.notes = updateData.notes.trim();
      }

      // Calculate total time if prep or cook time changed
      if (updateData.prep_time !== undefined || updateData.cook_time !== undefined) {
        const currentRecipe = await this.getRecipeById(id);
        if (currentRecipe) {
          const prepTime = updateData.prep_time ?? currentRecipe.prep_time ?? 0;
          const cookTime = updateData.cook_time ?? currentRecipe.cook_time ?? 0;
          updateData.total_time = prepTime + cookTime;
        }
      }

      const { error: recipeError } = await supabase
        .from('recipes')
        .update(updateData)
        .eq('id', id);

      if (recipeError) {
        console.error('Error updating recipe:', recipeError);
        throw new Error(`Erro ao atualizar receita: ${recipeError.message}`);
      }

      // Update ingredients if provided
      if (recipeData.ingredients) {
        // Delete existing ingredients
        const { error: deleteError } = await supabase
          .from('recipe_ingredients')
          .delete()
          .eq('recipe_id', id);

        if (deleteError) {
          console.error('Error deleting recipe ingredients:', deleteError);
          throw new Error(`Erro ao atualizar ingredientes: ${deleteError.message}`);
        }

        // Insert new ingredients
        if (recipeData.ingredients.length > 0) {
          const ingredientsToInsert = recipeData.ingredients.map(ingredient => ({
            recipe_id: id,
            ingredient_id: ingredient.ingredient_id,
            quantity: ingredient.quantity,
            unit: ingredient.unit,
            notes: ingredient.notes?.trim()
          }));

          const { error: ingredientsError } = await supabase
            .from('recipe_ingredients')
            .insert(ingredientsToInsert);

          if (ingredientsError) {
            console.error('Error adding recipe ingredients:', ingredientsError);
            throw new Error(`Erro ao adicionar ingredientes: ${ingredientsError.message}`);
          }
        }
      }

      // Calculate and update recipe costs if ingredients were modified
      if (recipeData.ingredients !== undefined) {
        await this.calculateAndUpdateRecipeCosts(id);
      }

      // Fetch the updated recipe with details
      const updatedRecipe = await this.getRecipeById(id);
      if (!updatedRecipe) {
        throw new Error('Erro ao buscar receita atualizada');
      }

      return updatedRecipe;
    } catch (error) {
      console.error('Error in updateRecipe:', error);
      throw error;
    }
  }

  /**
   * Delete a recipe (soft delete)
   */
  static async deleteRecipe(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('recipes')
        .update({ is_active: false })
        .eq('id', id);

      if (error) {
        console.error('Error deleting recipe:', error);
        throw new Error(`Erro ao deletar receita: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in deleteRecipe:', error);
      throw error;
    }
  }

  /**
   * Permanently delete a recipe
   */
  static async permanentlyDeleteRecipe(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('recipes')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error permanently deleting recipe:', error);
        throw new Error(`Erro ao deletar receita permanentemente: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in permanentlyDeleteRecipe:', error);
      throw error;
    }
  }

  /**
   * Restore a soft-deleted recipe
   */
  static async restoreRecipe(id: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('recipes')
        .update({ is_active: true })
        .eq('id', id);

      if (error) {
        console.error('Error restoring recipe:', error);
        throw new Error(`Erro ao restaurar receita: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in restoreRecipe:', error);
      throw error;
    }
  }

  /**
   * Duplicate a recipe
   */
  static async duplicateRecipe(id: string): Promise<RecipeWithDetails> {
    try {
      // Get the original recipe
      const originalRecipe = await this.getRecipeById(id);
      if (!originalRecipe) {
        throw new Error('Receita não encontrada');
      }

      // Get existing recipe names to generate unique name
      const { data: existingRecipes, error: namesError } = await supabase
        .from('recipes')
        .select('name')
        .eq('user_id', originalRecipe.user_id)
        .eq('is_active', true);

      if (namesError) {
        console.error('Error fetching recipe names:', namesError);
        throw new Error(`Erro ao verificar nomes existentes: ${namesError.message}`);
      }

      const existingNames = existingRecipes?.map(r => r.name) || [];
      const newName = generateDuplicateName(originalRecipe.name, existingNames);

      // Create the duplicate
      const duplicateData: RecipeFormData = {
        name: newName,
        description: originalRecipe.description,
        category_id: originalRecipe.category_id,
        prep_time: originalRecipe.prep_time,
        cook_time: originalRecipe.cook_time,
        servings: originalRecipe.servings,
        difficulty: originalRecipe.difficulty,
        instructions: originalRecipe.instructions,
        notes: originalRecipe.notes,
        ingredients: originalRecipe.ingredients?.map(ri => ({
          ingredient_id: ri.ingredient_id,
          quantity: ri.quantity,
          unit: ri.unit,
          notes: ri.notes
        })) || []
      };

      const duplicatedRecipe = await this.createRecipe(originalRecipe.user_id, duplicateData);

      // Log the duplication in history
      await supabase
        .from('recipe_history')
        .insert({
          recipe_id: duplicatedRecipe.id,
          user_id: originalRecipe.user_id,
          action: 'duplicated',
          changes: {
            original_recipe_id: id,
            original_name: originalRecipe.name,
            new_name: newName
          }
        });

      return duplicatedRecipe;
    } catch (error) {
      console.error('Error in duplicateRecipe:', error);
      throw error;
    }
  }

  /**
   * Recalculate costs for a specific recipe (public method)
   */
  static async recalculateRecipeCosts(recipeId: string): Promise<void> {
    return this.calculateAndUpdateRecipeCosts(recipeId);
  }

  /**
   * Recalculate costs for all recipes of a user
   */
  static async recalculateAllRecipeCosts(userId: string): Promise<void> {
    try {
      const { data: recipes, error } = await supabase
        .from('recipes')
        .select('id')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) {
        throw new Error(`Erro ao buscar receitas: ${error.message}`);
      }

      if (recipes) {
        for (const recipe of recipes) {
          await this.calculateAndUpdateRecipeCosts(recipe.id);
        }
      }
    } catch (error) {
      console.error('Error recalculating all recipe costs:', error);
      throw error;
    }
  }

  /**
   * Search recipes by name or ingredients
   */
  static async searchRecipes(
    userId: string,
    searchTerm: string,
    limit: number = 20
  ): Promise<Recipe[]> {
    try {
      const { data, error } = await supabase
        .from('recipes')
        .select(`
          *,
          category:recipe_categories(*)
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,instructions.ilike.%${searchTerm}%`)
        .order('name', { ascending: true })
        .limit(limit);

      if (error) {
        console.error('Error searching recipes:', error);
        throw new Error(`Erro ao buscar receitas: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error in searchRecipes:', error);
      throw error;
    }
  }

  /**
   * Get recipe history
   */
  static async getRecipeHistory(recipeId: string): Promise<RecipeHistory[]> {
    try {
      const { data, error } = await supabase
        .from('recipe_history')
        .select('*')
        .eq('recipe_id', recipeId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching recipe history:', error);
        throw new Error(`Erro ao buscar histórico: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error in getRecipeHistory:', error);
      throw error;
    }
  }

  /**
   * Get recipe statistics for a user
   */
  static async getRecipeStats(userId: string): Promise<{
    total: number;
    totalActive: number;
    averageCost: number;
    averageServings: number;
    mostExpensive: Recipe | null;
    cheapest: Recipe | null;
    byCategory: Record<string, number>;
    byDifficulty: Record<string, number>;
  }> {
    try {
      const { data, error } = await supabase
        .from('recipes')
        .select(`
          *,
          category:recipe_categories(name)
        `)
        .eq('user_id', userId);

      if (error) {
        console.error('Error fetching recipe stats:', error);
        throw new Error(`Erro ao buscar estatísticas: ${error.message}`);
      }

      if (!data || data.length === 0) {
        return {
          total: 0,
          totalActive: 0,
          averageCost: 0,
          averageServings: 0,
          mostExpensive: null,
          cheapest: null,
          byCategory: {},
          byDifficulty: {}
        };
      }

      const activeRecipes = data.filter(r => r.is_active);
      const total = data.length;
      const totalActive = activeRecipes.length;

      if (activeRecipes.length === 0) {
        return {
          total,
          totalActive,
          averageCost: 0,
          averageServings: 0,
          mostExpensive: null,
          cheapest: null,
          byCategory: {},
          byDifficulty: {}
        };
      }

      const totalCost = activeRecipes.reduce((sum, recipe) => sum + recipe.total_cost, 0);
      const totalServings = activeRecipes.reduce((sum, recipe) => sum + recipe.servings, 0);
      const averageCost = totalCost / totalActive;
      const averageServings = totalServings / totalActive;

      const sortedByCost = [...activeRecipes].sort((a, b) => a.total_cost - b.total_cost);
      const cheapest = sortedByCost[0];
      const mostExpensive = sortedByCost[sortedByCost.length - 1];

      const byCategory = activeRecipes.reduce((acc, recipe) => {
        const categoryName = recipe.category?.name || 'Sem categoria';
        acc[categoryName] = (acc[categoryName] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const byDifficulty = activeRecipes.reduce((acc, recipe) => {
        const difficulty = recipe.difficulty || 'Não definido';
        acc[difficulty] = (acc[difficulty] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        total,
        totalActive,
        averageCost,
        averageServings,
        mostExpensive,
        cheapest,
        byCategory,
        byDifficulty
      };
    } catch (error) {
      console.error('Error in getRecipeStats:', error);
      throw error;
    }
  }

  /**
   * Get recent recipes
   */
  static async getRecentRecipes(userId: string, limit: number = 5): Promise<Recipe[]> {
    try {
      const { data, error } = await supabase
        .from('recipes')
        .select(`
          *,
          category:recipe_categories(*)
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('updated_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching recent recipes:', error);
        throw new Error(`Erro ao buscar receitas recentes: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error in getRecentRecipes:', error);
      throw error;
    }
  }
}