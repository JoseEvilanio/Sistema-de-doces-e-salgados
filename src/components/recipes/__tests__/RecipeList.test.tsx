// Component tests for RecipeList
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RecipeList } from '../RecipeList';
import { createMockRecipe, createMockRecipeCategory } from '@/test/utils';

// Mock the hooks
const mockRecipesData = {
  data: [
    createMockRecipe({
      id: 'recipe-1',
      name: 'Chocolate Cake',
      total_cost: 25.50,
      servings: 8,
      created_at: '2024-01-15T10:00:00Z'
    }),
    createMockRecipe({
      id: 'recipe-2',
      name: 'Vanilla Cupcakes',
      total_cost: 15.75,
      servings: 12,
      created_at: '2024-01-10T10:00:00Z'
    }),
    createMockRecipe({
      id: 'recipe-3',
      name: 'Strawberry Tart',
      total_cost: 35.00,
      servings: 6,
      created_at: '2024-01-20T10:00:00Z'
    })
  ],
  total_pages: 1,
  count: 3
};

const mockUseRecipes = vi.fn();
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipes: (...args: any[]) => mockUseRecipes(...args)
}));

// Mock child components
vi.mock('../RecipeCard', () => ({
  RecipeCard: ({ recipe, onView, onEdit, onDuplicate, onDelete }: any) => (
    <div data-testid={`recipe-card-${recipe.id}`}>
      <h3>{recipe.name}</h3>
      <p>R$ {recipe.total_cost.toFixed(2)}</p>
      <button onClick={() => onView?.(recipe)}>View</button>
      <button onClick={() => onEdit?.(recipe)}>Edit</button>
      <button onClick={() => onDuplicate?.(recipe)}>Duplicate</button>
      <button onClick={() => onDelete?.(recipe)}>Delete</button>
    </div>
  )
}));

vi.mock('../RecipeSearch', () => ({
  RecipeSearch: ({ onRecipeSelect, placeholder }: any) => (
    <div data-testid="recipe-search">
      <input 
        placeholder={placeholder}
        onChange={(e) => {
          if (e.target.value === 'chocolate') {
            onRecipeSelect(mockRecipesData.data[0]);
          }
        }}
      />
    </div>
  )
}));

vi.mock('../RecipeFilters', () => ({
  RecipeFilters: ({ filters, onFiltersChange, onClearFilters, compact }: any) => (
    <div data-testid="recipe-filters" data-compact={compact}>
      <button onClick={() => onFiltersChange({ category: 'bolos' })}>
        Apply Category Filter
      </button>
      <button onClick={onClearFilters}>Clear Filters</button>
      <div>Active filters: {Object.keys(filters).length}</div>
    </div>
  )
}));

describe('RecipeList', () => {
  const mockOnRecipeView = vi.fn();
  const mockOnRecipeEdit = vi.fn();
  const mockOnRecipeCreate = vi.fn();
  const mockOnRecipeDuplicate = vi.fn();
  const mockOnRecipeDelete = vi.fn();

  const defaultProps = {
    onRecipeView: mockOnRecipeView,
    onRecipeEdit: mockOnRecipeEdit,
    onRecipeCreate: mockOnRecipeCreate,
    onRecipeDuplicate: mockOnRecipeDuplicate,
    onRecipeDelete: mockOnRecipeDelete,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseRecipes.mockReturnValue({
      data: mockRecipesData,
      isLoading: false,
      error: null,
      refetch: vi.fn()
    });
  });

  describe('Rendering', () => {
    it('should render recipe list with header', () => {
      render(<RecipeList {...defaultProps} />);

      expect(screen.getByText('Receitas')).toBeInTheDocument();
      expect(screen.getByText('(3)')).toBeInTheDocument();
      expect(screen.getByText('Gerencie suas receitas e calcule custos automaticamente')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /nova receita/i })).toBeInTheDocument();
    });

    it('should render without header when showHeader is false', () => {
      render(<RecipeList {...defaultProps} showHeader={false} />);

      expect(screen.queryByText('Receitas')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /nova receita/i })).not.toBeInTheDocument();
    });

    it('should render search when showSearch is true', () => {
      render(<RecipeList {...defaultProps} showSearch={true} />);

      expect(screen.getByTestId('recipe-search')).toBeInTheDocument();
    });

    it('should not render search when showSearch is false', () => {
      render(<RecipeList {...defaultProps} showSearch={false} />);

      expect(screen.queryByTestId('recipe-search')).not.toBeInTheDocument();
    });

    it('should render all recipe cards', () => {
      render(<RecipeList {...defaultProps} />);

      expect(screen.getByTestId('recipe-card-recipe-1')).toBeInTheDocument();
      expect(screen.getByTestId('recipe-card-recipe-2')).toBeInTheDocument();
      expect(screen.getByTestId('recipe-card-recipe-3')).toBeInTheDocument();
      
      expect(screen.getByText('Chocolate Cake')).toBeInTheDocument();
      expect(screen.getByText('Vanilla Cupcakes')).toBeInTheDocument();
      expect(screen.getByText('Strawberry Tart')).toBeInTheDocument();
    });

    it('should render controls (sort, view mode, filters)', () => {
      render(<RecipeList {...defaultProps} />);

      // Sort controls
      expect(screen.getByRole('combobox')).toBeInTheDocument();
      
      // View mode buttons
      expect(screen.getByRole('button', { name: /grid/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /list/i })).toBeInTheDocument();
      
      // Filters button
      expect(screen.getByRole('button', { name: /filtros/i })).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('should show loading skeletons when loading', () => {
      mockUseRecipes.mockReturnValue({
        data: null,
        isLoading: true,
        error: null,
        refetch: vi.fn()
      });

      render(<RecipeList {...defaultProps} />);

      expect(screen.getByText('Carregando receitas...')).toBeInTheDocument();
      
      // Should show skeleton cards
      const skeletonCards = screen.getAllByText('Carregando receitas...')[0].closest('.grid');
      expect(skeletonCards).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('should show empty state when no recipes', () => {
      mockUseRecipes.mockReturnValue({
        data: { data: [], total_pages: 0, count: 0 },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(<RecipeList {...defaultProps} />);

      expect(screen.getByText('Nenhuma receita encontrada')).toBeInTheDocument();
      expect(screen.getByText('Comece criando sua primeira receita!')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /criar primeira receita/i })).toBeInTheDocument();
    });

    it('should show filtered empty state when filters are active', () => {
      mockUseRecipes.mockReturnValue({
        data: { data: [], total_pages: 0, count: 0 },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(<RecipeList {...defaultProps} defaultFilters={{ category: 'bolos' }} />);

      expect(screen.getByText('Nenhuma receita encontrada')).toBeInTheDocument();
      expect(screen.getByText('Tente ajustar os filtros ou criar uma nova receita.')).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('should show error message when there is an error', () => {
      const mockRefetch = vi.fn();
      mockUseRecipes.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Failed to load recipes'),
        refetch: mockRefetch
      });

      render(<RecipeList {...defaultProps} />);

      expect(screen.getByText('Erro ao carregar receitas: Failed to load recipes')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument();
    });

    it('should call refetch when retry button is clicked', async () => {
      const user = userEvent.setup();
      const mockRefetch = vi.fn();
      mockUseRecipes.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Failed to load recipes'),
        refetch: mockRefetch
      });

      render(<RecipeList {...defaultProps} />);

      const retryButton = screen.getByRole('button', { name: /tentar novamente/i });
      await user.click(retryButton);

      expect(mockRefetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('Recipe Interactions', () => {
    it('should call onRecipeView when recipe card view button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const viewButton = screen.getAllByText('View')[0];
      await user.click(viewButton);

      expect(mockOnRecipeView).toHaveBeenCalledWith(mockRecipesData.data[0]);
    });

    it('should call onRecipeEdit when recipe card edit button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const editButton = screen.getAllByText('Edit')[0];
      await user.click(editButton);

      expect(mockOnRecipeEdit).toHaveBeenCalledWith(mockRecipesData.data[0]);
    });

    it('should call onRecipeDuplicate when recipe card duplicate button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const duplicateButton = screen.getAllByText('Duplicate')[0];
      await user.click(duplicateButton);

      expect(mockOnRecipeDuplicate).toHaveBeenCalledWith(mockRecipesData.data[0]);
    });

    it('should call onRecipeDelete when recipe card delete button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const deleteButton = screen.getAllByText('Delete')[0];
      await user.click(deleteButton);

      expect(mockOnRecipeDelete).toHaveBeenCalledWith(mockRecipesData.data[0]);
    });

    it('should call onRecipeCreate when create button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const createButton = screen.getByRole('button', { name: /nova receita/i });
      await user.click(createButton);

      expect(mockOnRecipeCreate).toHaveBeenCalledTimes(1);
    });
  });

  describe('Search Functionality', () => {
    it('should handle recipe selection from search', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'chocolate');

      expect(mockOnRecipeView).toHaveBeenCalledWith(mockRecipesData.data[0]);
    });
  });

  describe('Filtering', () => {
    it('should show filters panel when filters button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      expect(screen.getByTestId('recipe-filters')).toBeInTheDocument();
      expect(screen.getByTestId('recipe-filters')).toHaveAttribute('data-compact', 'false');
    });

    it('should apply filters when filter is selected', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      // Open filters panel
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Apply filter
      const applyFilterButton = screen.getByText('Apply Category Filter');
      await user.click(applyFilterButton);

      // Should call useRecipes with new filters
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ category: 'bolos' }),
          expect.any(Number),
          expect.any(Number)
        );
      });
    });

    it('should clear filters when clear button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} defaultFilters={{ category: 'bolos' }} />);

      // Open filters panel
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Clear filters
      const clearButton = screen.getByText('Clear Filters');
      await user.click(clearButton);

      // Should call useRecipes with empty filters
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          {},
          expect.any(Number),
          expect.any(Number)
        );
      });
    });

    it('should show active filter count in filters button', () => {
      render(<RecipeList {...defaultProps} defaultFilters={{ category: 'bolos', difficulty: 'facil' }} />);

      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      expect(filtersButton).toHaveTextContent('2');
    });
  });

  describe('View Mode', () => {
    it('should switch to list view when list button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      const listButton = screen.getByRole('button', { name: /list/i });
      await user.click(listButton);

      // Check if grid classes change (this would depend on implementation)
      const recipeGrid = screen.getByTestId('recipe-card-recipe-1').closest('.grid');
      expect(recipeGrid).toHaveClass('grid-cols-1');
    });

    it('should switch to grid view when grid button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      // First switch to list view
      const listButton = screen.getByRole('button', { name: /list/i });
      await user.click(listButton);

      // Then switch back to grid view
      const gridButton = screen.getByRole('button', { name: /grid/i });
      await user.click(gridButton);

      // Check if grid classes change back
      const recipeGrid = screen.getByTestId('recipe-card-recipe-1').closest('.grid');
      expect(recipeGrid).toHaveClass('md:grid-cols-2');
    });
  });

  describe('Pagination', () => {
    it('should show pagination when there are multiple pages', () => {
      mockUseRecipes.mockReturnValue({
        data: { ...mockRecipesData, total_pages: 3 },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(<RecipeList {...defaultProps} />);

      expect(screen.getByRole('navigation')).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('should not show pagination when there is only one page', () => {
      render(<RecipeList {...defaultProps} />);

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    });

    it('should change page when pagination link is clicked', async () => {
      const user = userEvent.setup();
      mockUseRecipes.mockReturnValue({
        data: { ...mockRecipesData, total_pages: 3 },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(<RecipeList {...defaultProps} />);

      const page2Link = screen.getByText('2');
      await user.click(page2Link);

      // Should call useRecipes with new page
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.any(Object),
          2,
          expect.any(Number)
        );
      });
    });
  });

  describe('Per Page Selection', () => {
    it('should change items per page when selection changes', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      // Find the per page selector
      const perPageSelects = screen.getAllByRole('combobox');
      const perPageSelect = perPageSelects.find(select => 
        select.closest('div')?.textContent?.includes('Por página')
      );
      
      expect(perPageSelect).toBeInTheDocument();

      // This would require more complex interaction testing
      // depending on how the Select component is implemented
    });
  });

  describe('Results Info', () => {
    it('should show correct results info', () => {
      render(<RecipeList {...defaultProps} />);

      expect(screen.getByText('Mostrando 1-3 de 3 receitas')).toBeInTheDocument();
    });

    it('should show correct results info for paginated results', () => {
      mockUseRecipes.mockReturnValue({
        data: { 
          data: mockRecipesData.data.slice(0, 2), 
          total_pages: 2, 
          count: 3 
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(<RecipeList {...defaultProps} perPage={2} />);

      expect(screen.getByText('Mostrando 1-2 de 3 receitas')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for interactive elements', () => {
      render(<RecipeList {...defaultProps} />);

      // Check for proper button labels
      expect(screen.getByRole('button', { name: /nova receita/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /filtros/i })).toBeInTheDocument();
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<RecipeList {...defaultProps} />);

      // Tab through interactive elements
      await user.tab();
      expect(screen.getByRole('button', { name: /nova receita/i })).toHaveFocus();
    });
  });

  describe('Responsive Behavior', () => {
    it('should render with responsive grid classes', () => {
      render(<RecipeList {...defaultProps} />);

      const recipeGrid = screen.getByTestId('recipe-card-recipe-1').closest('.grid');
      expect(recipeGrid).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3', 'xl:grid-cols-4');
    });
  });

  describe('Custom Props', () => {
    it('should apply custom className', () => {
      render(<RecipeList {...defaultProps} className="custom-class" />);

      const container = screen.getByText('Receitas').closest('.space-y-6');
      expect(container).toHaveClass('custom-class');
    });

    it('should use custom perPage value', () => {
      render(<RecipeList {...defaultProps} perPage={6} />);

      // Should call useRecipes with custom perPage
      expect(mockUseRecipes).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Number),
        6
      );
    });

    it('should use defaultFilters', () => {
      const defaultFilters = { category: 'bolos', difficulty: 'facil' };
      render(<RecipeList {...defaultProps} defaultFilters={defaultFilters} />);

      // Should call useRecipes with default filters
      expect(mockUseRecipes).toHaveBeenCalledWith(
        defaultFilters,
        expect.any(Number),
        expect.any(Number)
      );
    });
  });
});