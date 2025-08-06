// Real hooks for recipe management using Supabase
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { RecipeService } from '@/services/recipeService';
import { RecipeFormData, RecipeFilters, Recipe, RecipeWithDetails } from '@/types/recipe';
import { toast } from 'sonner';

/**
 * Hook para buscar receitas com filtros e paginação
 */
export const useRecipes = (
  filters?: RecipeFilters,
  page: number = 1,
  perPage: number = 12
) => {
  return useQuery({
    queryKey: ['recipes', filters, page, perPage],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      return RecipeService.getRecipes(user.id, filters, page, perPage);
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos
  });
};

/**
 * Hook para buscar uma receita específica por ID
 */
export const useRecipe = (id: string) => {
  return useQuery({
    queryKey: ['recipe', id],
    queryFn: async () => {
      if (!id) return null;
      return RecipeService.getRecipeById(id);
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

/**
 * Hook para buscar receitas (autocomplete)
 */
export const useRecipeSearch = (searchTerm: string, limit: number = 20) => {
  return useQuery({
    queryKey: ['recipe-search', searchTerm, limit],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      if (searchTerm.length < 2) {
        return [];
      }

      return RecipeService.searchRecipes(user.id, searchTerm, limit);
    },
    enabled: searchTerm.length >= 2,
    staleTime: 2 * 60 * 1000, // 2 minutos
    gcTime: 5 * 60 * 1000, // 5 minutos
  });
};

/**
 * Hook para criar uma nova receita
 */
export const useCreateRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (recipeData: RecipeFormData) => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      return RecipeService.createRecipe(user.id, recipeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success('Receita criada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error creating recipe:', error);
      toast.error(error.message || 'Erro ao criar receita');
    },
  });
};

/**
 * Hook para atualizar uma receita
 */
export const useUpdateRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<RecipeFormData> }) => {
      return RecipeService.updateRecipe(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      queryClient.invalidateQueries({ queryKey: ['recipe'] });
      toast.success('Receita atualizada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error updating recipe:', error);
      toast.error(error.message || 'Erro ao atualizar receita');
    },
  });
};

/**
 * Hook para deletar uma receita
 */
export const useDeleteRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      return RecipeService.deleteRecipe(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success('Receita deletada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error deleting recipe:', error);
      toast.error(error.message || 'Erro ao deletar receita');
    },
  });
};

/**
 * Hook para duplicar uma receita
 */
export const useDuplicateRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      return RecipeService.duplicateRecipe(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
      toast.success('Receita duplicada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error duplicating recipe:', error);
      toast.error(error.message || 'Erro ao duplicar receita');
    },
  });
};