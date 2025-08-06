// Performance-optimized recipe list with virtualization
import React, { useState, useMemo, useCallback, memo, useRef, useEffect } from 'react';
import { FixedSizeGrid as Grid } from 'react-window';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  ChefHat, 
  Plus, 
  Grid3X3, 
  List, 
  SortAsc, 
  SortDesc,
  Filter,
  Search,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { OptimizedRecipeCard } from './OptimizedRecipeCard';
import { RecipeSearch } from '../RecipeSearch';
import { RecipeFilters } from '../RecipeFilters';
import { useRecipes } from '@/hooks/useRecipes';
import { Recipe, RecipeFilters as RecipeFiltersType } from '@/types/recipe';
import { cn } from '@/lib/utils';

interface OptimizedRecipeListProps {
  onRecipeView?: (recipe: Recipe) => void;
  onRecipeEdit?: (recipe: Recipe) => void;
  onRecipeCreate?: () => void;
  onRecipeDuplicate?: (recipe: Recipe) => void;
  onRecipeDelete?: (recipe: Recipe) => void;
  className?: string;
  showHeader?: boolean;
  showFilters?: boolean;
  showSearch?: boolean;
  defaultFilters?: RecipeFiltersType;
  perPage?: number;
  enableVirtualization?: boolean;
  enableProfiling?: boolean;
}

type SortOption = 'name' | 'cost' | 'date' | 'servings';
type SortOrder = 'asc' | 'desc';
type ViewMode = 'grid' | 'list';

const SORT_OPTIONS = [
  { value: 'name', label: 'Nome' },
  { value: 'cost', label: 'Custo' },
  { value: 'date', label: 'Data de Criação' },
  { value: 'servings', label: 'Porções' },
] as const;

const PER_PAGE_OPTIONS = [6, 12, 24, 48] as const;

// Memoized recipe card wrapper for virtualization
const VirtualizedRecipeCard = memo<{
  recipe: Recipe;
  onView?: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDuplicate?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  compact?: boolean;
  style?: React.CSSProperties;
}>(({ recipe, onView, onEdit, onDuplicate, onDelete, compact, style }) => (
  <div style={style} className="p-2">
    <OptimizedRecipeCard
      recipe={recipe}
      onView={onView}
      onEdit={onEdit}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
      compact={compact}
    />
  </div>
));

VirtualizedRecipeCard.displayName = 'VirtualizedRecipeCard';

// Grid cell renderer for react-window
const GridCell = memo<{
  columnIndex: number;
  rowIndex: number;
  style: React.CSSProperties;
  data: {
    recipes: Recipe[];
    columnsPerRow: number;
    onView?: (recipe: Recipe) => void;
    onEdit?: (recipe: Recipe) => void;
    onDuplicate?: (recipe: Recipe) => void;
    onDelete?: (recipe: Recipe) => void;
    compact?: boolean;
  };
}>(({ columnIndex, rowIndex, style, data }) => {
  const { recipes, columnsPerRow, onView, onEdit, onDuplicate, onDelete, compact } = data;
  const index = rowIndex * columnsPerRow + columnIndex;
  const recipe = recipes[index];

  if (!recipe) {
    return <div style={style} />;
  }

  return (
    <VirtualizedRecipeCard
      recipe={recipe}
      onView={onView}
      onEdit={onEdit}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
      compact={compact}
      style={style}
    />
  );
});

GridCell.displayName = 'GridCell';

// Memoized loading skeleton
const LoadingSkeleton = memo<{ perPage: number; viewMode: ViewMode }>(({ perPage, viewMode }) => (
  <div className={cn(
    "grid gap-6",
    viewMode === 'grid' 
      ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      : "grid-cols-1"
  )}>
    {Array.from({ length: perPage }).map((_, index) => (
      <Card key={index} className="overflow-hidden">
        <div className="h-48 bg-muted animate-pulse" />
        <CardContent className="p-4 space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
          <div className="flex justify-between">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-20" />
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
));

LoadingSkeleton.displayName = 'LoadingSkeleton';

// Memoized empty state
const EmptyState = memo<{
  hasFilters: boolean;
  onRecipeCreate?: () => void;
}>(({ hasFilters, onRecipeCreate }) => (
  <Card className="p-12">
    <div className="text-center">
      <ChefHat className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
      <h3 className="text-lg font-semibold mb-2">Nenhuma receita encontrada</h3>
      <p className="text-muted-foreground mb-4">
        {hasFilters 
          ? 'Tente ajustar os filtros ou criar uma nova receita.'
          : 'Comece criando sua primeira receita!'
        }
      </p>
      {onRecipeCreate && (
        <Button onClick={onRecipeCreate} className="gap-2">
          <Plus className="h-4 w-4" />
          {hasFilters ? 'Nova Receita' : 'Criar Primeira Receita'}
        </Button>
      )}
    </div>
  </Card>
));

EmptyState.displayName = 'EmptyState';

// Memoized header component
const RecipeListHeader = memo<{
  totalRecipes: number;
  onRecipeCreate?: () => void;
}>(({ totalRecipes, onRecipeCreate }) => (
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h2 className="text-2xl font-bold text-brown-warm flex items-center gap-2">
        <ChefHat className="h-6 w-6" />
        Receitas
        {totalRecipes > 0 && (
          <span className="text-base font-normal text-muted-foreground">
            ({totalRecipes})
          </span>
        )}
      </h2>
      <p className="text-muted-foreground">
        Gerencie suas receitas e calcule custos automaticamente
      </p>
    </div>
    
    {onRecipeCreate && (
      <Button onClick={onRecipeCreate} className="gap-2">
        <Plus className="h-4 w-4" />
        Nova Receita
      </Button>
    )}
  </div>
));

RecipeListHeader.displayName = 'RecipeListHeader';

export const OptimizedRecipeList = memo<OptimizedRecipeListProps>(({
  onRecipeView,
  onRecipeEdit,
  onRecipeCreate,
  onRecipeDuplicate,
  onRecipeDelete,
  className,
  showHeader = true,
  showFilters = true,
  showSearch = true,
  defaultFilters = {},
  perPage: defaultPerPage = 12,
  enableVirtualization = false,
  enableProfiling = false
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<RecipeFiltersType>(defaultFilters);
  const [sortBy, setSortBy] = useState<SortOption>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [perPage, setPerPage] = useState(defaultPerPage);
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  
  const renderStartTime = useRef<number>();
  const containerRef = useRef<HTMLDivElement>(null);

  // Performance profiling
  if (enableProfiling && process.env.NODE_ENV === 'development') {
    renderStartTime.current = performance.now();
  }

  // Memoized combined filters
  const combinedFilters = useMemo(() => ({
    ...filters,
  }), [filters]);

  const {
    data: recipesData,
    isLoading,
    error,
    refetch
  } = useRecipes(combinedFilters, currentPage, perPage);

  const recipes = recipesData?.data || [];
  const totalPages = recipesData?.total_pages || 0;
  const totalRecipes = recipesData?.count || 0;

  // Memoized callbacks to prevent unnecessary re-renders
  const handleFiltersChange = useCallback((newFilters: RecipeFiltersType) => {
    setFilters(newFilters);
    setCurrentPage(1); // Reset to first page when filters change
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({});
    setCurrentPage(1);
  }, []);

  const handleSortChange = useCallback((newSortBy: SortOption) => {
    if (newSortBy === sortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
  }, [sortBy, sortOrder]);

  const handleRecipeSelect = useCallback((recipe: Recipe) => {
    onRecipeView?.(recipe);
  }, [onRecipeView]);

  const handlePerPageChange = useCallback((newPerPage: string) => {
    setPerPage(Number(newPerPage));
    setCurrentPage(1);
  }, []);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  // Memoized pagination items
  const paginationItems = useMemo(() => {
    const items = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        items.push(i);
      }
    } else {
      if (currentPage <= 3) {
        items.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        items.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        items.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    
    return items;
  }, [totalPages, currentPage]);

  // Virtualization setup
  const containerDimensions = useMemo(() => {
    if (!enableVirtualization || !containerRef.current) {
      return { width: 0, height: 0 };
    }
    
    const rect = containerRef.current.getBoundingClientRect();
    return { width: rect.width, height: Math.min(800, rect.height) };
  }, [enableVirtualization, recipes.length]);

  const gridConfig = useMemo(() => {
    if (!enableVirtualization) return null;
    
    const cardWidth = viewMode === 'grid' ? 300 : containerDimensions.width - 32;
    const cardHeight = viewMode === 'grid' ? 400 : 120;
    const columnsPerRow = viewMode === 'grid' 
      ? Math.floor(containerDimensions.width / (cardWidth + 16)) || 1
      : 1;
    const rowCount = Math.ceil(recipes.length / columnsPerRow);
    
    return {
      columnCount: columnsPerRow,
      rowCount,
      columnWidth: cardWidth,
      rowHeight: cardHeight,
      width: containerDimensions.width,
      height: Math.min(containerDimensions.height, rowCount * cardHeight)
    };
  }, [enableVirtualization, viewMode, containerDimensions, recipes.length]);

  // Performance logging
  useEffect(() => {
    if (enableProfiling && process.env.NODE_ENV === 'development' && renderStartTime.current) {
      const endTime = performance.now();
      console.log(`RecipeList render time: ${endTime - renderStartTime.current}ms`);
    }
  });

  if (error) {
    return (
      <div className={className}>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Erro ao carregar receitas: {error.message}</span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar Novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className={cn("space-y-6", className)} ref={containerRef}>
      {/* Header */}
      {showHeader && (
        <RecipeListHeader 
          totalRecipes={totalRecipes}
          onRecipeCreate={onRecipeCreate}
        />
      )}

      {/* Search and Controls */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search */}
        {showSearch && (
          <div className="flex-1">
            <RecipeSearch
              onRecipeSelect={handleRecipeSelect}
              placeholder="Buscar receitas por nome, ingredientes ou instruções..."
            />
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Sort */}
          <Select value={sortBy} onValueChange={(value) => handleSortChange(value as SortOption)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort Order */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
          </Button>

          {/* View Mode */}
          <div className="flex border rounded-md">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="rounded-r-none"
            >
              <Grid3X3 className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="rounded-l-none"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>

          {/* Filters Toggle */}
          {showFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFiltersPanel(!showFiltersPanel)}
              className={cn(
                "gap-2",
                Object.keys(filters).length > 0 && "bg-blue-50 border-blue-200 text-blue-700"
              )}
            >
              <Filter className="h-4 w-4" />
              Filtros
              {Object.keys(filters).length > 0 && (
                <span className="bg-blue-600 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[1.25rem] h-5 flex items-center justify-center">
                  {Object.keys(filters).length}
                </span>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && showFiltersPanel && (
        <RecipeFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
        />
      )}

      {/* Active Filters (Compact) */}
      {showFilters && !showFiltersPanel && Object.keys(filters).length > 0 && (
        <RecipeFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
          compact
        />
      )}

      {/* Results Info */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div>
          {isLoading ? (
            'Carregando receitas...'
          ) : totalRecipes === 0 ? (
            'Nenhuma receita encontrada'
          ) : (
            `Mostrando ${((currentPage - 1) * perPage) + 1}-${Math.min(currentPage * perPage, totalRecipes)} de ${totalRecipes} receitas`
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <span>Por página:</span>
          <Select value={perPage.toString()} onValueChange={handlePerPageChange}>
            <SelectTrigger className="w-16">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PER_PAGE_OPTIONS.map((option) => (
                <SelectItem key={option} value={option.toString()}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Recipe Grid/List */}
      {isLoading ? (
        <LoadingSkeleton perPage={perPage} viewMode={viewMode} />
      ) : recipes.length === 0 ? (
        <EmptyState 
          hasFilters={Object.keys(filters).length > 0}
          onRecipeCreate={onRecipeCreate}
        />
      ) : enableVirtualization && gridConfig ? (
        <Grid
          columnCount={gridConfig.columnCount}
          rowCount={gridConfig.rowCount}
          columnWidth={gridConfig.columnWidth}
          rowHeight={gridConfig.rowHeight}
          height={gridConfig.height}
          width={gridConfig.width}
          itemData={{
            recipes,
            columnsPerRow: gridConfig.columnCount,
            onView: onRecipeView,
            onEdit: onRecipeEdit,
            onDuplicate: onRecipeDuplicate,
            onDelete: onRecipeDelete,
            compact: viewMode === 'list'
          }}
        >
          {GridCell}
        </Grid>
      ) : (
        <div className={cn(
          "grid gap-6",
          viewMode === 'grid' 
            ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "grid-cols-1"
        )}>
          {recipes.map((recipe) => (
            <OptimizedRecipeCard
              key={recipe.id}
              recipe={recipe}
              onView={onRecipeView}
              onEdit={onRecipeEdit}
              onDuplicate={onRecipeDuplicate}
              onDelete={onRecipeDelete}
              compact={viewMode === 'list'}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                  className={cn(
                    currentPage === 1 && "pointer-events-none opacity-50"
                  )}
                />
              </PaginationItem>
              
              {paginationItems.map((item, index) => (
                <PaginationItem key={index}>
                  {item === '...' ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      onClick={() => handlePageChange(item as number)}
                      isActive={currentPage === item}
                    >
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              
              <PaginationItem>
                <PaginationNext 
                  onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                  className={cn(
                    currentPage === totalPages && "pointer-events-none opacity-50"
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
});

OptimizedRecipeList.displayName = 'OptimizedRecipeList';

// Performance comparison wrapper
export const RecipeListPerformanceWrapper = memo<OptimizedRecipeListProps>(
  (props) => <OptimizedRecipeList {...props} enableProfiling />
);

RecipeListPerformanceWrapper.displayName = 'RecipeListPerformanceWrapper';