// Real hooks for ingredient management using Supabase
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { IngredientService } from '@/services/ingredientService';
import { IngredientFormData, IngredientFilters } from '@/types/recipe';
import { toast } from 'sonner';

// Use Supabase generated types
type Ingredient = Database['public']['Tables']['ingredients']['Row'];

/**
 * Hook para buscar todos os ingredientes do usuário autenticado
 */
export const useIngredients = (
  filters?: IngredientFilters,
  page: number = 1,
  perPage: number = 50
) => {
  return useQuery({
    queryKey: ['ingredients', filters, page, perPage],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      return IngredientService.getIngredients(user.id, filters, page, perPage);
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos
  });
};

/**
 * Hook para buscar todos os ingredientes (sem paginação) - usado no seletor de receitas
 */
export const useAllIngredients = () => {
  return useQuery({
    queryKey: ['all-ingredients'],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar todos os ingredientes do usuário (sem paginação)
      const result = await IngredientService.getIngredients(user.id, undefined, 1, 1000);
      return result.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos
  });
};

/**
 * Hook para buscar um ingrediente específico por ID
 */
export const useIngredient = (id: string) => {
  return useQuery({
    queryKey: ['ingredient', id],
    queryFn: () => IngredientService.getIngredientById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

/**
 * Hook para buscar ingredientes (autocomplete)
 */
export const useIngredientSearch = (searchTerm: string, limit: number = 10) => {
  return useQuery({
    queryKey: ['ingredient-search', searchTerm, limit],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      if (searchTerm.length < 2) {
        return [];
      }

      return IngredientService.searchIngredients(user.id, searchTerm, limit);
    },
    enabled: searchTerm.length >= 2,
    staleTime: 2 * 60 * 1000, // 2 minutos
    gcTime: 5 * 60 * 1000, // 5 minutos
  });
};

/**
 * Hook para criar um novo ingrediente
 */
export const useCreateIngredient = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (ingredientData: IngredientFormData) => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      return IngredientService.createIngredient(user.id, ingredientData);
    },
    onSuccess: (newIngredient) => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['all-ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['ingredient-search'] });
      
      toast.success('Ingrediente criado com sucesso!');
      return newIngredient;
    },
    onError: (error: Error) => {
      console.error('Error creating ingredient:', error);
      toast.error(error.message || 'Erro ao criar ingrediente');
    },
  });
};

/**
 * Hook para atualizar um ingrediente
 */
export const useUpdateIngredient = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<IngredientFormData> }) => {
      return IngredientService.updateIngredient(id, data);
    },
    onSuccess: (updatedIngredient) => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['all-ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['ingredient-search'] });
      queryClient.invalidateQueries({ queryKey: ['ingredient', updatedIngredient.id] });
      
      toast.success('Ingrediente atualizado com sucesso!');
      return updatedIngredient;
    },
    onError: (error: Error) => {
      console.error('Error updating ingredient:', error);
      toast.error(error.message || 'Erro ao atualizar ingrediente');
    },
  });
};

/**
 * Hook para deletar um ingrediente
 */
export const useDeleteIngredient = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => {
      return IngredientService.deleteIngredient(id);
    },
    onSuccess: () => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['all-ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['ingredient-search'] });
      
      toast.success('Ingrediente deletado com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error deleting ingredient:', error);
      toast.error(error.message || 'Erro ao deletar ingrediente');
    },
  });
};

/**
 * Hook para verificar se um nome de ingrediente está disponível
 */
export const useCheckIngredientName = (name: string, excludeId?: string) => {
  return useQuery({
    queryKey: ['ingredient-name-check', name, excludeId],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      if (!name || name.length < 2) {
        return true; // Nome muito curto, consideramos disponível
      }

      return IngredientService.isNameAvailable(user.id, name, excludeId);
    },
    enabled: !!name && name.length >= 2,
    staleTime: 30 * 1000, // 30 segundos
    gcTime: 2 * 60 * 1000, // 2 minutos
  });
};

/**
 * Hook para buscar estatísticas dos ingredientes
 */
export const useIngredientStats = () => {
  return useQuery({
    queryKey: ['ingredient-stats'],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      return IngredientService.getIngredientStats(user.id);
    },
    staleTime: 10 * 60 * 1000, // 10 minutos
    gcTime: 30 * 60 * 1000, // 30 minutos
  });
};

/**
 * Hook para importação em lote de ingredientes
 */
export const useBulkImportIngredients = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (ingredients: IngredientFormData[]) => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      return IngredientService.bulkImportIngredients(user.id, ingredients);
    },
    onSuccess: (result) => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['all-ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['ingredient-search'] });
      
      const { success, errors } = result;
      
      if (success.length > 0) {
        toast.success(`${success.length} ingrediente(s) importado(s) com sucesso!`);
      }
      
      if (errors.length > 0) {
        toast.error(`${errors.length} ingrediente(s) falharam na importação`);
      }
      
      return result;
    },
    onError: (error: Error) => {
      console.error('Error bulk importing ingredients:', error);
      toast.error(error.message || 'Erro na importação em lote');
    },
  });
};