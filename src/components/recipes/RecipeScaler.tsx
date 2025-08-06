// Recipe scaler component for adjusting recipe quantities
import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Calculator, 
  Users, 
  TrendingUp, 
  TrendingDown, 
  RotateCcw, 
  Copy,
  AlertTriangle,
  Info
} from 'lucide-react';
import { Recipe, RecipeWithDetails, ScaledRecipe } from '@/types/recipe';
import { CostCalculationService } from '@/services/costCalculationService';
import { formatQuantity, formatTime } from '@/utils/recipeUtils';
import { formatCurrency, formatPercentage } from '@/utils/costUtils';
import { cn } from '@/lib/utils';

interface RecipeScalerProps {
  recipe: RecipeWithDetails;
  onScaledRecipeChange?: (scaledRecipe: ScaledRecipe) => void;
  onCreateScaledRecipe?: (scaledRecipe: ScaledRecipe) => void;
  className?: string;
}

interface ScalePresetProps {
  label: string;
  servings: number;
  isActive: boolean;
  onClick: () => void;
}

const ScalePreset: React.FC<ScalePresetProps> = ({ label, servings, isActive, onClick }) => (
  <Button
    variant={isActive ? "default" : "outline"}
    size="sm"
    onClick={onClick}
    className={cn("flex-1", isActive && "bg-brown-warm hover:bg-brown-warm/90")}
  >
    {label}
    <span className="ml-1 text-xs opacity-75">({servings})</span>
  </Button>
);

export const RecipeScaler: React.FC<RecipeScalerProps> = ({
  recipe,
  onScaledRecipeChange,
  onCreateScaledRecipe,
  className
}) => {
  const [newServings, setNewServings] = useState(recipe.servings);
  const [customServings, setCustomServings] = useState('');

  // Calculate scaled recipe
  const scaledRecipe = useMemo(() => {
    if (newServings <= 0 || newServings === recipe.servings) {
      return null;
    }

    try {
      return CostCalculationService.scaleRecipe(recipe, newServings);
    } catch (error) {
      console.error('Error scaling recipe:', error);
      return null;
    }
  }, [recipe, newServings]);

  // Notify parent of changes
  React.useEffect(() => {
    if (scaledRecipe) {
      onScaledRecipeChange?.(scaledRecipe);
    }
  }, [scaledRecipe, onScaledRecipeChange]);

  const scaleFactor = newServings / recipe.servings;
  const isScalingUp = scaleFactor > 1;
  const isScalingDown = scaleFactor < 1;

  // Preset serving sizes
  const presets = [
    { label: '1/2', servings: Math.max(1, Math.floor(recipe.servings / 2)) },
    { label: 'Original', servings: recipe.servings },
    { label: '2x', servings: recipe.servings * 2 },
    { label: '3x', servings: recipe.servings * 3 },
  ];

  const handlePresetClick = (servings: number) => {
    setNewServings(servings);
    setCustomServings('');
  };

  const handleCustomServingsChange = (value: string) => {
    setCustomServings(value);
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue > 0) {
      setNewServings(numValue);
    }
  };

  const handleReset = () => {
    setNewServings(recipe.servings);
    setCustomServings('');
  };

  const handleCreateScaledRecipe = () => {
    if (scaledRecipe) {
      onCreateScaledRecipe?.(scaledRecipe);
    }
  };

  // Warnings for extreme scaling
  const getScalingWarnings = () => {
    const warnings = [];
    
    if (scaleFactor < 0.25) {
      warnings.push('Escala muito pequena pode afetar a precisão das medidas');
    }
    
    if (scaleFactor > 5) {
      warnings.push('Escala muito grande pode exigir ajustes no tempo de cozimento');
    }
    
    if (recipe.ingredients?.some(ing => ing.quantity * scaleFactor < 0.1)) {
      warnings.push('Algumas quantidades ficaram muito pequenas para medir com precisão');
    }
    
    return warnings;
  };

  const warnings = getScalingWarnings();

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Escalar Receita
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Current vs New Servings */}
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Porções Originais</p>
              <p className="text-2xl font-bold text-brown-warm">{recipe.servings}</p>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700 mb-1">Novas Porções</p>
              <p className="text-2xl font-bold text-blue-800">{newServings}</p>
            </div>
          </div>

          {/* Scale Factor */}
          {scaleFactor !== 1 && (
            <div className="text-center p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border">
              <div className="flex items-center justify-center gap-2 mb-1">
                {isScalingUp ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-orange-600" />
                )}
                <span className="text-sm font-medium">
                  Fator de Escala: {scaleFactor.toFixed(2)}x
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {isScalingUp ? 'Aumentando' : 'Diminuindo'} a receita em {formatPercentage(Math.abs((scaleFactor - 1) * 100), 0)}
              </p>
            </div>
          )}

          {/* Preset Buttons */}
          <div className="space-y-2">
            <Label>Escalas Rápidas</Label>
            <div className="grid grid-cols-4 gap-2">
              {presets.map((preset) => (
                <ScalePreset
                  key={preset.label}
                  label={preset.label}
                  servings={preset.servings}
                  isActive={newServings === preset.servings}
                  onClick={() => handlePresetClick(preset.servings)}
                />
              ))}
            </div>
          </div>

          {/* Custom Servings Input */}
          <div className="space-y-2">
            <Label htmlFor="custom-servings">Porções Personalizadas</Label>
            <div className="flex gap-2">
              <Input
                id="custom-servings"
                type="number"
                min="1"
                max="1000"
                value={customServings}
                onChange={(e) => handleCustomServingsChange(e.target.value)}
                placeholder={`Ex: ${recipe.servings * 2}`}
                className="flex-1"
              />
              <Button variant="outline" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Actions */}
          {scaledRecipe && (
            <div className="flex gap-2 pt-2">
              <Button onClick={handleCreateScaledRecipe} className="flex-1">
                <Copy className="h-4 w-4 mr-2" />
                Criar Receita Escalada
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Warnings */}
      {warnings.length > 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-1">
              {warnings.map((warning, index) => (
                <p key={index} className="text-sm">• {warning}</p>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Scaled Recipe Preview */}
      {scaledRecipe && (
        <div className="space-y-4">
          {/* Cost Comparison */}
          <Card>
            <CardHeader>
              <CardTitle className="text-brown-warm">Comparação de Custos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Custo Total</p>
                  <p className="text-lg font-bold text-brown-warm">
                    {formatCurrency(scaledRecipe.total_cost)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    vs {formatCurrency(recipe.total_cost)}
                  </p>
                </div>
                
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Custo/Porção</p>
                  <p className="text-lg font-bold text-green-600">
                    {formatCurrency(scaledRecipe.cost_per_serving)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    vs {formatCurrency(recipe.cost_per_serving)}
                  </p>
                </div>
                
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Diferença</p>
                  <p className={cn(
                    "text-lg font-bold",
                    scaledRecipe.total_cost > recipe.total_cost ? "text-red-600" : "text-green-600"
                  )}>
                    {scaledRecipe.total_cost > recipe.total_cost ? '+' : ''}
                    {formatCurrency(scaledRecipe.total_cost - recipe.total_cost)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatPercentage(((scaledRecipe.total_cost - recipe.total_cost) / recipe.total_cost) * 100, 1)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Time Adjustments */}
          {(scaledRecipe.prep_time !== recipe.prep_time || scaledRecipe.cook_time !== recipe.cook_time) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-brown-warm">Ajustes de Tempo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {scaledRecipe.prep_time !== recipe.prep_time && (
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-700 mb-1">Tempo de Preparo</p>
                      <p className="text-lg font-bold text-blue-800">
                        {formatTime(scaledRecipe.prep_time || 0)}
                      </p>
                      <p className="text-xs text-blue-600">
                        vs {formatTime(recipe.prep_time || 0)}
                      </p>
                    </div>
                  )}
                  
                  {scaledRecipe.cook_time !== recipe.cook_time && (
                    <div className="text-center p-3 bg-orange-50 rounded-lg">
                      <p className="text-sm text-orange-700 mb-1">Tempo de Cozimento</p>
                      <p className="text-lg font-bold text-orange-800">
                        {formatTime(scaledRecipe.cook_time || 0)}
                      </p>
                      <p className="text-xs text-orange-600">
                        vs {formatTime(recipe.cook_time || 0)}
                      </p>
                    </div>
                  )}
                  
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <p className="text-sm text-green-700 mb-1">Tempo Total</p>
                    <p className="text-lg font-bold text-green-800">
                      {formatTime(scaledRecipe.total_time || 0)}
                    </p>
                    <p className="text-xs text-green-600">
                      vs {formatTime(recipe.total_time || 0)}
                    </p>
                  </div>
                </div>
                
                <Alert className="mt-4">
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Os tempos são estimativas. Ajuste conforme necessário baseado na sua experiência.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          )}

          {/* Scaled Ingredients */}
          <Card>
            <CardHeader>
              <CardTitle className="text-brown-warm">Ingredientes Escalados</CardTitle>
            </CardHeader>
            <CardContent>
              {scaledRecipe.scaled_ingredients && scaledRecipe.scaled_ingredients.length > 0 ? (
                <div className="space-y-3">
                  {scaledRecipe.scaled_ingredients.map((ingredient, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium">
                          {ingredient.ingredient?.name || 'Ingrediente desconhecido'}
                        </h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                          <span className="font-medium text-blue-600">
                            {formatQuantity(ingredient.scaled_quantity, ingredient.unit)}
                          </span>
                          <span className="text-muted-foreground">
                            (era {formatQuantity(ingredient.original_quantity, ingredient.unit)})
                          </span>
                          {ingredient.ingredient && (
                            <span>
                              {formatCurrency(ingredient.ingredient.cost_per_unit)}/{ingredient.ingredient.unit}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-brown-warm">
                          {formatCurrency(ingredient.cost)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {scaleFactor > 1 ? '+' : ''}{formatCurrency(ingredient.cost - (ingredient.cost / scaleFactor))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">
                  Nenhum ingrediente para escalar
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};