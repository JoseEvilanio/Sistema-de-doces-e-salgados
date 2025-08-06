// Component to display category statistics
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tag, TrendingUp, PieChart } from 'lucide-react';
import { useCategoryStats } from '@/hooks/useRecipeCategories';
import { useNavigate } from 'react-router-dom';

interface CategoryStatsProps {
  className?: string;
  showTitle?: boolean;
  maxCategories?: number;
}

export const CategoryStats: React.FC<CategoryStatsProps> = ({ 
  className,
  showTitle = true,
  maxCategories = 5
}) => {
  const { data: categoryStats = [], isLoading } = useCategoryStats();
  const navigate = useNavigate();

  // Sort categories by recipe count and take top N
  const topCategories = categoryStats
    .sort((a, b) => b.recipe_count - a.recipe_count)
    .slice(0, maxCategories);

  const totalRecipes = categoryStats.reduce((sum, stat) => sum + stat.recipe_count, 0);
  const categoriesWithRecipes = categoryStats.filter(stat => stat.recipe_count > 0).length;

  if (isLoading) {
    return (
      <Card className={className}>
        {showTitle && (
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Categorias
            </CardTitle>
          </CardHeader>
        )}
        <CardContent className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="w-4 h-4 rounded-full" />
                <Skeleton className="w-20 h-4" />
              </div>
              <Skeleton className="w-8 h-4" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (categoryStats.length === 0) {
    return (
      <Card className={className}>
        {showTitle && (
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Categorias
            </CardTitle>
          </CardHeader>
        )}
        <CardContent>
          <div className="text-center py-4">
            <Tag className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Nenhuma categoria criada ainda
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-brown-warm">
            <PieChart className="h-5 w-5" />
            Receitas por Categoria
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-4 pb-3 border-b">
          <div className="text-center">
            <div className="text-2xl font-bold text-brown-warm">{categoriesWithRecipes}</div>
            <div className="text-xs text-muted-foreground">Categorias ativas</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-brown-warm">{totalRecipes}</div>
            <div className="text-xs text-muted-foreground">Total de receitas</div>
          </div>
        </div>

        {/* Top Categories */}
        <div className="space-y-3">
          {topCategories.length === 0 ? (
            <div className="text-center py-2">
              <p className="text-sm text-muted-foreground">
                Nenhuma receita categorizada ainda
              </p>
            </div>
          ) : (
            topCategories.map((stat) => {
              // Verificação de segurança para evitar erros
              if (!stat || !stat.category) {
                return null;
              }

              const percentage = totalRecipes > 0 ? (stat.recipe_count / totalRecipes) * 100 : 0;
              const categoryColor = stat.category.color || '#8B4513'; // Cor padrão brown-warm
              const categoryName = stat.category.name || 'Categoria sem nome';
              
              return (
                <div key={stat.category.id || `category-${Math.random()}`} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: categoryColor }}
                      />
                      <span className="text-sm font-medium">{categoryName}</span>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {stat.recipe_count || 0}
                    </Badge>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="h-2 rounded-full transition-all duration-300"
                      style={{ 
                        backgroundColor: categoryColor,
                        width: `${Math.max(percentage, 5)}%` // Minimum 5% for visibility
                      }}
                    />
                  </div>
                  
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{percentage.toFixed(1)}% do total</span>
                    <span>
                      {stat.recipe_count === 1 ? '1 receita' : `${stat.recipe_count || 0} receitas`}
                    </span>
                  </div>
                </div>
              );
            }).filter(Boolean)
          )}
        </div>

        {/* View All Link */}
        {categoryStats.length > maxCategories && (
          <div className="pt-3 border-t">
            <button
              onClick={() => navigate('/categorias')}
              className="w-full text-sm text-brown-warm hover:underline"
            >
              Ver todas as {categoryStats.length} categorias
            </button>
          </div>
        )}

        {/* Manage Categories Link */}
        <div className="pt-2">
          <button
            onClick={() => navigate('/categorias')}
            className="w-full text-xs text-muted-foreground hover:text-brown-warm transition-colors"
          >
            Gerenciar categorias
          </button>
        </div>
      </CardContent>
    </Card>
  );
};