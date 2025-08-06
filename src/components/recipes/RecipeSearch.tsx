// Recipe search component with real-time search
import React, { useState, useEffect, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Search, X, Clock, Filter } from 'lucide-react';
import { useRecipeSearch } from '@/hooks/useRecipes';
import { Recipe } from '@/types/recipe';
import { formatCurrency } from '@/utils/costUtils';
import { formatTime } from '@/utils/recipeUtils';
import { cn } from '@/lib/utils';

interface RecipeSearchProps {
  onRecipeSelect?: (recipe: Recipe) => void;
  placeholder?: string;
  className?: string;
  showRecentSearches?: boolean;
}

interface SearchResult {
  recipe: Recipe;
  matchType: 'name' | 'description' | 'instructions';
  matchText: string;
}

export const RecipeSearch: React.FC<RecipeSearchProps> = ({
  onRecipeSelect,
  placeholder = "Buscar receitas...",
  className,
  showRecentSearches = true
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const { data: searchResults = [], isLoading } = useRecipeSearch(searchTerm, 10);

  // Load recent searches from localStorage
  useEffect(() => {
    if (showRecentSearches) {
      const saved = localStorage.getItem('recipe-recent-searches');
      if (saved) {
        try {
          setRecentSearches(JSON.parse(saved));
        } catch (error) {
          console.error('Error loading recent searches:', error);
        }
      }
    }
  }, [showRecentSearches]);

  // Save recent searches to localStorage
  const saveRecentSearch = (term: string) => {
    if (!showRecentSearches || term.length < 2) return;

    const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('recipe-recent-searches', JSON.stringify(updated));
  };

  // Process search results with match highlighting
  const processedResults = useMemo((): SearchResult[] => {
    if (!searchTerm || searchTerm.length < 2) return [];

    return searchResults.map(recipe => {
      const term = searchTerm.toLowerCase();
      
      // Check name match
      if (recipe.name.toLowerCase().includes(term)) {
        return {
          recipe,
          matchType: 'name' as const,
          matchText: recipe.name
        };
      }
      
      // Check description match
      if (recipe.description?.toLowerCase().includes(term)) {
        return {
          recipe,
          matchType: 'description' as const,
          matchText: recipe.description
        };
      }
      
      // Check instructions match
      if (recipe.instructions?.toLowerCase().includes(term)) {
        return {
          recipe,
          matchType: 'instructions' as const,
          matchText: recipe.instructions.substring(0, 100) + '...'
        };
      }

      // Default to name if no specific match found
      return {
        recipe,
        matchType: 'name' as const,
        matchText: recipe.name
      };
    });
  }, [searchResults, searchTerm]);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term.length >= 2) {
      setIsOpen(true);
      saveRecentSearch(term);
    } else {
      setIsOpen(false);
    }
  };

  const handleRecipeSelect = (recipe: Recipe) => {
    setIsOpen(false);
    setSearchTerm('');
    onRecipeSelect?.(recipe);
  };

  const handleRecentSearchSelect = (term: string) => {
    setSearchTerm(term);
    setIsOpen(true);
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem('recipe-recent-searches');
  };

  const highlightMatch = (text: string, term: string) => {
    if (!term) return text;
    
    const regex = new RegExp(`(${term})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 text-yellow-900 px-0.5 rounded">
          {part}
        </mark>
      ) : part
    );
  };

  return (
    <div className={cn("relative", className)}>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={placeholder}
              className="pl-10 pr-10"
              onFocus={() => {
                if (searchTerm.length >= 2 || (showRecentSearches && recentSearches.length > 0)) {
                  setIsOpen(true);
                }
              }}
            />
            {searchTerm && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                onClick={() => {
                  setSearchTerm('');
                  setIsOpen(false);
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </PopoverTrigger>
        
        <PopoverContent 
          className="w-[var(--radix-popover-trigger-width)] p-0" 
          align="start"
          sideOffset={4}
        >
          <Command>
            <CommandList className="max-h-80">
              {/* Loading State */}
              {isLoading && searchTerm.length >= 2 && (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-brown-warm mx-auto mb-2"></div>
                  Buscando receitas...
                </div>
              )}

              {/* Recent Searches */}
              {showRecentSearches && recentSearches.length > 0 && searchTerm.length < 2 && (
                <CommandGroup heading="Buscas Recentes">
                  {recentSearches.map((term, index) => (
                    <CommandItem
                      key={index}
                      onSelect={() => handleRecentSearchSelect(term)}
                      className="cursor-pointer"
                    >
                      <Clock className="h-3 w-3 mr-2 text-muted-foreground" />
                      {term}
                    </CommandItem>
                  ))}
                  <div className="px-2 py-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearRecentSearches}
                      className="w-full text-xs text-muted-foreground hover:text-foreground"
                    >
                      Limpar histórico
                    </Button>
                  </div>
                </CommandGroup>
              )}

              {/* Search Results */}
              {searchTerm.length >= 2 && (
                <>
                  {processedResults.length === 0 && !isLoading ? (
                    <CommandEmpty>
                      <div className="text-center py-4">
                        <Search className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
                        <p className="text-sm text-muted-foreground">
                          Nenhuma receita encontrada para "{searchTerm}"
                        </p>
                      </div>
                    </CommandEmpty>
                  ) : (
                    <CommandGroup heading={`Receitas (${processedResults.length})`}>
                      {processedResults.map((result) => (
                        <CommandItem
                          key={result.recipe.id}
                          onSelect={() => handleRecipeSelect(result.recipe)}
                          className="cursor-pointer p-3"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h4 className="font-medium text-sm truncate">
                                {highlightMatch(result.recipe.name, searchTerm)}
                              </h4>
                              <Badge variant="outline" className="text-xs shrink-0">
                                {result.recipe.category?.name || 'Sem categoria'}
                              </Badge>
                            </div>
                            
                            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-1">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {result.recipe.total_time ? formatTime(result.recipe.total_time) : 'N/A'}
                              </span>
                              <span>{result.recipe.servings} porções</span>
                              <span className="font-medium text-brown-warm">
                                {formatCurrency(result.recipe.cost_per_serving)}/porção
                              </span>
                            </div>

                            {result.matchType !== 'name' && (
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {highlightMatch(result.matchText, searchTerm)}
                              </p>
                            )}
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </>
              )}

              {/* Help Text */}
              {searchTerm.length === 1 && (
                <div className="p-4 text-center text-xs text-muted-foreground">
                  Digite pelo menos 2 caracteres para buscar
                </div>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};