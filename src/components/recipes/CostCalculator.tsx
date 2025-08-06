// Real-time cost calculator component for recipes
import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Calculator, TrendingUp, DollarSign, Percent, AlertTriangle } from 'lucide-react';
import { 
  RecipeFormIngredient, 
  Ingredient,
  CostBreakdown,
  RecipeCostAnalysis 
} from '@/types/recipe';
import { useAllIngredients } from '@/hooks/useIngredients';
import { 
  calculateIngredientCost,
  generateCostBreakdown,
  calculateSuggestedPrice,
  formatCurrency,
  formatPercentage
} from '@/utils/costUtils';

interface CostCalculatorProps {
  ingredients: RecipeFormIngredient[];
  servings: number;
  profitMargin?: number;
  className?: string;
  onCostChange?: (totalCost: number, costPerServing: number) => void;
}

interface CostSummaryProps {
  totalCost: number;
  costPerServing: number;
  suggestedPrice: number;
  profitMargin: number;
  servings: number;
}

interface CostBreakdownProps {
  breakdown: CostBreakdown[];
  totalCost: number;
}

const CostSummary: React.FC<CostSummaryProps> = ({
  totalCost,
  costPerServing,
  suggestedPrice,
  profitMargin,
  servings
}) => {
  const profitAmount = suggestedPrice - costPerServing;
  const totalRevenue = suggestedPrice * servings;
  const totalProfit = profitAmount * servings;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Cost */}
      <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Calculator className="h-4 w-4 text-blue-600" />
          <span className="text-sm font-medium text-blue-800">Custo Total</span>
        </div>
        <p className="text-2xl font-bold text-blue-900">
          {formatCurrency(totalCost)}
        </p>
        <p className="text-xs text-blue-600 mt-1">
          {servings} porções
        </p>
      </div>

      {/* Cost per Serving */}
      <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg border">
        <div className="flex items-center justify-center gap-2 mb-2">
          <DollarSign className="h-4 w-4 text-orange-600" />
          <span className="text-sm font-medium text-orange-800">Custo/Porção</span>
        </div>
        <p className="text-2xl font-bold text-orange-900">
          {formatCurrency(costPerServing)}
        </p>
        <p className="text-xs text-orange-600 mt-1">
          por unidade
        </p>
      </div>

      {/* Suggested Price */}
      <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border">
        <div className="flex items-center justify-center gap-2 mb-2">
          <TrendingUp className="h-4 w-4 text-green-600" />
          <span className="text-sm font-medium text-green-800">Preço Sugerido</span>
        </div>
        <p className="text-2xl font-bold text-green-900">
          {formatCurrency(suggestedPrice)}
        </p>
        <p className="text-xs text-green-600 mt-1">
          {formatPercentage(profitMargin)} margem
        </p>
      </div>

      {/* Profit */}
      <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Percent className="h-4 w-4 text-purple-600" />
          <span className="text-sm font-medium text-purple-800">Lucro Total</span>
        </div>
        <p className="text-2xl font-bold text-purple-900">
          {formatCurrency(totalProfit)}
        </p>
        <p className="text-xs text-purple-600 mt-1">
          {formatCurrency(profitAmount)}/porção
        </p>
      </div>
    </div>
  );
};

const CostBreakdownComponent: React.FC<CostBreakdownProps> = ({ breakdown, totalCost }) => {
  const sortedBreakdown = [...breakdown].sort((a, b) => b.total_cost - a.total_cost);
  const maxCost = Math.max(...breakdown.map(item => item.total_cost));

  return (
    <div className="space-y-3">
      <h4 className="font-medium text-brown-warm">Breakdown por Ingrediente</h4>
      
      {sortedBreakdown.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Calculator className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p>Adicione ingredientes para ver o breakdown de custos</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedBreakdown.map((item, index) => (
            <div key={item.ingredient_id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{item.ingredient_name}</span>
                    <Badge variant="outline" className="text-xs">
                      {item.quantity} {item.unit}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatCurrency(item.cost_per_unit)}/{item.unit}
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="font-medium text-brown-warm">
                    {formatCurrency(item.total_cost)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatPercentage(item.percentage, 1)}
                  </div>
                </div>
              </div>
              
              <Progress 
                value={(item.total_cost / maxCost) * 100} 
                className="h-2"
              />
              
              {index < sortedBreakdown.length - 1 && (
                <Separator className="my-2" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const CostCalculator: React.FC<CostCalculatorProps> = ({
  ingredients,
  servings,
  profitMargin = 200,
  className,
  onCostChange
}) => {
  const { data: availableIngredients = [], isLoading } = useAllIngredients();

  // Calculate costs in real-time
  const costAnalysis = useMemo(() => {
    if (isLoading || !availableIngredients.length) {
      return {
        totalCost: 0,
        costPerServing: 0,
        breakdown: [],
        suggestedPrice: 0,
        hasInvalidIngredients: false,
        missingIngredients: []
      };
    }

    let totalCost = 0;
    const breakdown: CostBreakdown[] = [];
    const missingIngredients: string[] = [];

    ingredients.forEach(recipeIngredient => {
      const ingredient = availableIngredients.find(ing => ing.id === recipeIngredient.ingredient_id);
      
      if (!ingredient) {
        missingIngredients.push(recipeIngredient.ingredient_id);
        return;
      }

      const cost = calculateIngredientCost(ingredient, recipeIngredient.quantity, recipeIngredient.unit);
      totalCost += cost;

      breakdown.push({
        ingredient_id: ingredient.id,
        ingredient_name: ingredient.name,
        quantity: recipeIngredient.quantity,
        unit: recipeIngredient.unit,
        cost_per_unit: ingredient.cost_per_unit,
        total_cost: cost,
        percentage: 0 // Will be calculated after we have total
      });
    });

    // Calculate percentages
    breakdown.forEach(item => {
      item.percentage = totalCost > 0 ? (item.total_cost / totalCost) * 100 : 0;
    });

    const costPerServing = servings > 0 ? totalCost / servings : totalCost;
    const suggestedPrice = calculateSuggestedPrice(costPerServing, profitMargin);

    return {
      totalCost,
      costPerServing,
      breakdown,
      suggestedPrice,
      hasInvalidIngredients: missingIngredients.length > 0,
      missingIngredients
    };
  }, [ingredients, servings, profitMargin, availableIngredients, isLoading]);

  // Notify parent of cost changes
  React.useEffect(() => {
    onCostChange?.(costAnalysis.totalCost, costAnalysis.costPerServing);
  }, [costAnalysis.totalCost, costAnalysis.costPerServing, onCostChange]);

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-warm"></div>
            <span className="ml-2 text-muted-foreground">Calculando custos...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-brown-warm flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Análise de Custos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Warning for missing ingredients */}
        {costAnalysis.hasInvalidIngredients && (
          <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <span className="text-sm text-orange-800">
              Alguns ingredientes não foram encontrados. Verifique se todos os ingredientes estão cadastrados.
            </span>
          </div>
        )}

        {/* Cost Summary */}
        <CostSummary
          totalCost={costAnalysis.totalCost}
          costPerServing={costAnalysis.costPerServing}
          suggestedPrice={costAnalysis.suggestedPrice}
          profitMargin={profitMargin}
          servings={servings}
        />

        <Separator />

        {/* Cost Breakdown */}
        <CostBreakdownComponent
          breakdown={costAnalysis.breakdown}
          totalCost={costAnalysis.totalCost}
        />

        {/* Profitability Insights */}
        {costAnalysis.totalCost > 0 && (
          <>
            <Separator />
            <div className="space-y-3">
              <h4 className="font-medium text-brown-warm">Insights de Rentabilidade</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <div className="font-medium text-blue-800 mb-1">Margem de Contribuição</div>
                  <div className="text-blue-600">
                    {formatCurrency(costAnalysis.suggestedPrice - costAnalysis.costPerServing)} por porção
                  </div>
                </div>
                
                <div className="p-3 bg-green-50 rounded-lg">
                  <div className="font-medium text-green-800 mb-1">ROI por Receita</div>
                  <div className="text-green-600">
                    {formatPercentage(profitMargin)} de retorno
                  </div>
                </div>
              </div>

              {/* Cost efficiency tips */}
              {costAnalysis.breakdown.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="font-medium text-amber-800 mb-2">💡 Dica de Otimização</div>
                  <div className="text-sm text-amber-700">
                    {(() => {
                      const mostExpensive = costAnalysis.breakdown.reduce((max, item) => 
                        item.percentage > max.percentage ? item : max
                      );
                      
                      if (mostExpensive.percentage > 40) {
                        return `O ingrediente "${mostExpensive.ingredient_name}" representa ${formatPercentage(mostExpensive.percentage, 1)} do custo. Considere alternativas mais econômicas.`;
                      } else if (costAnalysis.breakdown.length > 10) {
                        return 'Esta receita tem muitos ingredientes. Considere simplificar para reduzir custos.';
                      } else {
                        return 'Os custos estão bem distribuídos entre os ingredientes.';
                      }
                    })()}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};