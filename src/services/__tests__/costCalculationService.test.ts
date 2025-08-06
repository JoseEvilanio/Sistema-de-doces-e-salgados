// Unit tests for cost calculation service
import { describe, it, expect, beforeEach } from 'vitest';
import { 
  calculateIngredientCost,
  generateCostBreakdown,
  calculateSuggestedPrice,
  formatCurrency,
  formatPercentage,
  convertUnits,
  areUnitsCompatible
} from '@/utils/costUtils';
import { 
  createMockIngredient, 
  createMockRecipeIngredient,
  createMockRecipe
} from '@/test/utils';
import { Ingredient, RecipeIngredient, Recipe } from '@/types/recipe';

describe('Cost Calculation Service', () => {
  let mockIngredient: Ingredient;
  let mockRecipeIngredient: RecipeIngredient;
  let mockRecipe: Recipe;

  beforeEach(() => {
    mockIngredient = createMockIngredient({
      id: 'flour-1',
      name: 'Farinha de Trigo',
      unit: 'kg',
      cost_per_unit: 4.50
    });

    mockRecipeIngredient = createMockRecipeIngredient({
      ingredient_id: 'flour-1',
      quantity: 2,
      unit: 'kg',
      cost: 9.00
    });

    mockRecipe = createMockRecipe({
      servings: 12,
      total_cost: 25.50
    });
  });

  describe('calculateIngredientCost', () => {
    it('should calculate cost correctly for same units', () => {
      const cost = calculateIngredientCost(mockIngredient, 2, 'kg');
      expect(cost).toBe(9.00);
    });

    it('should calculate cost correctly for compatible units (kg to g)', () => {
      const cost = calculateIngredientCost(mockIngredient, 500, 'g');
      expect(cost).toBe(2.25); // 0.5kg * 4.50
    });

    it('should calculate cost correctly for compatible units (g to kg)', () => {
      const ingredientInGrams = createMockIngredient({
        unit: 'g',
        cost_per_unit: 0.0045 // 4.50 per kg = 0.0045 per g
      });
      
      const cost = calculateIngredientCost(ingredientInGrams, 2000, 'kg');
      expect(cost).toBe(9.00);
    });

    it('should calculate cost correctly for liquid units (l to ml)', () => {
      const liquidIngredient = createMockIngredient({
        unit: 'l',
        cost_per_unit: 3.00
      });
      
      const cost = calculateIngredientCost(liquidIngredient, 500, 'ml');
      expect(cost).toBe(1.50); // 0.5l * 3.00
    });

    it('should handle zero quantity', () => {
      const cost = calculateIngredientCost(mockIngredient, 0, 'kg');
      expect(cost).toBe(0);
    });

    it('should handle decimal quantities', () => {
      const cost = calculateIngredientCost(mockIngredient, 1.5, 'kg');
      expect(cost).toBe(6.75);
    });

    it('should throw error for incompatible units', () => {
      expect(() => {
        calculateIngredientCost(mockIngredient, 2, 'unidade');
      }).toThrow('Unidades incompatíveis');
    });

    it('should handle negative quantities by returning 0', () => {
      const cost = calculateIngredientCost(mockIngredient, -1, 'kg');
      expect(cost).toBe(0);
    });
  });

  describe('generateCostBreakdown', () => {
    it('should generate correct breakdown for single ingredient', () => {
      const ingredients = [mockIngredient];
      const recipeIngredients = [mockRecipeIngredient];
      
      const breakdown = generateCostBreakdown(recipeIngredients, ingredients);
      
      expect(breakdown).toHaveLength(1);
      expect(breakdown[0]).toEqual({
        ingredient_id: 'flour-1',
        ingredient_name: 'Farinha de Trigo',
        quantity: 2,
        unit: 'kg',
        cost_per_unit: 4.50,
        total_cost: 9.00,
        percentage: 100
      });
    });

    it('should generate correct breakdown for multiple ingredients', () => {
      const sugar = createMockIngredient({
        id: 'sugar-1',
        name: 'Açúcar',
        unit: 'kg',
        cost_per_unit: 3.00
      });

      const sugarRecipeIngredient = createMockRecipeIngredient({
        ingredient_id: 'sugar-1',
        quantity: 1,
        unit: 'kg',
        cost: 3.00
      });

      const ingredients = [mockIngredient, sugar];
      const recipeIngredients = [mockRecipeIngredient, sugarRecipeIngredient];
      
      const breakdown = generateCostBreakdown(recipeIngredients, ingredients);
      
      expect(breakdown).toHaveLength(2);
      
      // Flour should be 75% (9.00 / 12.00)
      const flourBreakdown = breakdown.find(b => b.ingredient_id === 'flour-1');
      expect(flourBreakdown?.percentage).toBe(75);
      expect(flourBreakdown?.total_cost).toBe(9.00);
      
      // Sugar should be 25% (3.00 / 12.00)
      const sugarBreakdown = breakdown.find(b => b.ingredient_id === 'sugar-1');
      expect(sugarBreakdown?.percentage).toBe(25);
      expect(sugarBreakdown?.total_cost).toBe(3.00);
    });

    it('should handle missing ingredients gracefully', () => {
      const ingredients = [mockIngredient];
      const recipeIngredients = [
        mockRecipeIngredient,
        createMockRecipeIngredient({
          ingredient_id: 'missing-ingredient',
          quantity: 1,
          unit: 'kg'
        })
      ];
      
      const breakdown = generateCostBreakdown(recipeIngredients, ingredients);
      
      // Should only include the found ingredient
      expect(breakdown).toHaveLength(1);
      expect(breakdown[0].ingredient_id).toBe('flour-1');
    });

    it('should handle empty ingredient lists', () => {
      const breakdown = generateCostBreakdown([], []);
      expect(breakdown).toHaveLength(0);
    });
  });

  describe('calculateSuggestedPrice', () => {
    it('should calculate suggested price with default margin (200%)', () => {
      const costPerServing = 2.00;
      const suggestedPrice = calculateSuggestedPrice(costPerServing);
      expect(suggestedPrice).toBe(6.00); // 2.00 * 3 (200% margin = 3x multiplier)
    });

    it('should calculate suggested price with custom margin', () => {
      const costPerServing = 2.00;
      const suggestedPrice = calculateSuggestedPrice(costPerServing, 150);
      expect(suggestedPrice).toBe(5.00); // 2.00 * 2.5 (150% margin = 2.5x multiplier)
    });

    it('should calculate suggested price with 100% margin', () => {
      const costPerServing = 2.00;
      const suggestedPrice = calculateSuggestedPrice(costPerServing, 100);
      expect(suggestedPrice).toBe(4.00); // 2.00 * 2 (100% margin = 2x multiplier)
    });

    it('should handle zero cost', () => {
      const suggestedPrice = calculateSuggestedPrice(0);
      expect(suggestedPrice).toBe(0);
    });

    it('should handle negative cost by returning 0', () => {
      const suggestedPrice = calculateSuggestedPrice(-1);
      expect(suggestedPrice).toBe(0);
    });

    it('should handle very small costs', () => {
      const suggestedPrice = calculateSuggestedPrice(0.01, 200);
      expect(suggestedPrice).toBe(0.03);
    });

    it('should handle zero margin', () => {
      const costPerServing = 2.00;
      const suggestedPrice = calculateSuggestedPrice(costPerServing, 0);
      expect(suggestedPrice).toBe(2.00); // No margin added
    });
  });

  describe('formatCurrency', () => {
    it('should format currency correctly for positive values', () => {
      expect(formatCurrency(10.50)).toBe('R$ 10,50');
      expect(formatCurrency(1000)).toBe('R$ 1.000,00');
      expect(formatCurrency(0.99)).toBe('R$ 0,99');
    });

    it('should format currency correctly for zero', () => {
      expect(formatCurrency(0)).toBe('R$ 0,00');
    });

    it('should format currency correctly for negative values', () => {
      expect(formatCurrency(-10.50)).toBe('-R$ 10,50');
    });

    it('should handle very large numbers', () => {
      expect(formatCurrency(1000000.99)).toBe('R$ 1.000.000,99');
    });

    it('should handle very small numbers', () => {
      expect(formatCurrency(0.01)).toBe('R$ 0,01');
      expect(formatCurrency(0.001)).toBe('R$ 0,00'); // Rounds to 2 decimal places
    });

    it('should handle undefined/null by returning formatted zero', () => {
      expect(formatCurrency(undefined as any)).toBe('R$ 0,00');
      expect(formatCurrency(null as any)).toBe('R$ 0,00');
    });
  });

  describe('formatPercentage', () => {
    it('should format percentage correctly with default precision', () => {
      expect(formatPercentage(50)).toBe('50%');
      expect(formatPercentage(33.333)).toBe('33%');
      expect(formatPercentage(0)).toBe('0%');
    });

    it('should format percentage correctly with custom precision', () => {
      expect(formatPercentage(33.333, 1)).toBe('33,3%');
      expect(formatPercentage(33.333, 2)).toBe('33,33%');
      expect(formatPercentage(33.333, 0)).toBe('33%');
    });

    it('should handle very small percentages', () => {
      expect(formatPercentage(0.1)).toBe('0%');
      expect(formatPercentage(0.1, 1)).toBe('0,1%');
    });

    it('should handle very large percentages', () => {
      expect(formatPercentage(1000)).toBe('1000%');
    });

    it('should handle negative percentages', () => {
      expect(formatPercentage(-10)).toBe('-10%');
    });
  });

  describe('convertUnits', () => {
    it('should convert kg to g correctly', () => {
      expect(convertUnits(2, 'kg', 'g')).toBe(2000);
      expect(convertUnits(0.5, 'kg', 'g')).toBe(500);
    });

    it('should convert g to kg correctly', () => {
      expect(convertUnits(2000, 'g', 'kg')).toBe(2);
      expect(convertUnits(500, 'g', 'kg')).toBe(0.5);
    });

    it('should convert l to ml correctly', () => {
      expect(convertUnits(2, 'l', 'ml')).toBe(2000);
      expect(convertUnits(0.5, 'l', 'ml')).toBe(500);
    });

    it('should convert ml to l correctly', () => {
      expect(convertUnits(2000, 'ml', 'l')).toBe(2);
      expect(convertUnits(500, 'ml', 'l')).toBe(0.5);
    });

    it('should return same value for same units', () => {
      expect(convertUnits(5, 'kg', 'kg')).toBe(5);
      expect(convertUnits(100, 'ml', 'ml')).toBe(100);
      expect(convertUnits(3, 'unidade', 'unidade')).toBe(3);
    });

    it('should throw error for incompatible units', () => {
      expect(() => convertUnits(5, 'kg', 'unidade')).toThrow('Conversão não suportada');
      expect(() => convertUnits(5, 'ml', 'g')).toThrow('Conversão não suportada');
    });

    it('should handle zero quantity', () => {
      expect(convertUnits(0, 'kg', 'g')).toBe(0);
    });

    it('should handle decimal quantities', () => {
      expect(convertUnits(1.5, 'kg', 'g')).toBe(1500);
      expect(convertUnits(750, 'ml', 'l')).toBe(0.75);
    });
  });

  describe('areUnitsCompatible', () => {
    it('should return true for weight units', () => {
      expect(areUnitsCompatible('kg', 'g')).toBe(true);
      expect(areUnitsCompatible('g', 'kg')).toBe(true);
    });

    it('should return true for volume units', () => {
      expect(areUnitsCompatible('l', 'ml')).toBe(true);
      expect(areUnitsCompatible('ml', 'l')).toBe(true);
    });

    it('should return true for same units', () => {
      expect(areUnitsCompatible('kg', 'kg')).toBe(true);
      expect(areUnitsCompatible('unidade', 'unidade')).toBe(true);
      expect(areUnitsCompatible('colher_sopa', 'colher_sopa')).toBe(true);
    });

    it('should return false for incompatible units', () => {
      expect(areUnitsCompatible('kg', 'ml')).toBe(false);
      expect(areUnitsCompatible('g', 'l')).toBe(false);
      expect(areUnitsCompatible('unidade', 'kg')).toBe(false);
      expect(areUnitsCompatible('colher_sopa', 'g')).toBe(false);
    });

    it('should handle cooking measurement units', () => {
      // Cooking measurements are treated as separate units
      expect(areUnitsCompatible('colher_sopa', 'colher_cha')).toBe(false);
      expect(areUnitsCompatible('xicara', 'colher_sopa')).toBe(false);
      expect(areUnitsCompatible('xicara', 'ml')).toBe(false);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle invalid ingredient data gracefully', () => {
      const invalidIngredient = {
        ...mockIngredient,
        cost_per_unit: NaN
      };

      const cost = calculateIngredientCost(invalidIngredient as Ingredient, 2, 'kg');
      expect(cost).toBe(0);
    });

    it('should handle invalid quantity gracefully', () => {
      const cost = calculateIngredientCost(mockIngredient, NaN, 'kg');
      expect(cost).toBe(0);
    });

    it('should handle empty strings in unit conversion', () => {
      expect(() => convertUnits(5, '', 'kg')).toThrow();
      expect(() => convertUnits(5, 'kg', '')).toThrow();
    });

    it('should handle null/undefined values in formatting', () => {
      expect(formatCurrency(NaN)).toBe('R$ 0,00');
      expect(formatPercentage(NaN)).toBe('0%');
    });

    it('should handle very large numbers in calculations', () => {
      const largeIngredient = createMockIngredient({
        cost_per_unit: 999999.99
      });
      
      const cost = calculateIngredientCost(largeIngredient, 1000, 'kg');
      expect(cost).toBe(999999990);
    });

    it('should handle precision issues in decimal calculations', () => {
      const ingredient = createMockIngredient({
        cost_per_unit: 0.1
      });
      
      const cost = calculateIngredientCost(ingredient, 0.3, 'kg');
      // Should handle floating point precision issues
      expect(cost).toBeCloseTo(0.03, 10);
    });
  });

  describe('Performance Tests', () => {
    it('should handle large ingredient lists efficiently', () => {
      const startTime = performance.now();
      
      // Create 1000 ingredients
      const ingredients = Array.from({ length: 1000 }, (_, i) => 
        createMockIngredient({
          id: `ingredient-${i}`,
          name: `Ingredient ${i}`,
          cost_per_unit: Math.random() * 10
        })
      );
      
      const recipeIngredients = ingredients.map(ing => 
        createMockRecipeIngredient({
          ingredient_id: ing.id,
          quantity: Math.random() * 5,
          unit: ing.unit
        })
      );
      
      const breakdown = generateCostBreakdown(recipeIngredients, ingredients);
      
      const endTime = performance.now();
      const executionTime = endTime - startTime;
      
      expect(breakdown).toHaveLength(1000);
      expect(executionTime).toBeLessThan(100); // Should complete in less than 100ms
    });

    it('should handle repeated calculations efficiently', () => {
      const startTime = performance.now();
      
      // Perform 10000 cost calculations
      for (let i = 0; i < 10000; i++) {
        calculateIngredientCost(mockIngredient, Math.random() * 5, 'kg');
      }
      
      const endTime = performance.now();
      const executionTime = endTime - startTime;
      
      expect(executionTime).toBeLessThan(50); // Should complete in less than 50ms
    });
  });
});