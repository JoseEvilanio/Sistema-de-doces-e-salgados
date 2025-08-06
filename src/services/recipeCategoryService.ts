// Service for recipe category management
import { supabase } from '@/integrations/supabase/client';
import { RecipeCategory } from '@/types/recipe';

export class RecipeCategoryService {
  /**
   * Get all recipe categories
   */
  static async getCategories(): Promise<RecipeCategory[]> {
    try {
      const { data, error } = await supabase
        .from('recipe_categories')
        .select('*')
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching categories:', error);
        throw new Error(`Erro ao buscar categorias: ${error.message}`);
      }

      return data || [];
    } catch (error) {
      console.error('Error in getCategories:', error);
      throw error;
    }
  }



  /**
   * Get a single category by ID
   */
  static async getCategoryById(id: string): Promise<RecipeCategory | null> {
    try {
      const { data, error } = await supabase
        .from('recipe_categories')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        
        console.error('Error fetching category:', error);
        throw new Error(`Erro ao buscar categoria: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in getCategoryById:', error);
      throw error;
    }
  }

  /**
   * Create a new category (admin only - for now we'll use the default ones)
   */
  static async createCategory(
    categoryData: Omit<RecipeCategory, 'id' | 'created_at' | 'updated_at'>
  ): Promise<RecipeCategory> {
    try {
      const { data, error } = await supabase
        .from('recipe_categories')
        .insert(categoryData)
        .select()
        .single();

      if (error) {
        console.error('Error creating category:', error);
        throw new Error(`Erro ao criar categoria: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in createCategory:', error);
      throw error;
    }
  }

  /**
   * Update a category
   */
  static async updateCategory(
    id: string,
    categoryData: Partial<Omit<RecipeCategory, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<RecipeCategory> {
    try {
      const { data, error } = await supabase
        .from('recipe_categories')
        .update(categoryData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating category:', error);
        throw new Error(`Erro ao atualizar categoria: ${error.message}`);
      }

      return data;
    } catch (error) {
      console.error('Error in updateCategory:', error);
      throw error;
    }
  }

  /**
   * Delete a category
   */
  static async deleteCategory(id: string): Promise<void> {
    try {
      // First check if category is used in any recipes
      const { data: recipes, error: checkError } = await supabase
        .from('recipes')
        .select('id')
        .eq('category_id', id)
        .limit(1);

      if (checkError) {
        console.error('Error checking category usage:', checkError);
        throw new Error(`Erro ao verificar uso da categoria: ${checkError.message}`);
      }

      if (recipes && recipes.length > 0) {
        throw new Error('Não é possível deletar esta categoria pois ela está sendo usada em receitas');
      }

      const { error } = await supabase
        .from('recipe_categories')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting category:', error);
        throw new Error(`Erro ao deletar categoria: ${error.message}`);
      }
    } catch (error) {
      console.error('Error in deleteCategory:', error);
      throw error;
    }
  }

  /**
   * Get category statistics (number of recipes per category)
   */
  static async getCategoryStats(): Promise<Array<{
    category: RecipeCategory;
    recipe_count: number;
  }>> {
    try {
      const { data, error } = await supabase
        .from('recipe_categories')
        .select(`
          *,
          recipes:recipes(count)
        `);

      if (error) {
        console.error('Error fetching category stats:', error);
        throw new Error(`Erro ao buscar estatísticas: ${error.message}`);
      }

      return (data || []).map(category => ({
        category: {
          id: category.id,
          name: category.name,
          description: category.description,
          color: category.color,
          created_at: category.created_at,
          updated_at: category.updated_at
        },
        recipe_count: category.recipes?.[0]?.count || 0
      }));
    } catch (error) {
      console.error('Error in getCategoryStats:', error);
      throw error;
    }
  }



  /**
   * Get recipes count for a specific category
   */
  static async getRecipeCountForCategory(categoryId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('recipes')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', categoryId)
        .eq('is_active', true);

      if (error) {
        console.error('Error counting recipes for category:', error);
        throw new Error(`Erro ao contar receitas: ${error.message}`);
      }

      return count || 0;
    } catch (error) {
      console.error('Error in getRecipeCountForCategory:', error);
      throw error;
    }
  }
}