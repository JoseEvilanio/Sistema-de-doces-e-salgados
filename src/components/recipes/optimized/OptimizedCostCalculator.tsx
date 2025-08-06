// Performance-optimized cost calculator component
import React, { memo, useMemo, useCallback, useRef, useEffect } from 'react';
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

interface OptimizedCostCalculatorProps {
  ingredients: RecipeFormIngredient[];
  servings: number;
  profitMargin?: number;
  className?: string;
  onCostChange?: (totalCost: number, costPerServing: number) => void;
  enableProfiling?: boolean;
}

// Memoized cost summary component
const CostSummary = memo<{
  totalCost: number;
  costPerServing: number;
  suggestedPrice: number;
  profitMargin: number;
  servings: number;
}>(({ totalCost, costPerServing, suggestedPrice, profitMargin, servings }) => {
  const profitAmount = useMemo(() => suggestedPrice - costPerServing, [suggestedPrice, costPerServing]);
  const totalRevenue = useMemo(() => suggestedPrice * servings, [suggestedPrice, servings]);
  const totalProfit = useMemo(() => profitAmount * servings, [profitAmount, servings]);

  // Memoized summary cards to prevent unnecessary re-renders
  const summaryCards = useMemo(() => [
    {
      key: 'total-cost',
      icon: Calculator,
      label: 'Custo Total',
      value: formatCurrency(totalCost),
      subtitle: `${servings} porções`,
      gradient: 'from-blue-50 to-blue-100',
      iconColor: 'text-blue-600',
      textColor: 'text-blue-800',
      subtitleColor: 'text-blue-600'
    },
    {
      key: 'cost-per-serving',
      icon: DollarSign,
      label: 'Custo/Porção',
      value: formatCurrency(costPerServing),
      subtitle: 'por unidade',
      gradient: 'from-orange-50 to-orange-100',
      iconColor: 'text-orange-600',
      textColor: 'text-orange-800',
      subtitleColor: 'text-orange-600'
    },
    {
      key: 'suggested-price',
      icon: TrendingUp,
      label: 'Preço Sugerido',
      value: formatCurrency(suggestedPrice),
      subtitle: `${formatPercentage(profitMargin)} margem`,
      gradient: 'from-green-50 to-green-100',
      iconColor: 'text-green-600',
      textColor: 'text-green-800',
      subtitleColor: 'text-green-600'
    },
    {
      key: 'total-profit',
      icon: Percent,
      label: 'Lucro Total',
      value: formatCurrency(totalProfit),
      subtitle: `${formatCurrency(profitAmount)}/porção`,
      gradient: 'from-purple-50 to-purple-100',
      iconColor: 'text-purple-600',
      textColor: 'text-purple-800',
      subtitleColor: 'text-purple-600'
    }
  ], [totalCost, costPerServing, suggestedPrice, profitMargin, servings, totalProfit, profitAmount]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {summaryCards.map((card) => {
        const IconComponent = card.icon;
        return (
          <div 
            key={card.key}
            className={`text-center p-4 bg-gradient-to-br ${card.gradient} rounded-lg border`}
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <IconComponent className={`h-4 w-4 ${card.iconColor}`} />
              <span className={`text-sm font-medium ${card.textColor}`}>
                {card.label}
              </span>
            </div>
            <p className={`text-2xl font-bold ${card.textColor}`}>
              {card.value}
            </p>
            <p className={`text-xs ${card.subtitleColor} mt-1`}>
              {card.subtitle}
            </p>
          </div>
        );
      })}
    </div>
  );
});

CostSummary.displayName = 'CostSummary';

// Memoized cost breakdown component with virtualization for large lists
const CostBreakdown = memo<{
  breakdown: CostBreakdown[];
  totalCost: number;
}>(({ breakdown, totalCost }) => {
  const sortedBreakdown = useMemo(() => 
    [...breakdown].sort((a, b) => b.total_cost - a.total_cost),
    [breakdown]
  );
  
  const maxCost = useMemo(() => 
    Math.max(...breakdown.map(item => item.total_cost)),
    [breakdown]
  );

  // Virtualization for large ingredient lists (only render visible items)
  const [visibleItems, setVisibleItems] = React.useState(10);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleShowMore = useCallback(() => {
    setVisibleItems(prev => Math.min(prev + 10, sortedBreakdown.length));
  }, [sortedBreakdown.length]);

  const visibleBreakdown = useMemo(() => 
    sortedBreakdown.slice(0, visibleItems),
    [sortedBreakdown, visibleItems]
  );

  if (sortedBreakdown.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Calculator className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>Adicione ingredientes para ver o breakdown de custos</p>
      </div>
    );
  }

  return (
    <div className="space-y-3" ref={containerRef}>
      <h4 className="font-medium text-brown-warm">Breakdown por Ingrediente</h4>
      
      <div className="space-y-2">
        {visibleBreakdown.map((item, index) => (
          <div key={`${item.ingredient_id}-${index}`} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">
                    {item.ingredient_name}
                  </span>
                  <Badge variant="outline" className="text-xs shrink-0">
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
            
            {index < visibleBreakdown.length - 1 && (
              <Separator className="my-2" />
            )}
          </div>
        ))}
        
        {visibleItems < sortedBreakdown.length && (
          <div className="text-center pt-2">
            <button
              onClick={handleShowMore}
              className="text-sm text-brown-warm hover:text-brown-warm/80 underline"
            >
              Mostrar mais {Math.min(10, sortedBreakdown.length - visibleItems)} ingredientes
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

CostBreakdown.displayName = 'CostBreakdown';

// Memoized profitability insights component
const ProfitabilityInsights = memo<{
  breakdown: CostBreakdown[];
  totalCost: number;
  profitMargin: number;
  suggestedPrice: number;
  costPerServing: number;
}>(({ breakdown, totalCost, profitMargin, suggestedPrice, costPerServing }) => {
  const insights = useMemo(() => {
    if (breakdown.length === 0) return null;

    const mostExpensive = breakdown.reduce((max, item) => 
      item.percentage > max.percentage ? item : max
    );

    let optimizationTip = '';
    if (mostExpensive.percentage > 40) {
      optimizationTip = `O ingrediente "${mostExpensive.ingredient_name}" representa ${formatPercentage(mostExpensive.percentage, 1)} do custo. Considere alternativas mais econômicas.`;
    } else if (breakdown.length > 10) {
      optimizationTip = 'Esta receita tem muitos ingredientes. Considere simplificar para reduzir custos.';
    } else {
      optimizationTip = 'Os custos estão bem distribuídos entre os ingredientes.';
    }

    return {
      marginContribution: suggestedPrice - costPerServing,
      roi: profitMargin,
      optimizationTip
    };
  }, [breakdown, suggestedPrice, costPerServing, profitMargin]);

  if (!insights || totalCost === 0) return null;

  return (
    <div className="space-y-3">
      <h4 className="font-medium text-brown-warm">Insights de Rentabilidade</h4>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div className="p-3 bg-blue-50 rounded-lg">
          <div className="font-medium text-blue-800 mb-1">Margem de Contribuição</div>
          <div className="text-blue-600">
            {formatCurrency(insights.marginContribution)} por porção
          </div>
        </div>
        
        <div className="p-3 bg-green-50 rounded-lg">
          <div className="font-medium text-green-800 mb-1">ROI por Receita</div>
          <div className="text-green-600">
            {formatPercentage(insights.roi)} de retorno
          </div>
        </div>
      </div>

      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <div className="font-medium text-amber-800 mb-2">💡 Dica de Otimização</div>
        <div className="text-sm text-amber-700">
          {insights.optimizationTip}
        </div>
      </div>
    </div>
  );
});

ProfitabilityInsights.displayName = 'ProfitabilityInsights';

export const OptimizedCostCalculator = memo<OptimizedCostCalculatorProps>(({
  ingredients,
  servings,
  profitMargin = 200,
  className,
  onCostChange,
  enableProfiling = false
}) => {
  const { data: availableIngredients = [], isLoading } = useAllIngredients();
  const renderStartTime = useRef<number>();

  // Performance profiling
  if (enableProfiling && process.env.NODE_ENV === 'development') {
    renderStartTime.current = performance.now();
  }

  // Memoized cost analysis with dependency optimization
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

    // Use Map for O(1) ingredient lookup instead of O(n) find
    const ingredientMap = useMemo(() => 
      new Map(availableIngredients.map(ing => [ing.id, ing])),
      [availableIngredients]
    );

    ingredients.forEach(recipeIngredient => {
      const ingredient = ingredientMap.get(recipeIngredient.ingredient_id);
      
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

    // Calculate percentages in a separate pass for better performance
    if (totalCost > 0) {
      breakdown.forEach(item => {
        item.percentage = (item.total_cost / totalCost) * 100;
      });
    }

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

  // Debounced cost change notification to prevent excessive parent re-renders
  const debouncedOnCostChange = useRef<NodeJS.Timeout>();
  
  useEffect(() => {
    if (onCostChange) {
      if (debouncedOnCostChange.current) {
        clearTimeout(debouncedOnCostChange.current);
      }
      
      debouncedOnCostChange.current = setTimeout(() => {
        onCostChange(costAnalysis.totalCost, costAnalysis.costPerServing);
      }, 100); // 100ms debounce
    }

    return () => {
      if (debouncedOnCostChange.current) {
        clearTimeout(debouncedOnCostChange.current);
      }
    };
  }, [costAnalysis.totalCost, costAnalysis.costPerServing, onCostChange]);

  // Performance logging
  useEffect(() => {
    if (enableProfiling && process.env.NODE_ENV === 'development' && renderStartTime.current) {
      const endTime = performance.now();
      console.log(`CostCalculator render time: ${endTime - renderStartTime.current}ms`);
    }
  });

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
        <CostBreakdown
          breakdown={costAnalysis.breakdown}
          totalCost={costAnalysis.totalCost}
        />

        {/* Profitability Insights */}
        {costAnalysis.totalCost > 0 && (
          <>
            <Separator />
            <ProfitabilityInsights
              breakdown={costAnalysis.breakdown}
              totalCost={costAnalysis.totalCost}
              profitMargin={profitMargin}
              suggestedPrice={costAnalysis.suggestedPrice}
              costPerServing={costAnalysis.costPerServing}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
});

OptimizedCostCalculator.displayName = 'OptimizedCostCalculator';

// Performance comparison wrapper
export const CostCalculatorPerformanceWrapper = memo<OptimizedCostCalculatorProps>(
  (props) => <OptimizedCostCalculator {...props} enableProfiling />
);

CostCalculatorPerformanceWrapper.displayName = 'CostCalculatorPerformanceWrapper';