// Cost calculation utilities for recipes
import { RecipeIngredient, Ingredient, CostBreakdown, RecipeCostAnalysis } from '@/types/recipe';
import { convertUnit, areUnitsCompatible } from './recipeUtils';

/**
 * Calculate the cost of a single recipe ingredient
 */
export const calculateIngredientCost = (
  ingredient: Ingredient,
  quantity: number,
  unit: string
): number => {
  try {
    // If units are the same, direct calculation
    if (ingredient.unit === unit) {
      return quantity * ingredient.cost_per_unit;
    }
    
    // If units are compatible, convert and calculate
    if (areUnitsCompatible(unit, ingredient.unit)) {
      const convertedQuantity = convertUnit(quantity, unit, ingredient.unit);
      return convertedQuantity * ingredient.cost_per_unit;
    }
    
    // If units are not compatible, return 0 and log warning
    console.warn(`Cannot convert ${unit} to ${ingredient.unit} for ingredient ${ingredient.name}`);
    return 0;
  } catch (error) {
    console.error(`Error calculating cost for ingredient ${ingredient.name}:`, error);
    return 0;
  }
};

/**
 * Calculate total cost of all recipe ingredients
 */
export const calculateRecipeTotalCost = (recipeIngredients: RecipeIngredient[]): number => {
  return recipeIngredients.reduce((total, recipeIngredient) => {
    if (recipeIngredient.ingredient) {
      const cost = calculateIngredientCost(
        recipeIngredient.ingredient,
        recipeIngredient.quantity,
        recipeIngredient.unit
      );
      return total + cost;
    }
    return total + (recipeIngredient.cost || 0);
  }, 0);
};

/**
 * Calculate cost per serving
 */
export const calculateCostPerServing = (totalCost: number, servings: number): number => {
  if (servings <= 0) return totalCost;
  return totalCost / servings;
};

/**
 * Generate detailed cost breakdown for a recipe
 */
export const generateCostBreakdown = (recipeIngredients: RecipeIngredient[]): CostBreakdown[] => {
  const totalCost = calculateRecipeTotalCost(recipeIngredients);
  
  return recipeIngredients.map(recipeIngredient => {
    const ingredient = recipeIngredient.ingredient;
    const cost = ingredient 
      ? calculateIngredientCost(ingredient, recipeIngredient.quantity, recipeIngredient.unit)
      : recipeIngredient.cost || 0;
    
    return {
      ingredient_id: recipeIngredient.ingredient_id,
      ingredient_name: ingredient?.name || 'Ingrediente desconhecido',
      quantity: recipeIngredient.quantity,
      unit: recipeIngredient.unit,
      cost_per_unit: ingredient?.cost_per_unit || 0,
      total_cost: cost,
      percentage: totalCost > 0 ? (cost / totalCost) * 100 : 0
    };
  });
};

/**
 * Calculate suggested selling price based on cost and margin
 */
export const calculateSuggestedPrice = (cost: number, marginPercentage: number): number => {
  if (marginPercentage <= 0) return cost;
  return cost * (1 + marginPercentage / 100);
};

/**
 * Calculate profit margin percentage
 */
export const calculateProfitMargin = (cost: number, sellingPrice: number): number => {
  if (cost <= 0) return 0;
  return ((sellingPrice - cost) / cost) * 100;
};

/**
 * Calculate profit amount
 */
export const calculateProfitAmount = (cost: number, sellingPrice: number): number => {
  return Math.max(0, sellingPrice - cost);
};

/**
 * Generate complete cost analysis for a recipe
 */
export const generateRecipeCostAnalysis = (
  recipeIngredients: RecipeIngredient[],
  servings: number,
  suggestedMargin: number = 200
): RecipeCostAnalysis => {
  const totalCost = calculateRecipeTotalCost(recipeIngredients);
  const costPerServing = calculateCostPerServing(totalCost, servings);
  const breakdown = generateCostBreakdown(recipeIngredients);
  const suggestedPrice = calculateSuggestedPrice(costPerServing, suggestedMargin);
  
  return {
    total_cost: totalCost,
    cost_per_serving: costPerServing,
    breakdown,
    suggested_price: suggestedPrice,
    profit_margin: suggestedMargin
  };
};

/**
 * Scale recipe costs proportionally
 */
export const scaleRecipeCosts = (
  originalCost: number,
  originalServings: number,
  newServings: number
): { totalCost: number; costPerServing: number } => {
  const scaleFactor = newServings / originalServings;
  const totalCost = originalCost * scaleFactor;
  const costPerServing = calculateCostPerServing(totalCost, newServings);
  
  return { totalCost, costPerServing };
};

/**
 * Compare costs between different recipes
 */
export const compareRecipeCosts = (recipes: Array<{ name: string; total_cost: number; servings: number }>) => {
  return recipes.map(recipe => ({
    ...recipe,
    cost_per_serving: calculateCostPerServing(recipe.total_cost, recipe.servings)
  })).sort((a, b) => a.cost_per_serving - b.cost_per_serving);
};

/**
 * Calculate cost efficiency (cost per 100g or 100ml equivalent)
 */
export const calculateCostEfficiency = (
  cost: number,
  quantity: number,
  unit: string
): number => {
  try {
    // Convert to base units (grams or ml)
    let baseQuantity = quantity;
    
    if (['g', 'kg'].includes(unit)) {
      baseQuantity = convertUnit(quantity, unit, 'g');
      return (cost / baseQuantity) * 100; // Cost per 100g
    } else if (['ml', 'l', 'xicara', 'colher_sopa', 'colher_cha'].includes(unit)) {
      baseQuantity = convertUnit(quantity, unit, 'ml');
      return (cost / baseQuantity) * 100; // Cost per 100ml
    } else {
      return cost / quantity; // Cost per unit
    }
  } catch (error) {
    console.error('Error calculating cost efficiency:', error);
    return 0;
  }
};

/**
 * Find the most expensive ingredients in a recipe
 */
export const findMostExpensiveIngredients = (
  breakdown: CostBreakdown[],
  limit: number = 3
): CostBreakdown[] => {
  return [...breakdown]
    .sort((a, b) => b.total_cost - a.total_cost)
    .slice(0, limit);
};

/**
 * Calculate cost trends over time
 */
export const calculateCostTrends = (
  historicalCosts: Array<{ date: string; cost: number }>
): { trend: 'up' | 'down' | 'stable'; percentage: number } => {
  if (historicalCosts.length < 2) {
    return { trend: 'stable', percentage: 0 };
  }
  
  const sortedCosts = historicalCosts.sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  
  const firstCost = sortedCosts[0].cost;
  const lastCost = sortedCosts[sortedCosts.length - 1].cost;
  
  if (firstCost === 0) return { trend: 'stable', percentage: 0 };
  
  const percentage = ((lastCost - firstCost) / firstCost) * 100;
  
  let trend: 'up' | 'down' | 'stable' = 'stable';
  if (Math.abs(percentage) > 5) { // Consider changes > 5% as significant
    trend = percentage > 0 ? 'up' : 'down';
  }
  
  return { trend, percentage: Math.abs(percentage) };
};

/**
 * Format currency values in Brazilian Real
 */
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

/**
 * Format percentage values
 */
export const formatPercentage = (value: number, decimals: number = 1): string => {
  return `${value.toFixed(decimals)}%`;
};

/**
 * Calculate break-even point for a recipe
 */
export const calculateBreakEven = (
  fixedCosts: number,
  variableCostPerUnit: number,
  sellingPricePerUnit: number
): number => {
  const contributionMargin = sellingPricePerUnit - variableCostPerUnit;
  if (contributionMargin <= 0) return Infinity;
  
  return Math.ceil(fixedCosts / contributionMargin);
};

/**
 * Validate cost data
 */
export const validateCostData = (cost: number): boolean => {
  return typeof cost === 'number' && !isNaN(cost) && cost >= 0;
};

/**
 * Round cost to appropriate precision
 */
export const roundCost = (cost: number, precision: number = 2): number => {
  return Math.round(cost * Math.pow(10, precision)) / Math.pow(10, precision);
};