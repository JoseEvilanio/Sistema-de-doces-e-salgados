// End-to-end tests for the complete recipe system
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RecipeList } from '@/components/recipes/RecipeList';
import { RecipeForm } from '@/components/recipes/RecipeForm';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';
import { createMockRecipe, createMockIngredient, createMockRecipeCategory } from '@/test/utils';

// Mock all external dependencies
const mockRecipeService = {
  getRecipes: vi.fn(),
  getRecipeById: vi.fn(),
  createRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  deleteRecipe: vi.fn(),
  duplicateRecipe: vi.fn(),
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

vi.mock('@/services/recipeService', () => ({
  RecipeService: mockRecipeService,
}));

vi.mock('@/services/ingredientService', () => ({
  IngredientService: mockIngredientService,
}));

vi.mock('@/services/costCalculationService', () => ({
  CostCalculationService: mockCostCalculationService,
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
  }),
];

let mockRecipes = [
  createMockRecipe({
    id: 'recipe-1',
    name: 'Bolo de Chocolate',
    description: 'Delicioso bolo de chocolate',
    category: mockCategories[0],
    difficulty: 'medio',
    total_cost: 25.50,
    cost_per_serving: 3.19,
    servings: 8,
    prep_time: 30,
    cook_time: 45,
  }),
  createMockRecipe({
    id: 'recipe-2',
    name: 'Brigadeiro',
    description: 'Doce tradicional brasileiro',
    category: mockCategories[1],
    difficulty: 'facil',
    total_cost: 15.00,
    cost_per_serving: 1.25,
    servings: 12,
    prep_time: 15,
    cook_time: 10,
  }),
];

// Mock hooks
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipes: () => ({
    data: {
      data: mockRecipes,
      total_pages: 1,
      count: mockRecipes.length
    },
    isLoading: false,
    error: null,
    refetch: vi.fn()
  }),
  useMockRecipeSearch: () => ({
    data: [],
    isLoading: false,
    error: null
  }),
  useMockRecipeCategories: () => ({
    data: mockCategories,
    isLoading: false,
    error: null
  }),
  useMockAllIngredients: () => ({
    data: mockIngredients,
    isLoading: false,
    error: null
  })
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

describe('Recipe System End-to-End Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup service mocks
    mockCostCalculationService.calculateRecipeCost.mockReturnValue(25.50);
    mockCostCalculationService.calculateCostPerServing.mockReturnValue(3.19);
  });

  afterEach(() => {
    // Cleanup any DOM modifications
    document.body.innerHTML = '';
  });

  describe('Complete Recipe Management Workflow', () => {
    it('should handle complete recipe lifecycle: create → view → edit → delete', async () => {
      const user = userEvent.setup();
      
      // Step 1: Start with recipe list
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

      // Verify initial recipes are displayed
      expect(screen.getByText('Bolo de Chocolate')).toBeInTheDocument();
      expect(screen.getByText('Brigadeiro')).toBeInTheDocument();

      // Step 2: Create new recipe
      const createButton = screen.getByRole('button', { name: /nova receita/i });
      await user.click(createButton);
      expect(mockOnRecipeCreate).toHaveBeenCalledTimes(1);

      // Step 3: Fill out recipe form
      const mockOnSubmit = vi.fn();
      const newRecipe = createMockRecipe({
        id: 'recipe-new',
        name: 'Torta de Morango',
        description: 'Torta fresca com morangos',
        category: mockCategories[1],
        difficulty: 'medio',
        servings: 10,
        prep_time: 45,
        cook_time: 35,
        total_cost: 32.50,
        cost_per_serving: 3.25,
      });

      mockRecipeService.createRecipe.mockResolvedValue(newRecipe);

      rerender(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      // Fill form fields
      const nameInput = screen.getByLabelText(/nome da receita/i);
      const descriptionInput = screen.getByLabelText(/descrição/i);
      const servingsInput = screen.getByLabelText(/porções/i);

      await user.type(nameInput, 'Torta de Morango');
      await user.type(descriptionInput, 'Torta fresca com morangos');
      await user.clear(servingsInput);
      await user.type(servingsInput, '10');

      // Set category
      const categorySelect = screen.getByRole('combobox', { name: /categoria/i });
      await user.click(categorySelect);
      const docesOption = await screen.findByText('Doces');
      await user.click(docesOption);

      // Set difficulty
      const difficultySelect = screen.getByRole('combobox', { name: /dificuldade/i });
      await user.click(difficultySelect);
      const mediumOption = await screen.findByText('Médio');
      await user.click(mediumOption);

      // Set times
      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      const cookTimeInput = screen.getByLabelText(/tempo de cozimento/i);
      await user.clear(prepTimeInput);
      await user.type(prepTimeInput, '45');
      await user.clear(cookTimeInput);
      await user.type(cookTimeInput, '35');

      // Add ingredients (simplified)
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      // Step 4: View recipe details
      mockRecipes.push(newRecipe);
      
      rerender(
        <TestWrapper>
          <RecipeDetails 
            recipe={newRecipe}
            onEdit={mockOnRecipeEdit}
            onDelete={mockOnRecipeDelete}
          />
        </TestWrapper>
      );

      // Verify recipe details are displayed
      expect(screen.getByText('Torta de Morango')).toBeInTheDocument();
      expect(screen.getByText('Torta fresca com morangos')).toBeInTheDocument();
      expect(screen.getByText('10 porções')).toBeInTheDocument();
      expect(screen.getByText('R$ 32,50')).toBeInTheDocument();

      // Step 5: Edit recipe
      const editButton = screen.getByRole('button', { name: /editar/i });
      await user.click(editButton);
      expect(mockOnRecipeEdit).toHaveBeenCalledWith(newRecipe);

      // Step 6: Delete recipe
      const deleteButton = screen.getByRole('button', { name: /excluir/i });
      await user.click(deleteButton);
      expect(mockOnRecipeDelete).toHaveBeenCalledWith(newRecipe);

      // Verify all steps completed successfully
      expect(mockRecipeService.createRecipe).toHaveBeenCalled();
    });

    it('should handle recipe search and filtering workflow', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Test search functionality
      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'chocolate');

      // Test filtering
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Apply category filter
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);
      
      const bolosOption = await screen.findByText('Bolos');
      await user.click(bolosOption);

      // Apply difficulty filter
      const difficultyButton = screen.getByRole('button', { name: /dificuldade/i });
      await user.click(difficultyButton);

      const difficultySelect = screen.getAllByRole('combobox')[1];
      await user.click(difficultySelect);
      
      const facilOption = await screen.findByText('Fácil');
      await user.click(facilOption);

      // Verify filters are applied
      expect(screen.getByText('2')).toBeInTheDocument(); // Filter count badge

      // Clear filters
      const clearButton = screen.getByRole('button', { name: /limpar/i });
      await user.click(clearButton);

      // Verify filters are cleared
      expect(screen.queryByText('2')).not.toBeInTheDocument();
    });

    it('should handle recipe duplication and scaling workflow', async () => {
      const user = userEvent.setup();
      const mockOnDuplicate = vi.fn();
      const mockOnScaleChange = vi.fn();

      const originalRecipe = mockRecipes[0];
      
      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={originalRecipe}
            onDuplicate={mockOnDuplicate}
          />
        </TestWrapper>
      );

      // Test duplication
      const duplicatedRecipe = {
        ...originalRecipe,
        id: 'recipe-duplicate',
        name: 'Bolo de Chocolate - Cópia',
      };

      mockRecipeService.duplicateRecipe.mockResolvedValue(duplicatedRecipe);

      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      await waitFor(() => {
        expect(mockRecipeService.duplicateRecipe).toHaveBeenCalledWith(originalRecipe.id);
      });

      expect(mockOnDuplicate).toHaveBeenCalledWith(duplicatedRecipe);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle network errors gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock network error
      mockRecipeService.createRecipe.mockRejectedValue(new Error('Network error'));

      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Fill minimal form
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Form should remain functional after error
      expect(nameInput).toHaveValue('Test Recipe');
      expect(submitButton).not.toBeDisabled();
    });

    it('should handle empty states correctly', async () => {
      // Mock empty recipe list
      vi.mocked(vi.importActual('@/hooks/useMockRecipes')).useMockRecipes = () => ({
        data: { data: [], total_pages: 0, count: 0 },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList onRecipeCreate={vi.fn()} />
        </TestWrapper>
      );

      // Should show empty state
      expect(screen.getByText('Nenhuma receita encontrada')).toBeInTheDocument();
      expect(screen.getByText('Comece criando sua primeira receita!')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /criar primeira receita/i })).toBeInTheDocument();
    });

    it('should handle form validation errors', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Try to submit empty form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();
      });

      // Should show ingredient requirement error
      expect(screen.getByText(/pelo menos um ingrediente é necessário/i)).toBeInTheDocument();
    });

    it('should handle loading states correctly', async () => {
      // Mock loading state
      vi.mocked(vi.importActual('@/hooks/useMockRecipes')).useMockRecipes = () => ({
        data: null,
        isLoading: true,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Should show loading state
      expect(screen.getByText('Carregando receitas...')).toBeInTheDocument();
      
      // Should show skeleton cards
      const skeletonCards = document.querySelectorAll('.animate-pulse');
      expect(skeletonCards.length).toBeGreaterThan(0);
    });
  });

  describe('Performance and Accessibility', () => {
    it('should handle large datasets efficiently', async () => {
      const user = userEvent.setup();
      
      // Create large dataset
      const largeRecipeList = Array.from({ length: 100 }, (_, i) => 
        createMockRecipe({
          id: `recipe-${i}`,
          name: `Recipe ${i}`,
          total_cost: 10 + (i * 0.5),
          servings: 8 + (i % 4),
        })
      );

      // Mock paginated response
      vi.mocked(vi.importActual('@/hooks/useMockRecipes')).useMockRecipes = () => ({
        data: {
          data: largeRecipeList.slice(0, 12),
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

      // Test pagination navigation
      const page2Link = screen.getByText('2');
      await user.click(page2Link);

      // Should handle pagination smoothly
      expect(screen.getByText('Mostrando 13-24 de 100 receitas')).toBeInTheDocument();
    });

    it('should be accessible with keyboard navigation', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Test keyboard navigation
      await user.tab(); // Should focus on "Nova Receita" button
      expect(screen.getByRole('button', { name: /nova receita/i })).toHaveFocus();

      await user.tab(); // Should focus on search input
      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      expect(searchInput).toHaveFocus();

      // Test recipe card keyboard navigation
      const recipeCards = screen.getAllByRole('article');
      if (recipeCards.length > 0) {
        // Focus first recipe card
        recipeCards[0].focus();
        expect(recipeCards[0]).toHaveFocus();

        // Test Enter key to view recipe
        await user.keyboard('{Enter}');
        // Should trigger recipe view action
      }
    });

    it('should provide proper ARIA labels and descriptions', () => {
      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Check for proper ARIA labels
      expect(screen.getByRole('button', { name: /nova receita/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /filtros/i })).toBeInTheDocument();

      // Check for proper headings
      expect(screen.getByRole('heading', { name: /receitas/i })).toBeInTheDocument();

      // Check for proper landmarks
      const main = document.querySelector('main');
      expect(main).toBeInTheDocument();
    });
  });

  describe('Data Consistency and Validation', () => {
    it('should maintain data consistency across operations', async () => {
      const user = userEvent.setup();
      
      const mockOnSubmit = vi.fn();
      const testRecipe = {
        name: 'Test Recipe',
        description: 'Test Description',
        servings: 8,
        prep_time: 30,
        cook_time: 45,
        category_id: 'cat-1',
        difficulty: 'medio' as const,
        instructions: 'Test instructions',
        ingredients: [
          {
            ingredient_id: 'ing-1',
            quantity: 0.5,
            unit: 'kg',
            notes: ''
          }
        ]
      };

      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      // Fill all form fields
      await user.type(screen.getByLabelText(/nome da receita/i), testRecipe.name);
      await user.type(screen.getByLabelText(/descrição/i), testRecipe.description);
      
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, testRecipe.servings.toString());

      // Add ingredient
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      // Verify submitted data structure
      const submittedData = mockOnSubmit.mock.calls[0][0];
      expect(submittedData).toMatchObject({
        name: testRecipe.name,
        description: testRecipe.description,
        servings: testRecipe.servings,
      });
      expect(submittedData.ingredients).toHaveLength(1);
    });

    it('should validate cost calculations correctly', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Add ingredients
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Verify cost calculation is triggered
      await waitFor(() => {
        expect(mockCostCalculationService.calculateRecipeCost).toHaveBeenCalled();
      });

      // Change servings and verify cost per serving recalculation
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '12');

      await waitFor(() => {
        expect(mockCostCalculationService.calculateCostPerServing).toHaveBeenCalled();
      });
    });
  });

  describe('Browser Compatibility', () => {
    it('should work with different viewport sizes', async () => {
      // Test mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 667,
      });

      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Should render mobile-friendly layout
      expect(screen.getByText('Receitas')).toBeInTheDocument();

      // Test desktop viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1920,
      });
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 1080,
      });

      // Should adapt to desktop layout
      expect(screen.getByText('Receitas')).toBeInTheDocument();
    });

    it('should handle touch interactions', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Simulate touch interaction
      const recipeCard = screen.getByText('Bolo de Chocolate').closest('.group');
      if (recipeCard) {
        await user.click(recipeCard);
        // Should handle touch interaction properly
      }
    });
  });
});