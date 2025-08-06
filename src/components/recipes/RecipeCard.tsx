// Enhanced recipe card component with beautiful visual design
import React from 'react';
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
  Star,
  TrendingUp,
  Calendar,
  Utensils
} from 'lucide-react';
import { Recipe } from '@/types/recipe';
import { formatTime, getDifficultyInfo } from '@/utils/recipeUtils';
import { formatCurrency } from '@/utils/costUtils';
import { cn } from '@/lib/utils';

interface RecipeCardProps {
  recipe: Recipe;
  onView?: (recipe: Recipe) => void;
  onEdit?: (recipe: Recipe) => void;
  onDuplicate?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onFavorite?: (recipe: Recipe) => void;
  className?: string;
  showActions?: boolean;
  compact?: boolean;
}

export const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  onView,
  onEdit,
  onDuplicate,
  onDelete,
  onFavorite,
  className,
  showActions = true,
  compact = false
}) => {
  const difficultyInfo = getDifficultyInfo(recipe.difficulty);
  const totalTime = recipe.total_time || 0;
  const hasImage = !!recipe.image_url;

  const handleCardClick = () => {
    onView?.(recipe);
  };

  const handleActionClick = (e: React.MouseEvent, action: () => void) => {
    e.stopPropagation();
    action();
  };

  return (
    <Card 
      className={cn(
        "group cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-brown-warm/10 hover:-translate-y-1",
        "bg-gradient-to-br from-white to-orange-50/30 border border-orange-100/50 backdrop-blur-sm",
        "relative overflow-hidden",
        className
      )}
      onClick={handleCardClick}
    >
      {/* Decorative gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-brown-warm/5 pointer-events-none" />
      
      {/* Recipe Image */}
      {hasImage && !compact && (
        <div className="relative h-52 overflow-hidden">
          <img
            src={recipe.image_url}
            alt={recipe.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
          
          {/* Category Badge */}
          {recipe.category && (
            <Badge 
              className="absolute top-4 left-4 text-white border-white/30 shadow-lg backdrop-blur-sm font-medium"
              style={{ backgroundColor: `${recipe.category.color}CC` }}
            >
              <Utensils className="h-3 w-3 mr-1" />
              {recipe.category.name}
            </Badge>
          )}
          
          {/* Difficulty Badge */}
          {recipe.difficulty && (
            <Badge 
              className={cn(
                "absolute top-4 right-16 text-white border-white/30 shadow-lg backdrop-blur-sm font-medium",
                difficultyInfo.color === 'green' && "bg-green-500/80",
                difficultyInfo.color === 'yellow' && "bg-yellow-500/80",
                difficultyInfo.color === 'red' && "bg-red-500/80"
              )}
            >
              <ChefHat className="h-3 w-3 mr-1" />
              {difficultyInfo.label}
            </Badge>
          )}
          
          {/* Actions Menu */}
          {showActions && (
            <div className="absolute top-4 right-4">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-9 p-0 bg-white/20 backdrop-blur-md hover:bg-white/30 text-white border border-white/20 shadow-lg"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onClick={(e) => handleActionClick(e, () => onView?.(recipe))}>
                    <Eye className="h-4 w-4 mr-2" />
                    Ver Receita
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => handleActionClick(e, () => onEdit?.(recipe))}>
                    <Edit className="h-4 w-4 mr-2" />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={(e) => handleActionClick(e, () => onDuplicate?.(recipe))}>
                    <Copy className="h-4 w-4 mr-2" />
                    Duplicar
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    onClick={(e) => handleActionClick(e, () => onDelete?.(recipe))}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Deletar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      )}

      <CardHeader className={cn("pb-4 relative z-10", compact && "pb-3")}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className={cn(
              "font-bold text-brown-warm leading-tight",
              compact ? "text-lg" : "text-xl"
            )}>
              {recipe.name}
            </h3>
            
            {recipe.description && !compact && (
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2 leading-relaxed">
                {recipe.description}
              </p>
            )}
          </div>

          {/* Actions Menu for cards without image */}
          {!hasImage && showActions && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-brown-warm/10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={(e) => handleActionClick(e, () => onView?.(recipe))}>
                  <Eye className="h-4 w-4 mr-2" />
                  Ver Receita
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => handleActionClick(e, () => onEdit?.(recipe))}>
                  <Edit className="h-4 w-4 mr-2" />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem onClick={(e) => handleActionClick(e, () => onDuplicate?.(recipe))}>
                  <Copy className="h-4 w-4 mr-2" />
                  Duplicar
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={(e) => handleActionClick(e, () => onDelete?.(recipe))}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Deletar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Category and Difficulty for cards without image */}
        {!hasImage && (
          <div className="flex items-center gap-2 mt-3">
            {recipe.category && (
              <Badge 
                variant="outline" 
                className="text-xs font-medium border-2"
                style={{ 
                  borderColor: recipe.category.color,
                  color: recipe.category.color,
                  backgroundColor: `${recipe.category.color}10`
                }}
              >
                <Utensils className="h-3 w-3 mr-1" />
                {recipe.category.name}
              </Badge>
            )}
            
            {recipe.difficulty && (
              <Badge 
                variant="outline" 
                className={cn(
                  "text-xs font-medium border-2",
                  difficultyInfo.color === 'green' && "text-green-600 border-green-200 bg-green-50",
                  difficultyInfo.color === 'yellow' && "text-yellow-600 border-yellow-200 bg-yellow-50",
                  difficultyInfo.color === 'red' && "text-red-600 border-red-200 bg-red-50"
                )}
              >
                <ChefHat className="h-3 w-3 mr-1" />
                {difficultyInfo.label}
              </Badge>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent className={cn("pt-0 relative z-10", compact && "pb-4")}>
        {/* Recipe Stats */}
        <div className={cn(
          "grid gap-4 mb-5",
          compact ? "grid-cols-2" : "grid-cols-2"
        )}>
          {/* Time and Servings */}
          <div className="space-y-3">
            {totalTime > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">{formatTime(totalTime)}</p>
                  <p className="text-xs text-muted-foreground">Tempo total</p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-100 text-purple-600">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{recipe.servings} porções</p>
                <p className="text-xs text-muted-foreground">Rendimento</p>
              </div>
            </div>
          </div>

          {/* Cost Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-green-100 text-green-600">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{formatCurrency(recipe.cost_per_serving)}</p>
                <p className="text-xs text-muted-foreground">Por porção</p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600">
                <DollarSign className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{formatCurrency(recipe.total_cost)}</p>
                <p className="text-xs text-muted-foreground">Custo total</p>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Cost Summary */}
        <div className={cn(
          "relative p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-100/50",
          compact && "p-3"
        )}>
          <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-blue-500/5 rounded-xl" />
          <div className="relative flex items-center justify-between">
            <div className="text-center flex-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Custo Total</p>
              <p className={cn(
                "font-bold text-brown-warm mt-1",
                compact ? "text-lg" : "text-xl"
              )}>
                {formatCurrency(recipe.total_cost)}
              </p>
            </div>
            
            <div className="w-px h-12 bg-gradient-to-b from-transparent via-gray-200 to-transparent mx-4" />
            
            <div className="text-center flex-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Por Porção</p>
              <p className={cn(
                "font-bold text-green-600 mt-1",
                compact ? "text-lg" : "text-xl"
              )}>
                {formatCurrency(recipe.cost_per_serving)}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        {!compact && showActions && (
          <div className="flex gap-2 mt-5 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 border-brown-warm/20 hover:bg-brown-warm hover:text-white transition-all duration-200"
              onClick={(e) => handleActionClick(e, () => onView?.(recipe))}
            >
              <Eye className="h-4 w-4 mr-2" />
              Ver
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 border-blue-200 hover:bg-blue-500 hover:text-white transition-all duration-200"
              onClick={(e) => handleActionClick(e, () => onEdit?.(recipe))}
            >
              <Edit className="h-4 w-4 mr-2" />
              Editar
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-green-200 hover:bg-green-500 hover:text-white transition-all duration-200"
              onClick={(e) => handleActionClick(e, () => onDuplicate?.(recipe))}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Recipe Meta */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            <span>
              {new Date(recipe.created_at).toLocaleDateString('pt-BR')}
            </span>
          </div>
          
          {recipe.updated_at !== recipe.created_at && (
            <div className="flex items-center gap-1">
              <span>Atualizada em</span>
              <span className="font-medium">
                {new Date(recipe.updated_at).toLocaleDateString('pt-BR')}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};