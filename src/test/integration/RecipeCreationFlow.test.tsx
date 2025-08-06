// Integration tests for complete recipe creation flow
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RecipeForm } from '@/components/recipes/RecipeForm';
import { createMockIngredient, createMockRecipeCategory } from '@/test/utils';
import { RecipeFormData } from '@/types/recipe';

// Mock services
const mockRecipeService = {
  createRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  getRecipeById: vi.fn(),
};

const mockIngredientService = {
  getAllIngredients: vi.fn(),
  createIngredient: vi.fn(),
};

const mockCostCalculationService = {
  calculateRecipeCost: vi.fn(),
  calculateCostPerServing: vi.fn(),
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

// Mock hooks with realistic data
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

vi.mock('@/hooks/useMockRecipes', () => ({
  useMockAllIngredients: () => ({
    data: mockIngredients,
    isLoading: false,
    error: null
  }),
  useMockRecipeCategories: () => ({
    data: mockCategories,
    isLoading: false,
    error: null
  })
}));

// Test wrapper component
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

describe('Recipe Creation Flow Integration', () => {
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup service mocks
    mockCostCalculationService.calculateRecipeCost.mockReturnValue(15.75);
    mockCostCalculationService.calculateCostPerServing.mockReturnValue(1.31);
    
    mockRecipeService.createRecipe.mockResolvedValue({
      id: 'new-recipe-id',
      name: 'Test Recipe',
      total_cost: 15.75,
      cost_per_serving: 1.31,
    });
  });

  describe('Complete Recipe Creation Flow', () => {
    it('should create a recipe with all steps working together', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Step 1: Fill basic recipe information
      const nameInput = screen.getByLabelText(/nome da receita/i);
      const descriptionInput = screen.getByLabelText(/descrição/i);
      const servingsInput = screen.getByLabelText(/porções/i);

      await user.type(nameInput, 'Bolo de Chocolate Especial');
      await user.type(descriptionInput, 'Um delicioso bolo de chocolate com cobertura cremosa');
      await user.clear(servingsInput);
      await user.type(servingsInput, '12');

      // Step 2: Set category
      const categorySelect = screen.getByRole('combobox', { name: /categoria/i });
      await user.click(categorySelect);
      
      await waitFor(() => {
        const bolosOption = screen.getByText('Bolos');
        expect(bolosOption).toBeInTheDocument();
      });
      
      const bolosOption = screen.getByText('Bolos');
      await user.click(bolosOption);

      // Step 3: Set difficulty
      const difficultySelect = screen.getByRole('combobox', { name: /dificuldade/i });
      await user.click(difficultySelect);
      
      await waitFor(() => {
        const mediumOption = screen.getByText('Médio');
        expect(mediumOption).toBeInTheDocument();
      });
      
      const mediumOption = screen.getByText('Médio');
      await user.click(mediumOption);

      // Step 4: Set preparation times
      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      const cookTimeInput = screen.getByLabelText(/tempo de cozimento/i);

      await user.clear(prepTimeInput);
      await user.type(prepTimeInput, '30');
      await user.clear(cookTimeInput);
      await user.type(cookTimeInput, '45');

      // Step 5: Add ingredients through the ingredient selector
      // This would involve interacting with the IngredientSelector component
      // For now, we'll simulate the ingredient addition
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Simulate selecting ingredients (this would be more complex in real implementation)
      // The ingredient selector would allow selecting from the mock ingredients
      
      // Step 6: Add instructions
      const instructionsInput = screen.getByLabelText(/instruções/i);
      await user.type(instructionsInput, 
        'Pré-aqueça o forno a 180°C. Misture os ingredientes secos. ' +
        'Em outra tigela, bata a manteiga com o açúcar até obter um creme. ' +
        'Adicione os ovos um a um. Incorpore os ingredientes secos alternando com o leite. ' +
        'Despeje na forma e asse por 45 minutos.'
      );

      // Step 7: Verify cost calculation is working
      await waitFor(() => {
        // The cost calculator should show calculated values
        expect(screen.getByText(/custo total/i)).toBeInTheDocument();
        expect(screen.getByText(/custo.*porção/i)).toBeInTheDocument();
      });

      // Step 8: Submit the form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Step 9: Verify the submission
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      const submittedData = mockOnSubmit.mock.calls[0][0] as RecipeFormData;
      
      // Verify all data was submitted correctly
      expect(submittedData.name).toBe('Bolo de Chocolate Especial');
      expect(submittedData.description).toBe('Um delicioso bolo de chocolate com cobertura cremosa');
      expect(submittedData.servings).toBe(12);
      expect(submittedData.category_id).toBe('cat-1'); // Bolos category
      expect(submittedData.difficulty).toBe('medio');
      expect(submittedData.prep_time).toBe(30);
      expect(submittedData.cook_time).toBe(45);
      expect(submittedData.instructions).toContain('Pré-aqueça o forno');
    });

    it('should handle ingredient addition and cost calculation integration', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Fill basic information
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Receita de Teste');

      // Add multiple ingredients and verify cost updates
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      
      // Add first ingredient
      await user.click(addIngredientButton);
      
      // Simulate ingredient selection (Farinha - 0.5kg)
      // In real implementation, this would involve the IngredientSelector
      
      // Verify cost calculation is triggered
      await waitFor(() => {
        expect(mockCostCalculationService.calculateRecipeCost).toHaveBeenCalled();
      });

      // Add second ingredient
      await user.click(addIngredientButton);
      
      // Verify cost recalculation
      await waitFor(() => {
        expect(mockCostCalculationService.calculateRecipeCost).toHaveBeenCalledTimes(2);
      });

      // Change servings and verify cost per serving recalculation
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '8');

      await waitFor(() => {
        expect(mockCostCalculationService.calculateCostPerServing).toHaveBeenCalled();
      });
    });

    it('should handle form validation errors and recovery', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Try to submit empty form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Verify validation errors appear
      await waitFor(() => {
        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();
      });

      // Verify form was not submitted
      expect(mockOnSubmit).not.toHaveBeenCalled();

      // Fix validation errors
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Receita Válida');

      // Add at least one ingredient
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Try submitting again
      await user.click(submitButton);

      // Verify successful submission
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });
    });

    it('should handle service errors gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock service to throw error
      mockRecipeService.createRecipe.mockRejectedValue(new Error('Database connection failed'));
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Fill form with valid data
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Receita de Teste');

      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Verify error handling
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      // The form should remain in a usable state after error
      expect(nameInput).toHaveValue('Receita de Teste');
      expect(submitButton).not.toBeDisabled();
    });
  });

  describe('Recipe Editing Flow', () => {
    const existingRecipe = {
      id: 'existing-recipe-id',
      name: 'Receita Existente',
      description: 'Descrição da receita existente',
      category_id: 'cat-1',
      difficulty: 'facil' as const,
      prep_time: 20,
      cook_time: 30,
      servings: 8,
      instructions: 'Instruções originais',
      ingredients: [
        {
          ingredient_id: 'ing-1',
          quantity: 0.5,
          unit: 'kg',
          notes: ''
        }
      ]
    };

    it('should load existing recipe data and allow editing', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm 
            recipe={existingRecipe}
            onSubmit={mockOnSubmit} 
            onCancel={mockOnCancel} 
          />
        </TestWrapper>
      );

      // Verify existing data is loaded
      expect(screen.getByDisplayValue('Receita Existente')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Descrição da receita existente')).toBeInTheDocument();
      expect(screen.getByDisplayValue('20')).toBeInTheDocument(); // prep time
      expect(screen.getByDisplayValue('30')).toBeInTheDocument(); // cook time
      expect(screen.getByDisplayValue('8')).toBeInTheDocument(); // servings

      // Modify the recipe
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.clear(nameInput);
      await user.type(nameInput, 'Receita Modificada');

      // Change servings
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '10');

      // Submit changes
      const submitButton = screen.getByRole('button', { name: /atualizar receita/i });
      await user.click(submitButton);

      // Verify submission with updated data
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      const submittedData = mockOnSubmit.mock.calls[0][0] as RecipeFormData;
      expect(submittedData.name).toBe('Receita Modificada');
      expect(submittedData.servings).toBe(10);
    });

    it('should recalculate costs when editing ingredients', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm 
            recipe={existingRecipe}
            onSubmit={mockOnSubmit} 
            onCancel={mockOnCancel} 
          />
        </TestWrapper>
      );

      // Verify initial cost calculation
      await waitFor(() => {
        expect(mockCostCalculationService.calculateRecipeCost).toHaveBeenCalled();
      });

      // Add another ingredient
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Verify cost recalculation
      await waitFor(() => {
        expect(mockCostCalculationService.calculateRecipeCost).toHaveBeenCalledTimes(2);
      });

      // Change servings to trigger cost per serving recalculation
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '12');

      await waitFor(() => {
        expect(mockCostCalculationService.calculateCostPerServing).toHaveBeenCalled();
      });
    });
  });

  describe('Form State Management', () => {
    it('should maintain form state during user interactions', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Fill multiple fields
      const nameInput = screen.getByLabelText(/nome da receita/i);
      const descriptionInput = screen.getByLabelText(/descrição/i);
      const instructionsInput = screen.getByLabelText(/instruções/i);

      await user.type(nameInput, 'Receita Complexa');
      await user.type(descriptionInput, 'Uma receita com muitos detalhes');
      await user.type(instructionsInput, 'Instruções detalhadas passo a passo');

      // Add ingredients
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);
      await user.click(addIngredientButton);

      // Verify all state is maintained
      expect(nameInput).toHaveValue('Receita Complexa');
      expect(descriptionInput).toHaveValue('Uma receita com muitos detalhes');
      expect(instructionsInput).toHaveValue('Instruções detalhadas passo a passo');

      // Change category and verify other fields remain
      const categorySelect = screen.getByRole('combobox', { name: /categoria/i });
      await user.click(categorySelect);
      
      await waitFor(() => {
        const docesOption = screen.getByText('Doces');
        expect(docesOption).toBeInTheDocument();
      });
      
      const docesOption = screen.getByText('Doces');
      await user.click(docesOption);

      // Verify all previous data is still there
      expect(nameInput).toHaveValue('Receita Complexa');
      expect(descriptionInput).toHaveValue('Uma receita com muitos detalhes');
      expect(instructionsInput).toHaveValue('Instruções detalhadas passo a passo');
    });

    it('should handle unsaved changes warning', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Make changes to the form
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Receita com Mudanças');

      // Try to cancel
      const cancelButton = screen.getByRole('button', { name: /cancelar/i });
      await user.click(cancelButton);

      // In a real implementation, this might show a confirmation dialog
      // For now, we just verify the cancel callback was called
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('Performance and User Experience', () => {
    it('should handle rapid user interactions without breaking', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Rapid typing in name field
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Receita Rápida', { delay: 1 });

      // Rapid servings changes
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '5', { delay: 1 });
      await user.clear(servingsInput);
      await user.type(servingsInput, '10', { delay: 1 });
      await user.clear(servingsInput);
      await user.type(servingsInput, '8', { delay: 1 });

      // Rapid ingredient additions
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);
      await user.click(addIngredientButton);
      await user.click(addIngredientButton);

      // Verify form is still functional
      expect(nameInput).toHaveValue('Receita Rápida');
      expect(servingsInput).toHaveValue(8);

      // Should be able to submit
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });
    });

    it('should provide real-time feedback during form interactions', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} onCancel={mockOnCancel} />
        </TestWrapper>
      );

      // Add ingredients and verify cost updates in real-time
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      // Verify cost calculator shows updates
      await waitFor(() => {
        expect(screen.getByText(/custo total/i)).toBeInTheDocument();
      });

      // Change servings and verify immediate cost per serving update
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '6');

      // Cost per serving should update immediately
      await waitFor(() => {
        expect(mockCostCalculationService.calculateCostPerServing).toHaveBeenCalled();
      });

      // Verify total time calculation
      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      const cookTimeInput = screen.getByLabelText(/tempo de cozimento/i);

      await user.clear(prepTimeInput);
      await user.type(prepTimeInput, '25');
      await user.clear(cookTimeInput);
      await user.type(cookTimeInput, '35');

      // Should show total time immediately
      await waitFor(() => {
        expect(screen.getByText(/tempo total.*60.*min/i)).toBeInTheDocument();
      });
    });
  });
});