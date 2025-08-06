import React, { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ArrowUpDown, ArrowUp, ArrowDown, AlertCircle, Eye } from 'lucide-react';
import { useRecipes } from '@/hooks/useRecipes';
import { useOptimizedList, usePerformanceMonitor, useMemoizedCalculation } from '@/hooks/usePerformance';
import { Recipe } from '@/types/recipe';
import { formatCurrency, calculateSuggestedPrice } from '@/utils/costUtils';

interface CostAnalysisTableProps {
  onRecipeSelect?: (recipe: Recipe) => void;
  className?: string;
}

type SortField = 'name' | 'total_cost' | 'servings' | 'cost_per_serving' | 'suggested_price' | 'margin';
type SortDirection = 'asc' | 'desc';

export const CostAnalysisTable: React.FC<CostAnalysisTableProps> = React.memo(({
  onRecipeSelect,
  className
}) => {
  // Performance monitoring
  const { logPerformance } = usePerformanceMonitor('CostAnalysisTable');

  // Estados para ordenação
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Buscar receitas do usuário
  const { data: recipesData, isLoading, error } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];

  // Filtrar apenas receitas ativas
  const activeRecipes = recipes.filter(recipe => recipe.is_active !== false);

  // Processar dados para a tabela com memoização
  const processedRecipes = useMemoizedCalculation(() => {
    logPerformance('Processing Recipes');
    return activeRecipes.map(recipe => {
      const costPerServing = recipe.cost_per_serving || 0;
      const suggestedPrice = calculateSuggestedPrice(costPerServing, 200); // 200% margin
      const margin = costPerServing > 0 ? ((suggestedPrice - costPerServing) / costPerServing) * 100 : 0;

      return {
        ...recipe,
        suggested_price: suggestedPrice,
        margin: margin
      };
    });
  }, [activeRecipes, logPerformance]);

  // Função de ordenação com memoização
  const sortedRecipes = useMemoizedCalculation(() => {
    logPerformance('Sorting Recipes');
    return [...processedRecipes].sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];

      // Tratamento especial para campos de texto
      if (sortField === 'name') {
        aValue = aValue?.toLowerCase() || '';
        bValue = bValue?.toLowerCase() || '';
      }

      // Tratamento para valores numéricos
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }

      // Tratamento para strings
      if (sortDirection === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
  }, [processedRecipes, sortField, sortDirection, logPerformance]);

  // Otimização para listas grandes
  const {
    visibleItems,
    loadMore,
    hasMore,
    totalCount,
    visibleCount
  } = useOptimizedList(
    sortedRecipes,
    (recipe) => recipe.id,
    20 // Mostrar 20 itens por vez
  );

  // Handler para ordenação com callback memoizado
  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    logPerformance('Sort Change');
  }, [sortField, sortDirection, logPerformance]);

  // Componente do cabeçalho ordenável memoizado
  const SortableHeader = React.memo<{ field: SortField; children: React.ReactNode }>(({ field, children }) => {
    const isActive = sortField === field;
    const Icon = isActive 
      ? (sortDirection === 'asc' ? ArrowUp : ArrowDown)
      : ArrowUpDown;

    return (
      <Button
        variant="ghost"
        className="h-auto p-0 font-semibold hover:bg-transparent"
        onClick={() => handleSort(field)}
      >
        <span className="flex items-center gap-1">
          {children}
          <Icon className={`h-3 w-3 ${isActive ? 'text-brown-warm' : 'text-muted-foreground'}`} />
        </span>
      </Button>
    );
  });

  // Estado de erro
  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-brown-warm">Análise de Custos por Receita</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Erro ao carregar receitas. Tente novamente.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Estado de loading
  if (isLoading) {
    return (
      <Card className={`${className} bg-gradient-card shadow-card`}>
        <CardHeader>
          <CardTitle className="text-brown-warm">Análise de Custos por Receita</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex items-center space-x-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`${className} bg-gradient-card shadow-card`}>
      <CardHeader>
        <CardTitle className="text-brown-warm">Análise de Custos por Receita</CardTitle>
        {totalCount > 0 && (
          <p className="text-sm text-muted-foreground">
            Mostrando {visibleCount} de {totalCount} receita{totalCount !== 1 ? 's' : ''} ativa{totalCount !== 1 ? 's' : ''}
          </p>
        )}
      </CardHeader>
      <CardContent>
        {activeRecipes.length === 0 ? (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Nenhuma receita ativa encontrada. Crie receitas primeiro para ver a análise de custos.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortableHeader field="name">Receita</SortableHeader>
                  </TableHead>
                  <TableHead>
                    <SortableHeader field="total_cost">Custo Total</SortableHeader>
                  </TableHead>
                  <TableHead>
                    <SortableHeader field="servings">Porções</SortableHeader>
                  </TableHead>
                  <TableHead>
                    <SortableHeader field="cost_per_serving">Custo/Porção</SortableHeader>
                  </TableHead>
                  <TableHead>
                    <SortableHeader field="suggested_price">Preço Sugerido</SortableHeader>
                  </TableHead>
                  <TableHead>
                    <SortableHeader field="margin">Margem</SortableHeader>
                  </TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleItems.map(({ item: recipe, key }) => (
                  <TableRow key={key} className="hover:bg-muted/50">
                    <TableCell className="font-medium">
                      <div>
                        <p className="font-semibold">{recipe.name}</p>
                        {recipe.category && (
                          <p className="text-xs text-muted-foreground">
                            {recipe.category.name}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">
                        {formatCurrency(recipe.total_cost || 0)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {recipe.servings}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">
                        {formatCurrency(recipe.cost_per_serving || 0)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-green-600">
                        {formatCurrency(recipe.suggested_price)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={recipe.margin >= 150 ? "default" : recipe.margin >= 100 ? "secondary" : "destructive"}
                      >
                        {recipe.margin.toFixed(0)}%
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {onRecipeSelect && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onRecipeSelect(recipe)}
                          className="h-8 w-8 p-0"
                        >
                          <Eye className="h-4 w-4" />
                          <span className="sr-only">Ver detalhes da receita</span>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {/* Load More Button */}
            {hasMore && (
              <div className="flex justify-center mt-4">
                <Button
                  variant="outline"
                  onClick={loadMore}
                  className="gap-2"
                >
                  Carregar mais receitas ({totalCount - visibleCount} restantes)
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Resumo da tabela */}
        {totalCount > 0 && (
          <div className="mt-4 pt-4 border-t">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Custo Total</p>
                <p className="font-semibold">
                  {formatCurrency(
                    sortedRecipes.reduce((sum, recipe) => sum + (recipe.total_cost || 0), 0)
                  )}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Custo Médio</p>
                <p className="font-semibold">
                  {formatCurrency(
                    sortedRecipes.reduce((sum, recipe) => sum + (recipe.cost_per_serving || 0), 0) / sortedRecipes.length
                  )}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Margem Média</p>
                <p className="font-semibold">
                  {(sortedRecipes.reduce((sum, recipe) => sum + recipe.margin, 0) / sortedRecipes.length).toFixed(0)}%
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Total de Porções</p>
                <p className="font-semibold">
                  {sortedRecipes.reduce((sum, recipe) => sum + recipe.servings, 0)}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
});