// Enhanced recipe hooks with comprehensive error handling and feedback
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Recipe, RecipeFormData, RecipeFilters, Ingredient, RecipeCategory } from '@/types/recipe';
import { useNotifications, NotificationType, NotificationCategory } from '@/hooks/useNotifications';
import { useRetryMechanism, RetryStrategy } from '@/components/RetryMechanism';
import { useRecipeFeedback, RecipeOperationType } from '@/components/recipes/RecipeFeedbackSystem';
import { useRecipeLoadingStates } from '@/hooks/useLoadingStates';
import { mockRecipes, mockIngredients, mockCategories } from '@/services/mockData';
import { toast } from 'sonner';

// Enhanced error handling for recipe operations
class RecipeError extends Error {
  constructor(
    message: string,
    public code: string,
    public operation: RecipeOperationType,
    public retryable: boolean = true,
    public metadata?: Record<string, any>
  ) {
    super(message);
    this.name = 'RecipeError';
  }
}

// Enhanced useRecipes hook with error handling and feedback
export const useEnhancedRecipes = (
  filters?: RecipeFilters,
  page: number = 1,
  perPage: number = 12
) => {
  const { notifyRecipeCreated, showNotification } = useNotifications();
  const { startRecipeListLoading, stopRecipeListLoading } = useRecipeLoadingStates();
  
  const { executeWithRetry } = useRetryMechanism(
    async () => {
      // Simulate API call with potential failures
      if (Math.random() < 0.1) { // 10% chance of failure for testing
        throw new RecipeError(
          'Falha na conexão com o servidor',
          'NETWORK_ERROR',
          RecipeOperationType.VIEW,
          true
        );
      }

      let filteredRecipes = [...mockRecipes];
      
      // Apply filters
      if (filters?.search) {
        const searchTerm = filters.search.toLowerCase();
        filteredRecipes = filteredRecipes.filter(recipe => 
          recipe.name.toLowerCase().includes(searchTerm) ||
          recipe.description?.toLowerCase().includes(searchTerm)
        );
      }
      
      if (filters?.category_id) {
        filteredRecipes = filteredRecipes.filter(recipe => 
          recipe.category_id === filters.category_id
        );
      }
      
      if (filters?.difficulty) {
        filteredRecipes = filteredRecipes.filter(recipe => 
          recipe.difficulty === filters.difficulty
        );
      }
      
      if (filters?.min_cost !== undefined) {
        filteredRecipes = filteredRecipes.filter(recipe => 
          recipe.cost_per_serving >= filters.min_cost!
        );
      }
      
      if (filters?.max_cost !== undefined) {
        filteredRecipes = filteredRecipes.filter(recipe => 
          recipe.cost_per_serving <= filters.max_cost!
        );
      }
      
      // Apply pagination
      const start = (page - 1) * perPage;
      const end = start + perPage;
      const paginatedRecipes = filteredRecipes.slice(start, end);
      
      return {
        data: paginatedRecipes,
        count: filteredRecipes.length,
        page,
        per_page: perPage,
        total_pages: Math.ceil(filteredRecipes.length / perPage)
      };
    },
    'recipe-fetch'
  );

  return useQuery({
    queryKey: ['enhanced-recipes', filters, page, perPage],
    queryFn: async () => {
      startRecipeListLoading();
      
      try {
        const result = await executeWithRetry();
        stopRecipeListLoading('success');
        return result;
      } catch (error) {
        stopRecipeListLoading('error');
        
        // Show user-friendly error notification
        showNotification(
          NotificationType.ERROR,
          'Erro ao Carregar Receitas',
          'Não foi possível carregar suas receitas. Verifique sua conexão e tente novamente.',
          {
            category: NotificationCategory.RECIPE_CRUD,
            actions: [{
              label: 'Tentar Novamente',
              action: () => window.location.reload(),
              style: 'primary'
            }]
          }
        );
        
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: false, // We handle retries manually
    refetchOnWindowFocus: false,
    refetchOnReconnect: true
  });
};

// Enhanced useCreateRecipe hook
export const useEnhancedCreateRecipe = () => {
  const queryClient = useQueryClient();
  const { notifyRecipeCreated, showNotification } = useNotifications();
  const { startOperation, completeOperation, failOperation } = useRecipeFeedback();
  const { startRecipeFormLoading, stopRecipeFormLoading } = useRecipeLoadingStates();

  const { executeWithRetry } = useRetryMechanism(
    async (recipeData: RecipeFormData) => {
      // Simulate potential failures
      if (Math.random() < 0.15) { // 15% chance of failure
        throw new RecipeError(
          'Erro interno do servidor',
          'SERVER_ERROR',
          RecipeOperationType.CREATE,
          true,
          { recipeName: recipeData.name }
        );
      }

      // Validation
      if (!recipeData.name.trim()) {
        throw new RecipeError(
          'Nome da receita é obrigatório',
          'VALIDATION_ERROR',
          RecipeOperationType.CREATE,
          false
        );
      }
      
      if (recipeData.servings < 1) {
        throw new RecipeError(
          'Número de porções deve ser pelo menos 1',
          'VALIDATION_ERROR',
          RecipeOperationType.CREATE,
          false
        );
      }

      if (!recipeData.ingredients || recipeData.ingredients.length === 0) {
        throw new RecipeError(
          'Pelo menos um ingrediente é necessário',
          'VALIDATION_ERROR',
          RecipeOperationType.CREATE,
          false
        );
      }
      
      // Calculate cost based on ingredients
      let totalCost = 0;
      const recipeIngredients = recipeData.ingredients.map(ri => {
        const ingredient = mockIngredients.find(ing => ing.id === ri.ingredient_id);
        if (ingredient) {
          const cost = ingredient.cost_per_unit * ri.quantity;
          totalCost += cost;
          return {
            id: `mock-ri-${Date.now()}-${Math.random()}`,
            recipe_id: '',
            ingredient_id: ri.ingredient_id,
            quantity: ri.quantity,
            unit: ri.unit,
            cost,
            notes: ri.notes,
            created_at: new Date().toISOString(),
            ingredient
          };
        }
        return null;
      }).filter(Boolean);

      const newRecipe: Recipe = {
        id: `mock-${Date.now()}`,
        user_id: 'user1',
        name: recipeData.name,
        description: recipeData.description,
        category_id: recipeData.category_id,
        prep_time: recipeData.prep_time,
        cook_time: recipeData.cook_time,
        total_time: (recipeData.prep_time || 0) + (recipeData.cook_time || 0),
        servings: recipeData.servings,
        difficulty: recipeData.difficulty,
        instructions: recipeData.instructions,
        notes: recipeData.notes,
        image_url: '',
        total_cost: totalCost,
        cost_per_serving: totalCost / recipeData.servings,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        category: mockCategories.find(c => c.id === recipeData.category_id),
        ingredients: recipeIngredients as any
      };
      
      // Update recipe IDs in ingredients
      newRecipe.ingredients?.forEach(ing => {
        if (ing) ing.recipe_id = newRecipe.id;
      });
      
      // Add to mock data
      mockRecipes.unshift(newRecipe);
      
      return newRecipe;
    },
    'recipe-save'
  );
  
  return useMutation({
    mutationFn: async (recipeData: RecipeFormData) => {
      const operationId = `create-${Date.now()}`;
      
      // Start operation feedback
      startOperation(operationId, RecipeOperationType.CREATE, undefined, {
        recipeName: recipeData.name
      });
      
      startRecipeFormLoading('create');
      
      try {
        const result = await executeWithRetry(recipeData);
        
        // Complete operation successfully
        completeOperation(
          operationId,
          `Receita "${result.name}" criada com sucesso!`,
          [{
            label: 'Ver Receita',
            action: () => window.location.href = `/receitas/${result.id}`,
            variant: 'default',
            icon: '👁️'
          }],
          { recipeId: result.id }
        );
        
        stopRecipeFormLoading('create', 'success');
        notifyRecipeCreated(result.name, result.id);
        
        return result;
      } catch (error) {
        const recipeError = error as RecipeError;
        
        // Fail operation
        failOperation(
          operationId,
          recipeError,
          recipeError.retryable ? [{
            label: 'Tentar Novamente',
            action: () => {
              // This would trigger a retry
              console.log('Retry create operation');
            },
            variant: 'outline',
            icon: '🔄'
          }] : undefined
        );
        
        stopRecipeFormLoading('create', 'error');
        
        // Show contextual error message
        if (recipeError.code === 'VALIDATION_ERROR') {
          showNotification(
            NotificationType.ERROR,
            'Dados Inválidos',
            recipeError.message,
            {
              category: NotificationCategory.RECIPE_CRUD,
              priority: 'NORMAL' as any
            }
          );
        } else {
          showNotification(
            NotificationType.ERROR,
            'Erro ao Criar Receita',
            `Não foi possível criar a receita "${recipeData.name}". ${recipeError.message}`,
            {
              category: NotificationCategory.RECIPE_CRUD,
              priority: 'HIGH' as any,
              actions: recipeError.retryable ? [{
                label: 'Tentar Novamente',
                action: () => {
                  // Retry logic would go here
                  console.log('Retry from notification');
                },
                style: 'primary'
              }] : undefined
            }
          );
        }
        
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enhanced-recipes'] });
      queryClient.invalidateQueries({ queryKey: ['mock-recipes'] });
    },
    retry: false // We handle retries manually
  });
};

// Enhanced useUpdateRecipe hook
export const useEnhancedUpdateRecipe = () => {
  const queryClient = useQueryClient();
  const { notifyRecipeUpdated, showNotification } = useNotifications();
  const { startOperation, completeOperation, failOperation } = useRecipeFeedback();
  const { startRecipeFormLoading, stopRecipeFormLoading } = useRecipeLoadingStates();

  const { executeWithRetry } = useRetryMechanism(
    async ({ id, data }: { id: string; data: Partial<RecipeFormData> }) => {
      // Simulate potential failures
      if (Math.random() < 0.1) {
        throw new RecipeError(
          'Conflito de dados detectado',
          'CONFLICT_ERROR',
          RecipeOperationType.UPDATE,
          true,
          { recipeId: id }
        );
      }

      const recipeIndex = mockRecipes.findIndex(r => r.id === id);
      if (recipeIndex === -1) {
        throw new RecipeError(
          'Receita não encontrada',
          'NOT_FOUND',
          RecipeOperationType.UPDATE,
          false
        );
      }
      
      const existingRecipe = mockRecipes[recipeIndex];
      
      // Calculate new cost if ingredients changed
      let totalCost = existingRecipe.total_cost;
      let updatedIngredients = existingRecipe.ingredients;
      
      if (data.ingredients) {
        totalCost = 0;
        updatedIngredients = data.ingredients.map(ri => {
          const ingredient = mockIngredients.find(ing => ing.id === ri.ingredient_id);
          if (ingredient) {
            const cost = ingredient.cost_per_unit * ri.quantity;
            totalCost += cost;
            return {
              id: `mock-ri-${Date.now()}-${Math.random()}`,
              recipe_id: id,
              ingredient_id: ri.ingredient_id,
              quantity: ri.quantity,
              unit: ri.unit,
              cost,
              notes: ri.notes,
              created_at: new Date().toISOString(),
              ingredient
            };
          }
          return null;
        }).filter(Boolean) as any;
      }
      
      const updatedRecipe: Recipe = {
        ...existingRecipe,
        ...data,
        id,
        total_cost: totalCost,
        cost_per_serving: totalCost / (data.servings || existingRecipe.servings),
        total_time: (data.prep_time || existingRecipe.prep_time || 0) + (data.cook_time || existingRecipe.cook_time || 0),
        updated_at: new Date().toISOString(),
        category: data.category_id ? mockCategories.find(c => c.id === data.category_id) : existingRecipe.category,
        ingredients: updatedIngredients
      };
      
      mockRecipes[recipeIndex] = updatedRecipe;
      return updatedRecipe;
    },
    'recipe-save'
  );
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<RecipeFormData> }) => {
      const operationId = `update-${id}-${Date.now()}`;
      
      startOperation(operationId, RecipeOperationType.UPDATE, undefined, {
        recipeId: id,
        recipeName: data.name
      });
      
      startRecipeFormLoading('update');
      
      try {
        const result = await executeWithRetry({ id, data });
        
        completeOperation(
          operationId,
          `Receita "${result.name}" atualizada com sucesso!`,
          [{
            label: 'Ver Receita',
            action: () => window.location.href = `/receitas/${result.id}`,
            variant: 'default'
          }],
          { recipeId: result.id }
        );
        
        stopRecipeFormLoading('update', 'success');
        notifyRecipeUpdated(result.name, result.id);
        
        return result;
      } catch (error) {
        const recipeError = error as RecipeError;
        
        failOperation(operationId, recipeError);
        stopRecipeFormLoading('update', 'error');
        
        showNotification(
          NotificationType.ERROR,
          'Erro ao Atualizar Receita',
          recipeError.message,
          {
            category: NotificationCategory.RECIPE_CRUD,
            priority: 'HIGH' as any
          }
        );
        
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enhanced-recipes'] });
      queryClient.invalidateQueries({ queryKey: ['mock-recipes'] });
    },
    retry: false
  });
};

// Enhanced useDeleteRecipe hook
export const useEnhancedDeleteRecipe = () => {
  const queryClient = useQueryClient();
  const { notifyRecipeDeleted, showNotification } = useNotifications();
  const { startOperation, completeOperation, failOperation } = useRecipeFeedback();
  const { startRecipeDeletionLoading, stopRecipeDeletionLoading } = useRecipeLoadingStates();

  return useMutation({
    mutationFn: async (id: string) => {
      const recipe = mockRecipes.find(r => r.id === id);
      if (!recipe) {
        throw new RecipeError(
          'Receita não encontrada',
          'NOT_FOUND',
          RecipeOperationType.DELETE,
          false
        );
      }

      const operationId = `delete-${id}-${Date.now()}`;
      
      startOperation(operationId, RecipeOperationType.DELETE, undefined, {
        recipeId: id,
        recipeName: recipe.name
      });
      
      startRecipeDeletionLoading(id);
      
      try {
        // Simulate API delay and potential failure
        await new Promise((resolve, reject) => {
          setTimeout(() => {
            if (Math.random() < 0.05) { // 5% chance of failure
              reject(new RecipeError(
                'Não foi possível excluir a receita no momento',
                'SERVER_ERROR',
                RecipeOperationType.DELETE,
                true
              ));
            } else {
              resolve(void 0);
            }
          }, 800);
        });
        
        // Remove from mock data
        const index = mockRecipes.findIndex(r => r.id === id);
        if (index !== -1) {
          mockRecipes.splice(index, 1);
        }
        
        completeOperation(
          operationId,
          `Receita "${recipe.name}" excluída com sucesso!`,
          [{
            label: 'Desfazer',
            action: () => {
              showNotification(
                NotificationType.INFO,
                'Funcionalidade em Desenvolvimento',
                'A função desfazer estará disponível em breve.'
              );
            },
            variant: 'outline'
          }]
        );
        
        stopRecipeDeletionLoading(id, 'success');
        notifyRecipeDeleted(recipe.name);
        
        return { success: true, recipeName: recipe.name };
      } catch (error) {
        const recipeError = error as RecipeError;
        
        failOperation(operationId, recipeError);
        stopRecipeDeletionLoading(id, 'error');
        
        showNotification(
          NotificationType.ERROR,
          'Erro ao Excluir Receita',
          `Não foi possível excluir "${recipe.name}". ${recipeError.message}`,
          {
            category: NotificationCategory.RECIPE_CRUD,
            priority: 'HIGH' as any
          }
        );
        
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enhanced-recipes'] });
      queryClient.invalidateQueries({ queryKey: ['mock-recipes'] });
    },
    retry: false
  });
};

// Enhanced useRecipe hook for single recipe
export const useEnhancedRecipe = (id: string) => {
  const { showNotification } = useNotifications();
  const { startRecipeDetailsLoading, stopRecipeDetailsLoading } = useRecipeLoadingStates();

  return useQuery({
    queryKey: ['enhanced-recipe', id],
    queryFn: async () => {
      startRecipeDetailsLoading(id);
      
      try {
        // Simulate API delay and potential failure
        await new Promise((resolve, reject) => {
          setTimeout(() => {
            if (Math.random() < 0.05) { // 5% chance of failure
              reject(new RecipeError(
                'Erro ao carregar detalhes da receita',
                'NETWORK_ERROR',
                RecipeOperationType.VIEW,
                true
              ));
            } else {
              resolve(void 0);
            }
          }, 300);
        });

        const recipe = mockRecipes.find(r => r.id === id);
        if (!recipe) {
          throw new RecipeError(
            'Receita não encontrada',
            'NOT_FOUND',
            RecipeOperationType.VIEW,
            false
          );
        }
        
        stopRecipeDetailsLoading(id, 'success');
        return recipe;
      } catch (error) {
        stopRecipeDetailsLoading(id, 'error');
        
        const recipeError = error as RecipeError;
        showNotification(
          NotificationType.ERROR,
          'Erro ao Carregar Receita',
          recipeError.message,
          {
            category: NotificationCategory.RECIPE_CRUD,
            actions: recipeError.retryable ? [{
              label: 'Tentar Novamente',
              action: () => window.location.reload(),
              style: 'primary'
            }] : [{
              label: 'Voltar às Receitas',
              action: () => window.location.href = '/receitas',
              style: 'outline'
            }]
          }
        );
        
        throw error;
      }
    },
    enabled: !!id,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false
  });
};