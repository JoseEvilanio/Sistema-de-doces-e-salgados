// Unit tests for IngredientService
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { IngredientService } from '../ingredientService';
import { 
  createMockIngredient, 
  createSupabaseMock, 
  createSupabaseResponse, 
  createSupabaseErrorResponse,
  createSupabaseError
} from '@/test/utils';
import { IngredientFormData } from '@/types/recipe';

// Mock the Supabase client
const mockSupabase = createSupabaseMock();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: mockSupabase,
}));

describe('IngredientService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getIngredients', () => {
    it('should fetch ingredients successfully', async () => {
      const mockIngredients = [
        createMockIngredient({ id: '1', name: 'Farinha' }),
        createMockIngredient({ id: '2', name: 'Açúcar' }),
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockIngredients)
      );

      const result = await IngredientService.getIngredients('user-1');

      expect(result).toEqual(mockIngredients);
      expect(mockSupabase.from).toHaveBeenCalledWith('ingredients');
      expect(mockSupabase.select).toHaveBeenCalledWith('*');
      expect(mockSupabase.eq).toHaveBeenCalledWith('user_id', 'user-1');
      expect(mockSupabase.order).toHaveBeenCalledWith('name', { ascending: true });
    });

    it('should apply search filter', async () => {
      const mockIngredients = [createMockIngredient({ name: 'Farinha de Trigo' })];
      
      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockIngredients)
      );

      await IngredientService.getIngredients('user-1', { search: 'farinha' });

      expect(mockSupabase.or).toHaveBeenCalledWith(
        expect.stringContaining('farinha')
      );
    });

    it('should apply unit filter', async () => {
      const mockIngredients = [createMockIngredient({ unit: 'kg' })];
      
      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockIngredients)
      );

      await IngredientService.getIngredients('user-1', { unit: 'kg' });

      expect(mockSupabase.eq).toHaveBeenCalledWith('unit', 'kg');
    });

    it('should apply cost range filters', async () => {
      const mockIngredients = [createMockIngredient({ cost_per_unit: 5.0 })];
      
      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockIngredients)
      );

      await IngredientService.getIngredients('user-1', { 
        min_cost: 3, 
        max_cost: 10 
      });

      expect(mockSupabase.gte).toHaveBeenCalledWith('cost_per_unit', 3);
      expect(mockSupabase.lte).toHaveBeenCalledWith('cost_per_unit', 10);
    });

    it('should validate user id', async () => {
      await expect(IngredientService.getIngredients(''))
        .rejects.toThrow('ID do usuário é obrigatório');
    });

    it('should handle Supabase errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.select.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(IngredientService.getIngredients('user-1'))
        .rejects.toThrow('Acesso não autorizado');
    });
  });

  describe('getIngredientById', () => {
    it('should fetch ingredient by id successfully', async () => {
      const mockIngredient = createMockIngredient({ id: 'ingredient-1' });
      
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockIngredient)
      );

      const result = await IngredientService.getIngredientById('ingredient-1');

      expect(result).toEqual(mockIngredient);
      expect(mockSupabase.from).toHaveBeenCalledWith('ingredients');
      expect(mockSupabase.select).toHaveBeenCalledWith('*');
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'ingredient-1');
      expect(mockSupabase.single).toHaveBeenCalled();
    });

    it('should return null when ingredient not found', async () => {
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      const result = await IngredientService.getIngredientById('nonexistent');

      expect(result).toBeNull();
    });

    it('should validate ingredient id', async () => {
      await expect(IngredientService.getIngredientById(''))
        .rejects.toThrow('ID do ingrediente é obrigatório');
    });

    it('should handle other Supabase errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(IngredientService.getIngredientById('ingredient-1'))
        .rejects.toThrow('Acesso não autorizado');
    });
  });

  describe('createIngredient', () => {
    const mockIngredientData: IngredientFormData = {
      name: 'Farinha de Trigo',
      unit: 'kg',
      cost_per_unit: 4.50,
      supplier: 'Fornecedor ABC',
      notes: 'Farinha especial'
    };

    it('should create ingredient successfully', async () => {
      const mockCreatedIngredient = createMockIngredient({
        name: 'Farinha de Trigo',
        id: 'new-ingredient-id'
      });

      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockCreatedIngredient)
      );

      const result = await IngredientService.createIngredient('user-1', mockIngredientData);

      expect(result).toEqual(mockCreatedIngredient);
      expect(mockSupabase.from).toHaveBeenCalledWith('ingredients');
      expect(mockSupabase.insert).toHaveBeenCalledWith({
        user_id: 'user-1',
        ...mockIngredientData
      });
    });

    it('should validate user id', async () => {
      await expect(IngredientService.createIngredient('', mockIngredientData))
        .rejects.toThrow('ID do usuário é obrigatório');
    });

    it('should validate ingredient data', async () => {
      const invalidData = { ...mockIngredientData, name: '' };

      await expect(IngredientService.createIngredient('user-1', invalidData))
        .rejects.toThrow('Nome do ingrediente é obrigatório');
    });

    it('should validate cost per unit', async () => {
      const invalidData = { ...mockIngredientData, cost_per_unit: -1 };

      await expect(IngredientService.createIngredient('user-1', invalidData))
        .rejects.toThrow('Custo por unidade deve ser positivo');
    });

    it('should handle creation errors', async () => {
      const error = createSupabaseError('23505', 'Unique violation');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(IngredientService.createIngredient('user-1', mockIngredientData))
        .rejects.toThrow('Já existe um item com estes dados');
    });
  });

  describe('updateIngredient', () => {
    const updateData: Partial<IngredientFormData> = {
      name: 'Farinha Atualizada',
      cost_per_unit: 5.00
    };

    it('should update ingredient successfully', async () => {
      const mockUpdatedIngredient = createMockIngredient({
        id: 'ingredient-1',
        name: 'Farinha Atualizada'
      });

      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(mockUpdatedIngredient)
      );

      const result = await IngredientService.updateIngredient('ingredient-1', updateData);

      expect(result).toEqual(mockUpdatedIngredient);
      expect(mockSupabase.from).toHaveBeenCalledWith('ingredients');
      expect(mockSupabase.update).toHaveBeenCalledWith({
        ...updateData,
        updated_at: expect.any(String)
      });
      expect(mockSupabase.eq).toHaveBeenCalledWith('id', 'ingredient-1');
    });

    it('should validate ingredient id', async () => {
      await expect(IngredientService.updateIngredient('', updateData))
        .rejects.toThrow('ID do ingrediente é obrigatório');
    });

    it('should validate cost per unit when provided', async () => {
      const invalidData = { cost_per_unit: -1 };

      await expect(IngredientService.updateIngredient('ingredient-1', invalidData))
        .rejects.toThrow('Custo por unidade deve ser positivo');
    });

    it('should handle update errors', async () => {
      const error = createSupabaseError('PGRST116', 'Not found');
      mockSupabase.single.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(IngredientService.updateIngredient('ingredient-1', updateData))
        .rejects.toThrow('Ingrediente não encontrado');
    });
  });

  describe('deleteIngredient', () => {
    it('should delete ingredient successfully', async () => {
      // Mock check for usage in recipes
      mockSupabase.select.mockResolvedValueOnce(
        createSupabaseResponse([])
      );

      // Mock deletion
      mockSupabase.single.mockResolvedValue(
        createSupabaseResponse(null)
      );

      await expect(IngredientService.deleteIngredient('ingredient-1'))
        .resolves.not.toThrow();

      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_ingredients');
      expect(mockSupabase.select).toHaveBeenCalledWith('id');
      expect(mockSupabase.eq).toHaveBeenCalledWith('ingredient_id', 'ingredient-1');
      expect(mockSupabase.limit).toHaveBeenCalledWith(1);

      expect(mockSupabase.from).toHaveBeenCalledWith('ingredients');
      expect(mockSupabase.delete).toHaveBeenCalled();
    });

    it('should prevent deletion when ingredient is used in recipes', async () => {
      // Mock ingredient usage in recipes
      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse([{ id: 'recipe-ingredient-1' }])
      );

      await expect(IngredientService.deleteIngredient('ingredient-1'))
        .rejects.toThrow('Não é possível deletar este ingrediente pois ele está sendo usado em receitas');
    });

    it('should validate ingredient id', async () => {
      await expect(IngredientService.deleteIngredient(''))
        .rejects.toThrow('ID do ingrediente é obrigatório');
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

      await expect(IngredientService.deleteIngredient('ingredient-1'))
        .rejects.toThrow('Ingrediente não encontrado');
    });
  });

  describe('searchIngredients', () => {
    it('should search ingredients successfully', async () => {
      const mockIngredients = [
        createMockIngredient({ name: 'Farinha de Trigo' }),
        createMockIngredient({ name: 'Farinha de Milho' })
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockIngredients)
      );

      const result = await IngredientService.searchIngredients('farinha', 'user-1');

      expect(result).toEqual(mockIngredients);
      expect(mockSupabase.or).toHaveBeenCalledWith(
        expect.stringContaining('farinha')
      );
    });

    it('should validate search parameters', async () => {
      await expect(IngredientService.searchIngredients('', 'user-1'))
        .rejects.toThrow('Termo de busca é obrigatório');

      await expect(IngredientService.searchIngredients('farinha', ''))
        .rejects.toThrow('ID do usuário é obrigatório');
    });

    it('should handle search errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.select.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(IngredientService.searchIngredients('farinha', 'user-1'))
        .rejects.toThrow('Acesso não autorizado');
    });
  });

  describe('getIngredientUsage', () => {
    it('should get ingredient usage successfully', async () => {
      const mockUsage = [
        {
          recipe_id: 'recipe-1',
          recipe_name: 'Bolo de Chocolate',
          quantity: 2,
          unit: 'kg'
        }
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockUsage)
      );

      const result = await IngredientService.getIngredientUsage('ingredient-1');

      expect(result).toEqual(mockUsage);
      expect(mockSupabase.from).toHaveBeenCalledWith('recipe_ingredients');
      expect(mockSupabase.select).toHaveBeenCalledWith(
        expect.stringContaining('recipe:recipes(id, name)')
      );
      expect(mockSupabase.eq).toHaveBeenCalledWith('ingredient_id', 'ingredient-1');
    });

    it('should validate ingredient id', async () => {
      await expect(IngredientService.getIngredientUsage(''))
        .rejects.toThrow('ID do ingrediente é obrigatório');
    });

    it('should handle usage query errors', async () => {
      const error = createSupabaseError('PGRST301', 'Unauthorized');
      mockSupabase.select.mockResolvedValue(
        createSupabaseErrorResponse(error)
      );

      await expect(IngredientService.getIngredientUsage('ingredient-1'))
        .rejects.toThrow('Acesso não autorizado');
    });
  });

  describe('updateIngredientPrices', () => {
    it('should update multiple ingredient prices successfully', async () => {
      const priceUpdates = [
        { id: 'ingredient-1', cost_per_unit: 5.00 },
        { id: 'ingredient-2', cost_per_unit: 3.50 }
      ];

      const mockUpdatedIngredients = [
        createMockIngredient({ id: 'ingredient-1', cost_per_unit: 5.00 }),
        createMockIngredient({ id: 'ingredient-2', cost_per_unit: 3.50 })
      ];

      mockSupabase.select.mockResolvedValue(
        createSupabaseResponse(mockUpdatedIngredients)
      );

      const result = await IngredientService.updateIngredientPrices(priceUpdates);

      expect(result).toEqual(mockUpdatedIngredients);
      expect(mockSupabase.from).toHaveBeenCalledWith('ingredients');
      expect(mockSupabase.update).toHaveBeenCalledTimes(2);
    });

    it('should validate price updates', async () => {
      const invalidUpdates = [
        { id: '', cost_per_unit: 5.00 }
      ];

      await expect(IngredientService.updateIngredientPrices(invalidUpdates))
        .rejects.toThrow('ID do ingrediente é obrigatório');
    });

    it('should validate cost values', async () => {
      const invalidUpdates = [
        { id: 'ingredient-1', cost_per_unit: -1 }
      ];

      await expect(IngredientService.updateIngredientPrices(invalidUpdates))
        .rejects.toThrow('Custo por unidade deve ser positivo');
    });

    it('should handle empty updates array', async () => {
      const result = await IngredientService.updateIngredientPrices([]);
      expect(result).toEqual([]);
    });
  });
});