// Service layer for ingredient management
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { 
  IngredientFormData, 
  IngredientFilters, 
  PaginatedResponse
} from '@/types/recipe';

// Use Supabase generated types
type Ingredient = Database['public']['Tables']['ingredients']['Row'];
type IngredientInsert = Database['public']['Tables']['ingredients']['Insert'];
type IngredientUpdate = Database['public']['Tables']['ingredients']['Update'];

export class IngredientService {
  /**
   * Get all ingredients for the current user
   */
  static async getIngredients(
    userId: string,
    filters?: IngredientFilters,
    page: number = 1,
    perPage: number = 50
  ): Promise<PaginatedResponse<Ingredient>> {
    try {
      let query = supabase
        .from('ingredients')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .order('name', { ascending: true });

      // Apply filters
      if (filters?.search) {
        query = query.ilike('name', `%${filters.search}%`);
      }

      if (filters?.unit) {
        query = query.eq('unit', filters.unit);
      }

      if (filters?.min_cost !== undefined) {
        query = query.gte('cost_per_unit', filters.min_cost);
      }

      if (filters?.max_cost !== undefined) {
        query = query.lte('cost_per_unit', filters.max_cost);
      }

      // Apply pagination
      const from = (page - 1) * perPage;
      const to = from + perPage - 1;
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) {
        console.error('Error fetching ingredients:', error);
        throw new Error(`Erro ao buscar ingredientes: ${error.message}`);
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
      console.error('Error in getIngredients:', error);
      throw error;
    }
  }

  /**
   * Get a single ingredient by ID
   */
  static async getIngredientById(id: string): Promise<Ingredient | null> {
    try {
      const { data, error } = await supabase
        .from('ingredients')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        console.error('Error fetching ingredient:', error);
        throw new Error(`Erro ao buscar ingrediente: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in getIngredientById:', error);
      throw error;
    }
  }

  /**
   * Create a new ingredient
   */
  static async createIngredient(
    userId: string,
    ingredientData: IngredientFormData
  ): Promise<Ingredient> {
    try {
      const createData: IngredientInsert = {
        user_id: userId,
        name: ingredientData.name.trim(),
        unit: ingredientData.unit,
        cost_per_unit: ingredientData.cost_per_unit,
        supplier: ingredientData.supplier || null,
        notes: ingredientData.notes || null
      };

      const { data, error } = await supabase
        .from('ingredients')
        .insert(createData)
        .select()
        .single();

      if (error) {
        console.error('Error creating ingredient:', error);
        
        // Handle unique constraint violation
        if (error.code === '23505') {
          throw new Error('Já existe um ingrediente com este nome');
        }
        
        throw new Error(`Erro ao criar ingrediente: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in createIngredient:', error);
      throw error;
    }
  }

  /**
   * Update an existing ingredient
   */
  static async updateIngredient(
    id: string,
    ingredientData: Partial<IngredientFormData>
  ): Promise<Ingredient> {
    try {
      const updateData: IngredientUpdate = {};

      if (ingredientData.name !== undefined) {
        updateData.name = ingredientData.name.trim();
      }
      if (ingredientData.unit !== undefined) {
        updateData.unit = ingredientData.unit;
      }
      if (ingredientData.cost_per_unit !== undefined) {
        updateData.cost_per_unit = ingredientData.cost_per_unit;
      }
      if (ingredientData.supplier !== undefined) {
        updateData.supplier = ingredientData.supplier || null;
      }
      if (ingredientData.notes !== undefined) {
        updateData.notes = ingredientData.notes || null;
      }

      const { data, error } = await supabase
        .from('ingredients')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating ingredient:', error);
        
        // Handle unique constraint violation
        if (error.code === '23505') {
          throw new Error('Já existe um ingrediente com este nome');
        }
        
        throw new Error(`Erro ao atualizar ingrediente: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in updateIngredient:', error);
      throw error;
    }
  }

  /**
   * Delete an ingredient
   */
  static async deleteIngredient(id: string): Promise<void> {
    try {
      // First check if ingredient is used in any recipes
      const { data: recipeIngredients, error: checkError } = await supabase
        .from('recipe_ingredients')
        .select('id')
        .eq('ingredient_id', id)
        .limit(1);

      if (checkError) {
        console.error('Error checking ingredient usage:', checkError);
        throw new Error(`Erro ao verificar uso do ingrediente: ${checkError.message}`);
      }

      if (recipeIngredients && recipeIngredients.length > 0) {
        throw new Error('Não é possível deletar este ingrediente pois ele está sendo usado em receitas');
      }

      const { error } = await supabase
        .from('ingredients')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting ingredient:', error);
        throw new Error(`Erro ao deletar ingrediente: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in deleteIngredient:', error);
      throw error;
    }
  }

  /**
   * Search ingredients by name (for autocomplete)
   */
  static async searchIngredients(
    userId: string,
    searchTerm: string,
    limit: number = 10
  ): Promise<Ingredient[]> {
    try {
      const { data, error } = await supabase
        .from('ingredients')
        .select('*')
        .eq('user_id', userId)
        .ilike('name', `%${searchTerm}%`)
        .order('name', { ascending: true })
        .limit(limit);

      if (error) {
        console.error('Error searching ingredients:', error);
        throw new Error(`Erro ao buscar ingredientes: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error in searchIngredients:', error);
      throw error;
    }
  }

  /**
   * Get ingredients by IDs (for recipe ingredient lookup)
   */
  static async getIngredientsByIds(ids: string[]): Promise<Ingredient[]> {
    try {
      if (ids.length === 0) return [];

      const { data, error } = await supabase
        .from('ingredients')
        .select('*')
        .in('id', ids);

      if (error) {
        console.error('Error fetching ingredients by IDs:', error);
        throw new Error(`Erro ao buscar ingredientes: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error in getIngredientsByIds:', error);
      throw error;
    }
  }

  /**
   * Check if ingredient name is available
   */
  static async isNameAvailable(
    userId: string,
    name: string,
    excludeId?: string
  ): Promise<boolean> {
    try {
      let query = supabase
        .from('ingredients')
        .select('id')
        .eq('user_id', userId)
        .ilike('name', name.trim())
        .limit(1);

      if (excludeId) {
        query = query.neq('id', excludeId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error checking name availability:', error);
        throw new Error(`Erro ao verificar disponibilidade do nome: ${error.message}`);
      }

      return !data || data.length === 0;
    } catch (error) {
      console.error('Error in isNameAvailable:', error);
      throw error;
    }
  }

  /**
   * Get ingredient statistics
   */
  static async getIngredientStats(userId: string): Promise<{
    total: number;
    averageCost: number;
    mostExpensive: Ingredient | null;
    cheapest: Ingredient | null;
    byUnit: Record<string, number>;
  }> {
    try {
      const { data, error } = await supabase
        .from('ingredients')
        .select('*')
        .eq('user_id', userId);

      if (error) {
        console.error('Error fetching ingredient stats:', error);
        throw new Error(`Erro ao buscar estatísticas: ${error.message}`);
      }

      if (!data || data.length === 0) {
        return {
          total: 0,
          averageCost: 0,
          mostExpensive: null,
          cheapest: null,
          byUnit: {}
        };
      }

      const total = data.length;
      const totalCost = data.reduce((sum, ingredient) => sum + ingredient.cost_per_unit, 0);
      const averageCost = totalCost / total;

      const sortedByCost = [...data].sort((a, b) => a.cost_per_unit - b.cost_per_unit);
      const cheapest = sortedByCost[0];
      const mostExpensive = sortedByCost[sortedByCost.length - 1];

      const byUnit = data.reduce((acc, ingredient) => {
        acc[ingredient.unit] = (acc[ingredient.unit] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        total,
        averageCost,
        mostExpensive,
        cheapest,
        byUnit
      };
    } catch (error) {
      console.error('Error in getIngredientStats:', error);
      throw error;
    }
  }

  /**
   * Bulk import ingredients
   */
  static async bulkImportIngredients(
    userId: string,
    ingredients: IngredientFormData[]
  ): Promise<{ success: Ingredient[]; errors: Array<{ ingredient: IngredientFormData; error: string }> }> {
    const success: Ingredient[] = [];
    const errors: Array<{ ingredient: IngredientFormData; error: string }> = [];

    for (const ingredient of ingredients) {
      try {
        const created = await this.createIngredient(userId, ingredient);
        success.push(created);
      } catch (error) {
        errors.push({
          ingredient,
          error: error instanceof Error ? error.message : 'Erro desconhecido'
        });
      }
    }

    return { success, errors };
  }
}