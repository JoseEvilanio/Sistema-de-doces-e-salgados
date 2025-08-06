import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calculator, AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useRecipes } from '@/hooks/useRecipes';
import { useRecipeCostCalculation } from '@/hooks/useRecipeCosts';
import { useRecipesRetry } from '@/hooks/useRetryQuery';
import { useDebounce, useMemoizedCalculation, usePerformanceMonitor } from '@/hooks/usePerformance';
import { ErrorState, NoRecipesState, InlineError } from './ErrorStates';
import { Recipe } from '@/types/recipe';
import { formatCurrency } from '@/utils/costUtils';

interface CostCalculationResult {
  totalCost: number;
  costPerServing: number;
  suggestedPrice: number;
  totalProfit: number;
  profitMargin: number;
  profitPerServing: number;
  marginPercentage: number;
}

interface CostCalculatorProps {
  onCalculationComplete?: (result: CostCalculationResult) => void;
  className?: string;
}

export const CostCalculator: React.FC<CostCalculatorProps> = React.memo(({
  onCalculationComplete,
  className
}) => {
  // Performance monitoring
  const { logPerformance } = usePerformanceMonitor('CostCalculator');

  // Estados locais
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [profitMargin, setProfitMargin] = useState<number>(200);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  // Debounced values for performance
  const debouncedQuantity = useDebounce(quantity, 300);
  const debouncedProfitMargin = useDebounce(profitMargin, 500);

  // Buscar receitas do usuário
  const { data: recipesData, isLoading: recipesLoading, error: recipesError } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];
  
  // Retry functionality
  const { retry, canRetry, isRetrying } = useRecipesRetry();

  // Cálculo de custos em tempo real com valores debounced
  const costCalculation = useRecipeCostCalculation(
    selectedRecipe?.ingredients || [],
    selectedRecipe ? selectedRecipe.servings * debouncedQuantity : 0,
    debouncedProfitMargin
  );

  // Memoized recipe selection
  const memoizedSelectedRecipe = useMemoizedCalculation(() => {
    if (selectedRecipeId && recipes.length > 0) {
      return recipes.find(r => r.id === selectedRecipeId) || null;
    }
    return null;
  }, [selectedRecipeId, recipes]);

  // Atualizar receita selecionada quando o ID muda
  useEffect(() => {
    setSelectedRecipe(memoizedSelectedRecipe);
    if (memoizedSelectedRecipe) {
      logPerformance('Recipe Selection');
    }
  }, [memoizedSelectedRecipe, logPerformance]);

  // Memoized calculation result
  const calculationResult = useMemoizedCalculation(() => {
    if (!selectedRecipe || !costCalculation) return null;
    
    return {
      totalCost: costCalculation.totalCost * debouncedQuantity,
      costPerServing: costCalculation.costPerServing,
      suggestedPrice: costCalculation.suggestedPrice,
      totalProfit: costCalculation.totalProfit * debouncedQuantity,
      profitMargin: debouncedProfitMargin,
      profitPerServing: costCalculation.profitPerServing,
      marginPercentage: costCalculation.marginPercentage
    };
  }, [selectedRecipe, costCalculation, debouncedQuantity, debouncedProfitMargin]);

  // Notificar resultado do cálculo
  useEffect(() => {
    if (calculationResult && onCalculationComplete) {
      onCalculationComplete(calculationResult);
      logPerformance('Calculation Complete');
    }
  }, [calculationResult, onCalculationComplete, logPerformance]);

  // Memoized handlers
  const handleRecipeSelect = useCallback((recipeId: string) => {
    setSelectedRecipeId(recipeId);
    logPerformance('Recipe Select');
  }, [logPerformance]);

  const handleQuantityChange = useCallback((value: string) => {
    const numValue = parseInt(value) || 1;
    setQuantity(Math.max(1, numValue));
  }, []);

  const handleMarginChange = useCallback((value: string) => {
    const numValue = parseFloat(value) || 0;
    setProfitMargin(Math.max(0, numValue));
  }, []);

  const handleCalculate = useCallback(() => {
    // O cálculo já é feito automaticamente via useEffect
    // Este handler pode ser usado para validações adicionais ou analytics
    if (!selectedRecipe) {
      return;
    }
    logPerformance('Manual Calculate');
  }, [selectedRecipe, logPerformance]);

  // Estados de erro e loading
  if (recipesError) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Calculadora de Custos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <InlineError 
            error={recipesError}
            onRetry={canRetry ? () => retry(recipesError) : undefined}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`${className} bg-gradient-card shadow-card sticky top-6`}>
      <CardHeader>
        <CardTitle className="text-brown-warm flex items-center gap-2">
          <Calculator className="h-5 w-5" />
          Calculadora de Custos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Seleção de Receita */}
        <div>
          <Label htmlFor="receita">Receita</Label>
          <Select 
            value={selectedRecipeId} 
            onValueChange={handleRecipeSelect}
            disabled={recipesLoading}
          >
            <SelectTrigger>
              <SelectValue 
                placeholder={
                  recipesLoading 
                    ? "Carregando receitas..." 
                    : recipes.length === 0 
                      ? "Nenhuma receita encontrada"
                      : "Selecionar receita"
                } 
              />
            </SelectTrigger>
            <SelectContent>
              {recipes.map((recipe) => (
                <SelectItem key={recipe.id} value={recipe.id}>
                  {recipe.name} ({recipe.servings} porções)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(recipesLoading || isRetrying) && (
            <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" />
              {isRetrying ? 'Tentando novamente...' : 'Carregando receitas...'}
            </div>
          )}
        </div>

        {/* Quantidade a Produzir */}
        <div>
          <Label htmlFor="quantidade">Quantidade de Lotes</Label>
          <Input 
            id="quantidade" 
            type="number" 
            min="1"
            value={quantity}
            onChange={(e) => handleQuantityChange(e.target.value)}
            placeholder="1" 
          />
          {selectedRecipe && (
            <p className="text-xs text-muted-foreground mt-1">
              Total: {selectedRecipe.servings * debouncedQuantity} porções
            </p>
          )}
        </div>

        {/* Margem de Lucro */}
        <div>
          <Label htmlFor="margem">Margem de Lucro (%)</Label>
          <Input 
            id="margem" 
            type="number" 
            min="0"
            step="10"
            value={profitMargin}
            onChange={(e) => handleMarginChange(e.target.value)}
            placeholder="200" 
          />
        </div>

        {/* Botão Calcular */}
        <Button 
          variant="default" 
          className="w-full gap-2"
          onClick={handleCalculate}
          disabled={!selectedRecipe || recipesLoading}
        >
          <Calculator className="h-4 w-4" />
          {recipesLoading ? 'Carregando...' : 'Calcular'}
        </Button>

        {/* Resultados */}
        {calculationResult && (
          <div className="pt-4 border-t space-y-2">
            <div className="flex justify-between">
              <span className="text-sm">Custo Total:</span>
              <span className="font-medium text-brown-warm">
                {formatCurrency(calculationResult.totalCost)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Custo por Porção:</span>
              <span className="font-medium">
                {formatCurrency(calculationResult.costPerServing)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Preço Sugerido:</span>
              <span className="font-medium text-green-600">
                {formatCurrency(calculationResult.suggestedPrice)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Lucro por Porção:</span>
              <span className="font-medium text-green-600">
                {formatCurrency(calculationResult.profitPerServing)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Lucro Total:</span>
              <span className="font-medium text-green-600">
                {formatCurrency(calculationResult.totalProfit)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Margem Efetiva:</span>
              <span className="font-medium text-blue-600">
                {calculationResult.marginPercentage.toFixed(1)}%
              </span>
            </div>
          </div>
        )}

        {/* Estado quando nenhuma receita está selecionada */}
        {!selectedRecipe && !recipesLoading && recipes.length > 0 && (
          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground text-center">
              Selecione uma receita para ver os cálculos
            </p>
          </div>
        )}

        {/* Estado quando não há receitas */}
        {!recipesLoading && recipes.length === 0 && (
          <div className="pt-4 border-t">
            <div className="text-center py-4">
              <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Você precisa criar receitas primeiro para usar a calculadora de custos.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
});