// Accessibility-enhanced recipe list component
import React, { useState, useMemo, useCallback, memo, useRef, useEffect } from 'react';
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
  RefreshCw,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { AccessibleRecipeCard } from './AccessibleRecipeCard';
import { RecipeSearch } from '../RecipeSearch';
import { RecipeFilters } from '../RecipeFilters';
import { useRecipes } from '@/hooks/useRecipes';
import { Recipe, RecipeFilters as RecipeFiltersType } from '@/types/recipe';
import { cn } from '@/lib/utils';

interface AccessibleRecipeListProps {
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
  { value: 'name', label: 'Nome', description: 'Ordenar por nome da receita' },
  { value: 'cost', label: 'Custo', description: 'Ordenar por custo total' },
  { value: 'date', label: 'Data de Criação', description: 'Ordenar por data de criação' },
  { value: 'servings', label: 'Porções', description: 'Ordenar por número de porções' },
] as const;

const PER_PAGE_OPTIONS = [6, 12, 24, 48] as const;

// Accessible loading skeleton with proper announcements
const AccessibleLoadingSkeleton = memo<{ 
  perPage: number; 
  viewMode: ViewMode;
}>(({ perPage, viewMode }) => (
  <div 
    className={cn(
      "grid gap-6",
      viewMode === 'grid' 
        ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        : "grid-cols-1"
    )}
    role="status"
    aria-label="Carregando receitas"
  >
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
    <div className="sr-only" aria-live="polite">
      Carregando {perPage} receitas...
    </div>
  </div>
));

AccessibleLoadingSkeleton.displayName = 'AccessibleLoadingSkeleton';

// Accessible empty state with proper focus management
const AccessibleEmptyState = memo<{
  hasFilters: boolean;
  onRecipeCreate?: () => void;
}>(({ hasFilters, onRecipeCreate }) => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Announce empty state to screen readers
    headingRef.current?.focus();
  }, []);

  return (
    <Card className="p-12">
      <div className="text-center">
        <ChefHat className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" aria-hidden="true" />
        <h3 
          ref={headingRef}
          className="text-lg font-semibold mb-2"
          tabIndex={-1}
        >
          Nenhuma receita encontrada
        </h3>
        <p className="text-muted-foreground mb-4">
          {hasFilters 
            ? 'Tente ajustar os filtros ou criar uma nova receita.'
            : 'Comece criando sua primeira receita!'
          }
        </p>
        {onRecipeCreate && (
          <Button onClick={onRecipeCreate} className="gap-2">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {hasFilters ? 'Nova Receita' : 'Criar Primeira Receita'}
          </Button>
        )}
      </div>
    </Card>
  );
});

AccessibleEmptyState.displayName = 'AccessibleEmptyState';

// Accessible header with proper heading hierarchy
const AccessibleRecipeListHeader = memo<{
  totalRecipes: number;
  onRecipeCreate?: () => void;
}>(({ totalRecipes, onRecipeCreate }) => (
  <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 className="text-2xl font-bold text-brown-warm flex items-center gap-2">
        <ChefHat className="h-6 w-6" aria-hidden="true" />
        Receitas
        {totalRecipes > 0 && (
          <span className="text-base font-normal text-muted-foreground">
            ({totalRecipes})
          </span>
        )}
      </h1>
      <p className="text-muted-foreground">
        Gerencie suas receitas e calcule custos automaticamente
      </p>
    </div>
    
    {onRecipeCreate && (
      <Button onClick={onRecipeCreate} className="gap-2">
        <Plus className="h-4 w-4" aria-hidden="true" />
        Nova Receita
      </Button>
    )}
  </header>
));

AccessibleRecipeListHeader.displayName = 'AccessibleRecipeListHeader';

// Accessible pagination with proper navigation
const AccessiblePagination = memo<{
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}>(({ currentPage, totalPages, onPageChange }) => {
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

  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Navegação de páginas" className="flex justify-center">
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious 
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className={cn(
                currentPage === 1 && "pointer-events-none opacity-50"
              )}
              aria-disabled={currentPage === 1}
              aria-label="Ir para página anterior"
            />
          </PaginationItem>
          
          {paginationItems.map((item, index) => (
            <PaginationItem key={index}>
              {item === '...' ? (
                <PaginationEllipsis aria-label="Mais páginas" />
              ) : (
                <PaginationLink
                  onClick={() => onPageChange(item as number)}
                  isActive={currentPage === item}
                  aria-label={`Ir para página ${item}`}
                  aria-current={currentPage === item ? 'page' : undefined}
                >
                  {item}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}
          
          <PaginationItem>
            <PaginationNext 
              onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
              className={cn(
                currentPage === totalPages && "pointer-events-none opacity-50"
              )}
              aria-disabled={currentPage === totalPages}
              aria-label="Ir para próxima página"
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </nav>
  );
});

AccessiblePagination.displayName = 'AccessiblePagination';

export const AccessibleRecipeList = memo<AccessibleRecipeListProps>(({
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
  const [announceChanges, setAnnounceChanges] = useState('');
  
  const mainContentRef = useRef<HTMLDivElement>(null);
  const skipLinkRef = useRef<HTMLAnchorElement>(null);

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

  // Announce changes to screen readers
  const announceChange = useCallback((message: string) => {
    setAnnounceChanges(message);
    setTimeout(() => setAnnounceChanges(''), 1000);
  }, []);

  // Memoized callbacks to prevent unnecessary re-renders
  const handleFiltersChange = useCallback((newFilters: RecipeFiltersType) => {
    setFilters(newFilters);
    setCurrentPage(1);
    
    const activeFiltersCount = Object.keys(newFilters).length;
    announceChange(`Filtros aplicados. ${activeFiltersCount} filtros ativos.`);
  }, [announceChange]);

  const handleClearFilters = useCallback(() => {
    setFilters({});
    setCurrentPage(1);
    announceChange('Todos os filtros foram removidos.');
  }, [announceChange]);

  const handleSortChange = useCallback((newSortBy: SortOption) => {
    const newOrder = newSortBy === sortBy ? (sortOrder === 'asc' ? 'desc' : 'asc') : 'asc';
    setSortBy(newSortBy);
    setSortOrder(newOrder);
    
    const sortOption = SORT_OPTIONS.find(opt => opt.value === newSortBy);
    const orderText = newOrder === 'asc' ? 'crescente' : 'decrescente';
    announceChange(`Ordenação alterada para ${sortOption?.label} em ordem ${orderText}.`);
  }, [sortBy, sortOrder, announceChange]);

  const handleViewModeChange = useCallback((newViewMode: ViewMode) => {
    setViewMode(newViewMode);
    const modeText = newViewMode === 'grid' ? 'grade' : 'lista';
    announceChange(`Modo de visualização alterado para ${modeText}.`);
  }, [announceChange]);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    announceChange(`Navegando para página ${page} de ${totalPages}.`);
    
    // Scroll to top of results
    mainContentRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [totalPages, announceChange]);

  const handlePerPageChange = useCallback((newPerPage: string) => {
    setPerPage(Number(newPerPage));
    setCurrentPage(1);
    announceChange(`Exibindo ${newPerPage} receitas por página.`);
  }, [announceChange]);

  const handleRecipeSelect = useCallback((recipe: Recipe) => {
    onRecipeView?.(recipe);
    announceChange(`Abrindo receita: ${recipe.name}.`);
  }, [onRecipeView, announceChange]);

  // Skip link functionality
  const handleSkipToContent = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    mainContentRef.current?.focus();
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Alt + F to focus filters
      if (e.altKey && e.key === 'f' && showFilters) {
        e.preventDefault();
        const filtersButton = document.querySelector('[aria-label*="Filtros"]') as HTMLElement;
        filtersButton?.focus();
      }
      
      // Alt + S to focus search
      if (e.altKey && e.key === 's' && showSearch) {
        e.preventDefault();
        const searchInput = document.querySelector('input[placeholder*="Buscar"]') as HTMLElement;
        searchInput?.focus();
      }
      
      // Alt + N to create new recipe
      if (e.altKey && e.key === 'n' && onRecipeCreate) {
        e.preventDefault();
        onRecipeCreate();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showFilters, showSearch, onRecipeCreate]);

  if (error) {
    return (
      <div className={className}>
        <Alert variant="destructive" role="alert">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>Erro ao carregar receitas: {error.message}</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => refetch()}
              aria-label="Tentar carregar receitas novamente"
            >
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
      {/* Skip link for keyboard navigation */}
      <a
        ref={skipLinkRef}
        href="#main-content"
        onClick={handleSkipToContent}
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-brown-warm text-white px-4 py-2 rounded z-50"
      >
        Pular para o conteúdo principal
      </a>

      {/* Keyboard shortcuts help */}
      <div className="sr-only">
        <h2>Atalhos do teclado disponíveis:</h2>
        <ul>
          <li>Alt + F: Focar nos filtros</li>
          <li>Alt + S: Focar na busca</li>
          <li>Alt + N: Criar nova receita</li>
        </ul>
      </div>

      {/* Header */}
      {showHeader && (
        <AccessibleRecipeListHeader 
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
        <div className="flex items-center gap-2" role="toolbar" aria-label="Controles de visualização">
          {/* Sort */}
          <div className="flex items-center gap-2">
            <Label htmlFor="sort-select" className="sr-only">
              Ordenar por
            </Label>
            <Select value={sortBy} onValueChange={(value) => handleSortChange(value as SortOption)}>
              <SelectTrigger 
                id="sort-select"
                className="w-32"
                aria-label={`Ordenar por ${SORT_OPTIONS.find(opt => opt.value === sortBy)?.label}`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem 
                    key={option.value} 
                    value={option.value}
                    aria-describedby={`sort-${option.value}-desc`}
                  >
                    {option.label}
                    <span id={`sort-${option.value}-desc`} className="sr-only">
                      {option.description}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort Order */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              aria-label={`Ordem ${sortOrder === 'asc' ? 'crescente' : 'decrescente'}. Clique para alterar`}
              aria-pressed={sortOrder === 'desc'}
            >
              {sortOrder === 'asc' ? (
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="sr-only">
                {sortOrder === 'asc' ? 'Ordem crescente' : 'Ordem decrescente'}
              </span>
            </Button>
          </div>

          {/* View Mode */}
          <fieldset className="flex border rounded-md">
            <legend className="sr-only">Modo de visualização</legend>
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => handleViewModeChange('grid')}
              className="rounded-r-none"
              aria-pressed={viewMode === 'grid'}
              aria-label="Visualizar em grade"
            >
              <Grid3X3 className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => handleViewModeChange('list')}
              className="rounded-l-none"
              aria-pressed={viewMode === 'list'}
              aria-label="Visualizar em lista"
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </Button>
          </fieldset>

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
              aria-expanded={showFiltersPanel}
              aria-label={`Filtros${Object.keys(filters).length > 0 ? ` (${Object.keys(filters).length} ativos)` : ''}`}
            >
              <Filter className="h-4 w-4" aria-hidden="true" />
              Filtros
              {Object.keys(filters).length > 0 && (
                <span 
                  className="bg-blue-600 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[1.25rem] h-5 flex items-center justify-center"
                  aria-label={`${Object.keys(filters).length} filtros ativos`}
                >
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
      <div 
        className="flex items-center justify-between text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
      >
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
          <Label htmlFor="per-page-select" className="text-sm">
            Por página:
          </Label>
          <Select value={perPage.toString()} onValueChange={handlePerPageChange}>
            <SelectTrigger 
              id="per-page-select"
              className="w-16"
              aria-label={`${perPage} receitas por página`}
            >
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

      {/* Main Content */}
      <main 
        id="main-content"
        ref={mainContentRef}
        tabIndex={-1}
        className="focus:outline-none"
      >
        {isLoading ? (
          <AccessibleLoadingSkeleton perPage={perPage} viewMode={viewMode} />
        ) : recipes.length === 0 ? (
          <AccessibleEmptyState 
            hasFilters={Object.keys(filters).length > 0}
            onRecipeCreate={onRecipeCreate}
          />
        ) : (
          <div 
            className={cn(
              "grid gap-6",
              viewMode === 'grid' 
                ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                : "grid-cols-1"
            )}
            role="grid"
            aria-label={`Lista de receitas em modo ${viewMode === 'grid' ? 'grade' : 'lista'}`}
          >
            {recipes.map((recipe, index) => (
              <div key={recipe.id} role="gridcell">
                <AccessibleRecipeCard
                  recipe={recipe}
                  onView={onRecipeView}
                  onEdit={onRecipeEdit}
                  onDuplicate={onRecipeDuplicate}
                  onDelete={onRecipeDelete}
                  compact={viewMode === 'list'}
                  index={index}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Pagination */}
      <AccessiblePagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />

      {/* Screen reader announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announceChanges}
      </div>
    </div>
  );
});

AccessibleRecipeList.displayName = 'AccessibleRecipeList';