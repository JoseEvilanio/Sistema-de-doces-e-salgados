// Component tests for RecipeCard
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RecipeCard } from '../RecipeCard';
import { createMockRecipe, createMockRecipeCategory } from '@/test/utils';

// Mock React Router
const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

// Mock Sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('RecipeCard', () => {
  const mockOnEdit = vi.fn();
  const mockOnDelete = vi.fn();
  const mockOnDuplicate = vi.fn();

  const defaultProps = {
    onEdit: mockOnEdit,
    onDelete: mockOnDelete,
    onDuplicate: mockOnDuplicate,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render recipe card with basic information', () => {
      const recipe = createMockRecipe({
        name: 'Chocolate Cake',
        description: 'Delicious chocolate cake',
        servings: 8,
        total_cost: 25.50,
        prep_time: 30,
        cook_time: 45,
        difficulty: 'medio',
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('Chocolate Cake')).toBeInTheDocument();
      expect(screen.getByText('Delicious chocolate cake')).toBeInTheDocument();
      expect(screen.getByText('8 porções')).toBeInTheDocument();
      expect(screen.getByText('R$ 25,50')).toBeInTheDocument();
      expect(screen.getByText('75 min')).toBeInTheDocument();
    });

    it('should render recipe card with category', () => {
      const category = createMockRecipeCategory({
        name: 'Bolos',
        color: '#8B4513',
      });

      const recipe = createMockRecipe({
        name: 'Chocolate Cake',
        category,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('Bolos')).toBeInTheDocument();
      
      // Check if category badge has the correct color
      const categoryBadge = screen.getByText('Bolos');
      expect(categoryBadge).toHaveStyle({ backgroundColor: '#8B4513' });
    });

    it('should render recipe card with image', () => {
      const recipe = createMockRecipe({
        name: 'Chocolate Cake',
        image_url: 'https://example.com/cake.jpg',
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const image = screen.getByAltText('Chocolate Cake');
      expect(image).toBeInTheDocument();
      expect(image).toHaveAttribute('src', 'https://example.com/cake.jpg');
    });

    it('should render recipe card without image', () => {
      const recipe = createMockRecipe({
        name: 'Chocolate Cake',
        image_url: undefined,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      // Should show placeholder or default styling
      expect(screen.queryByAltText('Chocolate Cake')).not.toBeInTheDocument();
    });

    it('should render difficulty badge', () => {
      const recipe = createMockRecipe({
        difficulty: 'facil',
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('Fácil')).toBeInTheDocument();
    });

    it('should handle missing optional fields gracefully', () => {
      const recipe = createMockRecipe({
        name: 'Simple Recipe',
        description: undefined,
        prep_time: undefined,
        cook_time: undefined,
        difficulty: undefined,
        category: undefined,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('Simple Recipe')).toBeInTheDocument();
      // Should not crash when optional fields are missing
    });
  });

  describe('Interactions', () => {
    it('should navigate to recipe details when card is clicked', async () => {
      const user = userEvent.setup();
      const recipe = createMockRecipe({
        id: 'recipe-123',
        name: 'Chocolate Cake',
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const card = screen.getByText('Chocolate Cake').closest('.card');
      expect(card).toBeInTheDocument();

      await user.click(card!);

      expect(mockNavigate).toHaveBeenCalledWith('/receitas/recipe-123');
    });

    it('should call onEdit when edit button is clicked', async () => {
      const user = userEvent.setup();
      const recipe = createMockRecipe();

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const editButton = screen.getByLabelText(/editar/i);
      await user.click(editButton);

      expect(mockOnEdit).toHaveBeenCalledWith(recipe);
    });

    it('should call onDuplicate when duplicate button is clicked', async () => {
      const user = userEvent.setup();
      const recipe = createMockRecipe();

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const duplicateButton = screen.getByLabelText(/duplicar/i);
      await user.click(duplicateButton);

      expect(mockOnDuplicate).toHaveBeenCalledWith(recipe);
    });

    it('should call onDelete when delete button is clicked', async () => {
      const user = userEvent.setup();
      const recipe = createMockRecipe();

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const deleteButton = screen.getByLabelText(/excluir/i);
      await user.click(deleteButton);

      expect(mockOnDelete).toHaveBeenCalledWith(recipe);
    });

    it('should prevent card click when action buttons are clicked', async () => {
      const user = userEvent.setup();
      const recipe = createMockRecipe();

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const editButton = screen.getByLabelText(/editar/i);
      await user.click(editButton);

      // Navigation should not be called when clicking action buttons
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(mockOnEdit).toHaveBeenCalledWith(recipe);
    });
  });

  describe('Action Buttons', () => {
    it('should render all action buttons by default', () => {
      const recipe = createMockRecipe();

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByLabelText(/editar/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/duplicar/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/excluir/i)).toBeInTheDocument();
    });

    it('should not render edit button when onEdit is not provided', () => {
      const recipe = createMockRecipe();

      render(
        <RecipeCard 
          recipe={recipe} 
          onDelete={mockOnDelete}
          onDuplicate={mockOnDuplicate}
        />
      );

      expect(screen.queryByLabelText(/editar/i)).not.toBeInTheDocument();
      expect(screen.getByLabelText(/duplicar/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/excluir/i)).toBeInTheDocument();
    });

    it('should not render duplicate button when onDuplicate is not provided', () => {
      const recipe = createMockRecipe();

      render(
        <RecipeCard 
          recipe={recipe} 
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
        />
      );

      expect(screen.getByLabelText(/editar/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/duplicar/i)).not.toBeInTheDocument();
      expect(screen.getByLabelText(/excluir/i)).toBeInTheDocument();
    });

    it('should not render delete button when onDelete is not provided', () => {
      const recipe = createMockRecipe();

      render(
        <RecipeCard 
          recipe={recipe} 
          onEdit={mockOnEdit}
          onDuplicate={mockOnDuplicate}
        />
      );

      expect(screen.getByLabelText(/editar/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/duplicar/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/excluir/i)).not.toBeInTheDocument();
    });
  });

  describe('Cost Display', () => {
    it('should display total cost correctly', () => {
      const recipe = createMockRecipe({
        total_cost: 15.75,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('R$ 15,75')).toBeInTheDocument();
    });

    it('should display cost per serving when showCostPerServing is true', () => {
      const recipe = createMockRecipe({
        total_cost: 24.00,
        cost_per_serving: 2.00,
        servings: 12,
      });

      render(
        <RecipeCard 
          recipe={recipe} 
          {...defaultProps} 
          showCostPerServing={true}
        />
      );

      expect(screen.getByText('R$ 2,00/porção')).toBeInTheDocument();
    });

    it('should handle zero cost', () => {
      const recipe = createMockRecipe({
        total_cost: 0,
        cost_per_serving: 0,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('R$ 0,00')).toBeInTheDocument();
    });
  });

  describe('Time Display', () => {
    it('should display total time when both prep and cook times are available', () => {
      const recipe = createMockRecipe({
        prep_time: 30,
        cook_time: 45,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('75 min')).toBeInTheDocument();
    });

    it('should display only prep time when cook time is not available', () => {
      const recipe = createMockRecipe({
        prep_time: 30,
        cook_time: undefined,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('30 min')).toBeInTheDocument();
    });

    it('should display only cook time when prep time is not available', () => {
      const recipe = createMockRecipe({
        prep_time: undefined,
        cook_time: 45,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByText('45 min')).toBeInTheDocument();
    });

    it('should not display time when neither prep nor cook time is available', () => {
      const recipe = createMockRecipe({
        prep_time: undefined,
        cook_time: undefined,
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      // Should not show any time information
      expect(screen.queryByText(/min/)).not.toBeInTheDocument();
    });
  });

  describe('Compact Mode', () => {
    it('should render in compact mode', () => {
      const recipe = createMockRecipe({
        name: 'Compact Recipe',
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} compact={true} />);

      expect(screen.getByText('Compact Recipe')).toBeInTheDocument();
      
      // In compact mode, some elements might be hidden or styled differently
      // This would depend on the actual implementation
    });
  });

  describe('Loading State', () => {
    it('should show loading state when isLoading is true', () => {
      const recipe = createMockRecipe();

      render(<RecipeCard recipe={recipe} {...defaultProps} isLoading={true} />);

      // Action buttons should be disabled during loading
      const editButton = screen.getByLabelText(/editar/i);
      const duplicateButton = screen.getByLabelText(/duplicar/i);
      const deleteButton = screen.getByLabelText(/excluir/i);

      expect(editButton).toBeDisabled();
      expect(duplicateButton).toBeDisabled();
      expect(deleteButton).toBeDisabled();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for action buttons', () => {
      const recipe = createMockRecipe({
        name: 'Test Recipe',
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      expect(screen.getByLabelText('Editar Test Recipe')).toBeInTheDocument();
      expect(screen.getByLabelText('Duplicar Test Recipe')).toBeInTheDocument();
      expect(screen.getByLabelText('Excluir Test Recipe')).toBeInTheDocument();
    });

    it('should have proper alt text for recipe image', () => {
      const recipe = createMockRecipe({
        name: 'Chocolate Cake',
        image_url: 'https://example.com/cake.jpg',
      });

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const image = screen.getByAltText('Chocolate Cake');
      expect(image).toBeInTheDocument();
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      const recipe = createMockRecipe();

      render(<RecipeCard recipe={recipe} {...defaultProps} />);

      const editButton = screen.getByLabelText(/editar/i);
      
      // Tab to the edit button
      await user.tab();
      expect(editButton).toHaveFocus();

      // Press Enter to activate
      await user.keyboard('{Enter}');
      expect(mockOnEdit).toHaveBeenCalledWith(recipe);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing recipe data gracefully', () => {
      const incompleteRecipe = {
        id: 'test-id',
        name: 'Test Recipe',
        // Missing other required fields
      } as any;

      expect(() => {
        render(<RecipeCard recipe={incompleteRecipe} {...defaultProps} />);
      }).not.toThrow();

      expect(screen.getByText('Test Recipe')).toBeInTheDocument();
    });

    it('should handle action callback errors gracefully', async () => {
      const user = userEvent.setup();
      const recipe = createMockRecipe();
      const mockOnEditWithError = vi.fn().mockImplementation(() => {
        throw new Error('Edit failed');
      });

      render(
        <RecipeCard 
          recipe={recipe} 
          {...defaultProps} 
          onEdit={mockOnEditWithError}
        />
      );

      const editButton = screen.getByLabelText(/editar/i);
      
      // Should not crash when callback throws error
      expect(async () => {
        await user.click(editButton);
      }).not.toThrow();
    });
  });
});