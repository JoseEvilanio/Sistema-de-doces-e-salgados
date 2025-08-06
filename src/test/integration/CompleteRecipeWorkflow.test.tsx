// End-to-end integration tests for complete recipe workflow
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RecipeList } from '@/components/recipes/RecipeList';
import { RecipeForm } from '@/components/recipes/RecipeForm';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';
import { createMockRecipe, createMockIngredient, createMockRecipeCategory } from '@/test/utils';

// Mock all services
const mockRecipeService = {
  createRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
  duplicateRecipe: vi.fn(),
  getRecipeById: vi.fn(),
  searchRecipes: vi.fn(),
};

const mockIngredientService = {
  getAllIngredients: vi.fn(),
  createIngredient: vi.fn(),
};

const mockCostCalculationService = {
  calculateRecipeCost: vi.fn(),
  calculateCostPerServing: vi.fn(),
  scaleRecipe: vi.fn(),
};

const mockRecipeHistoryService = {
  logRecipeChange: vi.fn(),
  getRecipeHistory: vi.fn(),
};

vi.mock('@/services/recipeService', () => ({
  RecipeService: mockRecipeService,
}));

vi.mock('@/services/ingredientService', () => ({
  IngredientService: mockIngredientService,
}));

vi.mock('@/services/costCalculationService', () => ({
  CostCalculationService: mockCostCalculationService,
}));

vi.mock('@/services/recipeHistoryService', () => ({
  RecipeHistoryService: mockRecipeHistoryService,
}));

// Mock data
const mockIngredients = [
  createMockIngredient({
    id: 'ing-1',
    name: 'Farinha de Trigo',
    unit: 'kg',
    cost_per_unit: 5.50
  }),
  createMockIngredient({
    id: 'ing-2',
    name: 'Açúcar',
    unit: 'kg',
    cost_per_unit: 4.20
  }),
  createMockIngredient({
    id: 'ing-3',
    name: 'Ovos',
    unit: 'unidade',
    cost_per_unit: 0.75
  }),
  createMockIngredient({
    id: 'ing-4',
    name: 'Manteiga',
    unit: 'kg',
    cost_per_unit: 12.00
  }),
  createMockIngredient({
    id: 'ing-5',
    name: 'Chocolate em Pó',
    unit: 'kg',
    cost_per_unit: 15.00
  })
];

const mockCategories = [
  createMockRecipeCategory({
    id: 'cat-1',
    name: 'Bolos',
    color: '#8B4513'
  }),
  createMockRecipeCategory({
    id: 'cat-2',
    name: 'Doces',
    color: '#FF6B6B'
  })
];

let mockRecipes = [
  createMockRecipe({
    id: 'recipe-1',
    name: 'Bolo de Baunilha',
    description: 'Bolo simples de baunilha',
    category: mockCategories[0],
    difficulty: 'facil',
    total_cost: 18.50,
    cost_per_serving: 2.31,
    servings: 8,
    created_at: '2024-01-10T10:00:00Z'
  })
];

// Mock hooks
const mockUseRecipes = vi.fn();
const mockUseRecipeSearch = vi.fn();
const mockUseRecipeCategories = vi.fn();
const mockUseAllIngredients = vi.fn();

vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipes: (...args: any[]) => mockUseRecipes(...args),
  useMockRecipeSearch: (...args: any[]) => mockUseRecipeSearch(...args),
  useMockRecipeCategories: () => mockUseRecipeCategories(),
  useMockAllIngredients: () => mockUseAllIngredients()
}));

// Test wrapper
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Complete Recipe Workflow Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Reset mock recipes to initial state
    mockRecipes = [
      createMockRecipe({
        id: 'recipe-1',
        name: 'Bolo de Baunilha',
        description: 'Bolo simples de baunilha',
        category: mockCategories[0],
        difficulty: 'facil',
        total_cost: 18.50,
        cost_per_serving: 2.31,
        servings: 8,
        created_at: '2024-01-10T10:00:00Z'
      })
    ];
    
    // Setup default mock returns
    mockUseRecipes.mockReturnValue({
      data: {
        data: mockRecipes,
        total_pages: 1,
        count: mockRecipes.length
      },
      isLoading: false,
      error: null,
      refetch: vi.fn()
    });

    mockUseRecipeCategories.mockReturnValue({
      data: mockCategories,
      isLoading: false,
      error: null
    });

    mockUseAllIngredients.mockReturnValue({
      data: mockIngredients,
      isLoading: false,
      error: null
    });

    mockUseRecipeSearch.mockReturnValue({
      data: [],
      isLoading: false,
      error: null
    });

    // Setup service mocks
    mockCostCalculationService.calculateRecipeCost.mockReturnValue(25.75);
    mockCostCalculationService.calculateCostPerServing.mockReturnValue(2.15);
  });

  describe('Complete Recipe Lifecycle', () => {
    it('should handle complete recipe creation, viewing, editing, and deletion workflow', async () => {
      const user = userEvent.setup();
      
      // Step 1: Start with recipe list showing existing recipes
      const mockOnRecipeCreate = vi.fn();
      const mockOnRecipeView = vi.fn();
      const mockOnRecipeEdit = vi.fn();
      const mockOnRecipeDelete = vi.fn();

      const { rerender } = render(
        <TestWrapper>
          <RecipeList 
            onRecipeCreate={mockOnRecipeCreate}
            onRecipeView={mockOnRecipeView}
            onRecipeEdit={mockOnRecipeEdit}
            onRecipeDelete={mockOnRecipeDelete}
          />
        </TestWrapper>
      );

      // Verify existing recipe is shown
      expect(screen.getByText('Bolo de Baunilha')).toBeInTheDocument();

      // Step 2: Create new recipe
      const createButton = screen.getByRole('button', { name: /nova receita/i });
      await user.click(createButton);

      expect(mockOnRecipeCreate).toHaveBeenCalledTimes(1);

      // Step 3: Render recipe form for creation
      const mockOnSubmit = vi.fn();
      const mockOnCancel = vi.fn();

      // Mock successful recipe creation
      const newRecipe = createMockRecipe({
        id: 'recipe-new',
        name: 'Bolo de Chocolate Especial',
        description: 'Um delicioso bolo de chocolate com cobertura',
        category: mockCategories[0],
        difficulty: 'medio',
        prep_time: 30,
        cook_time: 45,
        servings: 12,
        total_cost: 25.75,
        cost_per_serving: 2.15,
        instructions: 'Misture os ingredientes e asse por 45 minutos.',
        ingredients: [
          {
            id: 'ri-new-1',
            recipe_id: 'recipe-new',
            ingredient_id: 'ing-1',
            quantity: 0.5,
            unit: 'kg',
            cost: 2.75,
            ingredient: mockIngredients[0]
          },
          {
            id: 'ri-new-2',
            recipe_id: 'recipe-new',
            ingredient_id: 'ing-5',
            quantity: 0.2,
            unit: 'kg',
            cost: 3.00,
            ingredient: mockIngredients[4]
          }
        ]
      });

      mockRecipeService.createRecipe.mockResolvedValue(newRecipe);

      rerender(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Fill out the form
      const nameInput = screen.getByLabelText(/nome da receita/i);
      const descriptionInput = screen.getByLabelText(/descrição/i);
      const servingsInput = screen.getByLabelText(/porções/i);
      const instructionsInput = screen.getByLabelText(/instruções/i);

      await user.type(nameInput, 'Bolo de Chocolate Especial');
      await user.type(descriptionInput, 'Um delicioso bolo de chocolate com cobertura');
      await user.clear(servingsInput);
      await user.type(servingsInput, '12');
      await user.type(instructionsInput, 'Misture os ingredientes e asse por 45 minutos.');

      // Set category
      const categorySelect = screen.getByRole('combobox', { name: /categoria/i });
      await user.click(categorySelect);
      const bolosOption = await screen.findByText('Bolos');
      await user.click(bolosOption);

      // Set difficulty
      const difficultySelect = screen.getByRole('combobox', { name: /dificuldade/i });
      await user.click(difficultySelect);
      const mediumOption = await screen.findByText('Médio');
      await user.click(mediumOption);

      // Add ingredients (simplified - in real implementation would use IngredientSelector)
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);
      await user.click(addIngredientButton);

      // Submit the form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      // Verify recipe creation service was called
      expect(mockRecipeService.createRecipe).toHaveBeenCalled();

      // Step 4: Update recipe list to include new recipe
      mockRecipes.push(newRecipe);
      mockUseRecipes.mockReturnValue({
        data: {
          data: mockRecipes,
          total_pages: 1,
          count: mockRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      rerender(
        <TestWrapper>
          <RecipeList 
            onRecipeView={mockOnRecipeView}
            onRecipeEdit={mockOnRecipeEdit}
            onRecipeDelete={mockOnRecipeDelete}
          />
        </TestWrapper>
      );

      // Verify new recipe appears in list
      expect(screen.getByText('Bolo de Chocolate Especial')).toBeInTheDocument();
      expect(screen.getByText('Bolo de Baunilha')).toBeInTheDocument();

      // Step 5: View recipe details
      const viewButtons = screen.getAllByText('View');
      await user.click(viewButtons[1]); // Click on new recipe

      expect(mockOnRecipeView).toHaveBeenCalledWith(newRecipe);

      // Step 6: Render recipe details
      const mockOnEdit = vi.fn();
      const mockOnDuplicate = vi.fn();
      const mockOnDelete = vi.fn();

      rerender(
        <TestWrapper>
          <RecipeDetails 
            recipe={newRecipe}
            onEdit={mockOnEdit}
            onDuplicate={mockOnDuplicate}
            onDelete={mockOnDelete}
          />
        </TestWrapper>
      );

      // Verify recipe details are shown
      expect(screen.getByText('Bolo de Chocolate Especial')).toBeInTheDocument();
      expect(screen.getByText('Um delicioso bolo de chocolate com cobertura')).toBeInTheDocument();
      expect(screen.getByText('12 porções')).toBeInTheDocument();
      expect(screen.getByText('R$ 25,75')).toBeInTheDocument();

      // Step 7: Edit the recipe
      const editButton = screen.getByRole('button', { name: /editar/i });
      await user.click(editButton);

      expect(mockOnEdit).toHaveBeenCalledWith(newRecipe);

      // Step 8: Render edit form
      const mockOnUpdateSubmit = vi.fn();
      const updatedRecipe = {
        ...newRecipe,
        name: 'Bolo de Chocolate Premium',
        servings: 10,
        total_cost: 28.50,
        cost_per_serving: 2.85
      };

      mockRecipeService.updateRecipe.mockResolvedValue(updatedRecipe);

      rerender(
        <TestWrapper>
          <RecipeForm 
            recipe={newRecipe}
            onSubmit={mockOnUpdateSubmit} 
            onCancel={mockOnCancel} 
          />
        </TestWrapper>
      );

      // Verify form is pre-filled
      expect(screen.getByDisplayValue('Bolo de Chocolate Especial')).toBeInTheDocument();

      // Make changes
      const editNameInput = screen.getByLabelText(/nome da receita/i);
      await user.clear(editNameInput);
      await user.type(editNameInput, 'Bolo de Chocolate Premium');

      const editServingsInput = screen.getByLabelText(/porções/i);
      await user.clear(editServingsInput);
      await user.type(editServingsInput, '10');

      // Submit changes
      const updateButton = screen.getByRole('button', { name: /atualizar receita/i });
      await user.click(updateButton);

      await waitFor(() => {
        expect(mockOnUpdateSubmit).toHaveBeenCalledTimes(1);
      });

      expect(mockRecipeService.updateRecipe).toHaveBeenCalled();

      // Step 9: Back to recipe details with updated data
      rerender(
        <TestWrapper>
          <RecipeDetails 
            recipe={updatedRecipe}
            onEdit={mockOnEdit}
            onDuplicate={mockOnDuplicate}
            onDelete={mockOnDelete}
          />
        </TestWrapper>
      );

      // Verify updates are shown
      expect(screen.getByText('Bolo de Chocolate Premium')).toBeInTheDocument();
      expect(screen.getByText('10 porções')).toBeInTheDocument();

      // Step 10: Delete the recipe
      const deleteButton = screen.getByRole('button', { name: /excluir/i });
      await user.click(deleteButton);

      expect(mockOnDelete).toHaveBeenCalledWith(updatedRecipe);

      // Mock successful deletion
      mockRecipeService.deleteRecipe.mockResolvedValue(undefined);

      // Step 11: Back to recipe list without deleted recipe
      mockRecipes = mockRecipes.filter(r => r.id !== 'recipe-new');
      mockUseRecipes.mockReturnValue({
        data: {
          data: mockRecipes,
          total_pages: 1,
          count: mockRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      rerender(
        <TestWrapper>
          <RecipeList 
            onRecipeView={mockOnRecipeView}
            onRecipeEdit={mockOnRecipeEdit}
            onRecipeDelete={mockOnRecipeDelete}
          />
        </TestWrapper>
      );

      // Verify recipe is no longer in list
      expect(screen.queryByText('Bolo de Chocolate Premium')).not.toBeInTheDocument();
      expect(screen.getByText('Bolo de Baunilha')).toBeInTheDocument(); // Original recipe still there
    });

    it('should handle recipe duplication and modification workflow', async () => {
      const user = userEvent.setup();
      
      const originalRecipe = mockRecipes[0];
      const mockOnDuplicate = vi.fn();
      const mockOnEdit = vi.fn();

      // Step 1: View original recipe
      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={originalRecipe}
            onDuplicate={mockOnDuplicate}
            onEdit={mockOnEdit}
          />
        </TestWrapper>
      );

      // Step 2: Duplicate the recipe
      const duplicatedRecipe = {
        ...originalRecipe,
        id: 'recipe-duplicate',
        name: 'Bolo de Baunilha - Cópia',
        created_at: new Date().toISOString()
      };

      mockRecipeService.duplicateRecipe.mockResolvedValue(duplicatedRecipe);

      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      await waitFor(() => {
        expect(mockRecipeService.duplicateRecipe).toHaveBeenCalledWith(originalRecipe.id);
      });

      expect(mockOnDuplicate).toHaveBeenCalledWith(duplicatedRecipe);

      // Step 3: Edit the duplicated recipe
      const { rerender } = render(
        <TestWrapper>
          <RecipeDetails 
            recipe={duplicatedRecipe}
            onEdit={mockOnEdit}
          />
        </TestWrapper>
      );

      const editButton = screen.getByRole('button', { name: /editar/i });
      await user.click(editButton);

      expect(mockOnEdit).toHaveBeenCalledWith(duplicatedRecipe);

      // Step 4: Modify the duplicated recipe
      const mockOnSubmit = vi.fn();
      const modifiedRecipe = {
        ...duplicatedRecipe,
        name: 'Bolo de Baunilha com Cobertura',
        description: 'Versão melhorada com cobertura especial',
        servings: 10
      };

      mockRecipeService.updateRecipe.mockResolvedValue(modifiedRecipe);

      rerender(
        <TestWrapper>
          <RecipeForm 
            recipe={duplicatedRecipe}
            onSubmit={mockOnSubmit}
          />
        </TestWrapper>
      );

      // Make modifications
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.clear(nameInput);
      await user.type(nameInput, 'Bolo de Baunilha com Cobertura');

      const descriptionInput = screen.getByLabelText(/descrição/i);
      await user.clear(descriptionInput);
      await user.type(descriptionInput, 'Versão melhorada com cobertura especial');

      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '10');

      // Submit modifications
      const submitButton = screen.getByRole('button', { name: /atualizar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      // Verify both original and modified recipes exist
      mockRecipes.push(modifiedRecipe);
      mockUseRecipes.mockReturnValue({
        data: {
          data: mockRecipes,
          total_pages: 1,
          count: mockRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      rerender(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      expect(screen.getByText('Bolo de Baunilha')).toBeInTheDocument(); // Original
      expect(screen.getByText('Bolo de Baunilha com Cobertura')).toBeInTheDocument(); // Modified duplicate
    });

    it('should handle search and filter workflow with recipe interactions', async () => {
      const user = userEvent.setup();
      
      // Add more recipes for better search/filter testing
      const chocolateRecipe = createMockRecipe({
        id: 'recipe-chocolate',
        name: 'Bolo de Chocolate',
        category: mockCategories[0],
        difficulty: 'medio',
        total_cost: 22.50,
        cost_per_serving: 2.81,
        servings: 8
      });

      const sweetRecipe = createMockRecipe({
        id: 'recipe-sweet',
        name: 'Brigadeiro',
        category: mockCategories[1],
        difficulty: 'facil',
        total_cost: 15.00,
        cost_per_serving: 1.25,
        servings: 12
      });

      mockRecipes.push(chocolateRecipe, sweetRecipe);

      mockUseRecipes.mockReturnValue({
        data: {
          data: mockRecipes,
          total_pages: 1,
          count: mockRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      const mockOnRecipeView = vi.fn();

      render(
        <TestWrapper>
          <RecipeList onRecipeView={mockOnRecipeView} />
        </TestWrapper>
      );

      // Step 1: Verify all recipes are shown
      expect(screen.getByText('Bolo de Baunilha')).toBeInTheDocument();
      expect(screen.getByText('Bolo de Chocolate')).toBeInTheDocument();
      expect(screen.getByText('Brigadeiro')).toBeInTheDocument();

      // Step 2: Search for chocolate recipes
      mockUseRecipeSearch.mockReturnValue({
        data: [chocolateRecipe],
        isLoading: false,
        error: null
      });

      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'chocolate');

      await waitFor(() => {
        expect(mockUseRecipeSearch).toHaveBeenCalledWith('chocolate', 10);
      });

      // Step 3: Apply category filter
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);
      
      const bolosOption = await screen.findByText('Bolos');
      await user.click(bolosOption);

      // Mock filtered results
      const filteredRecipes = mockRecipes.filter(r => r.category?.name === 'Bolos');
      mockUseRecipes.mockReturnValue({
        data: {
          data: filteredRecipes,
          total_pages: 1,
          count: filteredRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ category_id: 'cat-1' }),
          expect.any(Number),
          expect.any(Number)
        );
      });

      // Step 4: View a filtered recipe
      const viewButtons = screen.getAllByText('View');
      await user.click(viewButtons[0]);

      expect(mockOnRecipeView).toHaveBeenCalledWith(
        expect.objectContaining({ category: expect.objectContaining({ name: 'Bolos' }) })
      );

      // Step 5: Clear filters
      const clearButton = screen.getByRole('button', { name: /limpar/i });
      await user.click(clearButton);

      // Should return to showing all recipes
      mockUseRecipes.mockReturnValue({
        data: {
          data: mockRecipes,
          total_pages: 1,
          count: mockRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          {},
          expect.any(Number),
          expect.any(Number)
        );
      });
    });
  });

  describe('Error Recovery Workflows', () => {
    it('should handle service failures gracefully throughout the workflow', async () => {
      const user = userEvent.setup();
      
      // Step 1: Start with recipe creation that fails
      const mockOnSubmit = vi.fn();
      mockRecipeService.createRecipe.mockRejectedValue(new Error('Database connection failed'));

      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      // Fill and submit form
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      // Form should remain functional after error
      expect(nameInput).toHaveValue('Test Recipe');
      expect(submitButton).not.toBeDisabled();

      // Step 2: Retry with successful service
      mockRecipeService.createRecipe.mockResolvedValue(
        createMockRecipe({ id: 'retry-recipe', name: 'Test Recipe' })
      );

      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(2);
      });

      // Step 3: Handle recipe list loading error
      const mockRefetch = vi.fn();
      mockUseRecipes.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Failed to load recipes'),
        refetch: mockRefetch
      });

      const { rerender } = render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Should show error message with retry option
      expect(screen.getByText(/erro ao carregar receitas/i)).toBeInTheDocument();
      
      const retryButton = screen.getByRole('button', { name: /tentar novamente/i });
      await user.click(retryButton);

      expect(mockRefetch).toHaveBeenCalledTimes(1);

      // Step 4: Recover from error
      mockUseRecipes.mockReturnValue({
        data: {
          data: mockRecipes,
          total_pages: 1,
          count: mockRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: mockRefetch
      });

      rerender(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Should show recipes after recovery
      expect(screen.getByText('Bolo de Baunilha')).toBeInTheDocument();
    });

    it('should handle network interruptions during recipe operations', async () => {
      const user = userEvent.setup();
      
      // Simulate network interruption during recipe update
      const originalRecipe = mockRecipes[0];
      const mockOnSubmit = vi.fn();

      // First attempt fails
      mockRecipeService.updateRecipe.mockRejectedValueOnce(new Error('Network error'));
      
      // Second attempt succeeds
      const updatedRecipe = { ...originalRecipe, name: 'Updated Recipe' };
      mockRecipeService.updateRecipe.mockResolvedValueOnce(updatedRecipe);

      render(
        <TestWrapper>
          <RecipeForm 
            recipe={originalRecipe}
            onSubmit={mockOnSubmit}
          />
        </TestWrapper>
      );

      // Make changes
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.clear(nameInput);
      await user.type(nameInput, 'Updated Recipe');

      // First submission fails
      const submitButton = screen.getByRole('button', { name: /atualizar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      // Form should retain data after error
      expect(nameInput).toHaveValue('Updated Recipe');

      // Retry submission succeeds
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(2);
      });

      expect(mockRecipeService.updateRecipe).toHaveBeenCalledTimes(2);
    });
  });

  describe('Performance Under Load', () => {
    it('should handle large recipe lists efficiently', async () => {
      const user = userEvent.setup();
      
      // Create large dataset
      const largeRecipeList = Array.from({ length: 100 }, (_, i) => 
        createMockRecipe({
          id: `recipe-${i}`,
          name: `Recipe ${i}`,
          total_cost: 10 + (i * 0.5),
          cost_per_serving: 1 + (i * 0.05),
          servings: 8 + (i % 4),
          created_at: new Date(2024, 0, i + 1).toISOString()
        })
      );

      // Mock paginated response
      mockUseRecipes.mockReturnValue({
        data: {
          data: largeRecipeList.slice(0, 12), // First page
          total_pages: Math.ceil(largeRecipeList.length / 12),
          count: largeRecipeList.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Should show first page efficiently
      expect(screen.getByText('Recipe 0')).toBeInTheDocument();
      expect(screen.getByText('Recipe 11')).toBeInTheDocument();
      expect(screen.queryByText('Recipe 12')).not.toBeInTheDocument();

      // Should show pagination
      expect(screen.getByText('Mostrando 1-12 de 100 receitas')).toBeInTheDocument();

      // Navigate to next page
      const page2Link = screen.getByText('2');
      await user.click(page2Link);

      // Mock second page
      mockUseRecipes.mockReturnValue({
        data: {
          data: largeRecipeList.slice(12, 24), // Second page
          total_pages: Math.ceil(largeRecipeList.length / 12),
          count: largeRecipeList.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.any(Object),
          2, // Page 2
          expect.any(Number)
        );
      });

      // Should handle pagination smoothly
      expect(screen.getByText('Mostrando 13-24 de 100 receitas')).toBeInTheDocument();
    });

    it('should handle rapid user interactions without breaking', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Rapid filter changes
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Rapid category changes
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      const categorySelect = screen.getByRole('combobox');
      
      // Multiple rapid selections
      for (let i = 0; i < 5; i++) {
        await user.click(categorySelect);
        const bolosOption = await screen.findByText('Bolos');
        await user.click(bolosOption);
        
        await user.click(categorySelect);
        const docesOption = await screen.findByText('Doces');
        await user.click(docesOption);
      }

      // Should handle rapid changes gracefully
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ category_id: 'cat-2' }),
          expect.any(Number),
          expect.any(Number)
        );
      });

      // Interface should remain responsive
      expect(screen.getByText('Filtros')).toBeInTheDocument();
    });
  });
});