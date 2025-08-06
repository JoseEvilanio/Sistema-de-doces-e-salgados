// Unit tests for recipe utility functions
import { describe, it, expect } from 'vitest';
import {
  formatTime,
  formatQuantity,
  getDifficultyInfo,
  formatUnitName,
  validateRecipeData,
  calculateTotalTime,
  generateRecipeSlug,
  parseInstructions,
  formatIngredientList,
  convertRecipeServings,
  getRecipeNutritionEstimate,
  isRecipeComplete,
  getRecipeComplexityScore
} from '@/utils/recipeUtils';
import { createMockRecipe, createMockRecipeIngredient } from '@/test/utils';
import { Recipe, RecipeFormData, DifficultyLevel } from '@/types/recipe';

describe('Recipe Utilities', () => {
  describe('formatTime', () => {
    it('should format time correctly for minutes', () => {
      expect(formatTime(30)).toBe('30 min');
      expect(formatTime(1)).toBe('1 min');
      expect(formatTime(0)).toBe('0 min');
    });

    it('should format time correctly for hours and minutes', () => {
      expect(formatTime(60)).toBe('1h');
      expect(formatTime(90)).toBe('1h 30min');
      expect(formatTime(120)).toBe('2h');
      expect(formatTime(150)).toBe('2h 30min');
    });

    it('should handle edge cases', () => {
      expect(formatTime(undefined)).toBe('0 min');
      expect(formatTime(null as any)).toBe('0 min');
      expect(formatTime(-5)).toBe('0 min');
    });

    it('should format large time values', () => {
      expect(formatTime(480)).toBe('8h'); // 8 hours
      expect(formatTime(1440)).toBe('24h'); // 24 hours
      expect(formatTime(1500)).toBe('25h'); // 25 hours
    });
  });

  describe('formatQuantity', () => {
    it('should format quantities with units correctly', () => {
      expect(formatQuantity(2, 'kg')).toBe('2 kg');
      expect(formatQuantity(1.5, 'l')).toBe('1,5 l');
      expect(formatQuantity(0.5, 'kg')).toBe('0,5 kg');
    });

    it('should handle integer quantities', () => {
      expect(formatQuantity(3, 'unidade')).toBe('3 unidades');
      expect(formatQuantity(1, 'unidade')).toBe('1 unidade');
      expect(formatQuantity(12, 'unidade')).toBe('12 unidades');
    });

    it('should handle decimal quantities', () => {
      expect(formatQuantity(2.25, 'kg')).toBe('2,25 kg');
      expect(formatQuantity(0.75, 'l')).toBe('0,75 l');
      expect(formatQuantity(1.333, 'kg')).toBe('1,33 kg'); // Should round to 2 decimals
    });

    it('should handle special units', () => {
      expect(formatQuantity(2, 'colher_sopa')).toBe('2 colheres de sopa');
      expect(formatQuantity(1, 'colher_sopa')).toBe('1 colher de sopa');
      expect(formatQuantity(3, 'colher_cha')).toBe('3 colheres de chá');
      expect(formatQuantity(1, 'colher_cha')).toBe('1 colher de chá');
      expect(formatQuantity(2, 'xicara')).toBe('2 xícaras');
      expect(formatQuantity(1, 'xicara')).toBe('1 xícara');
    });

    it('should handle zero and negative quantities', () => {
      expect(formatQuantity(0, 'kg')).toBe('0 kg');
      expect(formatQuantity(-1, 'kg')).toBe('0 kg'); // Should not show negative
    });
  });

  describe('getDifficultyInfo', () => {
    it('should return correct info for each difficulty level', () => {
      expect(getDifficultyInfo('facil')).toEqual({
        label: 'Fácil',
        color: 'green',
        description: 'Receita simples, ideal para iniciantes'
      });

      expect(getDifficultyInfo('medio')).toEqual({
        label: 'Médio',
        color: 'yellow',
        description: 'Receita com complexidade moderada'
      });

      expect(getDifficultyInfo('dificil')).toEqual({
        label: 'Difícil',
        color: 'red',
        description: 'Receita complexa, requer experiência'
      });
    });

    it('should handle undefined difficulty', () => {
      expect(getDifficultyInfo(undefined)).toEqual({
        label: 'Não definido',
        color: 'gray',
        description: 'Dificuldade não especificada'
      });
    });

    it('should handle invalid difficulty', () => {
      expect(getDifficultyInfo('invalid' as DifficultyLevel)).toEqual({
        label: 'Não definido',
        color: 'gray',
        description: 'Dificuldade não especificada'
      });
    });
  });

  describe('formatUnitName', () => {
    it('should format unit names correctly', () => {
      expect(formatUnitName('kg')).toBe('quilograma');
      expect(formatUnitName('g')).toBe('grama');
      expect(formatUnitName('l')).toBe('litro');
      expect(formatUnitName('ml')).toBe('mililitro');
      expect(formatUnitName('unidade')).toBe('unidade');
    });

    it('should format special cooking units', () => {
      expect(formatUnitName('colher_sopa')).toBe('colher de sopa');
      expect(formatUnitName('colher_cha')).toBe('colher de chá');
      expect(formatUnitName('xicara')).toBe('xícara');
    });

    it('should handle unknown units', () => {
      expect(formatUnitName('unknown' as any)).toBe('unknown');
    });
  });

  describe('validateRecipeData', () => {
    it('should validate complete recipe data', () => {
      const validRecipe: RecipeFormData = {
        name: 'Test Recipe',
        description: 'A test recipe',
        servings: 4,
        prep_time: 30,
        cook_time: 25,
        difficulty: 'medio',
        instructions: 'Mix and bake',
        ingredients: [
          {
            ingredient_id: '1',
            quantity: 2,
            unit: 'kg',
            notes: ''
          }
        ]
      };

      const result = validateRecipeData(validRecipe);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing required fields', () => {
      const invalidRecipe: RecipeFormData = {
        name: '',
        servings: 0,
        ingredients: []
      };

      const result = validateRecipeData(invalidRecipe);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Nome é obrigatório');
      expect(result.errors).toContain('Número de porções deve ser maior que zero');
      expect(result.errors).toContain('Pelo menos um ingrediente é necessário');
    });

    it('should validate ingredient data', () => {
      const recipeWithInvalidIngredients: RecipeFormData = {
        name: 'Test Recipe',
        servings: 4,
        ingredients: [
          {
            ingredient_id: '',
            quantity: 0,
            unit: '',
            notes: ''
          }
        ]
      };

      const result = validateRecipeData(recipeWithInvalidIngredients);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Ingrediente inválido encontrado');
    });

    it('should validate time values', () => {
      const recipeWithInvalidTimes: RecipeFormData = {
        name: 'Test Recipe',
        servings: 4,
        prep_time: -10,
        cook_time: -5,
        ingredients: [
          {
            ingredient_id: '1',
            quantity: 2,
            unit: 'kg',
            notes: ''
          }
        ]
      };

      const result = validateRecipeData(recipeWithInvalidTimes);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Tempo de preparo deve ser positivo');
      expect(result.errors).toContain('Tempo de cozimento deve ser positivo');
    });
  });

  describe('calculateTotalTime', () => {
    it('should calculate total time correctly', () => {
      expect(calculateTotalTime(30, 25)).toBe(55);
      expect(calculateTotalTime(0, 30)).toBe(30);
      expect(calculateTotalTime(45, 0)).toBe(45);
      expect(calculateTotalTime(0, 0)).toBe(0);
    });

    it('should handle undefined values', () => {
      expect(calculateTotalTime(undefined, 25)).toBe(25);
      expect(calculateTotalTime(30, undefined)).toBe(30);
      expect(calculateTotalTime(undefined, undefined)).toBe(0);
    });

    it('should handle negative values', () => {
      expect(calculateTotalTime(-10, 25)).toBe(25);
      expect(calculateTotalTime(30, -5)).toBe(30);
      expect(calculateTotalTime(-10, -5)).toBe(0);
    });
  });

  describe('generateRecipeSlug', () => {
    it('should generate URL-friendly slugs', () => {
      expect(generateRecipeSlug('Chocolate Cupcake')).toBe('chocolate-cupcake');
      expect(generateRecipeSlug('Bolo de Cenoura')).toBe('bolo-de-cenoura');
      expect(generateRecipeSlug('Pão de Açúcar')).toBe('pao-de-acucar');
    });

    it('should handle special characters', () => {
      expect(generateRecipeSlug('Receita com Acentos: Pão & Açúcar!')).toBe('receita-com-acentos-pao-acucar');
      expect(generateRecipeSlug('Recipe with Numbers 123')).toBe('recipe-with-numbers-123');
    });

    it('should handle empty and invalid inputs', () => {
      expect(generateRecipeSlug('')).toBe('receita-sem-nome');
      expect(generateRecipeSlug('   ')).toBe('receita-sem-nome');
      expect(generateRecipeSlug('!!!')).toBe('receita-sem-nome');
    });

    it('should limit slug length', () => {
      const longName = 'This is a very long recipe name that should be truncated to avoid extremely long URLs';
      const slug = generateRecipeSlug(longName);
      expect(slug.length).toBeLessThanOrEqual(50);
      expect(slug).not.toEndWith('-');
    });
  });

  describe('parseInstructions', () => {
    it('should parse numbered instructions', () => {
      const instructions = '1. Preheat oven\n2. Mix ingredients\n3. Bake for 30 minutes';
      const result = parseInstructions(instructions);
      
      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ step: 1, text: 'Preheat oven' });
      expect(result[1]).toEqual({ step: 2, text: 'Mix ingredients' });
      expect(result[2]).toEqual({ step: 3, text: 'Bake for 30 minutes' });
    });

    it('should parse unnumbered instructions', () => {
      const instructions = 'Preheat oven\nMix ingredients\nBake for 30 minutes';
      const result = parseInstructions(instructions);
      
      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ step: 1, text: 'Preheat oven' });
      expect(result[1]).toEqual({ step: 2, text: 'Mix ingredients' });
      expect(result[2]).toEqual({ step: 3, text: 'Bake for 30 minutes' });
    });

    it('should handle mixed formats', () => {
      const instructions = '1. Preheat oven\nMix ingredients\n3. Bake for 30 minutes';
      const result = parseInstructions(instructions);
      
      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({ step: 1, text: 'Preheat oven' });
      expect(result[1]).toEqual({ step: 2, text: 'Mix ingredients' });
      expect(result[2]).toEqual({ step: 3, text: 'Bake for 30 minutes' });
    });

    it('should handle empty instructions', () => {
      expect(parseInstructions('')).toHaveLength(0);
      expect(parseInstructions('   ')).toHaveLength(0);
      expect(parseInstructions(undefined as any)).toHaveLength(0);
    });

    it('should clean up whitespace', () => {
      const instructions = '  1. Preheat oven  \n\n  2. Mix ingredients  \n  ';
      const result = parseInstructions(instructions);
      
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({ step: 1, text: 'Preheat oven' });
      expect(result[1]).toEqual({ step: 2, text: 'Mix ingredients' });
    });
  });

  describe('formatIngredientList', () => {
    it('should format ingredient list for display', () => {
      const ingredients = [
        createMockRecipeIngredient({
          quantity: 2,
          unit: 'kg',
          ingredient: { name: 'Flour' } as any
        }),
        createMockRecipeIngredient({
          quantity: 1.5,
          unit: 'l',
          ingredient: { name: 'Milk' } as any
        })
      ];

      const result = formatIngredientList(ingredients);
      expect(result).toContain('2 kg de Flour');
      expect(result).toContain('1,5 l de Milk');
    });

    it('should handle ingredients with notes', () => {
      const ingredients = [
        createMockRecipeIngredient({
          quantity: 2,
          unit: 'kg',
          notes: 'sifted',
          ingredient: { name: 'Flour' } as any
        })
      ];

      const result = formatIngredientList(ingredients);
      expect(result).toContain('2 kg de Flour (sifted)');
    });

    it('should handle empty ingredient list', () => {
      expect(formatIngredientList([])).toBe('');
      expect(formatIngredientList(undefined as any)).toBe('');
    });
  });

  describe('convertRecipeServings', () => {
    it('should scale recipe servings correctly', () => {
      const recipe = createMockRecipe({
        servings: 4,
        ingredients: [
          createMockRecipeIngredient({
            quantity: 2,
            unit: 'kg'
          }),
          createMockRecipeIngredient({
            quantity: 1,
            unit: 'l'
          })
        ] as any
      });

      const scaledRecipe = convertRecipeServings(recipe, 8);
      
      expect(scaledRecipe.servings).toBe(8);
      expect(scaledRecipe.ingredients![0].quantity).toBe(4); // 2 * 2
      expect(scaledRecipe.ingredients![1].quantity).toBe(2); // 1 * 2
    });

    it('should handle scaling down', () => {
      const recipe = createMockRecipe({
        servings: 8,
        ingredients: [
          createMockRecipeIngredient({
            quantity: 4,
            unit: 'kg'
          })
        ] as any
      });

      const scaledRecipe = convertRecipeServings(recipe, 4);
      
      expect(scaledRecipe.servings).toBe(4);
      expect(scaledRecipe.ingredients![0].quantity).toBe(2); // 4 * 0.5
    });

    it('should handle fractional servings', () => {
      const recipe = createMockRecipe({
        servings: 3,
        ingredients: [
          createMockRecipeIngredient({
            quantity: 1.5,
            unit: 'kg'
          })
        ] as any
      });

      const scaledRecipe = convertRecipeServings(recipe, 2);
      
      expect(scaledRecipe.servings).toBe(2);
      expect(scaledRecipe.ingredients![0].quantity).toBe(1); // 1.5 * (2/3)
    });

    it('should scale costs correctly', () => {
      const recipe = createMockRecipe({
        servings: 4,
        total_cost: 20,
        cost_per_serving: 5
      });

      const scaledRecipe = convertRecipeServings(recipe, 8);
      
      expect(scaledRecipe.total_cost).toBe(40); // 20 * 2
      expect(scaledRecipe.cost_per_serving).toBe(5); // Should remain the same
    });

    it('should handle zero or negative servings', () => {
      const recipe = createMockRecipe({ servings: 4 });
      
      expect(() => convertRecipeServings(recipe, 0)).toThrow('Número de porções deve ser maior que zero');
      expect(() => convertRecipeServings(recipe, -1)).toThrow('Número de porções deve ser maior que zero');
    });
  });

  describe('getRecipeNutritionEstimate', () => {
    it('should estimate basic nutrition information', () => {
      const recipe = createMockRecipe({
        servings: 4,
        ingredients: [
          createMockRecipeIngredient({
            quantity: 2,
            unit: 'kg',
            ingredient: { name: 'Flour' } as any
          }),
          createMockRecipeIngredient({
            quantity: 0.5,
            unit: 'kg',
            ingredient: { name: 'Sugar' } as any
          })
        ] as any
      });

      const nutrition = getRecipeNutritionEstimate(recipe);
      
      expect(nutrition).toHaveProperty('calories');
      expect(nutrition).toHaveProperty('carbs');
      expect(nutrition).toHaveProperty('protein');
      expect(nutrition).toHaveProperty('fat');
      expect(nutrition.calories).toBeGreaterThan(0);
    });

    it('should handle recipes without ingredients', () => {
      const recipe = createMockRecipe({
        servings: 4,
        ingredients: []
      });

      const nutrition = getRecipeNutritionEstimate(recipe);
      
      expect(nutrition.calories).toBe(0);
      expect(nutrition.carbs).toBe(0);
      expect(nutrition.protein).toBe(0);
      expect(nutrition.fat).toBe(0);
    });
  });

  describe('isRecipeComplete', () => {
    it('should identify complete recipes', () => {
      const completeRecipe = createMockRecipe({
        name: 'Complete Recipe',
        servings: 4,
        instructions: 'Mix and bake',
        ingredients: [
          createMockRecipeIngredient({
            ingredient_id: '1',
            quantity: 2,
            unit: 'kg'
          })
        ] as any
      });

      expect(isRecipeComplete(completeRecipe)).toBe(true);
    });

    it('should identify incomplete recipes', () => {
      const incompleteRecipe = createMockRecipe({
        name: '',
        servings: 0,
        instructions: '',
        ingredients: []
      });

      expect(isRecipeComplete(incompleteRecipe)).toBe(false);
    });

    it('should handle recipes with missing optional fields', () => {
      const recipeWithOptionalFields = createMockRecipe({
        name: 'Recipe',
        servings: 4,
        instructions: 'Mix and bake',
        description: undefined,
        prep_time: undefined,
        ingredients: [
          createMockRecipeIngredient({
            ingredient_id: '1',
            quantity: 2,
            unit: 'kg'
          })
        ] as any
      });

      expect(isRecipeComplete(recipeWithOptionalFields)).toBe(true);
    });
  });

  describe('getRecipeComplexityScore', () => {
    it('should calculate complexity score based on various factors', () => {
      const simpleRecipe = createMockRecipe({
        difficulty: 'facil',
        prep_time: 15,
        cook_time: 20,
        ingredients: [
          createMockRecipeIngredient({ ingredient_id: '1' }),
          createMockRecipeIngredient({ ingredient_id: '2' })
        ] as any,
        instructions: '1. Mix\n2. Bake'
      });

      const complexRecipe = createMockRecipe({
        difficulty: 'dificil',
        prep_time: 60,
        cook_time: 120,
        ingredients: Array.from({ length: 15 }, (_, i) => 
          createMockRecipeIngredient({ ingredient_id: `${i}` })
        ) as any,
        instructions: Array.from({ length: 20 }, (_, i) => `${i + 1}. Step ${i + 1}`).join('\n')
      });

      const simpleScore = getRecipeComplexityScore(simpleRecipe);
      const complexScore = getRecipeComplexityScore(complexRecipe);

      expect(simpleScore).toBeLessThan(complexScore);
      expect(simpleScore).toBeGreaterThanOrEqual(0);
      expect(complexScore).toBeLessThanOrEqual(100);
    });

    it('should handle recipes with missing data', () => {
      const minimalRecipe = createMockRecipe({
        difficulty: undefined,
        prep_time: undefined,
        cook_time: undefined,
        ingredients: [],
        instructions: undefined
      });

      const score = getRecipeComplexityScore(minimalRecipe);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle null and undefined inputs gracefully', () => {
      expect(formatTime(null as any)).toBe('0 min');
      expect(formatQuantity(null as any, 'kg')).toBe('0 kg');
      expect(getDifficultyInfo(null as any)).toEqual({
        label: 'Não definido',
        color: 'gray',
        description: 'Dificuldade não especificada'
      });
    });

    it('should handle extreme values', () => {
      expect(formatTime(999999)).toBe('16666h 39min');
      expect(formatQuantity(999999.999, 'kg')).toBe('1.000.000 kg');
    });

    it('should handle invalid recipe data', () => {
      const invalidRecipe = {
        name: null,
        servings: 'invalid',
        ingredients: 'not an array'
      } as any;

      const result = validateRecipeData(invalidRecipe);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });
});