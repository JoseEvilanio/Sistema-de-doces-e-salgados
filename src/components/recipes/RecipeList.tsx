// Recipe list component with pagination, search, and filtering
import React, { useState, useMemo } from 'react';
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
import { RecipeCard } from './RecipeCard';
import { RecipeSearch } from './RecipeSearch';
import { RecipeFilters } from './RecipeFilters';
import { useRecipes } from '@/hooks/useRecipes';
import { Recipe, RecipeFilters as RecipeFiltersType } from '@/types/recipe';
import { cn } from '@/lib/utils';

interface RecipeListProps {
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

export const RecipeList: React.FC<RecipeListProps> = ({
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
  perPage: defaultPerPage = 12
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<RecipeFiltersType>(defaultFilters);
  const [sortBy, setSortBy] = useState<SortOption>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [perPage, setPerPage] = useState(defaultPerPage);
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  // Combine search with filters
  const combinedFilters = useMemo(() => ({
    ...filters,
    // Add any additional filter logic here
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

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [filters, perPage]);

  const handleFiltersChange = (newFilters: RecipeFiltersType) => {
    setFilters(newFilters);
  };

  const handleClearFilters = () => {
    setFilters({});
  };

  const handleSortChange = (newSortBy: SortOption) => {
    if (newSortBy === sortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('asc');
    }
  };

  const handleRecipeSelect = (recipe: Recipe) => {
    onRecipeView?.(recipe);
  };

  // Generate pagination items
  const generatePaginationItems = () => {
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
  };

  const paginationItems = generatePaginationItems();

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
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      {showHeader && (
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
          <Select value={perPage.toString()} onValueChange={(value) => setPerPage(Number(value))}>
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
        <div className={cn(
          "grid gap-8",
          viewMode === 'grid' 
            ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
            : "grid-cols-1"
        )}>
          {Array.from({ length: perPage }).map((_, index) => (
            <Card key={index} className="overflow-hidden bg-gradient-to-br from-white to-orange-50/30 border border-orange-100/50">
              <div className="h-52 bg-gradient-to-r from-orange-100 to-brown-warm/10 animate-pulse" />
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-5 w-3/4 bg-brown-warm/20" />
                <Skeleton className="h-4 w-full bg-brown-warm/10" />
                <Skeleton className="h-4 w-2/3 bg-brown-warm/10" />
                <div className="flex justify-between pt-2">
                  <Skeleton className="h-4 w-20 bg-green-100" />
                  <Skeleton className="h-4 w-24 bg-blue-100" />
                </div>
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-8 flex-1 bg-brown-warm/10" />
                  <Skeleton className="h-8 flex-1 bg-brown-warm/10" />
                  <Skeleton className="h-8 w-12 bg-brown-warm/10" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : recipes.length === 0 ? (
        <Card className="p-16 bg-gradient-to-br from-white to-orange-50/30 border border-orange-100/50">
          <div className="text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-brown-warm/10 to-orange-200/20 rounded-full blur-2xl" />
              <ChefHat className="relative h-16 w-16 mx-auto text-brown-warm/60" />
            </div>
            <h3 className="text-xl font-bold text-brown-warm mb-3">Nenhuma receita encontrada</h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto leading-relaxed">
              {Object.keys(filters).length > 0 
                ? 'Tente ajustar os filtros ou criar uma nova receita para começar sua coleção culinária.'
                : 'Comece criando sua primeira receita e transforme sua paixão pela confeitaria em um negócio lucrativo!'
              }
            </p>
            {onRecipeCreate && (
              <Button 
                onClick={onRecipeCreate} 
                className="gap-2 bg-brown-warm hover:bg-brown-warm/90 text-white px-6 py-3 text-base font-medium shadow-lg hover:shadow-xl transition-all duration-200"
              >
                <Plus className="h-5 w-5" />
                {Object.keys(filters).length > 0 ? 'Nova Receita' : 'Criar Primeira Receita'}
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className={cn(
          "grid gap-8",
          viewMode === 'grid' 
            ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
            : "grid-cols-1 max-w-4xl mx-auto"
        )}>
          {recipes.map((recipe) => (
            <RecipeCard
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
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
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
                      onClick={() => setCurrentPage(item as number)}
                      isActive={currentPage === item}
                    >
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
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
};