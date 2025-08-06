import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { DollarSign, TrendingUp, Calculator, AlertCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useRecipes } from '@/hooks/useRecipes';
import { useCostMonitoring } from '@/hooks/useRecipeCosts';
import { useRecipesRetry } from '@/hooks/useRetryQuery';
import { InlineError, NoRecipesState } from './ErrorStates';
import { formatCurrency, formatPercentage } from '@/utils/costUtils';

interface CostSummaryCardsProps {
  className?: string;
}

export const CostSummaryCards: React.FC<CostSummaryCardsProps> = ({ className }) => {
  // Buscar receitas do usuário
  const { data: recipesData, isLoading: recipesLoading, error: recipesError } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];

  // Monitoramento de custos
  const { data: costMonitoring, isLoading: costLoading, error: costError } = useCostMonitoring(recipes);
  
  // Retry functionality
  const { retry, canRetry } = useRecipesRetry();

  const isLoading = recipesLoading || costLoading;
  const hasError = recipesError || costError;

  // Calcular estatísticas
  const totalRecipes = recipes.length;
  const activeRecipes = recipes.filter(r => r.is_active !== false).length;
  const averageCost = costMonitoring?.averageCost || 0;
  const averageMargin = calculateAverageMargin(recipes);

  // Função para calcular margem média
  function calculateAverageMargin(recipes: any[]): number {
    if (recipes.length === 0) return 0;
    
    const recipesWithMargin = recipes.filter(r => r.cost_per_serving > 0);
    if (recipesWithMargin.length === 0) return 0;

    // Assumindo uma margem padrão de 200% para cálculo
    const totalMargin = recipesWithMargin.reduce((sum, recipe) => {
      const suggestedPrice = recipe.cost_per_serving * 3; // 200% margin
      const margin = ((suggestedPrice - recipe.cost_per_serving) / recipe.cost_per_serving) * 100;
      return sum + margin;
    }, 0);

    return totalMargin / recipesWithMargin.length;
  }

  // Estado de erro
  if (hasError) {
    return (
      <div className={className}>
        <InlineError 
          error={hasError}
          onRetry={canRetry ? () => retry(hasError) : undefined}
        />
      </div>
    );
  }

  // Estado de loading
  if (isLoading) {
    return (
      <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${className}`}>
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index} className="bg-gradient-card shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-6 w-16" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${className}`}>
      {/* Card de Custo Médio */}
      <Card className="bg-gradient-card shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brown-warm/10 rounded-lg">
              <DollarSign className="h-6 w-6 text-brown-warm" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Custo Médio por Porção</p>
              <p className="text-2xl font-bold text-brown-warm">
                {formatCurrency(averageCost)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Baseado em {activeRecipes} receitas ativas
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Card de Margem Média */}
      <Card className="bg-gradient-card shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Margem Média</p>
              <p className="text-2xl font-bold text-green-600">
                {formatPercentage(averageMargin, 0)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Potencial de lucro médio
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Card de Receitas Analisadas */}
      <Card className="bg-gradient-card shadow-card">
        <CardContent className="p-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Calculator className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Receitas Analisadas</p>
              <p className="text-2xl font-bold text-blue-600">
                {activeRecipes}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {totalRecipes === activeRecipes 
                  ? 'Todas as receitas ativas'
                  : `${totalRecipes - activeRecipes} inativas`
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Estado quando não há receitas */}
      {totalRecipes === 0 && !isLoading && (
        <div className="col-span-full">
          <div className="text-center py-8">
            <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Nenhuma receita encontrada. Crie receitas primeiro para ver as análises de custos.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};