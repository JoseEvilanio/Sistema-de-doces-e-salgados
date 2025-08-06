// Component tests for RecipeFilters
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RecipeFilters } from '../RecipeFilters';
import { createMockRecipeCategory } from '@/test/utils';
import { RecipeFilters as RecipeFiltersType } from '@/types/recipe';

// Mock the hooks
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
  createMockRecipeCategory({
    id: 'cat-3',
    name: 'Pães',
    color: '#4ECDC4'
  })
];

const mockUseRecipeCategories = vi.fn();
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipeCategories: () => mockUseRecipeCategories()
}));

// Mock utility functions
vi.mock('@/utils/costUtils', () => ({
  formatCurrency: (value: number) => `R$ ${value.toFixed(2)}`
}));

describe('RecipeFilters', () => {
  const mockOnFiltersChange = vi.fn();
  const mockOnClearFilters = vi.fn();

  const defaultProps = {
    filters: {} as RecipeFiltersType,
    onFiltersChange: mockOnFiltersChange,
    onClearFilters: mockOnClearFilters
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseRecipeCategories.mockReturnValue({
      data: mockCategories
    });
  });

  describe('Rendering', () => {
    it('should render filters component with header', () => {
      render(<RecipeFilters {...defaultProps} />);

      expect(screen.getByText('Filtros')).toBeInTheDocument();
      expect(screen.getByText('Categoria')).toBeInTheDocument();
      expect(screen.getByText('Dificuldade')).toBeInTheDocument();
      expect(screen.getByText('Faixa de Custo')).toBeInTheDocument();
    });

    it('should render in compact mode', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1',
        difficulty: 'facil'
      };

      render(
        <RecipeFilters 
          {...defaultProps} 
          filters={filtersWithData}
          compact={true}
        />
      );

      expect(screen.getByText('Categoria: Bolos')).toBeInTheDocument();
      expect(screen.getByText('Dificuldade: Fácil')).toBeInTheDocument();
      expect(screen.getByText('Limpar Filtros')).toBeInTheDocument();
    });

    it('should show active filters count', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1',
        difficulty: 'facil'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      expect(screen.getByText('2')).toBeInTheDocument(); // Badge with count
    });

    it('should show clear button when filters are active', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      expect(screen.getByRole('button', { name: /limpar/i })).toBeInTheDocument();
    });

    it('should not show clear button when no filters are active', () => {
      render(<RecipeFilters {...defaultProps} />);

      expect(screen.queryByRole('button', { name: /limpar/i })).not.toBeInTheDocument();
    });
  });

  describe('Category Filter', () => {
    it('should render category options', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open category section
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      // Open select dropdown
      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);

      expect(screen.getByText('Todas as categorias')).toBeInTheDocument();
      expect(screen.getByText('Bolos')).toBeInTheDocument();
      expect(screen.getByText('Doces')).toBeInTheDocument();
      expect(screen.getByText('Pães')).toBeInTheDocument();
    });

    it('should call onFiltersChange when category is selected', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open category section
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      // Open select dropdown
      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);

      // Select a category
      const bolosOption = screen.getByText('Bolos');
      await user.click(bolosOption);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        category_id: 'cat-1'
      });
    });

    it('should show selected category', () => {
      const filtersWithCategory: RecipeFiltersType = {
        category_id: 'cat-1'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithCategory} />);

      expect(screen.getByText('Categoria: Bolos')).toBeInTheDocument();
    });

    it('should clear category when "Todas as categorias" is selected', async () => {
      const user = userEvent.setup();
      const filtersWithCategory: RecipeFiltersType = {
        category_id: 'cat-1'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithCategory} />);

      // Open category section
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      // Open select dropdown
      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);

      // Select "Todas as categorias"
      const allCategoriesOption = screen.getByText('Todas as categorias');
      await user.click(allCategoriesOption);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        category_id: undefined
      });
    });
  });

  describe('Difficulty Filter', () => {
    it('should render difficulty options', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open difficulty section
      const difficultyButton = screen.getByRole('button', { name: /dificuldade/i });
      await user.click(difficultyButton);

      // Open select dropdown
      const difficultySelect = screen.getByRole('combobox');
      await user.click(difficultySelect);

      expect(screen.getByText('Todas as dificuldades')).toBeInTheDocument();
      expect(screen.getByText('Fácil')).toBeInTheDocument();
      expect(screen.getByText('Médio')).toBeInTheDocument();
      expect(screen.getByText('Difícil')).toBeInTheDocument();
    });

    it('should call onFiltersChange when difficulty is selected', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open difficulty section
      const difficultyButton = screen.getByRole('button', { name: /dificuldade/i });
      await user.click(difficultyButton);

      // Open select dropdown
      const difficultySelect = screen.getByRole('combobox');
      await user.click(difficultySelect);

      // Select difficulty
      const facilOption = screen.getByText('Fácil');
      await user.click(facilOption);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        difficulty: 'facil'
      });
    });

    it('should show selected difficulty', () => {
      const filtersWithDifficulty: RecipeFiltersType = {
        difficulty: 'medio'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithDifficulty} />);

      expect(screen.getByText('Dificuldade: Médio')).toBeInTheDocument();
    });
  });

  describe('Cost Range Filter', () => {
    it('should render cost range inputs', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      expect(screen.getByLabelText('Mínimo')).toBeInTheDocument();
      expect(screen.getByLabelText('Máximo')).toBeInTheDocument();
    });

    it('should call onFiltersChange when min cost is entered', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      // Enter min cost
      const minCostInput = screen.getByLabelText('Mínimo');
      await user.type(minCostInput, '5.50');

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        min_cost: 5.5
      });
    });

    it('should call onFiltersChange when max cost is entered', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      // Enter max cost
      const maxCostInput = screen.getByLabelText('Máximo');
      await user.type(maxCostInput, '25.00');

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        max_cost: 25
      });
    });

    it('should show cost range in active filters', () => {
      const filtersWithCost: RecipeFiltersType = {
        min_cost: 5,
        max_cost: 15
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithCost} />);

      expect(screen.getByText('Custo: R$ 5,00 - R$ 15,00')).toBeInTheDocument();
    });

    it('should handle quick cost filter buttons', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      // Click "Até R$ 5" button
      const upTo5Button = screen.getByRole('button', { name: /até r\$ 5/i });
      await user.click(upTo5Button);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        min_cost: 0,
        max_cost: 5
      });
    });

    it('should handle R$ 5 - R$ 15 quick filter', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      // Click "R$ 5 - R$ 15" button
      const range5to15Button = screen.getByRole('button', { name: /r\$ 5 - r\$ 15/i });
      await user.click(range5to15Button);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        min_cost: 5,
        max_cost: 15
      });
    });

    it('should handle "Acima de R$ 15" quick filter', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      // Click "Acima de R$ 15" button
      const above15Button = screen.getByRole('button', { name: /acima de r\$ 15/i });
      await user.click(above15Button);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        min_cost: 15,
        max_cost: undefined
      });
    });
  });

  describe('Active Filters Management', () => {
    it('should show active filter badges', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1',
        difficulty: 'facil',
        min_cost: 5,
        max_cost: 15
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      expect(screen.getByText('Categoria: Bolos')).toBeInTheDocument();
      expect(screen.getByText('Dificuldade: Fácil')).toBeInTheDocument();
      expect(screen.getByText('Custo: R$ 5,00 - R$ 15,00')).toBeInTheDocument();
    });

    it('should remove individual filter when X is clicked', async () => {
      const user = userEvent.setup();
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1',
        difficulty: 'facil'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      // Find and click the X button for category filter
      const categoryBadge = screen.getByText('Categoria: Bolos').closest('.gap-1');
      const removeButton = categoryBadge?.querySelector('button');
      expect(removeButton).toBeInTheDocument();

      await user.click(removeButton!);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        difficulty: 'facil'
      });
    });

    it('should remove cost filters when cost badge X is clicked', async () => {
      const user = userEvent.setup();
      const filtersWithData: RecipeFiltersType = {
        min_cost: 5,
        max_cost: 15
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      // Find and click the X button for cost filter
      const costBadge = screen.getByText('Custo: R$ 5,00 - R$ 15,00').closest('.gap-1');
      const removeButton = costBadge?.querySelector('button');
      expect(removeButton).toBeInTheDocument();

      await user.click(removeButton!);

      expect(mockOnFiltersChange).toHaveBeenCalledWith({});
    });

    it('should call onClearFilters when clear button is clicked', async () => {
      const user = userEvent.setup();
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      const clearButton = screen.getByRole('button', { name: /limpar/i });
      await user.click(clearButton);

      expect(mockOnClearFilters).toHaveBeenCalledTimes(1);
    });
  });

  describe('Collapsible Sections', () => {
    it('should expand section when clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Category section should be collapsed initially
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

      // Click to expand
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      // Should now show the select
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('should collapse section when clicked again', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      
      // Expand
      await user.click(categoryButton);
      expect(screen.getByRole('combobox')).toBeInTheDocument();

      // Collapse
      await user.click(categoryButton);
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });

    it('should open sections by default when filters are active', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      // Category section should be open because category filter is active
      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });
  });

  describe('Compact Mode', () => {
    it('should render only active filter badges in compact mode', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1',
        difficulty: 'facil'
      };

      render(
        <RecipeFilters 
          {...defaultProps} 
          filters={filtersWithData}
          compact={true}
        />
      );

      expect(screen.getByText('Categoria: Bolos')).toBeInTheDocument();
      expect(screen.getByText('Dificuldade: Fácil')).toBeInTheDocument();
      expect(screen.queryByText('Filtros')).not.toBeInTheDocument();
    });

    it('should show clear filters button in compact mode', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1'
      };

      render(
        <RecipeFilters 
          {...defaultProps} 
          filters={filtersWithData}
          compact={true}
        />
      );

      expect(screen.getByText('Limpar Filtros')).toBeInTheDocument();
    });

    it('should not render anything in compact mode when no filters', () => {
      const { container } = render(
        <RecipeFilters 
          {...defaultProps} 
          compact={true}
        />
      );

      expect(container.firstChild?.childNodes).toHaveLength(0);
    });
  });

  describe('Accessibility', () => {
    it('should have proper labels for form inputs', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      expect(screen.getByLabelText('Mínimo')).toBeInTheDocument();
      expect(screen.getByLabelText('Máximo')).toBeInTheDocument();
    });

    it('should have proper button roles', () => {
      const filtersWithData: RecipeFiltersType = {
        category_id: 'cat-1'
      };

      render(<RecipeFilters {...defaultProps} filters={filtersWithData} />);

      expect(screen.getByRole('button', { name: /categoria/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /dificuldade/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /faixa de custo/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /limpar/i })).toBeInTheDocument();
    });

    it('should be keyboard navigable', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Tab through collapsible buttons
      await user.tab();
      expect(screen.getByRole('button', { name: /categoria/i })).toHaveFocus();

      await user.tab();
      expect(screen.getByRole('button', { name: /dificuldade/i })).toHaveFocus();

      await user.tab();
      expect(screen.getByRole('button', { name: /faixa de custo/i })).toHaveFocus();
    });
  });

  describe('Custom Props', () => {
    it('should apply custom className', () => {
      render(<RecipeFilters {...defaultProps} className="custom-class" />);

      const card = screen.getByText('Filtros').closest('.card');
      expect(card).toHaveClass('custom-class');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty categories list', () => {
      mockUseRecipeCategories.mockReturnValue({
        data: []
      });

      render(<RecipeFilters {...defaultProps} />);

      // Should still render the component without crashing
      expect(screen.getByText('Filtros')).toBeInTheDocument();
    });

    it('should handle invalid filter values', () => {
      const invalidFilters: RecipeFiltersType = {
        category_id: 'non-existent-category',
        difficulty: 'invalid' as any,
        min_cost: -5,
        max_cost: NaN
      };

      render(<RecipeFilters {...defaultProps} filters={invalidFilters} />);

      // Should render without crashing
      expect(screen.getByText('Filtros')).toBeInTheDocument();
    });

    it('should handle cost inputs with invalid values', async () => {
      const user = userEvent.setup();
      render(<RecipeFilters {...defaultProps} />);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      // Enter invalid cost
      const minCostInput = screen.getByLabelText('Mínimo');
      await user.type(minCostInput, 'invalid');

      // Should handle gracefully (NaN becomes undefined)
      expect(mockOnFiltersChange).toHaveBeenCalledWith({
        min_cost: undefined
      });
    });
  });
});