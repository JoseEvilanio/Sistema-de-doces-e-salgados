// Enhanced recipe hooks with comprehensive error handling
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RecipeService } from '@/services/recipeService';
import { RecipeFormData, RecipeFilters, Recipe } from '@/types/recipe';
import { useErrorHandling, RECIPE_CONTEXTS } from './useErrorHandling';
import { useRecipeRetry } from './useRetry';
import { toast } from 'sonner';

// Query keys for caching
export const recipeKeys = {
  all: ['recipes'] as const,
  lists: () => [...recipeKeys.all, 'list'] as const,
  list: (userId: string, filters?: RecipeFilters, page?: number) => 
    [...recipeKeys.lists(), { userId, filters, page }] as const,
  details: () => [...recipeKeys.all, 'detail'] as const,
  detail: (id: string) => [...recipeKeys.details(), id] as const,
};

/**
 * Enhanced hook to fetch recipes with error handling and retry
 */
export const useRecipesWithErrorHandling = (
  userId: string,
  filters?: RecipeFilters,
  page: number = 1,
  perPage: number = 12
) => {
  const { handleRecipeError } = useErrorHandling();
  const { executeWithRetry } = useRecipeRetry();

  return useQuery({
    queryKey: recipeKeys.list(userId, filters, page),
    queryFn: async () => {
      return executeWithRetry(
        () => RecipeService.getRecipes(userId, filters, page, perPage),
        'Carregamento de receitas'
      );
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: (failureCount, error) => {
      // Custom retry logic
      const shouldRetry = failureCount < 2 && 
                         !error?.message?.includes('VALIDATION_ERROR') &&
                         !error?.message?.includes('UNAUTHORIZED');
      
      if (!shouldRetry && failureCount > 0) {
        handleRecipeError(error, 'FETCH');
      }
      
      return shouldRetry;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
};

/**
 * Enhanced hook to fetch a single recipe with error handling
 */
export const useRecipeWithErrorHandling = (id: string) => {
  const { handleRecipeError } = useErrorHandling();
  const { executeWithRetry } = useRecipeRetry();

  return useQuery({
    queryKey: recipeKeys.detail(id),
    queryFn: async () => {
      return executeWithRetry(
        () => RecipeService.getRecipeById(id),
        `Carregamento da receita ${id}`
      );
    },
    enabled: !!id,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: (failureCount, error) => {
      const shouldRetry = failureCount < 2 && 
                         !error?.message?.includes('NOT_FOUND') &&
                         !error?.message?.includes('UNAUTHORIZED');
      
      if (!shouldRetry && failureCount > 0) {
        handleRecipeError(error, 'FETCH', id);
      }
      
      return shouldRetry;
    },
  });
};

/**
 * Enhanced hook to create recipes with error handling and optimistic updates
 */
export const useCreateRecipeWithErrorHandling = () => {
  const queryClient = useQueryClient();
  const { handleRecipeError } = useErrorHandling();
  const { executeWithRetry } = useRecipeRetry();

  return useMutation({
    mutationFn: async (data: RecipeFormData) => {
      return executeWithRetry(
        () => RecipeService.createRecipe(data),
        `Criação da receita: ${data.name}`
      );
    },
    onMutate: async (newRecipe) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: recipeKeys.lists() });

      // Snapshot the previous value
      const previousRecipes = queryClient.getQueriesData({ queryKey: recipeKeys.lists() });

      // Optimistically update to the new value
      queryClient.setQueriesData({ queryKey: recipeKeys.lists() }, (old: any) => {
        if (!old) return old;
        
        const optimisticRecipe = {
          id: `temp-${Date.now()}`,
          name: newRecipe.name,
          description: newRecipe.description,
          servings: newRecipe.servings,
          total_cost: 0,
          cost_per_serving: 0,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          user_id: 'current-user', // This would be replaced with actual user ID
          category: null,
          ingredients: []
        };

        return {
          ...old,
          data: [optimisticRecipe, ...old.data],
          count: old.count + 1
        };
      });

      return { previousRecipes };
    },
    onError: (error, variables, context) => {
      // Rollback optimistic update
      if (context?.previousRecipes) {
        context.previousRecipes.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }

      handleRecipeError(error, 'CREATE', variables.name);
    },
    onSuccess: (newRecipe, variables) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });
      
      // Add to cache
      queryClient.setQueryData(
        recipeKeys.detail(newRecipe.id),
        newRecipe
      );

      toast.success(`Receita "${variables.name}" criada com sucesso!`);
    },
    onSettled: () => {
      // Always refetch after error or success
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });
    },
  });
};

/**
 * Enhanced hook to update recipes with error handling
 */
export const useUpdateRecipeWithErrorHandling = () => {
  const queryClient = useQueryClient();
  const { handleRecipeError } = useErrorHandling();
  const { executeWithRetry } = useRecipeRetry();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<RecipeFormData> }) => {
      return executeWithRetry(
        () => RecipeService.updateRecipe(id, data),
        `Atualização da receita: ${data.name || id}`
      );
    },
    onMutate: async ({ id, data }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: recipeKeys.detail(id) });

      // Snapshot the previous value
      const previousRecipe = queryClient.getQueryData(recipeKeys.detail(id));

      // Optimistically update to the new value
      queryClient.setQueryData(recipeKeys.detail(id), (old: Recipe | undefined) => {
        if (!old) return old;
        return { ...old, ...data, updated_at: new Date().toISOString() };
      });

      return { previousRecipe };
    },
    onError: (error, variables, context) => {
      // Rollback optimistic update
      if (context?.previousRecipe) {
        queryClient.setQueryData(recipeKeys.detail(variables.id), context.previousRecipe);
      }

      handleRecipeError(error, 'UPDATE', variables.data.name || variables.id);
    },
    onSuccess: (updatedRecipe, variables) => {
      // Update cache
      queryClient.setQueryData(recipeKeys.detail(variables.id), updatedRecipe);
      
      // Invalidate lists to reflect changes
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });

      toast.success(`Receita "${variables.data.name || 'receita'}" atualizada com sucesso!`);
    },
  });
};

/**
 * Enhanced hook to delete recipes with error handling
 */
export const useDeleteRecipeWithErrorHandling = () => {
  const queryClient = useQueryClient();
  const { handleRecipeError } = useErrorHandling();
  const { executeWithRetry } = useRecipeRetry();

  return useMutation({
    mutationFn: async (id: string) => {
      return executeWithRetry(
        () => RecipeService.deleteRecipe(id),
        `Exclusão da receita ${id}`
      );
    },
    onMutate: async (id) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: recipeKeys.lists() });

      // Snapshot the previous value
      const previousRecipes = queryClient.getQueriesData({ queryKey: recipeKeys.lists() });

      // Optimistically remove from lists
      queryClient.setQueriesData({ queryKey: recipeKeys.lists() }, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.filter((recipe: Recipe) => recipe.id !== id),
          count: old.count - 1
        };
      });

      return { previousRecipes };
    },
    onError: (error, id, context) => {
      // Rollback optimistic update
      if (context?.previousRecipes) {
        context.previousRecipes.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }

      handleRecipeError(error, 'DELETE', id);
    },
    onSuccess: (_, id) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: recipeKeys.detail(id) });
      
      // Invalidate lists
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });

      toast.success('Receita excluída com sucesso!');
    },
  });
};

/**
 * Enhanced hook to duplicate recipes with error handling
 */
export const useDuplicateRecipeWithErrorHandling = () => {
  const queryClient = useQueryClient();
  const { handleRecipeError } = useErrorHandling();
  const { executeWithRetry } = useRecipeRetry();

  return useMutation({
    mutationFn: async (id: string) => {
      return executeWithRetry(
        () => RecipeService.duplicateRecipe(id),
        `Duplicação da receita ${id}`
      );
    },
    onError: (error, id) => {
      handleRecipeError(error, 'DUPLICATE', id);
    },
    onSuccess: (duplicatedRecipe, originalId) => {
      // Add to cache
      queryClient.setQueryData(
        recipeKeys.detail(duplicatedRecipe.id),
        duplicatedRecipe
      );
      
      // Invalidate lists to show new recipe
      queryClient.invalidateQueries({ queryKey: recipeKeys.lists() });

      toast.success(`Receita "${duplicatedRecipe.name}" duplicada com sucesso!`);
    },
  });
};