// Mock hooks for testing the recipe system without database
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mockRecipes, mockIngredients, mockCategories, getMockRecipes } from '@/services/mockData';
import { Recipe, RecipeFormData, RecipeFilters, Ingredient, RecipeCategory } from '@/types/recipe';
import { toast } from 'sonner';

// Mock useRecipes hook
export const useMockRecipes = (
  filters?: RecipeFilters,
  page: number = 1,
  perPage: number = 12
) => {
  return useQuery({
    queryKey: ['mock-recipes', filters, page, perPage],
    queryFn: () => {
      // Simulate API delay
      return new Promise((resolve) => {
        setTimeout(() => {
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
          
          resolve({
            data: paginatedRecipes,
            count: filteredRecipes.length,
            page,
            per_page: perPage,
            total_pages: Math.ceil(filteredRecipes.length / perPage)
          });
        }, 500);
      });
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

// Mock useRecipeSearch hook
export const useMockRecipeSearch = (searchTerm: string, limit: number = 20) => {
  return useQuery({
    queryKey: ['mock-recipe-search', searchTerm],
    queryFn: () => {
      return new Promise<Recipe[]>((resolve) => {
        setTimeout(() => {
          if (searchTerm.length < 2) {
            resolve([]);
            return;
          }
          
          const term = searchTerm.toLowerCase();
          const results = mockRecipes.filter(recipe => 
            recipe.name.toLowerCase().includes(term) ||
            recipe.description?.toLowerCase().includes(term) ||
            recipe.instructions?.toLowerCase().includes(term)
          ).slice(0, limit);
          
          resolve(results);
        }, 300);
      });
    },
    enabled: searchTerm.length >= 2,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
};

// Mock useAllIngredients hook
export const useMockAllIngredients = () => {
  return useQuery({
    queryKey: ['mock-all-ingredients'],
    queryFn: () => {
      return new Promise<Ingredient[]>((resolve) => {
        setTimeout(() => {
          resolve(mockIngredients);
        }, 200);
      });
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};

// Mock useRecipeCategories hook
export const useMockRecipeCategories = () => {
  return useQuery({
    queryKey: ['mock-recipe-categories'],
    queryFn: () => {
      return new Promise<RecipeCategory[]>((resolve) => {
        setTimeout(() => {
          resolve(mockCategories);
        }, 200);
      });
    },
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });
};

// Mock useCreateRecipe hook
export const useMockCreateRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (recipeData: RecipeFormData) => {
      return new Promise<Recipe>((resolve, reject) => {
        setTimeout(() => {
          // Simulate validation
          if (!recipeData.name.trim()) {
            reject(new Error('Nome da receita é obrigatório'));
            return;
          }
          
          if (recipeData.servings < 1) {
            reject(new Error('Número de porções deve ser pelo menos 1'));
            return;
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
          
          resolve(newRecipe);
        }, 1000);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-recipes'] });
      toast.success('Receita criada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error creating recipe:', error);
      toast.error(error.message || 'Erro ao criar receita');
    },
  });
};

// Mock useUpdateRecipe hook
export const useMockUpdateRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<RecipeFormData> }) => {
      return new Promise<Recipe>((resolve, reject) => {
        setTimeout(() => {
          const recipeIndex = mockRecipes.findIndex(r => r.id === id);
          if (recipeIndex === -1) {
            reject(new Error('Receita não encontrada'));
            return;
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
          resolve(updatedRecipe);
        }, 800);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-recipes'] });
      toast.success('Receita atualizada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error updating recipe:', error);
      toast.error(error.message || 'Erro ao atualizar receita');
    },
  });
};

// Mock useDeleteRecipe hook
export const useMockDeleteRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => {
      return new Promise<void>((resolve, reject) => {
        setTimeout(() => {
          const recipeIndex = mockRecipes.findIndex(r => r.id === id);
          if (recipeIndex === -1) {
            reject(new Error('Receita não encontrada'));
            return;
          }
          
          // Soft delete
          mockRecipes[recipeIndex].is_active = false;
          mockRecipes[recipeIndex].updated_at = new Date().toISOString();
          
          resolve();
        }, 500);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-recipes'] });
      toast.success('Receita deletada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error deleting recipe:', error);
      toast.error(error.message || 'Erro ao deletar receita');
    },
  });
};

// Mock useDuplicateRecipe hook
export const useMockDuplicateRecipe = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => {
      return new Promise<Recipe>((resolve, reject) => {
        setTimeout(() => {
          const originalRecipe = mockRecipes.find(r => r.id === id);
          if (!originalRecipe) {
            reject(new Error('Receita não encontrada'));
            return;
          }
          
          // Generate unique name
          const existingNames = mockRecipes.map(r => r.name);
          let newName = `${originalRecipe.name} - Cópia`;
          let counter = 1;
          
          while (existingNames.includes(newName)) {
            counter++;
            newName = `${originalRecipe.name} - Cópia (${counter})`;
          }
          
          const duplicatedRecipe: Recipe = {
            ...originalRecipe,
            id: `mock-${Date.now()}`,
            name: newName,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            ingredients: originalRecipe.ingredients?.map(ing => ({
              ...ing,
              id: `mock-ri-${Date.now()}-${Math.random()}`,
              recipe_id: `mock-${Date.now()}`,
              created_at: new Date().toISOString()
            }))
          };
          
          mockRecipes.unshift(duplicatedRecipe);
          resolve(duplicatedRecipe);
        }, 800);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-recipes'] });
      toast.success('Receita duplicada com sucesso!');
    },
    onError: (error: Error) => {
      console.error('Error duplicating recipe:', error);
      toast.error(error.message || 'Erro ao duplicar receita');
    },
  });
};

// Mock useRecipe hook (single recipe)
export const useMockRecipe = (id: string) => {
  return useQuery({
    queryKey: ['mock-recipe', id],
    queryFn: () => {
      return new Promise<Recipe | null>((resolve) => {
        setTimeout(() => {
          const recipe = mockRecipes.find(r => r.id === id);
          resolve(recipe || null);
        }, 300);
      });
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });
};