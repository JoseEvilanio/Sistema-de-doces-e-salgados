// Accessibility-enhanced recipe card component
import React, { memo, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Clock, 
  Users, 
  DollarSign, 
  ChefHat, 
  MoreVertical, 
  Eye, 
  Edit, 
  Copy, 
  Trash2,
  Star
} from 'lucide-react';
import { Recipe } from '@/types/recipe';
import { formatTime, getDifficultyInfo } from '@/utils/recipeUtils';
import { formatCurrency } from '@/utils/costUtils';
import { cn } from '@/lib/utils';

interface AccessibleRecipeCardProps {
  recipe: Recipe;
  onView?: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDuplicate?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onFavorite?: (recipe: Recipe) => void;
  className?: string;
  showActions?: boolean;
  compact?: boolean;
  showCostPerServing?: boolean;
  isLoading?: boolean;
  index?: number; // For screen reader announcements
}

// Accessible image component with proper alt text and loading states
const AccessibleRecipeImage = memo<{ 
  recipe: Recipe; 
  compact?: boolean;
  onImageError?: () => void;
}>(({ recipe, compact, onImageError }) => {
  const [imageLoaded, setImageLoaded] = React.useState(false);
  const [imageError, setImageError] = React.useState(false);
  const imageSize = compact ? 'h-16 w-16' : 'h-48';
  
  const handleImageLoad = useCallback(() => {
    setImageLoaded(true);
  }, []);

  const handleImageError = useCallback(() => {
    setImageError(true);
    onImageError?.();
  }, [onImageError]);

  // Generate descriptive alt text
  const altText = React.useMemo(() => {
    const parts = [recipe.name];
    if (recipe.category?.name) {
      parts.push(`categoria ${recipe.category.name}`);
    }
    if (recipe.difficulty) {
      const difficultyInfo = getDifficultyInfo(recipe.difficulty);
      parts.push(`dificuldade ${difficultyInfo.label.toLowerCase()}`);
    }
    return parts.join(', ');
  }, [recipe.name, recipe.category?.name, recipe.difficulty]);

  return (
    <div 
      className={cn(
        "relative overflow-hidden rounded-t-lg bg-muted",
        imageSize,
        compact && "rounded-lg flex-shrink-0"
      )}
      role="img"
      aria-label={recipe.image_url ? altText : `Imagem não disponível para ${recipe.name}`}
    >
      {recipe.image_url && !imageError ? (
        <>
          <img
            src={recipe.image_url}
            alt={altText}
            className={cn(
              "h-full w-full object-cover transition-transform duration-300 hover:scale-105",
              !imageLoaded && "opacity-0"
            )}
            loading="lazy"
            decoding="async"
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
          {!imageLoaded && (
            <div 
              className="absolute inset-0 flex items-center justify-center bg-muted animate-pulse"
              aria-label="Carregando imagem"
            >
              <ChefHat className="h-8 w-8 text-brown-warm/40" />
            </div>
          )}
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brown-warm/10 to-brown-warm/20">
          <ChefHat className="h-8 w-8 text-brown-warm/40" />
          <span className="sr-only">Imagem não disponível</span>
        </div>
      )}
      
      {recipe.category && (
        <Badge 
          className="absolute top-2 left-2 text-xs"
          style={{ 
            backgroundColor: recipe.category.color,
            color: 'white'
          }}
          aria-label={`Categoria: ${recipe.category.name}`}
        >
          {recipe.category.name}
        </Badge>
      )}
    </div>
  );
});

AccessibleRecipeImage.displayName = 'AccessibleRecipeImage';

// Accessible recipe information with proper semantic structure
const AccessibleRecipeInfo = memo<{ 
  recipe: Recipe; 
  compact?: boolean; 
  showCostPerServing?: boolean;
}>(({ recipe, compact, showCostPerServing }) => {
  const difficultyInfo = getDifficultyInfo(recipe.difficulty);
  const totalTime = (recipe.prep_time || 0) + (recipe.cook_time || 0);

  // Generate comprehensive description for screen readers
  const recipeDescription = React.useMemo(() => {
    const parts = [];
    if (recipe.description) {
      parts.push(recipe.description);
    }
    if (totalTime > 0) {
      parts.push(`Tempo total: ${formatTime(totalTime)}`);
    }
    parts.push(`Serve ${recipe.servings} porções`);
    if (recipe.difficulty) {
      parts.push(`Dificuldade: ${difficultyInfo.label}`);
    }
    parts.push(`Custo total: ${formatCurrency(recipe.total_cost)}`);
    if (showCostPerServing) {
      parts.push(`Custo por porção: ${formatCurrency(recipe.cost_per_serving)}`);
    }
    return parts.join('. ');
  }, [recipe, totalTime, difficultyInfo, showCostPerServing]);

  return (
    <div className={cn("space-y-2", compact && "flex-1 min-w-0")}>
      <div className="space-y-1">
        <h3 className={cn(
          "font-semibold text-brown-warm line-clamp-2",
          compact ? "text-sm" : "text-lg"
        )}>
          {recipe.name}
        </h3>
        
        {recipe.description && !compact && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {recipe.description}
          </p>
        )}
        
        {/* Hidden description for screen readers */}
        <p className="sr-only">
          {recipeDescription}
        </p>
      </div>

      {/* Recipe metadata with proper semantic structure */}
      <dl className={cn(
        "flex items-center gap-4 text-xs text-muted-foreground",
        compact && "gap-2"
      )}>
        {totalTime > 0 && (
          <div className="flex items-center gap-1">
            <dt className="sr-only">Tempo total:</dt>
            <Clock className="h-3 w-3" aria-hidden="true" />
            <dd>{formatTime(totalTime)}</dd>
          </div>
        )}
        
        <div className="flex items-center gap-1">
          <dt className="sr-only">Porções:</dt>
          <Users className="h-3 w-3" aria-hidden="true" />
          <dd>{recipe.servings} porções</dd>
        </div>
        
        {recipe.difficulty && (
          <div>
            <dt className="sr-only">Dificuldade:</dt>
            <Badge 
              variant="outline" 
              className={cn(
                "text-xs border-current",
                difficultyInfo.color === 'green' && "text-green-600 border-green-200",
                difficultyInfo.color === 'yellow' && "text-yellow-600 border-yellow-200",
                difficultyInfo.color === 'red' && "text-red-600 border-red-200"
              )}
              aria-label={`Dificuldade: ${difficultyInfo.label}`}
            >
              {difficultyInfo.label}
            </Badge>
          </div>
        )}
      </dl>

      {/* Cost information with proper semantic structure */}
      <dl className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-brown-warm font-semibold">
            <dt className="sr-only">Custo total:</dt>
            <DollarSign className="h-3 w-3" aria-hidden="true" />
            <dd className={compact ? "text-sm" : "text-base"}>
              {formatCurrency(recipe.total_cost)}
            </dd>
          </div>
          
          {showCostPerServing && (
            <div className="text-xs text-muted-foreground">
              <dt className="sr-only">Custo por porção:</dt>
              <dd>{formatCurrency(recipe.cost_per_serving)}/porção</dd>
            </div>
          )}
        </div>
      </dl>
    </div>
  );
});

AccessibleRecipeInfo.displayName = 'AccessibleRecipeInfo';

// Accessible actions menu with proper keyboard navigation
const AccessibleRecipeActions = memo<{
  recipe: Recipe;
  onView?: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDuplicate?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onFavorite?: (recipe: Recipe) => void;
  isLoading?: boolean;
}>(({ recipe, onView, onEdit, onDuplicate, onDelete, onFavorite, isLoading }) => {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleView = useCallback(() => {
    onView?.(recipe);
    setIsMenuOpen(false);
  }, [onView, recipe]);

  const handleEdit = useCallback(() => {
    onEdit?.(recipe);
    setIsMenuOpen(false);
  }, [onEdit, recipe]);

  const handleDuplicate = useCallback(() => {
    onDuplicate?.(recipe);
    setIsMenuOpen(false);
  }, [onDuplicate, recipe]);

  const handleDelete = useCallback(() => {
    onDelete?.(recipe);
    setIsMenuOpen(false);
  }, [onDelete, recipe]);

  const handleFavorite = useCallback(() => {
    onFavorite?.(recipe);
    setIsMenuOpen(false);
  }, [onFavorite, recipe]);

  const handleCardClick = useCallback((e: React.MouseEvent) => {
    // Prevent card click when clicking on action buttons
    if ((e.target as HTMLElement).closest('button, [role="menuitem"]')) {
      return;
    }
    handleView();
  }, [handleView]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleView();
    }
  }, [handleView]);

  // Announce menu state changes to screen readers
  const menuAriaLabel = React.useMemo(() => {
    const actions = [];
    if (onView) actions.push('ver');
    if (onEdit) actions.push('editar');
    if (onDuplicate) actions.push('duplicar');
    if (onFavorite) actions.push('favoritar');
    if (onDelete) actions.push('excluir');
    
    return `Ações para ${recipe.name}: ${actions.join(', ')}`;
  }, [recipe.name, onView, onEdit, onDuplicate, onFavorite, onDelete]);

  return (
    <>
      {/* Card click handler with proper accessibility */}
      <div 
        className="absolute inset-0 cursor-pointer z-0" 
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        aria-label={`Ver detalhes da receita ${recipe.name}`}
        aria-describedby={`recipe-${recipe.id}-description`}
      />

      {/* Action buttons with enhanced accessibility */}
      <div className="absolute top-2 right-2 z-10">
        <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <DropdownMenuTrigger asChild>
            <Button 
              ref={triggerRef}
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white/90 focus:ring-2 focus:ring-brown-warm focus:ring-offset-2"
              disabled={isLoading}
              aria-label={menuAriaLabel}
              aria-expanded={isMenuOpen}
              aria-haspopup="menu"
            >
              <MoreVertical className="h-4 w-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          
          <DropdownMenuContent 
            align="end" 
            className="w-48"
            onCloseAutoFocus={() => triggerRef.current?.focus()}
          >
            {onView && (
              <DropdownMenuItem 
                onClick={handleView} 
                className="cursor-pointer focus:bg-brown-warm/10"
              >
                <Eye className="h-4 w-4 mr-2" aria-hidden="true" />
                Ver Detalhes
                <span className="sr-only">da receita {recipe.name}</span>
              </DropdownMenuItem>
            )}
            
            {onEdit && (
              <DropdownMenuItem 
                onClick={handleEdit} 
                className="cursor-pointer focus:bg-brown-warm/10"
              >
                <Edit className="h-4 w-4 mr-2" aria-hidden="true" />
                Editar
                <span className="sr-only">receita {recipe.name}</span>
              </DropdownMenuItem>
            )}
            
            {onDuplicate && (
              <DropdownMenuItem 
                onClick={handleDuplicate} 
                className="cursor-pointer focus:bg-brown-warm/10"
              >
                <Copy className="h-4 w-4 mr-2" aria-hidden="true" />
                Duplicar
                <span className="sr-only">receita {recipe.name}</span>
              </DropdownMenuItem>
            )}
            
            {onFavorite && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handleFavorite} 
                  className="cursor-pointer focus:bg-brown-warm/10"
                >
                  <Star className="h-4 w-4 mr-2" aria-hidden="true" />
                  Favoritar
                  <span className="sr-only">receita {recipe.name}</span>
                </DropdownMenuItem>
              </>
            )}
            
            {onDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handleDelete} 
                  className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                  aria-describedby={`delete-warning-${recipe.id}`}
                >
                  <Trash2 className="h-4 w-4 mr-2" aria-hidden="true" />
                  Excluir
                  <span className="sr-only">receita {recipe.name} permanentemente</span>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        
        {/* Hidden warning for delete action */}
        {onDelete && (
          <div id={`delete-warning-${recipe.id}`} className="sr-only">
            Atenção: Esta ação não pode ser desfeita
          </div>
        )}
      </div>
    </>
  );
});

AccessibleRecipeActions.displayName = 'AccessibleRecipeActions';

export const AccessibleRecipeCard = memo<AccessibleRecipeCardProps>(({
  recipe,
  onView,
  onEdit,
  onDuplicate,
  onDelete,
  onFavorite,
  className,
  showActions = true,
  compact = false,
  showCostPerServing = false,
  isLoading = false,
  index
}) => {
  // Generate unique IDs for accessibility
  const cardId = `recipe-card-${recipe.id}`;
  const descriptionId = `recipe-${recipe.id}-description`;

  // Announce loading state to screen readers
  const loadingAnnouncement = isLoading ? 'Carregando' : '';

  // Generate position announcement for screen readers
  const positionAnnouncement = typeof index === 'number' 
    ? `Item ${index + 1}` 
    : '';

  return (
    <Card 
      id={cardId}
      className={cn(
        "group relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:shadow-brown-warm/10",
        "border-brown-warm/10 hover:border-brown-warm/20 focus-within:ring-2 focus-within:ring-brown-warm focus-within:ring-offset-2",
        isLoading && "opacity-50 pointer-events-none",
        className
      )}
      role="article"
      aria-labelledby={`${cardId}-title`}
      aria-describedby={descriptionId}
    >
      {/* Screen reader announcements */}
      <div className="sr-only" aria-live="polite">
        {loadingAnnouncement}
      </div>
      
      <div className="sr-only" id={`${cardId}-position`}>
        {positionAnnouncement}
      </div>

      {compact ? (
        <CardContent className="p-4">
          <div className="flex gap-3">
            <AccessibleRecipeImage recipe={recipe} compact />
            <AccessibleRecipeInfo 
              recipe={recipe} 
              compact 
              showCostPerServing={showCostPerServing} 
            />
          </div>
        </CardContent>
      ) : (
        <>
          <AccessibleRecipeImage recipe={recipe} />
          <CardContent className="p-4">
            <AccessibleRecipeInfo 
              recipe={recipe} 
              showCostPerServing={showCostPerServing} 
            />
          </CardContent>
        </>
      )}

      {showActions && (
        <AccessibleRecipeActions
          recipe={recipe}
          onView={onView}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onFavorite={onFavorite}
          isLoading={isLoading}
        />
      )}

      {/* Hidden description for screen readers */}
      <div id={descriptionId} className="sr-only">
        Receita {recipe.name}. 
        {recipe.description && `${recipe.description}. `}
        Custo total: {formatCurrency(recipe.total_cost)}. 
        Serve {recipe.servings} porções.
        {recipe.category?.name && ` Categoria: ${recipe.category.name}.`}
        {recipe.difficulty && ` Dificuldade: ${getDifficultyInfo(recipe.difficulty).label}.`}
      </div>
    </Card>
  );
});

AccessibleRecipeCard.displayName = 'AccessibleRecipeCard';