// Performance-optimized hooks for recipe management
import { useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { debounce } from 'lodash-es';
import { Recipe, RecipeFilters, RecipeFormData } from '@/types/recipe';
import { useRecipes, useCreateRecipe, useUpdateRecipe, useDeleteRecipe } from '@/hooks/useRecipes';

// Optimized recipe list hook with intelligent caching and debouncing
export const useOptimizedRecipes = (
  filters: RecipeFilters = {},
  page: number = 1,
  perPage: number = 12
) => {
  const queryClient = useQueryClient();
  const previousFiltersRef = useRef<RecipeFilters>({});
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  // Memoize stable filter object to prevent unnecessary re-renders
  const stableFilters = useMemo(() => {
    const { search, ...otherFilters } = filters;
    
    // Only update search after debounce
    if (search !== previousFiltersRef.current.search) {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      
      searchTimeoutRef.current = setTimeout(() => {
        previousFiltersRef.current = { ...filters };
      }, 300);
      
      // Return previous search term while debouncing
      return {
        ...otherFilters,
        search: previousFiltersRef.current.search || ''
      };
    }
    
    return filters;
  }, [filters]);

  // Use the base hook with optimized filters
  const query = useRecipes(stableFilters, page, perPage);

  // Prefetch next page for better UX
  useEffect(() => {
    if (query.data && page < query.data.total_pages) {
      queryClient.prefetchQuery({
        queryKey: ['recipes', stableFilters, page + 1, perPage],
        queryFn: () => {
          // This would be the same function used in useRecipes
          return Promise.resolve({ data: [], count: 0, page: page + 1, per_page: perPage, total_pages: 0 });
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
      });
    }
  }, [query.data, page, stableFilters, perPage, queryClient]);

  // Memoize expensive computations
  const optimizedData = useMemo(() => {
    if (!query.data) return null;
    
    return {
      ...query.data,
      data: query.data.data.map(recipe => ({
        ...recipe,
        // Pre-compute expensive display values
        formattedCost: new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL'
        }).format(recipe.cost_per_serving),
        totalTimeFormatted: formatTime(recipe.prep_time, recipe.cook_time),
        difficultyInfo: getDifficultyInfo(recipe.difficulty)
      }))
    };
  }, [query.data]);

  return {
    ...query,
    data: optimizedData
  };
};

// Optimized recipe creation with validation caching
export const useOptimizedCreateRecipe = () => {
  const queryClient = useQueryClient();
  const createMutation = useCreateRecipe();
  const validationCacheRef = useRef<Map<string, { isValid: boolean; errors: string[] }>>(new Map());

  // Memoized validation function
  const validateRecipe = useCallback((data: RecipeFormData) => {
    const cacheKey = JSON.stringify({
      name: data.name,
      servings: data.servings,
      ingredientCount: data.ingredients?.length || 0
    });

    // Check cache first
    if (validationCacheRef.current.has(cacheKey)) {
      return validationCacheRef.current.get(cacheKey)!;
    }

    // Perform validation
    const errors: string[] = [];
    
    if (!data.name?.trim()) {
      errors.push('Nome da receita é obrigatório');
    }
    
    if (!data.servings || data.servings < 1) {
      errors.push('Número de porções deve ser pelo menos 1');
    }
    
    if (!data.ingredients || data.ingredients.length === 0) {
      errors.push('Pelo menos um ingrediente é necessário');
    }

    const result = {
      isValid: errors.length === 0,
      errors
    };

    // Cache result
    validationCacheRef.current.set(cacheKey, result);
    
    // Limit cache size
    if (validationCacheRef.current.size > 100) {
      const firstKey = validationCacheRef.current.keys().next().value;
      validationCacheRef.current.delete(firstKey);
    }

    return result;
  }, []);

  // Optimized mutation with intelligent cache updates
  const optimizedMutation = useMutation({
    mutationFn: async (data: RecipeFormData) => {
      // Validate before sending
      const validation = validateRecipe(data);
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      return createMutation.mutateAsync(data);
    },
    onSuccess: (newRecipe) => {
      // Optimistically update all relevant queries
      queryClient.setQueriesData(
        { queryKey: ['mock-recipes'] },
        (oldData: any) => {
          if (!oldData) return oldData;
          
          return {
            ...oldData,
            data: [newRecipe, ...oldData.data],
            count: oldData.count + 1
          };
        }
      );

      // Clear validation cache
      validationCacheRef.current.clear();
    },
    ...createMutation
  });

  return {
    ...optimizedMutation,
    validateRecipe
  };
};

// Optimized search hook with intelligent caching
export const useOptimizedSearch = (initialQuery: string = '') => {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const searchCacheRef = useRef<Map<string, Recipe[]>>(new Map());
  const timeoutRef = useRef<NodeJS.Timeout>();

  // Debounce search query
  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [query]);

  // Memoized search function
  const searchRecipes = useCallback((recipes: Recipe[], searchTerm: string) => {
    if (!searchTerm.trim()) return recipes;

    // Check cache
    const cacheKey = searchTerm.toLowerCase();
    if (searchCacheRef.current.has(cacheKey)) {
      return searchCacheRef.current.get(cacheKey)!;
    }

    // Perform search with weighted scoring
    const searchTerms = searchTerm.toLowerCase().split(' ').filter(term => term.length > 0);
    
    const scoredResults = recipes.map(recipe => {
      let score = 0;
      const searchableText = [
        recipe.name,
        recipe.description || '',
        recipe.instructions || '',
        ...(recipe.ingredients?.map(ing => ing.ingredient?.name || '') || [])
      ].join(' ').toLowerCase();

      searchTerms.forEach(term => {
        // Exact name match gets highest score
        if (recipe.name.toLowerCase().includes(term)) {
          score += 10;
        }
        // Description match
        if (recipe.description?.toLowerCase().includes(term)) {
          score += 5;
        }
        // Ingredient match
        if (recipe.ingredients?.some(ing => 
          ing.ingredient?.name.toLowerCase().includes(term)
        )) {
          score += 3;
        }
        // Instructions match
        if (recipe.instructions?.toLowerCase().includes(term)) {
          score += 2;
        }
      });

      return { recipe, score };
    });

    const results = scoredResults
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.recipe);

    // Cache results
    searchCacheRef.current.set(cacheKey, results);
    
    // Limit cache size
    if (searchCacheRef.current.size > 50) {
      const firstKey = searchCacheRef.current.keys().next().value;
      searchCacheRef.current.delete(firstKey);
    }

    return results;
  }, []);

  return {
    query,
    debouncedQuery,
    setQuery,
    searchRecipes
  };
};

// Helper functions
function formatTime(prepTime?: number, cookTime?: number): string {
  const total = (prepTime || 0) + (cookTime || 0);
  if (total === 0) return '0 min';
  
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}min`;
}

function getDifficultyInfo(difficulty?: string) {
  switch (difficulty) {
    case 'facil':
      return { label: 'Fácil', color: 'green', description: 'Receita simples' };
    case 'medio':
      return { label: 'Médio', color: 'yellow', description: 'Receita moderada' };
    case 'dificil':
      return { label: 'Difícil', color: 'red', description: 'Receita complexa' };
    default:
      return { label: 'Não definido', color: 'gray', description: 'Dificuldade não especificada' };
  }
}