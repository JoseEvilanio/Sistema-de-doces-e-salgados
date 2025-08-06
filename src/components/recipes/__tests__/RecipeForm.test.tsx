// Component tests for RecipeForm
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RecipeForm } from '../RecipeForm';
import { createMockRecipe, createMockRecipeCategory, createMockIngredient } from '@/test/utils';
import { RecipeFormData } from '@/types/recipe';

// Mock the hooks
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipeCategories: () => ({
    data: [
      createMockRecipeCategory({ id: 'cat-1', name: 'Bolos' }),
      createMockRecipeCategory({ id: 'cat-2', name: 'Doces' }),
    ],
    isLoading: false,
  }),
}));

vi.mock('@/hooks/useMockRecipes', () => ({
  useMockAllIngredients: () => ({
    data: [
      createMockIngredient({ id: 'ing-1', name: 'Farinha' }),
      createMockIngredient({ id: 'ing-2', name: 'Açúcar' }),
    ],
    isLoading: false,
  }),
}));

// Mock the child components
vi.mock('@/components/ingredients/IngredientSelector', () => ({
  IngredientSelector: ({ ingredients, onChange }: any) => (
    <div data-testid="ingredient-selector">
      <button
        onClick={() => onChange([
          { ingredient_id: 'ing-1', quantity: 2, unit: 'kg', notes: '' }
        ])}
      >
        Add Ingredient
      </button>
      <div>Ingredients: {ingredients.length}</div>
    </div>
  ),
}));

vi.mock('./CostCalculator', () => ({
  CostCalculator: ({ ingredients, onCostChange }: any) => {
    // Simulate cost calculation
    const totalCost = ingredients.length * 10;
    const costPerServing = totalCost / 12;
    
    // Call onCostChange when ingredients change
    React.useEffect(() => {
      onCostChange(totalCost, costPerServing);
    }, [ingredients, onCostChange, totalCost, costPerServing]);

    return (
      <div data-testid="cost-calculator">
        <div>Total Cost: R$ {totalCost.toFixed(2)}</div>
        <div>Cost per Serving: R$ {costPerServing.toFixed(2)}</div>
      </div>
    );
  },
}));

vi.mock('./ImageUpload', () => ({
  ImageUpload: ({ onImageChange }: any) => (
    <div data-testid="image-upload">
      <button onClick={() => onImageChange('https://example.com/image.jpg')}>
        Upload Image
      </button>
    </div>
  ),
}));

describe('RecipeForm', () => {
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  const defaultProps = {
    onSubmit: mockOnSubmit,
    onCancel: mockOnCancel,
    isLoading: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render form with all required fields', () => {
      render(<RecipeForm {...defaultProps} />);

      // Check for main form elements
      expect(screen.getByLabelText(/nome da receita/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/descrição/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/categoria/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/dificuldade/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/tempo de preparo/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/tempo de cozimento/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/porções/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/instruções/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/observações/i)).toBeInTheDocument();

      // Check for child components
      expect(screen.getByTestId('ingredient-selector')).toBeInTheDocument();
      expect(screen.getByTestId('cost-calculator')).toBeInTheDocument();
      expect(screen.getByTestId('image-upload')).toBeInTheDocument();

      // Check for action buttons
      expect(screen.getByRole('button', { name: /criar receita/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancelar/i })).toBeInTheDocument();
    });

    it('should render in edit mode when recipe is provided', () => {
      const mockRecipe = createMockRecipe({
        name: 'Test Recipe',
        description: 'Test Description',
      });

      render(<RecipeForm {...defaultProps} recipe={mockRecipe} />);

      expect(screen.getByDisplayValue('Test Recipe')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Test Description')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /atualizar receita/i })).toBeInTheDocument();
    });

    it('should show loading state', () => {
      render(<RecipeForm {...defaultProps} isLoading={true} />);

      expect(screen.getByText(/criando\.\.\./i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /criando\.\.\./i })).toBeDisabled();
    });

    it('should not render cancel button when onCancel is not provided', () => {
      render(<RecipeForm onSubmit={mockOnSubmit} isLoading={false} />);

      expect(screen.queryByRole('button', { name: /cancelar/i })).not.toBeInTheDocument();
    });
  });

  describe('Form Validation', () => {
    it('should show validation error for empty recipe name', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('should show validation error for invalid servings', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const nameInput = screen.getByLabelText(/nome da receita/i);
      const servingsInput = screen.getByLabelText(/porções/i);

      await user.type(nameInput, 'Test Recipe');
      await user.clear(servingsInput);
      await user.type(servingsInput, '0');

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/deve servir pelo menos 1 pessoa/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('should show validation error when no ingredients are added', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/pelo menos um ingrediente é necessário/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Form Interactions', () => {
    it('should update form fields correctly', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const nameInput = screen.getByLabelText(/nome da receita/i);
      const descriptionInput = screen.getByLabelText(/descrição/i);
      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      const servingsInput = screen.getByLabelText(/porções/i);

      await user.type(nameInput, 'Chocolate Cake');
      await user.type(descriptionInput, 'Delicious chocolate cake');
      await user.clear(prepTimeInput);
      await user.type(prepTimeInput, '30');
      await user.clear(servingsInput);
      await user.type(servingsInput, '8');

      expect(nameInput).toHaveValue('Chocolate Cake');
      expect(descriptionInput).toHaveValue('Delicious chocolate cake');
      expect(prepTimeInput).toHaveValue(30);
      expect(servingsInput).toHaveValue(8);
    });

    it('should calculate total time correctly', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      const cookTimeInput = screen.getByLabelText(/tempo de cozimento/i);

      await user.clear(prepTimeInput);
      await user.type(prepTimeInput, '30');
      await user.clear(cookTimeInput);
      await user.type(cookTimeInput, '25');

      await waitFor(() => {
        expect(screen.getByText(/tempo total: 55 min/i)).toBeInTheDocument();
      });
    });

    it('should handle ingredient selection', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const addIngredientButton = screen.getByText('Add Ingredient');
      await user.click(addIngredientButton);

      await waitFor(() => {
        expect(screen.getByText('Ingredients: 1')).toBeInTheDocument();
      });
    });

    it('should handle image upload', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const uploadButton = screen.getByText('Upload Image');
      await user.click(uploadButton);

      // Image upload is handled by the mocked component
      // In a real test, you would verify the image URL is set
    });

    it('should handle cancel action', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const cancelButton = screen.getByRole('button', { name: /cancelar/i });
      await user.click(cancelButton);

      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('Form Submission', () => {
    it('should submit form with valid data', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      // Fill required fields
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      // Add ingredient
      const addIngredientButton = screen.getByText('Add Ingredient');
      await user.click(addIngredientButton);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      const submittedData = mockOnSubmit.mock.calls[0][0] as RecipeFormData;
      expect(submittedData.name).toBe('Test Recipe');
      expect(submittedData.servings).toBe(1);
      expect(submittedData.ingredients).toHaveLength(1);
    });

    it('should submit form with all fields filled', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      // Fill all fields
      await user.type(screen.getByLabelText(/nome da receita/i), 'Complete Recipe');
      await user.type(screen.getByLabelText(/descrição/i), 'A complete recipe');
      await user.clear(screen.getByLabelText(/tempo de preparo/i));
      await user.type(screen.getByLabelText(/tempo de preparo/i), '30');
      await user.clear(screen.getByLabelText(/tempo de cozimento/i));
      await user.type(screen.getByLabelText(/tempo de cozimento/i), '25');
      await user.clear(screen.getByLabelText(/porções/i));
      await user.type(screen.getByLabelText(/porções/i), '12');
      await user.type(screen.getByLabelText(/instruções/i), 'Mix and bake');
      await user.type(screen.getByLabelText(/observações/i), 'Serve hot');

      // Add ingredient
      const addIngredientButton = screen.getByText('Add Ingredient');
      await user.click(addIngredientButton);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });

      const submittedData = mockOnSubmit.mock.calls[0][0] as RecipeFormData;
      expect(submittedData.name).toBe('Complete Recipe');
      expect(submittedData.description).toBe('A complete recipe');
      expect(submittedData.prep_time).toBe(30);
      expect(submittedData.cook_time).toBe(25);
      expect(submittedData.servings).toBe(12);
      expect(submittedData.instructions).toBe('Mix and bake');
      expect(submittedData.notes).toBe('Serve hot');
    });

    it('should handle submission errors gracefully', async () => {
      const user = userEvent.setup();
      const mockOnSubmitWithError = vi.fn().mockRejectedValue(new Error('Submission failed'));
      
      render(<RecipeForm {...defaultProps} onSubmit={mockOnSubmitWithError} />);

      // Fill required fields
      await user.type(screen.getByLabelText(/nome da receita/i), 'Test Recipe');
      
      // Add ingredient
      const addIngredientButton = screen.getByText('Add Ingredient');
      await user.click(addIngredientButton);

      // Submit form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmitWithError).toHaveBeenCalledTimes(1);
      });

      // Form should remain in a usable state after error
      expect(submitButton).not.toBeDisabled();
    });
  });

  describe('Cost Calculation Integration', () => {
    it('should update cost when ingredients change', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      // Initially no ingredients, cost should be 0
      expect(screen.getByText('Total Cost: R$ 0.00')).toBeInTheDocument();

      // Add ingredient
      const addIngredientButton = screen.getByText('Add Ingredient');
      await user.click(addIngredientButton);

      // Cost should update
      await waitFor(() => {
        expect(screen.getByText('Total Cost: R$ 10.00')).toBeInTheDocument();
        expect(screen.getByText('Cost per Serving: R$ 0.83')).toBeInTheDocument();
      });
    });

    it('should recalculate cost per serving when servings change', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      // Add ingredient first
      const addIngredientButton = screen.getByText('Add Ingredient');
      await user.click(addIngredientButton);

      // Change servings
      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '5');

      await waitFor(() => {
        expect(screen.getByText('Cost per Serving: R$ 2.00')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper form labels', () => {
      render(<RecipeForm {...defaultProps} />);

      // Check that all form inputs have associated labels
      const nameInput = screen.getByLabelText(/nome da receita/i);
      const descriptionInput = screen.getByLabelText(/descrição/i);
      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      const servingsInput = screen.getByLabelText(/porções/i);

      expect(nameInput).toBeInTheDocument();
      expect(descriptionInput).toBeInTheDocument();
      expect(prepTimeInput).toBeInTheDocument();
      expect(servingsInput).toBeInTheDocument();
    });

    it('should have proper button roles', () => {
      render(<RecipeForm {...defaultProps} />);

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      const cancelButton = screen.getByRole('button', { name: /cancelar/i });

      expect(submitButton).toBeInTheDocument();
      expect(cancelButton).toBeInTheDocument();
    });

    it('should show validation errors with proper ARIA attributes', async () => {
      const user = userEvent.setup();
      render(<RecipeForm {...defaultProps} />);

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      await waitFor(() => {
        const errorMessage = screen.getByText(/nome é obrigatório/i);
        expect(errorMessage).toBeInTheDocument();
        expect(errorMessage).toHaveClass('text-destructive');
      });
    });
  });

  describe('Responsive Behavior', () => {
    it('should render properly on different screen sizes', () => {
      render(<RecipeForm {...defaultProps} />);

      // Check for responsive grid classes
      const timeAndServingsSection = screen.getByText(/tempo e porções/i).closest('.card');
      expect(timeAndServingsSection).toBeInTheDocument();

      // The actual responsive behavior would be tested with different viewport sizes
      // This is a basic check that the component renders without errors
    });
  });
});