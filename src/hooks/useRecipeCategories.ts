// Real hooks for recipe category management using Supabase
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

// Use Supabase generated types
type RecipeCategory = Database['public']['Tables']['recipe_categories']['Row'];

/**
 * Hook para buscar todas as categorias de receitas
 */
export const useRecipeCategories = () => {
  return useQuery({
    queryKey: ['recipe-categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recipe_categories')
        .select('*')
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching recipe categories:', error);
        throw new Error(`Erro ao buscar categorias: ${error.message}`);
      }

      return data || [];
    },
    staleTime: 30 * 60 * 1000, // 30 minutos (categorias mudam pouco)
    gcTime: 60 * 60 * 1000, // 1 hora
  });
};

/**
 * Hook para buscar estatísticas das categorias
 */
export const useCategoryStats = () => {
  return useQuery({
    queryKey: ['category-stats'],
    queryFn: async () => {
      // Verificar se o usuário está autenticado
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar estatísticas das categorias
      const { data, error } = await supabase
        .from('recipes')
        .select(`
          category_id,
          category:recipe_categories(name, color),
          total_cost,
          cost_per_serving
        `)
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (error) {
        console.error('Error fetching category stats:', error);
        throw new Error(`Erro ao buscar estatísticas: ${error.message}`);
      }

      // Processar estatísticas
      const stats = (data || []).reduce((acc: any, recipe: any) => {
        const categoryId = recipe.category_id || 'uncategorized';
        const categoryName = recipe.category?.name || 'Sem categoria';
        const categoryColor = recipe.category?.color || '#gray';

        if (!acc[categoryId]) {
          acc[categoryId] = {
            category: {
              id: categoryId,
              name: categoryName,
              color: categoryColor,
              description: recipe.category?.description || '',
              created_at: recipe.category?.created_at || new Date().toISOString(),
              updated_at: recipe.category?.updated_at || new Date().toISOString()
            },
            recipe_count: 0,
            totalCost: 0,
            avgCostPerServing: 0
          };
        }

        acc[categoryId].recipe_count += 1;
        acc[categoryId].totalCost += recipe.total_cost || 0;
        acc[categoryId].avgCostPerServing += recipe.cost_per_serving || 0;

        return acc;
      }, {});

      // Calcular médias
      Object.values(stats).forEach((stat: any) => {
        if (stat.recipe_count > 0) {
          stat.avgCostPerServing = stat.avgCostPerServing / stat.recipe_count;
        }
      });

      return Object.values(stats);
    },
    staleTime: 10 * 60 * 1000, // 10 minutos
    gcTime: 30 * 60 * 1000, // 30 minutos
  });
};

/**
 * Hook para criar uma nova categoria (mock - categorias são pré-definidas)
 */
export const useCreateCategory = () => {
  return {
    mutate: () => {
      // As categorias são pré-definidas no banco, não permitimos criar novas
      console.warn('Criação de categorias não é permitida - usando categorias pré-definidas');
    },
    isPending: false,
    error: null
  };
};

/**
 * Hook para atualizar uma categoria (mock - categorias são pré-definidas)
 */
export const useUpdateCategory = () => {
  return {
    mutate: () => {
      // As categorias são pré-definidas no banco, não permitimos atualizar
      console.warn('Atualização de categorias não é permitida - usando categorias pré-definidas');
    },
    isPending: false,
    error: null
  };
};

/**
 * Hook para deletar uma categoria (mock - categorias são pré-definidas)
 */
export const useDeleteCategory = () => {
  return {
    mutate: () => {
      // As categorias são pré-definidas no banco, não permitimos deletar
      console.warn('Exclusão de categorias não é permitida - usando categorias pré-definidas');
    },
    isPending: false,
    error: null
  };
};