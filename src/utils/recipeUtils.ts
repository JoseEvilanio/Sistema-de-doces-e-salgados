// Utility functions for recipe management
import { Recipe, RecipeIngredient, UnitType, DifficultyLevel } from '@/types/recipe';

// Unit conversion utilities
export const UNIT_CONVERSIONS: Record<string, Record<string, number>> = {
  // Weight conversions (base: grams)
  g: { g: 1, kg: 0.001 },
  kg: { g: 1000, kg: 1 },
  
  // Volume conversions (base: ml)
  ml: { ml: 1, l: 0.001, xicara: 1/240, colher_sopa: 1/15, colher_cha: 1/5 },
  l: { ml: 1000, l: 1, xicara: 1000/240, colher_sopa: 1000/15, colher_cha: 1000/5 },
  xicara: { ml: 240, l: 0.24, xicara: 1, colher_sopa: 16, colher_cha: 48 },
  colher_sopa: { ml: 15, l: 0.015, xicara: 15/240, colher_sopa: 1, colher_cha: 3 },
  colher_cha: { ml: 5, l: 0.005, xicara: 5/240, colher_sopa: 5/15, colher_cha: 1 },
  
  // Units (no conversion)
  unidade: { unidade: 1 }
};

/**
 * Convert quantity from one unit to another
 */
export const convertUnit = (quantity: number, fromUnit: string, toUnit: string): number => {
  if (fromUnit === toUnit) return quantity;
  
  const fromConversions = UNIT_CONVERSIONS[fromUnit];
  if (!fromConversions || !fromConversions[toUnit]) {
    throw new Error(`Cannot convert from ${fromUnit} to ${toUnit}`);
  }
  
  return quantity * fromConversions[toUnit];
};

/**
 * Check if two units are compatible for conversion
 */
export const areUnitsCompatible = (unit1: string, unit2: string): boolean => {
  if (unit1 === unit2) return true;
  
  const conversions = UNIT_CONVERSIONS[unit1];
  return conversions && conversions[unit2] !== undefined;
};

/**
 * Get the base unit for a given unit type
 */
export const getBaseUnit = (unit: string): string => {
  // Weight units
  if (['g', 'kg'].includes(unit)) return 'g';
  // Volume units
  if (['ml', 'l', 'xicara', 'colher_sopa', 'colher_cha'].includes(unit)) return 'ml';
  // Count units
  if (unit === 'unidade') return 'unidade';
  
  return unit;
};

/**
 * Format unit display name in Portuguese
 */
export const formatUnitName = (unit: string, quantity: number = 1): string => {
  const unitNames: Record<string, { singular: string; plural: string }> = {
    g: { singular: 'grama', plural: 'gramas' },
    kg: { singular: 'quilograma', plural: 'quilogramas' },
    ml: { singular: 'mililitro', plural: 'mililitros' },
    l: { singular: 'litro', plural: 'litros' },
    unidade: { singular: 'unidade', plural: 'unidades' },
    colher_sopa: { singular: 'colher de sopa', plural: 'colheres de sopa' },
    colher_cha: { singular: 'colher de chá', plural: 'colheres de chá' },
    xicara: { singular: 'xícara', plural: 'xícaras' }
  };
  
  const unitName = unitNames[unit];
  if (!unitName) return unit;
  
  return Math.abs(quantity) === 1 ? unitName.singular : unitName.plural;
};

/**
 * Format quantity with appropriate unit display
 */
export const formatQuantity = (quantity: number, unit: string): string => {
  const formattedQuantity = quantity % 1 === 0 ? quantity.toString() : quantity.toFixed(3).replace(/\.?0+$/, '');
  const unitDisplay = formatUnitName(unit, quantity);
  
  return `${formattedQuantity} ${unitDisplay}`;
};

/**
 * Scale recipe ingredients proportionally
 */
export const scaleRecipeIngredients = (
  ingredients: RecipeIngredient[], 
  originalServings: number, 
  newServings: number
): RecipeIngredient[] => {
  const scaleFactor = newServings / originalServings;
  
  return ingredients.map(ingredient => ({
    ...ingredient,
    quantity: ingredient.quantity * scaleFactor,
    cost: ingredient.cost * scaleFactor
  }));
};

/**
 * Calculate total time for a recipe
 */
export const calculateTotalTime = (prepTime?: number, cookTime?: number): number => {
  return (prepTime || 0) + (cookTime || 0);
};

/**
 * Format time in minutes to human readable format
 */
export const formatTime = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  if (remainingMinutes === 0) {
    return `${hours}h`;
  }
  
  return `${hours}h ${remainingMinutes}min`;
};

/**
 * Get difficulty level display name and color
 */
export const getDifficultyInfo = (difficulty?: DifficultyLevel) => {
  const difficultyMap = {
    facil: { label: 'Fácil', color: 'green' },
    medio: { label: 'Médio', color: 'yellow' },
    dificil: { label: 'Difícil', color: 'red' }
  };
  
  return difficulty ? difficultyMap[difficulty] : { label: 'Não definido', color: 'gray' };
};

/**
 * Generate a unique recipe name for duplication
 */
export const generateDuplicateName = (originalName: string, existingNames: string[]): string => {
  let baseName = originalName;
  let counter = 1;
  
  // Remove existing " - Cópia" or " - Cópia (n)" suffix
  baseName = baseName.replace(/ - Cópia( \(\d+\))?$/, '');
  
  let newName = `${baseName} - Cópia`;
  
  while (existingNames.includes(newName)) {
    counter++;
    newName = `${baseName} - Cópia (${counter})`;
  }
  
  return newName;
};

/**
 * Validate recipe data before submission
 */
export const validateRecipeData = (recipe: Partial<Recipe>): string[] => {
  const errors: string[] = [];
  
  if (!recipe.name?.trim()) {
    errors.push('Nome da receita é obrigatório');
  }
  
  if (!recipe.servings || recipe.servings < 1) {
    errors.push('Número de porções deve ser pelo menos 1');
  }
  
  if (recipe.prep_time && recipe.prep_time < 0) {
    errors.push('Tempo de preparo não pode ser negativo');
  }
  
  if (recipe.cook_time && recipe.cook_time < 0) {
    errors.push('Tempo de cozimento não pode ser negativo');
  }
  
  return errors;
};

/**
 * Sort recipes by different criteria
 */
export const sortRecipes = (recipes: Recipe[], sortBy: 'name' | 'cost' | 'date' | 'servings', order: 'asc' | 'desc' = 'asc'): Recipe[] => {
  return [...recipes].sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'name':
        comparison = a.name.localeCompare(b.name, 'pt-BR');
        break;
      case 'cost':
        comparison = a.total_cost - b.total_cost;
        break;
      case 'date':
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        break;
      case 'servings':
        comparison = a.servings - b.servings;
        break;
    }
    
    return order === 'desc' ? -comparison : comparison;
  });
};

/**
 * Filter recipes based on search criteria
 */
export const filterRecipes = (recipes: Recipe[], filters: {
  search?: string;
  category?: string;
  difficulty?: DifficultyLevel;
  minCost?: number;
  maxCost?: number;
}): Recipe[] => {
  return recipes.filter(recipe => {
    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const matchesName = recipe.name.toLowerCase().includes(searchTerm);
      const matchesDescription = recipe.description?.toLowerCase().includes(searchTerm);
      const matchesInstructions = recipe.instructions?.toLowerCase().includes(searchTerm);
      
      if (!matchesName && !matchesDescription && !matchesInstructions) {
        return false;
      }
    }
    
    // Category filter
    if (filters.category && recipe.category_id !== filters.category) {
      return false;
    }
    
    // Difficulty filter
    if (filters.difficulty && recipe.difficulty !== filters.difficulty) {
      return false;
    }
    
    // Cost range filter
    if (filters.minCost !== undefined && recipe.total_cost < filters.minCost) {
      return false;
    }
    
    if (filters.maxCost !== undefined && recipe.total_cost > filters.maxCost) {
      return false;
    }
    
    return true;
  });
};

/**
 * Calculate recipe statistics
 */
export const calculateRecipeStats = (recipes: Recipe[]) => {
  if (recipes.length === 0) {
    return {
      totalRecipes: 0,
      averageCost: 0,
      averageServings: 0,
      totalCost: 0,
      mostExpensive: null,
      cheapest: null
    };
  }
  
  const totalCost = recipes.reduce((sum, recipe) => sum + recipe.total_cost, 0);
  const totalServings = recipes.reduce((sum, recipe) => sum + recipe.servings, 0);
  
  const sortedByCost = [...recipes].sort((a, b) => a.total_cost - b.total_cost);
  
  return {
    totalRecipes: recipes.length,
    averageCost: totalCost / recipes.length,
    averageServings: totalServings / recipes.length,
    totalCost,
    mostExpensive: sortedByCost[sortedByCost.length - 1],
    cheapest: sortedByCost[0]
  };
};