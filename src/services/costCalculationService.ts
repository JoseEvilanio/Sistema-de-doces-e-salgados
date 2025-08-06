// Service for advanced cost calculations and recipe scaling
import { 
  Recipe, 
  RecipeIngredient, 
  RecipeCostAnalysis, 
  ScaledRecipe,
  CostBreakdown 
} from '@/types/recipe';
import { 
  calculateRecipeTotalCost, 
  calculateCostPerServing, 
  generateCostBreakdown,
  calculateSuggestedPrice,
  calculateProfitMargin,
  scaleRecipeCosts
} from '@/utils/costUtils';
import { scaleRecipeIngredients } from '@/utils/recipeUtils';

export class CostCalculationService {
  /**
   * Calculate comprehensive cost analysis for a recipe
   */
  static calculateRecipeCostAnalysis(
    recipeIngredients: RecipeIngredient[],
    servings: number,
    suggestedMargin: number = 200
  ): RecipeCostAnalysis {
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
  }

  /**
   * Scale a recipe to a different number of servings
   */
  static scaleRecipe(recipe: Recipe, newServings: number): ScaledRecipe {
    if (newServings <= 0) {
      throw new Error('Número de porções deve ser maior que zero');
    }

    const scaleFactor = newServings / recipe.servings;
    const scaledIngredients = recipe.ingredients 
      ? scaleRecipeIngredients(recipe.ingredients, recipe.servings, newServings)
      : [];

    const { totalCost, costPerServing } = scaleRecipeCosts(
      recipe.total_cost,
      recipe.servings,
      newServings
    );

    // Scale time proportionally (with some logic for practicality)
    const scaleTime = (time?: number): number | undefined => {
      if (!time) return time;
      
      // For very small scale factors, don't reduce time too much
      if (scaleFactor < 0.5) {
        return Math.max(time * 0.7, time * scaleFactor);
      }
      
      // For large scale factors, increase time but not linearly
      if (scaleFactor > 2) {
        return time * (1 + (scaleFactor - 1) * 0.3);
      }
      
      return time * scaleFactor;
    };

    const scaledRecipe: ScaledRecipe = {
      ...recipe,
      servings: newServings,
      total_cost: totalCost,
      cost_per_serving: costPerServing,
      prep_time: Math.round(scaleTime(recipe.prep_time) || 0),
      cook_time: Math.round(scaleTime(recipe.cook_time) || 0),
      total_time: Math.round(scaleTime(recipe.total_time) || 0),
      original_servings: recipe.servings,
      scale_factor: scaleFactor,
      scaled_ingredients: scaledIngredients.map(ingredient => ({
        ...ingredient,
        original_quantity: ingredient.quantity / scaleFactor,
        scaled_quantity: ingredient.quantity
      }))
    };

    return scaledRecipe;
  }

  /**
   * Calculate profit margin for a given cost and selling price
   */
  static calculateProfitMargin(cost: number, sellingPrice: number): number {
    return calculateProfitMargin(cost, sellingPrice);
  }

  /**
   * Calculate suggested selling price based on cost and desired margin
   */
  static calculateSuggestedPrice(cost: number, marginPercentage: number): number {
    return calculateSuggestedPrice(cost, marginPercentage);
  }

  /**
   * Compare costs between multiple recipes
   */
  static compareRecipeCosts(recipes: Recipe[]): Array<Recipe & { 
    efficiency_score: number;
    cost_per_100g_equivalent: number;
  }> {
    if (recipes.length === 0) return [];

    // Calculate efficiency scores
    const recipesWithEfficiency = recipes.map(recipe => {
      // Efficiency score based on cost per serving and serving size
      const baseEfficiency = recipe.cost_per_serving;
      
      // Adjust for serving size (larger servings are generally more efficient)
      const servingSizeMultiplier = Math.log(recipe.servings + 1) / Math.log(10);
      
      // Calculate cost per 100g equivalent (rough estimation)
      const estimatedWeight = recipe.servings * 150; // Assume 150g per serving average
      const costPer100g = (recipe.total_cost / estimatedWeight) * 100;

      return {
        ...recipe,
        efficiency_score: baseEfficiency / servingSizeMultiplier,
        cost_per_100g_equivalent: costPer100g
      };
    });

    // Sort by efficiency (lower is better)
    return recipesWithEfficiency.sort((a, b) => a.efficiency_score - b.efficiency_score);
  }

  /**
   * Calculate batch production costs
   */
  static calculateBatchCosts(
    recipe: Recipe,
    batchQuantity: number,
    fixedCosts: number = 0
  ): {
    total_variable_cost: number;
    total_fixed_cost: number;
    total_cost: number;
    cost_per_unit: number;
    total_servings: number;
    economies_of_scale: number;
  } {
    const totalServings = recipe.servings * batchQuantity;
    const totalVariableCost = recipe.total_cost * batchQuantity;
    const totalCost = totalVariableCost + fixedCosts;
    const costPerUnit = totalCost / totalServings;

    // Calculate economies of scale (percentage savings compared to single recipe)
    const singleUnitCost = (recipe.total_cost + fixedCosts) / recipe.servings;
    const economiesOfScale = ((singleUnitCost - costPerUnit) / singleUnitCost) * 100;

    return {
      total_variable_cost: totalVariableCost,
      total_fixed_cost: fixedCosts,
      total_cost: totalCost,
      cost_per_unit: costPerUnit,
      total_servings: totalServings,
      economies_of_scale: Math.max(0, economiesOfScale)
    };
  }

  /**
   * Calculate break-even analysis
   */
  static calculateBreakEven(
    recipe: Recipe,
    sellingPricePerServing: number,
    fixedCosts: number = 0
  ): {
    break_even_units: number;
    break_even_batches: number;
    contribution_margin: number;
    contribution_margin_percentage: number;
  } {
    const variableCostPerServing = recipe.cost_per_serving;
    const contributionMargin = sellingPricePerServing - variableCostPerServing;
    
    if (contributionMargin <= 0) {
      return {
        break_even_units: Infinity,
        break_even_batches: Infinity,
        contribution_margin: contributionMargin,
        contribution_margin_percentage: 0
      };
    }

    const breakEvenUnits = Math.ceil(fixedCosts / contributionMargin);
    const breakEvenBatches = Math.ceil(breakEvenUnits / recipe.servings);
    const contributionMarginPercentage = (contributionMargin / sellingPricePerServing) * 100;

    return {
      break_even_units: breakEvenUnits,
      break_even_batches: breakEvenBatches,
      contribution_margin: contributionMargin,
      contribution_margin_percentage: contributionMarginPercentage
    };
  }

  /**
   * Calculate seasonal cost adjustments
   */
  static calculateSeasonalAdjustments(
    recipe: Recipe,
    seasonalMultipliers: Record<string, number>
  ): {
    base_cost: number;
    seasonal_costs: Record<string, {
      total_cost: number;
      cost_per_serving: number;
      cost_difference: number;
      percentage_change: number;
    }>;
  } {
    const baseCost = recipe.total_cost;
    const baseCostPerServing = recipe.cost_per_serving;
    const seasonalCosts: Record<string, any> = {};

    Object.entries(seasonalMultipliers).forEach(([season, multiplier]) => {
      const seasonalTotalCost = baseCost * multiplier;
      const seasonalCostPerServing = baseCostPerServing * multiplier;
      const costDifference = seasonalTotalCost - baseCost;
      const percentageChange = ((multiplier - 1) * 100);

      seasonalCosts[season] = {
        total_cost: seasonalTotalCost,
        cost_per_serving: seasonalCostPerServing,
        cost_difference: costDifference,
        percentage_change: percentageChange
      };
    });

    return {
      base_cost: baseCost,
      seasonal_costs: seasonalCosts
    };
  }

  /**
   * Calculate ingredient substitution impact
   */
  static calculateSubstitutionImpact(
    originalIngredient: RecipeIngredient,
    substituteIngredient: RecipeIngredient,
    recipe: Recipe
  ): {
    cost_difference: number;
    percentage_change: number;
    new_total_cost: number;
    new_cost_per_serving: number;
  } {
    const originalCost = originalIngredient.cost;
    const substituteCost = substituteIngredient.cost;
    const costDifference = substituteCost - originalCost;
    const percentageChange = originalCost > 0 ? (costDifference / originalCost) * 100 : 0;

    const newTotalCost = recipe.total_cost + costDifference;
    const newCostPerServing = newTotalCost / recipe.servings;

    return {
      cost_difference: costDifference,
      percentage_change: percentageChange,
      new_total_cost: newTotalCost,
      new_cost_per_serving: newCostPerServing
    };
  }

  /**
   * Calculate waste factor impact on costs
   */
  static calculateWasteImpact(
    recipe: Recipe,
    wastePercentage: number
  ): {
    waste_cost: number;
    adjusted_total_cost: number;
    adjusted_cost_per_serving: number;
    waste_impact_percentage: number;
  } {
    const wasteFactor = wastePercentage / 100;
    const wasteCost = recipe.total_cost * wasteFactor;
    const adjustedTotalCost = recipe.total_cost + wasteCost;
    const adjustedCostPerServing = adjustedTotalCost / recipe.servings;
    const wasteImpactPercentage = (wasteCost / recipe.total_cost) * 100;

    return {
      waste_cost: wasteCost,
      adjusted_total_cost: adjustedTotalCost,
      adjusted_cost_per_serving: adjustedCostPerServing,
      waste_impact_percentage: wasteImpactPercentage
    };
  }

  /**
   * Generate cost optimization suggestions
   */
  static generateCostOptimizationSuggestions(
    recipe: Recipe,
    costAnalysis: RecipeCostAnalysis
  ): Array<{
    type: 'ingredient_substitution' | 'portion_adjustment' | 'batch_optimization' | 'waste_reduction';
    description: string;
    potential_savings: number;
    impact_level: 'low' | 'medium' | 'high';
  }> {
    const suggestions: Array<any> = [];

    // Find most expensive ingredients for substitution suggestions
    const expensiveIngredients = costAnalysis.breakdown
      .filter(item => item.percentage > 20)
      .sort((a, b) => b.total_cost - a.total_cost);

    expensiveIngredients.forEach(ingredient => {
      if (ingredient.percentage > 30) {
        suggestions.push({
          type: 'ingredient_substitution',
          description: `Considere substituir ${ingredient.ingredient_name} por uma alternativa mais econômica. Este ingrediente representa ${ingredient.percentage.toFixed(1)}% do custo total.`,
          potential_savings: ingredient.total_cost * 0.2, // Assume 20% savings
          impact_level: 'high'
        });
      }
    });

    // Batch optimization suggestion
    if (recipe.servings < 10) {
      suggestions.push({
        type: 'batch_optimization',
        description: 'Considere produzir em lotes maiores para reduzir custos fixos por unidade.',
        potential_savings: recipe.total_cost * 0.15,
        impact_level: 'medium'
      });
    }

    // Waste reduction suggestion
    suggestions.push({
      type: 'waste_reduction',
      description: 'Implemente práticas de redução de desperdício para diminuir custos operacionais.',
      potential_savings: recipe.total_cost * 0.1,
      impact_level: 'medium'
    });

    // Portion adjustment suggestion
    if (recipe.cost_per_serving > 5) {
      suggestions.push({
        type: 'portion_adjustment',
        description: 'Considere ajustar o tamanho das porções para otimizar a relação custo-benefício.',
        potential_savings: recipe.cost_per_serving * 0.1,
        impact_level: 'low'
      });
    }

    return suggestions.sort((a, b) => b.potential_savings - a.potential_savings);
  }
}