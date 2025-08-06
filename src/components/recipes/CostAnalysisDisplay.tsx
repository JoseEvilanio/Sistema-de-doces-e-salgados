// Advanced cost analysis display component
import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Percent, 
  Target, 
  AlertTriangle,
  Lightbulb,
  BarChart3,
  PieChart,
  Calculator,
  Zap
} from 'lucide-react';
import { RecipeWithDetails, CostBreakdown } from '@/types/recipe';
import { CostCalculationService } from '@/services/costCalculationService';
import { 
  formatCurrency, 
  formatPercentage,
  generateCostBreakdown,
  calculateSuggestedPrice,
  findMostExpensiveIngredients
} from '@/utils/costUtils';
import { cn } from '@/lib/utils';

interface CostAnalysisDisplayProps {
  recipe: RecipeWithDetails;
  profitMargin?: number;
  onProfitMarginChange?: (margin: number) => void;
  className?: string;
}

interface ProfitabilityMetricsProps {
  recipe: RecipeWithDetails;
  profitMargin: number;
}

interface CostOptimizationProps {
  recipe: RecipeWithDetails;
  breakdown: CostBreakdown[];
}

interface MarketAnalysisProps {
  recipe: RecipeWithDetails;
  suggestedPrice: number;
}

const ProfitabilityMetrics: React.FC<ProfitabilityMetricsProps> = ({ recipe, profitMargin }) => {
  const suggestedPrice = calculateSuggestedPrice(recipe.cost_per_serving, profitMargin);
  const profitPerServing = suggestedPrice - recipe.cost_per_serving;
  const totalProfit = profitPerServing * recipe.servings;
  const totalRevenue = suggestedPrice * recipe.servings;
  const breakEvenUnits = Math.ceil(10 / profitPerServing); // Assuming R$10 fixed costs

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
        <CardContent className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <DollarSign className="h-4 w-4 text-green-600" />
            <span className="text-sm font-medium text-green-800">Lucro/Porção</span>
          </div>
          <p className="text-2xl font-bold text-green-900">
            {formatCurrency(profitPerServing)}
          </p>
          <p className="text-xs text-green-600 mt-1">
            {formatPercentage(profitMargin)} margem
          </p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
        <CardContent className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            <span className="text-sm font-medium text-blue-800">Receita Total</span>
          </div>
          <p className="text-2xl font-bold text-blue-900">
            {formatCurrency(totalRevenue)}
          </p>
          <p className="text-xs text-blue-600 mt-1">
            {recipe.servings} porções
          </p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
        <CardContent className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Percent className="h-4 w-4 text-purple-600" />
            <span className="text-sm font-medium text-purple-800">Lucro Total</span>
          </div>
          <p className="text-2xl font-bold text-purple-900">
            {formatCurrency(totalProfit)}
          </p>
          <p className="text-xs text-purple-600 mt-1">
            {formatPercentage((totalProfit / totalRevenue) * 100, 1)} da receita
          </p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
        <CardContent className="p-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Target className="h-4 w-4 text-orange-600" />
            <span className="text-sm font-medium text-orange-800">Break-even</span>
          </div>
          <p className="text-2xl font-bold text-orange-900">
            {breakEvenUnits}
          </p>
          <p className="text-xs text-orange-600 mt-1">
            unidades para equilibrar
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

const CostOptimization: React.FC<CostOptimizationProps> = ({ recipe, breakdown }) => {
  const suggestions = useMemo(() => {
    return CostCalculationService.generateCostOptimizationSuggestions(recipe, {
      total_cost: recipe.total_cost,
      cost_per_serving: recipe.cost_per_serving,
      breakdown,
      suggested_price: calculateSuggestedPrice(recipe.cost_per_serving, 200),
      profit_margin: 200
    });
  }, [recipe, breakdown]);

  const mostExpensive = findMostExpensiveIngredients(breakdown, 3);

  return (
    <div className="space-y-6">
      {/* Most Expensive Ingredients */}
      <Card>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Ingredientes Mais Caros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {mostExpensive.map((ingredient, index) => (
              <div key={ingredient.ingredient_id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      #{index + 1}
                    </Badge>
                    <span className="font-medium">{ingredient.ingredient_name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-brown-warm">
                      {formatCurrency(ingredient.total_cost)}
                    </span>
                    <span className="text-sm text-muted-foreground ml-2">
                      ({formatPercentage(ingredient.percentage, 1)})
                    </span>
                  </div>
                </div>
                <Progress 
                  value={ingredient.percentage} 
                  className="h-2"
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Optimization Suggestions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            Sugestões de Otimização
          </CardTitle>
        </CardHeader>
        <CardContent>
          {suggestions.length > 0 ? (
            <div className="space-y-4">
              {suggestions.map((suggestion, index) => (
                <Alert key={index} className={cn(
                  suggestion.impact_level === 'high' && "border-red-200 bg-red-50",
                  suggestion.impact_level === 'medium' && "border-yellow-200 bg-yellow-50",
                  suggestion.impact_level === 'low' && "border-blue-200 bg-blue-50"
                )}>
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      "p-1 rounded-full",
                      suggestion.impact_level === 'high' && "bg-red-100",
                      suggestion.impact_level === 'medium' && "bg-yellow-100",
                      suggestion.impact_level === 'low' && "bg-blue-100"
                    )}>
                      {suggestion.type === 'ingredient_substitution' && <Zap className="h-3 w-3" />}
                      {suggestion.type === 'batch_optimization' && <TrendingUp className="h-3 w-3" />}
                      {suggestion.type === 'waste_reduction' && <Target className="h-3 w-3" />}
                      {suggestion.type === 'portion_adjustment' && <Calculator className="h-3 w-3" />}
                    </div>
                    <div className="flex-1">
                      <AlertDescription className="text-sm">
                        {suggestion.description}
                      </AlertDescription>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className={cn(
                          "text-xs",
                          suggestion.impact_level === 'high' && "text-red-600 border-red-300",
                          suggestion.impact_level === 'medium' && "text-yellow-600 border-yellow-300",
                          suggestion.impact_level === 'low' && "text-blue-600 border-blue-300"
                        )}>
                          {suggestion.impact_level === 'high' && 'Alto Impacto'}
                          {suggestion.impact_level === 'medium' && 'Médio Impacto'}
                          {suggestion.impact_level === 'low' && 'Baixo Impacto'}
                        </Badge>
                        <span className="text-xs text-green-600 font-medium">
                          Economia: {formatCurrency(suggestion.potential_savings)}
                        </span>
                      </div>
                    </div>
                  </div>
                </Alert>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <Lightbulb className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">
                Nenhuma sugestão de otimização disponível no momento
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const MarketAnalysis: React.FC<MarketAnalysisProps> = ({ recipe, suggestedPrice }) => {
  // Mock market data for demonstration
  const marketData = {
    averagePrice: suggestedPrice * 0.9,
    competitorPrices: [
      { name: 'Concorrente A', price: suggestedPrice * 0.85 },
      { name: 'Concorrente B', price: suggestedPrice * 1.1 },
      { name: 'Concorrente C', price: suggestedPrice * 0.95 },
    ],
    marketPosition: suggestedPrice > (suggestedPrice * 0.9) ? 'premium' : 'competitive'
  };

  const priceAdvantage = ((suggestedPrice - marketData.averagePrice) / marketData.averagePrice) * 100;

  return (
    <div className="space-y-6">
      {/* Market Position */}
      <Card>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <PieChart className="h-5 w-5" />
            Posição no Mercado
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-700 mb-1">Seu Preço</p>
              <p className="text-2xl font-bold text-blue-900">
                {formatCurrency(suggestedPrice)}
              </p>
            </div>
            
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-700 mb-1">Média do Mercado</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(marketData.averagePrice)}
              </p>
            </div>
            
            <div className={cn(
              "text-center p-4 rounded-lg",
              priceAdvantage > 0 ? "bg-red-50" : "bg-green-50"
            )}>
              <p className={cn(
                "text-sm mb-1",
                priceAdvantage > 0 ? "text-red-700" : "text-green-700"
              )}>
                Diferença
              </p>
              <p className={cn(
                "text-2xl font-bold",
                priceAdvantage > 0 ? "text-red-900" : "text-green-900"
              )}>
                {priceAdvantage > 0 ? '+' : ''}{formatPercentage(priceAdvantage, 1)}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <Badge 
              variant="outline" 
              className={cn(
                "text-sm px-3 py-1",
                marketData.marketPosition === 'premium' ? "text-purple-600 border-purple-300" : "text-green-600 border-green-300"
              )}
            >
              {marketData.marketPosition === 'premium' ? 'Posicionamento Premium' : 'Preço Competitivo'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Competitor Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="text-brown-warm">Análise da Concorrência</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {marketData.competitorPrices.map((competitor, index) => {
              const difference = ((competitor.price - suggestedPrice) / suggestedPrice) * 100;
              return (
                <div key={index} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <span className="font-medium">{competitor.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">
                      {formatCurrency(competitor.price)}
                    </span>
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-xs",
                        difference > 0 ? "text-red-600 border-red-300" : "text-green-600 border-green-300"
                      )}
                    >
                      {difference > 0 ? '+' : ''}{formatPercentage(difference, 1)}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Pricing Recommendations */}
      <Alert>
        <TrendingUp className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-medium">Recomendações de Preço:</p>
            <ul className="text-sm space-y-1 ml-4">
              {priceAdvantage > 10 && (
                <li>• Considere reduzir o preço para ser mais competitivo</li>
              )}
              {priceAdvantage < -5 && (
                <li>• Você pode aumentar o preço mantendo competitividade</li>
              )}
              <li>• Monitore regularmente os preços da concorrência</li>
              <li>• Considere o valor agregado do seu produto</li>
            </ul>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
};

export const CostAnalysisDisplay: React.FC<CostAnalysisDisplayProps> = ({
  recipe,
  profitMargin = 200,
  onProfitMarginChange,
  className
}) => {
  const breakdown = useMemo(() => {
    if (!recipe.ingredients) return [];
    return generateCostBreakdown(recipe.ingredients);
  }, [recipe.ingredients]);

  const suggestedPrice = calculateSuggestedPrice(recipe.cost_per_serving, profitMargin);

  return (
    <div className={cn("space-y-6", className)}>
      {/* Profitability Overview */}
      <ProfitabilityMetrics recipe={recipe} profitMargin={profitMargin} />

      {/* Detailed Analysis Tabs */}
      <Tabs defaultValue="optimization" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="optimization">Otimização</TabsTrigger>
          <TabsTrigger value="market">Mercado</TabsTrigger>
          <TabsTrigger value="scenarios">Cenários</TabsTrigger>
        </TabsList>

        <TabsContent value="optimization" className="space-y-4">
          <CostOptimization recipe={recipe} breakdown={breakdown} />
        </TabsContent>

        <TabsContent value="market" className="space-y-4">
          <MarketAnalysis recipe={recipe} suggestedPrice={suggestedPrice} />
        </TabsContent>

        <TabsContent value="scenarios" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-brown-warm">Análise de Cenários</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Calculator className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">
                  Análise de cenários será implementada em breve
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};