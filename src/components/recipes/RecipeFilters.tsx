// Recipe filters component for advanced filtering
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { 
  Filter, 
  X, 
  ChevronDown, 
  ChevronUp, 
  DollarSign, 
  Clock, 
  Users,
  ChefHat,
  Tag
} from 'lucide-react';
import { RecipeFilters as RecipeFiltersType, DifficultyLevel } from '@/types/recipe';
import { useRecipeCategories } from '@/hooks/useRecipeCategories';
import { formatCurrency } from '@/utils/costUtils';
import { cn } from '@/lib/utils';

interface RecipeFiltersProps {
  filters: RecipeFiltersType;
  onFiltersChange: (filters: RecipeFiltersType) => void;
  onClearFilters: () => void;
  className?: string;
  compact?: boolean;
}

interface FilterSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const FilterSection: React.FC<FilterSectionProps> = ({ 
  title, 
  icon, 
  children, 
  defaultOpen = false 
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full justify-between p-3 h-auto">
          <div className="flex items-center gap-2">
            {icon}
            <span className="font-medium">{title}</span>
          </div>
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="px-3 pb-3">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
};

export const RecipeFilters: React.FC<RecipeFiltersProps> = ({
  filters,
  onFiltersChange,
  onClearFilters,
  className,
  compact = false
}) => {
  const { data: categories = [] } = useRecipeCategories();

  const updateFilter = <K extends keyof RecipeFiltersType>(
    key: K,
    value: RecipeFiltersType[K]
  ) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const removeFilter = (key: keyof RecipeFiltersType) => {
    const newFilters = { ...filters };
    delete newFilters[key];
    onFiltersChange(newFilters);
  };

  // Count active filters
  const activeFiltersCount = Object.keys(filters).filter(key => {
    const value = filters[key as keyof RecipeFiltersType];
    return value !== undefined && value !== '' && value !== null;
  }).length;

  // Get active filter badges
  const getActiveFilterBadges = () => {
    const badges: Array<{ key: string; label: string; value: any }> = [];

    if (filters.category_id) {
      const category = categories.find(c => c.id === filters.category_id);
      badges.push({
        key: 'category_id',
        label: 'Categoria',
        value: category?.name || 'Categoria'
      });
    }

    if (filters.difficulty) {
      const difficultyLabels = {
        facil: 'Fácil',
        medio: 'Médio',
        dificil: 'Difícil'
      };
      badges.push({
        key: 'difficulty',
        label: 'Dificuldade',
        value: difficultyLabels[filters.difficulty]
      });
    }

    if (filters.min_cost !== undefined || filters.max_cost !== undefined) {
      const min = filters.min_cost || 0;
      const max = filters.max_cost || 100;
      badges.push({
        key: 'cost',
        label: 'Custo',
        value: `${formatCurrency(min)} - ${formatCurrency(max)}`
      });
    }

    return badges;
  };

  const activeFilterBadges = getActiveFilterBadges();

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2 flex-wrap", className)}>
        {/* Active Filters */}
        {activeFilterBadges.map((badge) => (
          <Badge key={badge.key} variant="secondary" className="gap-1">
            {badge.label}: {badge.value}
            <Button
              variant="ghost"
              size="sm"
              className="h-3 w-3 p-0 hover:bg-transparent"
              onClick={() => {
                if (badge.key === 'cost') {
                  removeFilter('min_cost');
                  removeFilter('max_cost');
                } else {
                  removeFilter(badge.key as keyof RecipeFiltersType);
                }
              }}
            >
              <X className="h-2 w-2" />
            </Button>
          </Badge>
        ))}

        {/* Clear All */}
        {activeFiltersCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onClearFilters}>
            Limpar Filtros
          </Button>
        )}
      </div>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-brown-warm flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filtros
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-1">
                {activeFiltersCount}
              </Badge>
            )}
          </CardTitle>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={onClearFilters}>
              <X className="h-4 w-4 mr-1" />
              Limpar
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-0">
        {/* Active Filters Summary */}
        {activeFilterBadges.length > 0 && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-1">
              {activeFilterBadges.map((badge) => (
                <Badge key={badge.key} variant="secondary" className="gap-1 text-xs">
                  {badge.label}: {badge.value}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-3 w-3 p-0 hover:bg-transparent"
                    onClick={() => {
                      if (badge.key === 'cost') {
                        removeFilter('min_cost');
                        removeFilter('max_cost');
                      } else {
                        removeFilter(badge.key as keyof RecipeFiltersType);
                      }
                    }}
                  >
                    <X className="h-2 w-2" />
                  </Button>
                </Badge>
              ))}
            </div>
            <Separator className="mt-3" />
          </div>
        )}

        {/* Category Filter */}
        <FilterSection
          title="Categoria"
          icon={<Tag className="h-4 w-4" />}
          defaultOpen={!!filters.category_id}
        >
          <div className="space-y-2">
            <Select
              value={filters.category_id || 'all'}
              onValueChange={(value) => updateFilter('category_id', value === 'all' ? undefined : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas as categorias" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: category.color }}
                      />
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </FilterSection>

        <Separator />

        {/* Difficulty Filter */}
        <FilterSection
          title="Dificuldade"
          icon={<ChefHat className="h-4 w-4" />}
          defaultOpen={!!filters.difficulty}
        >
          <div className="space-y-2">
            <Select
              value={filters.difficulty || 'all'}
              onValueChange={(value) => updateFilter('difficulty', value === 'all' ? undefined : (value as DifficultyLevel))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas as dificuldades" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as dificuldades</SelectItem>
                <SelectItem value="facil">
                  <Badge variant="outline" className="text-green-600 border-green-200">
                    Fácil
                  </Badge>
                </SelectItem>
                <SelectItem value="medio">
                  <Badge variant="outline" className="text-yellow-600 border-yellow-200">
                    Médio
                  </Badge>
                </SelectItem>
                <SelectItem value="dificil">
                  <Badge variant="outline" className="text-red-600 border-red-200">
                    Difícil
                  </Badge>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </FilterSection>

        <Separator />

        {/* Cost Range Filter */}
        <FilterSection
          title="Faixa de Custo"
          icon={<DollarSign className="h-4 w-4" />}
          defaultOpen={filters.min_cost !== undefined || filters.max_cost !== undefined}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="min-cost" className="text-xs">Mínimo</Label>
                <Input
                  id="min-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0,00"
                  value={filters.min_cost || ''}
                  onChange={(e) => updateFilter('min_cost', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div>
                <Label htmlFor="max-cost" className="text-xs">Máximo</Label>
                <Input
                  id="max-cost"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="100,00"
                  value={filters.max_cost || ''}
                  onChange={(e) => updateFilter('max_cost', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            {/* Quick Cost Filters */}
            <div className="flex flex-wrap gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  updateFilter('min_cost', 0);
                  updateFilter('max_cost', 5);
                }}
                className="text-xs"
              >
                Até R$ 5
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  updateFilter('min_cost', 5);
                  updateFilter('max_cost', 15);
                }}
                className="text-xs"
              >
                R$ 5 - R$ 15
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  updateFilter('min_cost', 15);
                  updateFilter('max_cost', undefined);
                }}
                className="text-xs"
              >
                Acima de R$ 15
              </Button>
            </div>
          </div>
        </FilterSection>
      </CardContent>
    </Card>
  );
};