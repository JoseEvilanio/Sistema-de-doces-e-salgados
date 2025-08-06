// Performance-optimized recipe list with virtual scrolling and intelligent loading
import React, { memo, useMemo, useCallback, useState, useRef, useEffect } from 'react';
import { FixedSizeList as List } from 'react-window';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { 
  Clock, 
  Users, 
  ChefHat, 
  Search,
  Filter,
  SortAsc,
  SortDesc,
  Grid,
  List as ListIcon
} from 'lucide-react';
import { Recipe, RecipeFilters } from '@/types/recipe';
import { useOptimizedRecipes, useOptimizedSearch } from '@/hooks/optimized/useOptimizedRecipes';
import { formatCurrency } from '@/utils/costUtils';

// Memoized recipe card component
const RecipeCard = memo<{
  recipe: Recipe;
  style?: React.CSSProperties;
  onClick: (recipe: Recipe) => void;
  isSelected?: boolean;
}>(({ recipe, style, onClick, isSelected }) => {
  const handleClick = useCallback(() => {
    onClick(recipe);
  }, [recipe, onClick]);

  const formattedCost = useMemo(() => 
    formatCurrency(recipe.cost_per_serving), 
    [recipe.cost_per_serving]
  );

  const totalTime = useMemo(() => {
    const total = (recipe.prep_time || 0) + (recipe.cook_time || 0);
    return total > 0 ? `${total} min` : 'N/A';
  }, [recipe.prep_time, recipe.cook_time]);

  const difficultyColor = useMemo(() => {
    switch (recipe.difficulty) {
      case 'facil': return 'bg-green-100 text-green-800';
      case 'medio': return 'bg-yellow-100 text-yellow-800';
      case 'dificil': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }, [recipe.difficulty]);

  return (
    <div style={style} className="p-2">
      <Card 
        className={`cursor-pointer transition-all duration-200 hover:shadow-md hover:scale-[1.02] ${
          isSelected ? 'ring-2 ring-brown-warm' : ''
        }`}
        onClick={handleClick}
      >
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <CardTitle className="text-lg font-semibold line-clamp-2">
              {recipe.name}
            </CardTitle>
            <Badge className={`ml-2 ${difficultyColor}`}>
              {recipe.difficulty || 'N/A'}
            </Badge>
          </div>
          {recipe.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {recipe.description}
            </p>
          )}
        </CardHeader>
        
        <CardContent className="pt-0">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{totalTime}</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{recipe.servings} porções</span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-brown-warm">
                {formattedCost}
              </div>
              <div className="text-xs">por porção</div>
            </div>
          </div>
          
          {recipe.category && (
            <Badge variant="outline" className="text-xs">
              {recipe.category.name}
            </Badge>
          )}
        </CardContent>
      </Card>
    </div>
  );
});

RecipeCard.displayName = 'RecipeCard';

// Skeleton loader for recipe cards
const RecipeCardSkeleton = memo<{ style?: React.CSSProperties }>(({ style }) => (
  <div style={style} className="p-2">
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-5 w-16" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="text-right">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
        <Skeleton className="h-5 w-20" />
      </CardContent>
    </Card>
  </div>
));

RecipeCardSkeleton.displayName = 'RecipeCardSkeleton';

// Virtual list item renderer
const ListItem = memo<{
  index: number;
  style: React.CSSProperties;
  data: {
    recipes: Recipe[];
    onRecipeClick: (recipe: Recipe) => void;
    selectedRecipeId?: string;
    isLoading: boolean;
  };
}>(({ index, style, data }) => {
  const { recipes, onRecipeClick, selectedRecipeId, isLoading } = data;
  
  if (isLoading || !recipes[index]) {
    return <RecipeCardSkeleton style={style} />;
  }
  
  const recipe = recipes[index];
  
  return (
    <RecipeCard
      recipe={recipe}
      style={style}
      onClick={onRecipeClick}
      isSelected={selectedRecipeId === recipe.id}
    />
  );
});

ListItem.displayName = 'ListItem';

// Main optimized recipe list component
interface OptimizedRecipeListProps {
  filters?: RecipeFilters;
  onRecipeSelect?: (recipe: Recipe) => void;
  onFiltersChange?: (filters: RecipeFilters) => void;
  selectedRecipeId?: string;
  height?: number;
  itemHeight?: number;
  className?: string;
}

export const OptimizedRecipeList = memo<OptimizedRecipeListProps>(({ 
  filters = {},
  onRecipeSelect,
  onFiltersChange,
  selectedRecipeId,
  height = 600,
  itemHeight = 200,
  className
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'cost' | 'time' | 'difficulty'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const listRef = useRef<List>(null);
  
  const { query, debouncedQuery, setQuery, searchRecipes } = useOptimizedSearch(filters.search);
  
  // Fetch recipes with optimized hook
  const { data, isLoading, error, refetch } = useOptimizedRecipes(
    { ...filters, search: debouncedQuery },
    page,
    50 // Larger page size for virtual scrolling
  );

  // Memoized and sorted recipes
  const sortedRecipes = useMemo(() => {
    if (!data?.data) return [];
    
    let recipes = [...data.data];
    
    // Apply search if query exists
    if (debouncedQuery) {
      recipes = searchRecipes(recipes, debouncedQuery);
    }
    
    // Apply sorting
    recipes.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'cost':
          aValue = a.cost_per_serving;
          bValue = b.cost_per_serving;
          break;
        case 'time':
          aValue = (a.prep_time || 0) + (a.cook_time || 0);
          bValue = (b.prep_time || 0) + (b.cook_time || 0);
          break;
        case 'difficulty':
          const difficultyOrder = { facil: 1, medio: 2, dificil: 3 };
          aValue = difficultyOrder[a.difficulty as keyof typeof difficultyOrder] || 0;
          bValue = difficultyOrder[b.difficulty as keyof typeof difficultyOrder] || 0;
          break;
        default:
          return 0;
      }
      
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    
    return recipes;
  }, [data?.data, debouncedQuery, searchRecipes, sortBy, sortOrder]);

  // Handle recipe selection
  const handleRecipeClick = useCallback((recipe: Recipe) => {
    onRecipeSelect?.(recipe);
  }, [onRecipeSelect]);

  // Handle search input
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);
    onFiltersChange?.({ ...filters, search: newQuery });
  }, [setQuery, filters, onFiltersChange]);

  // Handle sort change
  const handleSortChange = useCallback((newSortBy: typeof sortBy) => {
    if (newSortBy === sortBy) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
  }, [sortBy]);

  // Scroll to top when filters change
  useEffect(() => {
    listRef.current?.scrollToItem(0);
  }, [debouncedQuery, sortBy, sortOrder]);

  // Memoized list data for virtual scrolling
  const listData = useMemo(() => ({
    recipes: sortedRecipes,
    onRecipeClick: handleRecipeClick,
    selectedRecipeId,
    isLoading
  }), [sortedRecipes, handleRecipeClick, selectedRecipeId, isLoading]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <div className="text-red-600 mb-4">
          <ChefHat className="h-12 w-12 mx-auto mb-2" />
          <p className="font-semibold">Erro ao carregar receitas</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
        </div>
        <Button onClick={() => refetch()} variant="outline">
          Tentar Novamente
        </Button>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search and Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar receitas..."
            value={query}
            onChange={handleSearchChange}
            className="pl-10"
          />
        </div>
        
        <div className="flex items-center gap-2">
          {/* Sort Controls */}
          <div className="flex items-center gap-1">
            <Button
              variant={sortBy === 'name' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleSortChange('name')}
            >
              Nome
              {sortBy === 'name' && (
                sortOrder === 'asc' ? <SortAsc className="h-3 w-3 ml-1" /> : <SortDesc className="h-3 w-3 ml-1" />
              )}
            </Button>
            <Button
              variant={sortBy === 'cost' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleSortChange('cost')}
            >
              Custo
              {sortBy === 'cost' && (
                sortOrder === 'asc' ? <SortAsc className="h-3 w-3 ml-1" /> : <SortDesc className="h-3 w-3 ml-1" />
              )}
            </Button>
            <Button
              variant={sortBy === 'time' ? 'default' : 'outline'}
              size="sm"
              onClick={() => handleSortChange('time')}
            >
              Tempo
              {sortBy === 'time' && (
                sortOrder === 'asc' ? <SortAsc className="h-3 w-3 ml-1" /> : <SortDesc className="h-3 w-3 ml-1" />
              )}
            </Button>
          </div>
          
          {/* View Mode Toggle */}
          <div className="flex items-center border rounded-md">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="rounded-r-none"
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="rounded-l-none"
            >
              <ListIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {isLoading ? 'Carregando...' : `${sortedRecipes.length} receita(s) encontrada(s)`}
          {debouncedQuery && ` para "${debouncedQuery}"`}
        </span>
        {sortedRecipes.length > 0 && (
          <span>
            Ordenado por {sortBy} ({sortOrder === 'asc' ? 'crescente' : 'decrescente'})
          </span>
        )}
      </div>

      {/* Virtual List */}
      {sortedRecipes.length > 0 ? (
        <div className="border rounded-lg overflow-hidden">
          <List
            ref={listRef}
            height={height}
            itemCount={sortedRecipes.length}
            itemSize={itemHeight}
            itemData={listData}
            overscanCount={5}
            className="scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
          >
            {ListItem}
          </List>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 text-center border rounded-lg">
          {isLoading ? (
            <div className="space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-warm"></div>
              <p className="text-muted-foreground">Carregando receitas...</p>
            </div>
          ) : (
            <div className="text-muted-foreground">
              <ChefHat className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-semibold mb-2">
                {debouncedQuery ? 'Nenhuma receita encontrada' : 'Nenhuma receita cadastrada'}
              </p>
              <p className="text-sm">
                {debouncedQuery 
                  ? 'Tente ajustar os termos de busca ou filtros'
                  : 'Comece criando sua primeira receita'
                }
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

OptimizedRecipeList.displayName = 'OptimizedRecipeList';