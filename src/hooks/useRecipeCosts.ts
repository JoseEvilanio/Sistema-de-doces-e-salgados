// Custom hook for recipe cost calculations and tracking
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Recipe, RecipeIngredient, CostBreakdown, RecipeCostAnalysis } from '@/types/recipe';
import { CostCalculationService } from '@/services/costCalculationService';
import { 
  calculateRecipeTotalCost,
  calculateCostPerServing,
  generateCostBreakdown,
  calculateSuggestedPrice,
  findMostExpensiveIngredients
} from '@/utils/costUtils';

// Query keys for cost-related caching
export const costKeys = {
  all: ['costs'] as const,
  analysis: (recipeId: string) => [...costKeys.all, 'analysis', recipeId] as const,
  breakdown: (recipeId: string) => [...costKeys.all, 'breakdown', recipeId] as const,
  trends: (userId: string) => [...costKeys.all, 'trends', userId] as const,
  comparison: (recipeIds: string[]) => [...costKeys.all, 'comparison', recipeIds.sort()] as const,
};

/**
 * Hook for real-time cost calculation based on ingredients
 */
export const useRecipeCostCalculation = (
  ingredients: RecipeIngredient[],
  servings: number,
  profitMargin: number = 200
) => {
  return useMemo(() => {
    const totalCost = calculateRecipeTotalCost(ingredients);
    const costPerServing = calculateCostPerServing(totalCost, servings);
    const breakdown = generateCostBreakdown(ingredients);
    const suggestedPrice = calculateSuggestedPrice(costPerServing, profitMargin);
    const mostExpensive = findMostExpensiveIngredients(breakdown, 3);

    const analysis: RecipeCostAnalysis = {
      total_cost: totalCost,
      cost_per_serving: costPerServing,
      breakdown,
      suggested_price: suggestedPrice,
      profit_margin: profitMargin
    };

    return {
      totalCost,
      costPerServing,
      breakdown,
      suggestedPrice,
      mostExpensive,
      analysis,
      profitPerServing: suggestedPrice - costPerServing,
      totalProfit: (suggestedPrice - costPerServing) * servings,
      marginPercentage: costPerServing > 0 ? ((suggestedPrice - costPerServing) / costPerServing) * 100 : 0
    };
  }, [ingredients, servings, profitMargin]);
};

/**
 * Hook for comprehensive cost analysis of a recipe
 */
export const useRecipeCostAnalysis = (recipe: Recipe, profitMargin: number = 200) => {
  return useQuery({
    queryKey: costKeys.analysis(recipe.id),
    queryFn: () => {
      if (!recipe.ingredients) {
        return null;
      }

      const analysis = CostCalculationService.calculateRecipeCostAnalysis(
        recipe.ingredients,
        recipe.servings,
        profitMargin
      );

      // Add additional insights
      const insights = CostCalculationService.generateCostOptimizationSuggestions(
        recipe,
        analysis
      );

      return {
        ...analysis,
        insights,
        efficiency_score: analysis.cost_per_serving / recipe.servings,
        cost_per_100g: (analysis.total_cost / (recipe.servings * 150)) * 100, // Assuming 150g per serving
      };
    },
    enabled: !!recipe.ingredients && recipe.ingredients.length > 0,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
};

/**
 * Hook for comparing costs between multiple recipes
 */
export const useRecipeCostComparison = (recipes: Recipe[]) => {
  return useQuery({
    queryKey: costKeys.comparison(recipes.map(r => r.id)),
    queryFn: () => {
      if (recipes.length === 0) return [];

      return CostCalculationService.compareRecipeCosts(recipes);
    },
    enabled: recipes.length > 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

/**
 * Hook for tracking cost trends over time
 */
export const useCostTrends = (userId: string, timeRange: 'week' | 'month' | 'quarter' = 'month') => {
  return useQuery({
    queryKey: costKeys.trends(userId),
    queryFn: async () => {
      // Mock implementation - in real app, this would fetch historical data
      const mockTrends = {
        averageCostPerRecipe: [
          { date: '2024-01-01', cost: 8.50 },
          { date: '2024-01-08', cost: 8.75 },
          { date: '2024-01-15', cost: 8.25 },
          { date: '2024-01-22', cost: 9.00 },
          { date: '2024-01-29', cost: 8.80 },
        ],
        costByCategory: {
          'Bolos': { current: 12.50, previous: 11.80, change: 5.9 },
          'Cupcakes': { current: 8.75, previous: 9.20, change: -4.9 },
          'Doces': { current: 15.60, previous: 14.90, change: 4.7 },
          'Biscoitos': { current: 6.40, previous: 6.10, change: 4.9 },
        },
        ingredientPriceChanges: [
          { name: 'Chocolate em Pó', oldPrice: 0.012, newPrice: 0.015, change: 25 },
          { name: 'Manteiga', oldPrice: 0.007, newPrice: 0.008, change: 14.3 },
          { name: 'Açúcar Cristal', oldPrice: 0.002, newPrice: 0.003, change: 50 },
        ],
        totalSavingsOpportunity: 45.80,
        mostCostlyIngredients: [
          { name: 'Chocolate em Pó', totalCost: 125.40, recipes: 8 },
          { name: 'Manteiga', totalCost: 89.60, recipes: 12 },
          { name: 'Açúcar Cristal', totalCost: 67.20, recipes: 15 },
        ]
      };

      return mockTrends;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });
};

/**
 * Hook for batch cost calculations
 */
export const useBatchCostCalculation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      recipe: Recipe;
      batchQuantity: number;
      fixedCosts?: number;
    }) => {
      const { recipe, batchQuantity, fixedCosts = 0 } = params;
      
      return CostCalculationService.calculateBatchCosts(
        recipe,
        batchQuantity,
        fixedCosts
      );
    },
    onSuccess: (result, variables) => {
      // Cache the result for future use
      queryClient.setQueryData(
        [...costKeys.all, 'batch', variables.recipe.id, variables.batchQuantity],
        result
      );
    },
  });
};

/**
 * Hook for break-even analysis
 */
export const useBreakEvenAnalysis = () => {
  return useMutation({
    mutationFn: async (params: {
      recipe: Recipe;
      sellingPricePerServing: number;
      fixedCosts?: number;
    }) => {
      const { recipe, sellingPricePerServing, fixedCosts = 0 } = params;
      
      return CostCalculationService.calculateBreakEven(
        recipe,
        sellingPricePerServing,
        fixedCosts
      );
    },
  });
};

/**
 * Hook for seasonal cost adjustments
 */
export const useSeasonalCostAnalysis = () => {
  return useMutation({
    mutationFn: async (params: {
      recipe: Recipe;
      seasonalMultipliers: Record<string, number>;
    }) => {
      const { recipe, seasonalMultipliers } = params;
      
      return CostCalculationService.calculateSeasonalAdjustments(
        recipe,
        seasonalMultipliers
      );
    },
  });
};

/**
 * Hook for ingredient substitution impact analysis
 */
export const useSubstitutionImpact = () => {
  return useMutation({
    mutationFn: async (params: {
      originalIngredient: RecipeIngredient;
      substituteIngredient: RecipeIngredient;
      recipe: Recipe;
    }) => {
      const { originalIngredient, substituteIngredient, recipe } = params;
      
      return CostCalculationService.calculateSubstitutionImpact(
        originalIngredient,
        substituteIngredient,
        recipe
      );
    },
  });
};

/**
 * Hook for waste impact analysis
 */
export const useWasteImpactAnalysis = () => {
  return useMutation({
    mutationFn: async (params: {
      recipe: Recipe;
      wastePercentage: number;
    }) => {
      const { recipe, wastePercentage } = params;
      
      return CostCalculationService.calculateWasteImpact(
        recipe,
        wastePercentage
      );
    },
  });
};

/**
 * Hook for cost optimization suggestions
 */
export const useCostOptimizationSuggestions = (recipe: Recipe) => {
  return useQuery({
    queryKey: [...costKeys.all, 'optimization', recipe.id],
    queryFn: () => {
      if (!recipe.ingredients) return [];

      const analysis: RecipeCostAnalysis = {
        total_cost: recipe.total_cost,
        cost_per_serving: recipe.cost_per_serving,
        breakdown: generateCostBreakdown(recipe.ingredients),
        suggested_price: calculateSuggestedPrice(recipe.cost_per_serving, 200),
        profit_margin: 200
      };

      return CostCalculationService.generateCostOptimizationSuggestions(
        recipe,
        analysis
      );
    },
    enabled: !!recipe.ingredients && recipe.ingredients.length > 0,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
  });
};

/**
 * Hook for real-time cost monitoring
 */
export const useCostMonitoring = (recipes: Recipe[]) => {
  return useQuery({
    queryKey: [...costKeys.all, 'monitoring', recipes.map(r => r.id).sort()],
    queryFn: () => {
      const totalRecipes = recipes.length;
      const totalCost = recipes.reduce((sum, recipe) => sum + recipe.total_cost, 0);
      const averageCost = totalCost / totalRecipes;
      
      const costDistribution = recipes.reduce((acc, recipe) => {
        const range = getCostRange(recipe.cost_per_serving);
        acc[range] = (acc[range] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const highCostRecipes = recipes
        .filter(recipe => recipe.cost_per_serving > averageCost * 1.5)
        .sort((a, b) => b.cost_per_serving - a.cost_per_serving);

      const lowCostRecipes = recipes
        .filter(recipe => recipe.cost_per_serving < averageCost * 0.5)
        .sort((a, b) => a.cost_per_serving - b.cost_per_serving);

      return {
        totalRecipes,
        totalCost,
        averageCost,
        costDistribution,
        highCostRecipes: highCostRecipes.slice(0, 5),
        lowCostRecipes: lowCostRecipes.slice(0, 5),
        costEfficiencyScore: calculateCostEfficiencyScore(recipes),
        recommendations: generateCostRecommendations(recipes)
      };
    },
    enabled: recipes.length > 0,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

// Helper functions
const getCostRange = (cost: number): string => {
  if (cost < 1) return 'Muito Baixo (< R$1)';
  if (cost < 3) return 'Baixo (R$1-3)';
  if (cost < 5) return 'Médio (R$3-5)';
  if (cost < 10) return 'Alto (R$5-10)';
  return 'Muito Alto (> R$10)';
};

const calculateCostEfficiencyScore = (recipes: Recipe[]): number => {
  if (recipes.length === 0) return 0;
  
  const scores = recipes.map(recipe => {
    const costPerServing = recipe.cost_per_serving;
    const servings = recipe.servings;
    
    // Lower cost per serving and higher servings = better efficiency
    return (1 / costPerServing) * Math.log(servings + 1);
  });
  
  const averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return Math.min(100, averageScore * 20); // Scale to 0-100
};

const generateCostRecommendations = (recipes: Recipe[]): string[] => {
  const recommendations: string[] = [];
  
  if (recipes.length === 0) return recommendations;
  
  const averageCost = recipes.reduce((sum, r) => sum + r.cost_per_serving, 0) / recipes.length;
  const highCostCount = recipes.filter(r => r.cost_per_serving > averageCost * 1.5).length;
  const lowServingCount = recipes.filter(r => r.servings < 6).length;
  
  if (highCostCount > recipes.length * 0.3) {
    recommendations.push('Considere revisar receitas com custo alto para otimizar ingredientes');
  }
  
  if (lowServingCount > recipes.length * 0.5) {
    recommendations.push('Aumente o rendimento das receitas para melhor economia de escala');
  }
  
  recommendations.push('Monitore regularmente os preços dos ingredientes mais utilizados');
  
  return recommendations;
};