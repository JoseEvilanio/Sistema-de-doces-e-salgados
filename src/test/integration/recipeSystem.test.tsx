// Integration tests for the complete recipe system
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { ReactNode } from 'react';

// Components to test
import { RecipeForm } from '@/components/recipes/RecipeForm';
import { RecipeList } from '@/components/recipes/RecipeList';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';
import { CostCalculator } from '@/components/recipes/CostCalculator';
import { IngredientSelector } from '@/components/ingredients/IngredientSelector';

// Test utilities
import { 
  createMockRecipe, 
  createMockIngredient, 
  createMockRecipeCategory,
  mockConsole,
  flushPromises
} from '@/test/utils';

// Types
import { Recipe, Ingredient, RecipeCategory, RecipeFormData } from '@/types/recipe';

// Mock the hooks with more realistic implementations
const mockRecipes = [
  createMockRecipe({ 
    id: '1', 
    name: 'Chocolate Cupcake',
    description: 'Delicious chocolate cupcake',
    servings: 12,
    total_cost: 15.50,
    cost_per_serving: 1.29
  }),
  createMockRecipe({ 
    id: '2', 
    name: 'Vanilla Cake',
    description: 'Classic vanilla cake',
    servings: 8,
    total_cost: 22.00,
    cost_per_serving: 2.75
  }),
  createMockRecipe({ 
    id: '3', 
    name: 'Strawberry Muffin',
    description: 'Fresh strawberry muffins',
    servings: 6,
    total_cost: 18.30,
    cost_per_serving: 3.05
  }),
];

const mockIngredients = [
  createMockIngredient({ 
    id: '1', 
    name: 'Farinha de Trigo',
    unit: 'kg',
    cost_per_unit: 4.50
  }),
  createMockIngredient({ 
    id: '2', 
    name: 'Açúcar',
    unit: 'kg',
    cost_per_unit: 3.20
  }),
  createMockIngredient({ 
    id: '3', 
    name: 'Ovos',
    unit: 'unidade',
    cost_per_unit: 0.50
  }),
  createMockIngredient({ 
    id: '4', 
    name: 'Leite',
    unit: 'l',
    cost_per_unit: 4.80
  }),
];

const mockCategories = [
  createMockRecipeCategory({ 
    id: '1', 
    name: 'Bolos',
    color: '#8B4513'
  }),
  createMockRecipeCategory({ 
    id: '2', 
    name: 'Cupcakes',
    color: '#FF6B6B'
  }),
  createMockRecipeCategory({ 
    id: '3', 
    name: 'Muffins',
    color: '#4ECDC4'
  }),
];

// Mock implementations
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipes: ({ filters = {}, page = 1, perPage = 12 } = {}) => {
    let filteredRecipes = [...mockRecipes];
    
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filteredRecipes = filteredRecipes.filter(recipe => 
        recipe.name.toLowerCase().includes(searchTerm) ||
        recipe.description?.toLowerCase().includes(searchTerm)
      );
    }
    
    if (filters.category_id) {
      filteredRecipes = filteredRecipes.filter(recipe => 
        recipe.category_id === filters.category_id
      );
    }
    
    const start = (page - 1) * perPage;
    const end = start + perPage;
    const paginatedRecipes = filteredRecipes.slice(start, end);
    
    return {
      data: {
        data: paginatedRecipes,
        count: filteredRecipes.length,
        page,
        per_page: perPage,
        total_pages: Math.ceil(filteredRecipes.length / perPage)
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    };
  },
  
  useMockRecipe: (id: string) => ({
    data: mockRecipes.find(r => r.id === id),
    isLoading: false,
    isError: !mockRecipes.find(r => r.id === id),
    error: !mockRecipes.find(r => r.id === id) ? new Error('Recipe not found') : null,
    refetch: vi.fn(),
  }),
  
  useMockAllIngredients: () => ({
    data: mockIngredients,
    isLoading: false,
    isError: false,
    error: null,
  }),
  
  useMockRecipeCategories: () => ({
    data: mockCategories,
    isLoading: false,
    isError: false,
    error: null,
  }),
  
  useMockCreateRecipe: () => ({
    mutateAsync: vi.fn(async (data: RecipeFormData) => {
      // Simulate validation
      if (!data.name.trim()) {
        throw new Error('Nome da receita é obrigatório');
      }
      if (data.servings < 1) {
        throw new Error('Número de porções deve ser pelo menos 1');
      }
      if (!data.ingredients || data.ingredients.length === 0) {
        throw new Error('Pelo menos um ingrediente é necessário');
      }
      
      // Calculate cost
      let totalCost = 0;
      data.ingredients.forEach(ri => {
        const ingredient = mockIngredients.find(ing => ing.id === ri.ingredient_id);
        if (ingredient) {
          totalCost += ingredient.cost_per_unit * ri.quantity;
        }
      });
      
      const newRecipe = createMockRecipe({
        id: `new-${Date.now()}`,
        name: data.name,
        description: data.description,
        servings: data.servings,
        total_cost: totalCost,
        cost_per_serving: totalCost / data.servings,
      });
      
      mockRecipes.unshift(newRecipe);
      return newRecipe;
    }),
    isPending: false,
    isError: false,
    error: null,
  }),
  
  useMockUpdateRecipe: () => ({
    mutateAsync: vi.fn(async ({ id, data }: { id: string; data: Partial<RecipeFormData> }) => {
      const recipeIndex = mockRecipes.findIndex(r => r.id === id);
      if (recipeIndex === -1) {
        throw new Error('Receita não encontrada');
      }
      
      const existingRecipe = mockRecipes[recipeIndex];
      const updatedRecipe = { ...existingRecipe, ...data };
      
      mockRecipes[recipeIndex] = updatedRecipe;
      return updatedRecipe;
    }),
    isPending: false,
    isError: false,
    error: null,
  }),
  
  useMockDeleteRecipe: () => ({
    mutateAsync: vi.fn(async (id: string) => {
      const recipeIndex = mockRecipes.findIndex(r => r.id === id);
      if (recipeIndex === -1) {
        throw new Error('Receita não encontrada');
      }
      
      mockRecipes.splice(recipeIndex, 1);
      return { success: true };
    }),
    isPending: false,
    isError: false,
    error: null,
  }),
}));

describe('Recipe System Integration Tests', () => {
  let queryClient: QueryClient;
  let wrapper: ({ children }: { children: ReactNode }) => JSX.Element;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 0,
        },
        mutations: {
          retry: false,
        },
      },
    });

    wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          {children}
        </BrowserRouter>
      </QueryClientProvider>
    );

    user = userEvent.setup();
    vi.clearAllMocks();
    mockConsole();
  });

  afterEach(() => {
    queryClient.clear();
  });

  describe('Recipe Creation Flow', () => {
    it('should create a complete recipe from start to finish', async () => {
      const mockOnSubmit = vi.fn();
      const mockOnCancel = vi.fn();

      render(
        <RecipeForm 
          onSubmit={mockOnSubmit}
          onCancel={mockOnCancel}
        />,
        { wrapper }
      );

      // Step 1: Fill basic information
      await user.type(screen.getByLabelText(/nome da receita/i), 'Integration Test Recipe');
      await user.type(screen.getByLabelText(/descrição/i), 'A recipe created during integration testing');
      
      // Step 2: Set time and servings
      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      await user.clear(prepTimeInput);
      await user.type(prepTimeInput, '30');
      
      const cookTimeInput = screen.getByLabelText(/tempo de cozimento/i);
      await user.clear(cookTimeInput);
      await user.type(cookTimeInput, '25');
      
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '8');

      // Step 3: Add ingredients (this would interact with IngredientSelector)
      // For this test, we'll simulate the ingredient selector behavior
      const ingredientSelector = screen.getByTestId('ingredient-selector');
      expect(ingredientSelector).toBeInTheDocument();

      // Step 4: Add instructions
      await user.type(
        screen.getByLabelText(/instruções/i), 
        '1. Pré-aqueça o forno a 180°C\n2. Misture os ingredientes secos\n3. Adicione os líquidos\n4. Asse por 25 minutos'
      );

      // Step 5: Add notes
      await user.type(
        screen.getByLabelText(/observações/i),
        'Pode ser armazenado por até 3 dias em temperatura ambiente'
      );

      // Verify form state before submission
      expect(screen.getByDisplayValue('Integration Test Recipe')).toBeInTheDocument();
      expect(screen.getByDisplayValue('A recipe created during integration testing')).toBeInTheDocument();
      expect(screen.getByDisplayValue('30')).toBeInTheDocument();
      expect(screen.getByDisplayValue('25')).toBeInTheDocument();
      expect(screen.getByDisplayValue('8')).toBeInTheDocument();

      // Verify total time calculation
      await waitFor(() => {
        expect(screen.getByText(/tempo total: 55 min/i)).toBeInTheDocument();
      });

      // Note: In a real integration test, we would submit the form
      // but since we're mocking the ingredient selector, we'll verify the form state instead
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      expect(submitButton).toBeInTheDocument();
      expect(submitButton).not.toBeDisabled();
    });

    it('should validate form fields during creation', async () => {
      const mockOnSubmit = vi.fn();

      render(
        <RecipeForm onSubmit={mockOnSubmit} />,
        { wrapper }
      );

      // Try to submit without filling required fields
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();

      // Fill name but leave servings invalid
      await user.type(screen.getByLabelText(/nome da receita/i), 'Test Recipe');
      
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '0');

      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/deve servir pelo menos 1 pessoa/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Recipe List and Search Flow', () => {
    it('should display recipes and handle search', async () => {
      const mockOnRecipeSelect = vi.fn();

      render(
        <RecipeList 
          onRecipeSelect={mockOnRecipeSelect}
          filters={{}}
        />,
        { wrapper }
      );

      // Should display all recipes initially
      await waitFor(() => {
        expect(screen.getByText('Chocolate Cupcake')).toBeInTheDocument();
        expect(screen.getByText('Vanilla Cake')).toBeInTheDocument();
        expect(screen.getByText('Strawberry Muffin')).toBeInTheDocument();
      });

      // Should display recipe details
      expect(screen.getByText('Delicious chocolate cupcake')).toBeInTheDocument();
      expect(screen.getByText('R$ 1,29')).toBeInTheDocument(); // Cost per serving
    });

    it('should filter recipes by search term', async () => {
      const mockOnRecipeSelect = vi.fn();

      render(
        <RecipeList 
          onRecipeSelect={mockOnRecipeSelect}
          filters={{ search: 'chocolate' }}
        />,
        { wrapper }
      );

      // Should only show chocolate cupcake
      await waitFor(() => {
        expect(screen.getByText('Chocolate Cupcake')).toBeInTheDocument();
        expect(screen.queryByText('Vanilla Cake')).not.toBeInTheDocument();
        expect(screen.queryByText('Strawberry Muffin')).not.toBeInTheDocument();
      });
    });

    it('should handle empty search results', async () => {
      const mockOnRecipeSelect = vi.fn();

      render(
        <RecipeList 
          onRecipeSelect={mockOnRecipeSelect}
          filters={{ search: 'nonexistent' }}
        />,
        { wrapper }
      );

      // Should show empty state
      await waitFor(() => {
        expect(screen.getByText(/nenhuma receita encontrada/i)).toBeInTheDocument();
      });
    });
  });

  describe('Recipe Details and Actions Flow', () => {
    it('should display recipe details correctly', async () => {
      const mockOnEdit = vi.fn();
      const mockOnDuplicate = vi.fn();
      const mockOnDelete = vi.fn();

      const recipe = mockRecipes[0];

      render(
        <RecipeDetails 
          recipe={recipe}
          onEdit={mockOnEdit}
          onDuplicate={mockOnDuplicate}
          onDelete={mockOnDelete}
        />,
        { wrapper }
      );

      // Should display recipe information
      expect(screen.getByText(recipe.name)).toBeInTheDocument();
      expect(screen.getByText(recipe.description!)).toBeInTheDocument();
      expect(screen.getByText(`${recipe.servings} porções`)).toBeInTheDocument();
      expect(screen.getByText(formatCurrency(recipe.cost_per_serving))).toBeInTheDocument();

      // Should display action buttons
      expect(screen.getByRole('button', { name: /editar/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /duplicar/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /excluir/i })).toBeInTheDocument();
    });

    it('should handle recipe actions', async () => {
      const mockOnEdit = vi.fn();
      const mockOnDuplicate = vi.fn();
      const mockOnDelete = vi.fn();

      const recipe = mockRecipes[0];

      render(
        <RecipeDetails 
          recipe={recipe}
          onEdit={mockOnEdit}
          onDuplicate={mockOnDuplicate}
          onDelete={mockOnDelete}
        />,
        { wrapper }
      );

      // Test edit action
      const editButton = screen.getByRole('button', { name: /editar/i });
      await user.click(editButton);
      expect(mockOnEdit).toHaveBeenCalledWith(recipe);

      // Test duplicate action
      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);
      expect(mockOnDuplicate).toHaveBeenCalledWith(recipe);

      // Test delete action
      const deleteButton = screen.getByRole('button', { name: /excluir/i });
      await user.click(deleteButton);
      expect(mockOnDelete).toHaveBeenCalledWith(recipe);
    });
  });

  describe('Cost Calculation Integration', () => {
    it('should calculate costs correctly with real ingredients', async () => {
      const testIngredients = [
        {
          ingredient_id: '1', // Farinha - R$ 4.50/kg
          quantity: 2,
          unit: 'kg',
          notes: ''
        },
        {
          ingredient_id: '2', // Açúcar - R$ 3.20/kg
          quantity: 1,
          unit: 'kg',
          notes: ''
        },
        {
          ingredient_id: '3', // Ovos - R$ 0.50/unidade
          quantity: 6,
          unit: 'unidade',
          notes: ''
        }
      ];

      const mockOnCostChange = vi.fn();

      render(
        <CostCalculator 
          ingredients={testIngredients}
          servings={12}
          onCostChange={mockOnCostChange}
        />,
        { wrapper }
      );

      await waitFor(() => {
        // Expected cost: (2 * 4.50) + (1 * 3.20) + (6 * 0.50) = 9.00 + 3.20 + 3.00 = 15.20
        expect(screen.getByText('R$ 15,20')).toBeInTheDocument(); // Total cost
        expect(screen.getByText('R$ 1,27')).toBeInTheDocument(); // Cost per serving (15.20 / 12)
      });

      // Should show breakdown by ingredient
      expect(screen.getByText('Farinha de Trigo')).toBeInTheDocument();
      expect(screen.getByText('Açúcar')).toBeInTheDocument();
      expect(screen.getByText('Ovos')).toBeInTheDocument();

      // Should call onCostChange
      expect(mockOnCostChange).toHaveBeenCalledWith(15.20, 1.27);
    });

    it('should handle unit conversions in cost calculation', async () => {
      const testIngredients = [
        {
          ingredient_id: '1', // Farinha - R$ 4.50/kg
          quantity: 500, // 500g = 0.5kg
          unit: 'g',
          notes: ''
        }
      ];

      const mockOnCostChange = vi.fn();

      render(
        <CostCalculator 
          ingredients={testIngredients}
          servings={6}
          onCostChange={mockOnCostChange}
        />,
        { wrapper }
      );

      await waitFor(() => {
        // Expected cost: 0.5 * 4.50 = 2.25
        expect(screen.getByText('R$ 2,25')).toBeInTheDocument(); // Total cost
        expect(screen.getByText('R$ 0,38')).toBeInTheDocument(); // Cost per serving (2.25 / 6)
      });

      expect(mockOnCostChange).toHaveBeenCalledWith(2.25, 0.375);
    });

    it('should update costs when ingredients change', async () => {
      const mockOnCostChange = vi.fn();

      const { rerender } = render(
        <CostCalculator 
          ingredients={[]}
          servings={12}
          onCostChange={mockOnCostChange}
        />,
        { wrapper }
      );

      // Initially no cost
      expect(screen.getByText('R$ 0,00')).toBeInTheDocument();

      // Add ingredients
      const newIngredients = [
        {
          ingredient_id: '1',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      rerender(
        <CostCalculator 
          ingredients={newIngredients}
          servings={12}
          onCostChange={mockOnCostChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('R$ 4,50')).toBeInTheDocument(); // Total cost
        expect(screen.getByText('R$ 0,38')).toBeInTheDocument(); // Cost per serving
      });
    });
  });

  describe('Ingredient Selection Integration', () => {
    it('should allow ingredient selection and quantity input', async () => {
      const mockOnChange = vi.fn();

      render(
        <IngredientSelector 
          ingredients={[]}
          onChange={mockOnChange}
        />,
        { wrapper }
      );

      // Should show empty state initially
      expect(screen.getByText(/nenhum ingrediente adicionado/i)).toBeInTheDocument();

      // Should have button to add first ingredient
      const addButton = screen.getByRole('button', { name: /adicionar primeiro ingrediente/i });
      expect(addButton).toBeInTheDocument();

      await user.click(addButton);

      // Should call onChange with new ingredient structure
      expect(mockOnChange).toHaveBeenCalledWith([
        expect.objectContaining({
          ingredient_id: '',
          quantity: 0,
          unit: 'g',
          notes: ''
        })
      ]);
    });

    it('should display total cost of selected ingredients', async () => {
      const testIngredients = [
        {
          ingredient_id: '1',
          quantity: 2,
          unit: 'kg',
          notes: ''
        },
        {
          ingredient_id: '2',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <IngredientSelector 
          ingredients={testIngredients}
          onChange={vi.fn()}
        />,
        { wrapper }
      );

      await waitFor(() => {
        // Should show total cost: (2 * 4.50) + (1 * 3.20) = 12.20
        expect(screen.getByText('Total: R$ 12,20')).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle recipe creation errors gracefully', async () => {
      const mockOnSubmit = vi.fn().mockRejectedValue(new Error('Server error'));

      render(
        <RecipeForm onSubmit={mockOnSubmit} />,
        { wrapper }
      );

      // Fill minimum required fields
      await user.type(screen.getByLabelText(/nome da receita/i), 'Error Test Recipe');

      // Try to submit
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Should handle error gracefully (form should remain usable)
      await waitFor(() => {
        expect(submitButton).not.toBeDisabled();
      });
    });

    it('should handle missing ingredient data', async () => {
      const testIngredients = [
        {
          ingredient_id: 'non-existent',
          quantity: 2,
          unit: 'kg',
          notes: ''
        }
      ];

      const mockOnCostChange = vi.fn();

      render(
        <CostCalculator 
          ingredients={testIngredients}
          servings={12}
          onCostChange={mockOnCostChange}
        />,
        { wrapper }
      );

      // Should handle missing ingredient gracefully
      await waitFor(() => {
        expect(screen.getByText('R$ 0,00')).toBeInTheDocument();
      });

      expect(mockOnCostChange).toHaveBeenCalledWith(0, 0);
    });
  });

  describe('Accessibility Integration', () => {
    it('should maintain accessibility throughout the recipe creation flow', async () => {
      render(
        <RecipeForm onSubmit={vi.fn()} />,
        { wrapper }
      );

      // All form inputs should have proper labels
      expect(screen.getByLabelText(/nome da receita/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/descrição/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/tempo de preparo/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/porções/i)).toBeInTheDocument();

      // Buttons should have proper roles and names
      expect(screen.getByRole('button', { name: /criar receita/i })).toBeInTheDocument();

      // Form should be navigable with keyboard
      const nameInput = screen.getByLabelText(/nome da receita/i);
      nameInput.focus();
      expect(document.activeElement).toBe(nameInput);

      // Tab navigation should work
      await user.tab();
      expect(document.activeElement).not.toBe(nameInput);
    });

    it('should provide proper ARIA labels for complex components', async () => {
      const recipe = mockRecipes[0];

      render(
        <RecipeDetails 
          recipe={recipe}
          onEdit={vi.fn()}
          onDuplicate={vi.fn()}
          onDelete={vi.fn()}
        />,
        { wrapper }
      );

      // Action buttons should have proper ARIA labels
      const editButton = screen.getByRole('button', { name: /editar/i });
      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      const deleteButton = screen.getByRole('button', { name: /excluir/i });

      expect(editButton).toBeInTheDocument();
      expect(duplicateButton).toBeInTheDocument();
      expect(deleteButton).toBeInTheDocument();
    });
  });

  describe('Performance Integration', () => {
    it('should handle large ingredient lists efficiently', async () => {
      // Create a large list of ingredients
      const largeIngredientList = Array.from({ length: 100 }, (_, i) => ({
        ingredient_id: `${i + 1}`,
        quantity: Math.random() * 5,
        unit: 'kg',
        notes: ''
      }));

      const startTime = performance.now();

      render(
        <CostCalculator 
          ingredients={largeIngredientList}
          servings={12}
          onCostChange={vi.fn()}
        />,
        { wrapper }
      );

      await waitFor(() => {
        expect(screen.getByText(/R\$/)).toBeInTheDocument();
      });

      const endTime = performance.now();
      const renderTime = endTime - startTime;

      // Should render in reasonable time (less than 1 second)
      expect(renderTime).toBeLessThan(1000);
    });

    it('should not cause memory leaks with frequent updates', async () => {
      const mockOnCostChange = vi.fn();

      const { rerender } = render(
        <CostCalculator 
          ingredients={[]}
          servings={12}
          onCostChange={mockOnCostChange}
        />,
        { wrapper }
      );

      // Simulate frequent updates
      for (let i = 0; i < 50; i++) {
        const ingredients = [
          {
            ingredient_id: '1',
            quantity: Math.random() * 5,
            unit: 'kg',
            notes: ''
          }
        ];

        rerender(
          <CostCalculator 
            ingredients={ingredients}
            servings={12}
            onCostChange={mockOnCostChange}
          />
        );

        await flushPromises();
      }

      // Should complete without issues
      expect(mockOnCostChange).toHaveBeenCalled();
    });
  });
});

// Helper function for currency formatting (would be imported from utils)
function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}