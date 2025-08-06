// Unit tests for RecipeCategoryService
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RecipeCategoryService } from '../recipeCategoryService';
import { 
  createMockRecipeCategory, 
  createSupabaseMock, 
  createSupabaseResponse, 
  createSupabaseErrorResponse,
  createSupabaseError
} from '@/test/utils';

// Mock the Supabase client
const mockSupabase = createSupabaseMock();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: mockSupabase,
}));

describe('RecipeCategoryService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCategories', () => {
    it('should fetch categories successfully', async () => {
      const mockCategories = [
        createMockRecipeCategory({ id: '1', name: 'Bolos' }),
        createMockRecipeCategory({ id: '2', name: 'Doces' }),
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockCategories)
      );

      const result = await RecipeCategoryService.getCategories();

      expect(result).toEqual(mockCategories);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_categories');
      expect(mockSupabase.select).toHaveBeenCalledWith('*');
      expect(mockSupabase.order).toHaveBeenCalledWith('name', { ascending: true });
    });

    it('should handle empty categories list', async () => {
      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse([])
      );

      const result = await RecipeCategoryService.getCategories();

      expect(result).toEqual([]);
    });

    it('should handle Supabase errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.select.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.getCategories())
        .rejects.toThrow('Erro ao buscar categorias: Unauthorized');
    });

    it('should handle network errors', async () => {
      const networkError = new Error('fetch failed');
      mockSupabase.select.mockRejectedValue(networkError);

      await expect(RecipeCategoryService.getCategories())
        .rejects.toThrow('fetch failed');
    });
  });

  describe('getCategoryById', () => {
    it('should fetch category by id successfully', async () => {
      const mockCategory = createMockRecipeCategory({ id: 'category-1' });
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockCategory)
      );

      const result = await RecipeCategoryService.getCategoryById('category-1');

      expect(result).toEqual(mockCategory);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_categories');
      expect(mockSupabase.select).toHaveBeenCalledWith('*');
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'category-1');
      expect(mockSupabase.single).toHaveBeenCalled();
    });

    it('should return null when category not found', async () => {
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      const result = await RecipeCategoryService.getCategoryById('nonexistent');

      expect(result).toBeNull();
    });

    it('should handle other Supabase errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.getCategoryById('category-1'))
        .rejects.toThrow('Erro ao buscar categoria: Unauthorized');
    });
  });

  describe('createCategory', () => {
    const mockCategoryData = {
      name: 'Nova Categoria',
      description: 'Descrição da categoria',
      color: '#FF5733'
    };

    it('should create category successfully', async () => {
      const mockCreatedCategory = createMockRecipeCategory({
        name: 'Nova Categoria',
        id: 'new-category-id'
      });

      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockCreatedCategory)
      );

      const result = await RecipeCategoryService.createCategory(mockCategoryData);

      expect(result).toEqual(mockCreatedCategory);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_categories');
      expect(mockSupabase.insert).toHaveBeenCalledWith(mockCategoryData);
      expect(mockSupabase.select).toHaveBeenCalled();
      expect(mockSupabase.single).toHaveBeenCalled();
    });

    it('should handle creation errors', async () => {
      const error = createSupabaseError('23505', 'Unique violation');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.createCategory(mockCategoryData))
        .rejects.toThrow('Erro ao criar categoria: Unique violation');
    });
  });

  describe('updateCategory', () => {
    const updateData = {
      name: 'Categoria Atualizada',
      description: 'Nova descrição'
    };

    it('should update category successfully', async () => {
      const mockUpdatedCategory = createMockRecipeCategory({
        id: 'category-1',
        name: 'Categoria Atualizada'
      });

      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockUpdatedCategory)
      );

      const result = await RecipeCategoryService.updateCategory('category-1', updateData);

      expect(result).toEqual(mockUpdatedCategory);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_categories');
      expect(mockSupabase.update).toHaveBeenCalledWith(updateData);
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'category-1');
      expect(mockSupabase.select).toHaveBeenCalled();
      expect(mockSupabase.single).toHaveBeenCalled();
    });

    it('should handle update errors', async () => {
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.updateCategory('category-1', updateData))
        .rejects.toThrow('Erro ao atualizar categoria: Not found');
    });
  });

  describe('deleteCategory', () => {
    it('should delete category successfully when not used', async () => {
      // Mock check for category usage - no recipes found
      mockSupabase.select.mockResolvedValueOnce(
        createSupabaseResponse([])
      );

      // Mock deletion
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(null)
      );

      await expect(RecipeCategoryService.deleteCategory('category-1'))
        .resolves.not.toThrow();

      expect(mockSupabase.from).toHaveBeenCalledWith('recipes');
      expect(mockSupabase.select).toHaveBeenCalledWith('id');
      expect(mockSupabase.eq).toHaveBeenCalledWith('category_id', 'category-1');
      expect(mockSupabase.limit).toHaveBeenCalledWith(1);

      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_categories');
      expect(mockSupabase.delete).toHaveBeenCalled();
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'category-1');
    });

    it('should prevent deletion when category is used in recipes', async () => {
      // Mock category usage in recipes
      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse([{ id: 'recipe-1' }])
      );

      await expect(RecipeCategoryService.deleteCategory('category-1'))
        .rejects.toThrow('Não é possível deletar esta categoria pois ela está sendo usada em receitas');
    });

    it('should handle check error', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.select.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.deleteCategory('category-1'))
        .rejects.toThrow('Erro ao verificar uso da categoria: Unauthorized');
    });

    it('should handle deletion errors', async () => {
      // Mock no usage
      mockSupabase.select.mockResolvedValueOnce(
        createSupabaseResponse([])
      );

      // Mock deletion error
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.deleteCategory('category-1'))
        .rejects.toThrow('Erro ao deletar categoria: Not found');
    });
  });

  describe('getCategoryStats', () => {
    it('should get category statistics successfully', async () => {
      const mockStatsData = [
        {
          id: 'category-1',
          name: 'Bolos',
          description: 'Bolos diversos',
          color: '#8B4513',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
          recipes: [{ count: 5 }]
        },
        {
          id: 'category-2',
          name: 'Doces',
          description: 'Doces diversos',
          color: '#FF6B6B',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
          recipes: [{ count: 3 }]
        }
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockStatsData)
      );

      const result = await RecipeCategoryService.getCategoryStats();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        category: {
          id: 'category-1',
          name: 'Bolos',
          description: 'Bolos diversos',
          color: '#8B4513',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z'
        },
        recipe_count: 5
      });

      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_categories');
      expect(mockSupabase.select).toHaveBeenCalledWith(
        expect.stringContaining('recipes:recipes(count)')
      );
    });

    it('should handle categories with no recipes', async () => {
      const mockStatsData = [
        {
          id: 'category-1',
          name: 'Bolos',
          description: 'Bolos diversos',
          color: '#8B4513',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
          recipes: []
        }
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockStatsData)
      );

      const result = await RecipeCategoryService.getCategoryStats();

      expect(result[0].recipe_count).toBe(0);
    });

    it('should handle stats query errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.select.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.getCategoryStats())
        .rejects.toThrow('Erro ao buscar estatísticas: Unauthorized');
    });
  });

  describe('getRecipeCountForCategory', () => {
    it('should get recipe count for category successfully', async () => {
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(null, 7)
      );

      const result = await RecipeCategoryService.getRecipeCountForCategory('category-1');

      expect(result).toBe(7);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipes');
      expect(mockSupabase.select).toHaveBeenCalledWith('*', { count: 'exact', head: true });
      expect(mockSupabase.eq).toHaveBeenCalledWith('category_id', 'category-1');
      expect(mockSupabase.eq).toHaveBeenCalledWith('is_active', true);
    });

    it('should handle zero count', async () => {
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(null, 0)
      );

      const result = await RecipeCategoryService.getRecipeCountForCategory('category-1');

      expect(result).toBe(0);
    });

    it('should handle null count', async () => {
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(null, null)
      );

      const result = await RecipeCategoryService.getRecipeCountForCategory('category-1');

      expect(result).toBe(0);
    });

    it('should handle count query errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(RecipeCategoryService.getRecipeCountForCategory('category-1'))
        .rejects.toThrow('Erro ao contar receitas: Unauthorized');
    });
  });
});