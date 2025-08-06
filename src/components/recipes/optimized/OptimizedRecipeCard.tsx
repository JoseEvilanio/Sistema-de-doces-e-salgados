// Performance-optimized recipe card component
import React, { memo, useCallback } from 'react';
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

interface OptimizedRecipeCardProps {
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
}

// Memoized sub-components for better performance
const RecipeImage = memo<{ recipe: Recipe; compact?: boolean }>(({ recipe, compact }) => {
  const imageSize = compact ? 'h-16 w-16' : 'h-48';
  
  return (
    <div className={cn(
      "relative overflow-hidden rounded-t-lg bg-muted",
      imageSize,
      compact && "rounded-lg flex-shrink-0"
    )}>
      {recipe.image_url ? (
        <img
          src={recipe.image_url}
          alt={recipe.name}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brown-warm/10 to-brown-warm/20">
          <ChefHat className="h-8 w-8 text-brown-warm/40" />
        </div>
      )}
      
      {recipe.category && (
        <Badge 
          className="absolute top-2 left-2 text-xs"
          style={{ 
            backgroundColor: recipe.category.color,
            color: 'white'
          }}
        >
          {recipe.category.name}
        </Badge>
      )}
    </div>
  );
});

RecipeImage.displayName = 'RecipeImage';

const RecipeInfo = memo<{ 
  recipe: Recipe; 
  compact?: boolean; 
  showCostPerServing?: boolean;
}>(({ recipe, compact, showCostPerServing }) => {
  const difficultyInfo = getDifficultyInfo(recipe.difficulty);
  const totalTime = (recipe.prep_time || 0) + (recipe.cook_time || 0);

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
      </div>

      <div className={cn(
        "flex items-center gap-4 text-xs text-muted-foreground",
        compact && "gap-2"
      )}>
        {totalTime > 0 && (
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>{formatTime(totalTime)}</span>
          </div>
        )}
        
        <div className="flex items-center gap-1">
          <Users className="h-3 w-3" />
          <span>{recipe.servings} porções</span>
        </div>
        
        {recipe.difficulty && (
          <Badge 
            variant="outline" 
            className={cn(
              "text-xs border-current",
              difficultyInfo.color === 'green' && "text-green-600 border-green-200",
              difficultyInfo.color === 'yellow' && "text-yellow-600 border-yellow-200",
              difficultyInfo.color === 'red' && "text-red-600 border-red-200"
            )}
          >
            {difficultyInfo.label}
          </Badge>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-brown-warm font-semibold">
            <DollarSign className="h-3 w-3" />
            <span className={compact ? "text-sm" : "text-base"}>
              {formatCurrency(recipe.total_cost)}
            </span>
          </div>
          
          {showCostPerServing && (
            <div className="text-xs text-muted-foreground">
              {formatCurrency(recipe.cost_per_serving)}/porção
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

RecipeInfo.displayName = 'RecipeInfo';

const RecipeActions = memo<{
  recipe: Recipe;
  onView?: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDuplicate?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onFavorite?: (recipe: Recipe) => void;
  isLoading?: boolean;
}>(({ recipe, onView, onEdit, onDuplicate, onDelete, onFavorite, isLoading }) => {
  const handleView = useCallback(() => onView?.(recipe), [onView, recipe]);
  const handleEdit = useCallback(() => onEdit?.(recipe), [onEdit, recipe]);
  const handleDuplicate = useCallback(() => onDuplicate?.(recipe), [onDuplicate, recipe]);
  const handleDelete = useCallback(() => onDelete?.(recipe), [onDelete, recipe]);
  const handleFavorite = useCallback(() => onFavorite?.(recipe), [onFavorite, recipe]);

  const handleCardClick = useCallback((e: React.MouseEvent) => {
    // Prevent card click when clicking on action buttons
    if ((e.target as HTMLElement).closest('button, [role="menuitem"]')) {
      return;
    }
    handleView();
  }, [handleView]);

  return (
    <>
      {/* Card click handler */}
      <div 
        className="absolute inset-0 cursor-pointer z-0" 
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleView();
          }
        }}
        aria-label={`Ver detalhes de ${recipe.name}`}
      />

      {/* Action buttons */}
      <div className="absolute top-2 right-2 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white/90"
              disabled={isLoading}
            >
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">Abrir menu de ações</span>
            </Button>
          </DropdownMenuTrigger>
          
          <DropdownMenuContent align="end" className="w-48">
            {onView && (
              <DropdownMenuItem onClick={handleView} className="cursor-pointer">
                <Eye className="h-4 w-4 mr-2" />
                Ver Detalhes
              </DropdownMenuItem>
            )}
            
            {onEdit && (
              <DropdownMenuItem onClick={handleEdit} className="cursor-pointer">
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </DropdownMenuItem>
            )}
            
            {onDuplicate && (
              <DropdownMenuItem onClick={handleDuplicate} className="cursor-pointer">
                <Copy className="h-4 w-4 mr-2" />
                Duplicar
              </DropdownMenuItem>
            )}
            
            {onFavorite && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleFavorite} className="cursor-pointer">
                  <Star className="h-4 w-4 mr-2" />
                  Favoritar
                </DropdownMenuItem>
              </>
            )}
            
            {onDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handleDelete} 
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
});

RecipeActions.displayName = 'RecipeActions';

export const OptimizedRecipeCard = memo<OptimizedRecipeCardProps>(({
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
  isLoading = false
}) => {
  return (
    <Card className={cn(
      "group relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:shadow-brown-warm/10",
      "border-brown-warm/10 hover:border-brown-warm/20",
      isLoading && "opacity-50 pointer-events-none",
      className
    )}>
      {compact ? (
        <CardContent className="p-4">
          <div className="flex gap-3">
            <RecipeImage recipe={recipe} compact />
            <RecipeInfo 
              recipe={recipe} 
              compact 
              showCostPerServing={showCostPerServing} 
            />
          </div>
        </CardContent>
      ) : (
        <>
          <RecipeImage recipe={recipe} />
          <CardContent className="p-4">
            <RecipeInfo 
              recipe={recipe} 
              showCostPerServing={showCostPerServing} 
            />
          </CardContent>
        </>
      )}

      {showActions && (
        <RecipeActions
          recipe={recipe}
          onView={onView}
          onEdit={onEdit}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onFavorite={onFavorite}
          isLoading={isLoading}
        />
      )}
    </Card>
  );
});

OptimizedRecipeCard.displayName = 'OptimizedRecipeCard';

// Performance comparison component for debugging
export const RecipeCardPerformanceWrapper = memo<OptimizedRecipeCardProps & {
  enableProfiling?: boolean;
}>(({ enableProfiling, ...props }) => {
  if (enableProfiling && process.env.NODE_ENV === 'development') {
    const startTime = performance.now();
    
    React.useEffect(() => {
      const endTime = performance.now();
      console.log(`RecipeCard render time: ${endTime - startTime}ms`);
    });
  }

  return <OptimizedRecipeCard {...props} />;
});

RecipeCardPerformanceWrapper.displayName = 'RecipeCardPerformanceWrapper';