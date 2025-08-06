// Unit tests for RecipeService
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RecipeService } from '../recipeService';
import { 
  createMockRecipe, 
  createSupabaseMock, 
  createSupabaseResponse, 
  createSupabaseErrorResponse,
  createSupabaseError
} from '@/test/utils';
import { RecipeFormData } from '@/types/recipe';

// Mock the Supabase client
const mockSupabase = createSupabaseMock();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: mockSupabase,
}));

describe('RecipeService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getRecipes', () => {
    it('should fetch recipes successfully', async () => {
      const mockRecipes = [
        createMockRecipe({ id: '1', name: 'Recipe 1' }),
        createMockRecipe({ id: '2', name: 'Recipe 2' }),
      ];

      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockRecipes, 2)
      );

      const result = await RecipeService.getRecipes('user-1', {}, 1, 12);

      expect(result).toEqual({
        data: mockRecipes,
        count: 2,
        page: 1,
        per_page: 12,
        total_pages: 1,
      });

      expect(mockSupabase.from).toHaveBeenCalledWith('recipes');
      expect(mockSupabase.select).toHaveBeenCalledWith(
        expect.stringContaining('category:recipe_categories(*)')
      );
      expect(mockSupabase.eq).toHaveBeenCalledWith('user_id', 'user-1');
      expect(mockSupabase.eq).toHaveBeenCalledWith('is_active', true);
    });

    it('should apply search filter', async () => {
      const mockRecipes = [createMockRecipe({ name: 'Chocolate Cake' })];
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockRecipes, 1)
      );

      await RecipeService.getRecipes('user-1', { search: 'chocolate' }, 1, 12);

      expect(mockSupabase.or).toHaveBeenCalledWith(
        expect.stringContaining('chocolate')
      );
    });

    it('should apply category filter', async () => {
      const mockRecipes = [createMockRecipe({ category_id: 'category-1' })];
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockRecipes, 1)
      );

      await RecipeService.getRecipes('user-1', { category_id: 'category-1' }, 1, 12);

      expect(mockSupabase.eq).toHaveBeenCalledWith('category_id', 'category-1');
    });

    it('should apply difficulty filter', async () => {
      const mockRecipes = [createMockRecipe({ difficulty: 'facil' })];
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockRecipes, 1)
      );

      await RecipeService.getRecipes('user-1', { difficulty: 'facil' }, 1, 12);

      expect(mockSupabase.eq).toHaveBeenCalledWith('difficulty', 'facil');
    });

    it('should apply cost range filters', async () => {
      const mockRecipes = [createMockRecipe({ total_cost: 15.0 })];
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockRecipes, 1)
      );

      await RecipeService.getRecipes('user-1', { 
        min_cost: 10, 
        max_cost: 20 
      }, 1, 12);

      expect(mockSupabase.gte).toHaveBeenCalledWith('total_cost', 10);
      expect(mockSupabase.lte).toHaveBeenCalledWith('total_cost', 20);
    });

    it('should apply pagination', async () => {
      const mockRecipes = [createMockRecipe()];
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockRecipes, 1)
      );

      await RecipeService.getRecipes('user-1', {}, 2, 5);

      expect(mockSupabase.range).toHaveBeenCalledWith(5, 9); // page 2, 5 per page
    });

    it('should validate input parameters', async () => {
      await expect(RecipeService.getRecipes('', {}, 1, 12))
        .rejects.toThrow('ID do usuário é obrigatório');

      await expect(RecipeService.getRecipes('user-1', {}, 0, 12))
        .rejects.toThrow('Número da página deve ser maior que 0');

      await expect(RecipeService.getRecipes('user-1', {}, 1, 0))
        .rejects.toThrow('Itens por página deve estar entre 1 e 100');

      await expect(RecipeService.getRecipes('user-1', {}, 1, 101))
        .rejects.toThrow('Itens por página deve estar entre 1 e 100');
    });

    it('should handle Supabase errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeService.getRecipes('user-1', {}, 1, 12))
        .rejects.toThrow('Acesso não autorizado');
    });

    it('should handle network errors', async () => {
      const networkError = new Error('fetch failed');
      mockSupabase.single.mockRejectedValue(networkError);

      await expect(RecipeService.getRecipes('user-1', {}, 1, 12))
        .rejects.toThrow('Erro de conexão. Verifique sua internet.');
    });
  });

  describe('getRecipeById', () => {
    it('should fetch recipe by id successfully', async () => {
      const mockRecipe = createMockRecipe({ id: 'recipe-1' });
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockRecipe)
      );

      const result = await RecipeService.getRecipeById('recipe-1');

      expect(result).toEqual(mockRecipe);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipes');
      expect(mockSupabase.select).toHaveBeenCalledWith(
        expect.stringContaining('ingredients:recipe_ingredients')
      );
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'recipe-1');
      expect(mockSupabase.single).toHaveBeenCalled();
    });

    it('should return null when recipe not found', async () => {
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      const result = await RecipeService.getRecipeById('nonexistent');

      expect(result).toBeNull();
    });

    it('should validate recipe id', async () => {
      await expect(RecipeService.getRecipeById(''))
        .rejects.toThrow('ID da receita é obrigatório');
    });

    it('should handle other Supabase errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeService.getRecipeById('recipe-1'))
        .rejects.toThrow('Acesso não autorizado');
    });
  });

  describe('createRecipe', () => {
    const mockRecipeData: RecipeFormData = {
      name: 'New Recipe',
      description: 'A delicious recipe',
      category_id: 'category-1',
      prep_time: 30,
      cook_time: 25,
      servings: 4,
      difficulty: 'medio',
      instructions: 'Mix and bake',
      notes: 'Serve hot',
      ingredients: [
        {
          ingredient_id: 'ingredient-1',
          quantity: 2,
          unit: 'cups',
          notes: 'Sifted'
        }
      ]
    };

    it('should create recipe successfully', async () => {
      const mockCreatedRecipe = createMockRecipe({
        name: 'New Recipe',
        id: 'new-recipe-id'
      });

      // Mock the recipe creation
      mockSupabase.single.mockResolvedValueOnce(
        createSupabaseResponse(mockCreatedRecipe)
      );

      // Mock the ingredients insertion
      mockSupabase.select.mockResolvedValueOnce(
        createSupabaseResponse([])
      );

      const result = await RecipeService.createRecipe(mockRecipeData);

      expect(result).toEqual(mockCreatedRecipe);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipes');
      expect(mockSupabase.insert).toHaveBeenCalled();
    });

    it('should validate recipe data', async () => {
      const invalidData = { ...mockRecipeData, name: '' };

      await expect(RecipeService.createRecipe(invalidData))
        .rejects.toThrow();
    });

    it('should handle creation errors', async () => {
      const error = createSupabaseError('23505', 'Unique violation');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeService.createRecipe(mockRecipeData))
        .rejects.toThrow('Já existe um item com estes dados');
    });
  });

  describe('updateRecipe', () => {
    const updateData: Partial<RecipeFormData> = {
      name: 'Updated Recipe',
      description: 'Updated description'
    };

    it('should update recipe successfully', async () => {
      const mockUpdatedRecipe = createMockRecipe({
        id: 'recipe-1',
        name: 'Updated Recipe'
      });

      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockUpdatedRecipe)
      );

      const result = await RecipeService.updateRecipe('recipe-1', updateData);

      expect(result).toEqual(mockUpdatedRecipe);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipes');
      expect(mockSupabase.update).toHaveBeenCalled();
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'recipe-1');
    });

    it('should validate recipe id', async () => {
      await expect(RecipeService.updateRecipe('', updateData))
        .rejects.toThrow('ID da receita é obrigatório');
    });

    it('should handle update errors', async () => {
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeService.updateRecipe('recipe-1', updateData))
        .rejects.toThrow('Receita não encontrada');
    });
  });

  describe('deleteRecipe', () => {
    it('should delete recipe successfully', async () => {
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(null)
      );

      await expect(RecipeService.deleteRecipe('recipe-1'))
        .resolves.not.toThrow();

      expect(mockSupabase.from).toHaveBeenCalledWith('recipes');
      expect(mockSupabase.update).toHaveBeenCalledWith({ is_active: false });
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'recipe-1');
    });

    it('should validate recipe id', async () => {
      await expect(RecipeService.deleteRecipe(''))
        .rejects.toThrow('ID da receita é obrigatório');
    });

    it('should handle deletion errors', async () => {
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeService.deleteRecipe('recipe-1'))
        .rejects.toThrow('Receita não encontrada');
    });
  });

  describe('duplicateRecipe', () => {
    it('should duplicate recipe successfully', async () => {
      const originalRecipe = createMockRecipe({
        id: 'original-id',
        name: 'Original Recipe'
      });

      const duplicatedRecipe = createMockRecipe({
        id: 'duplicated-id',
        name: 'Original Recipe - Cópia'
      });

      // Mock getting original recipe
      mockSupabase.single.mockResolvedValueOnce(
        createSupabaseResponse(originalRecipe)
      );

      // Mock creating duplicate
      mockSupabase.single.mockResolvedValueOnce(
        createSupabaseResponse(duplicatedRecipe)
      );

      // Mock ingredients duplication
      mockSupabase.select.mockResolvedValueOnce(
        createSupabaseResponse([])
      );

      const result = await RecipeService.duplicateRecipe('original-id');

      expect(result).toEqual(duplicatedRecipe);
      expect(result.name).toBe('Original Recipe - Cópia');
    });

    it('should handle duplicate name conflicts', async () => {
      const originalRecipe = createMockRecipe({
        name: 'Recipe'
      });

      // Mock getting original recipe
      mockSupabase.single.mockResolvedValueOnce(
        createSupabaseResponse(originalRecipe)
      );

      // Mock name conflict error
      const error = createSupabaseError('23505', 'Unique violation');
      mockSupabase.single.mockResolvedValueOnce(
        createSupabaseErrorResponse(error)
      );

      // Mock successful creation with numbered name
      const duplicatedRecipe = createMockRecipe({
        name: 'Recipe - Cópia 2'
      });
      mockSupabase.single.mockResolvedValueOnce(
        createSupabaseResponse(duplicatedRecipe)
      );

      mockSupabase.select.mockResolvedValueOnce(
        createSupabaseResponse([])
      );

      const result = await RecipeService.duplicateRecipe('original-id');

      expect(result.name).toBe('Recipe - Cópia 2');
    });

    it('should validate recipe id', async () => {
      await expect(RecipeService.duplicateRecipe(''))
        .rejects.toThrow('ID da receita é obrigatório');
    });
  });

  describe('searchRecipes', () => {
    it('should search recipes successfully', async () => {
      const mockRecipes = [
        createMockRecipe({ name: 'Chocolate Cake' }),
        createMockRecipe({ name: 'Chocolate Cookies' })
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockRecipes)
      );

      const result = await RecipeService.searchRecipes('chocolate', 'user-1');

      expect(result).toEqual(mockRecipes);
      expect(mockSupabase.or).toHaveBeenCalledWith(
        expect.stringContaining('chocolate')
      );
    });

    it('should validate search parameters', async () => {
      await expect(RecipeService.searchRecipes('', 'user-1'))
        .rejects.toThrow('Termo de busca é obrigatório');

      await expect(RecipeService.searchRecipes('chocolate', ''))
        .rejects.toThrow('ID do usuário é obrigatório');
    });

    it('should handle search errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.select.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeService.searchRecipes('chocolate', 'user-1'))
        .rejects.toThrow('Acesso não autorizado');
    });
  });
});