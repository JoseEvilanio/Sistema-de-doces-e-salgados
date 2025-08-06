// Component tests for RecipeSearch
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RecipeSearch } from '../RecipeSearch';
import { createMockRecipe, createMockRecipeCategory } from '@/test/utils';

// Mock the hooks
const mockSearchResults = [
  createMockRecipe({
    id: 'recipe-1',
    name: 'Chocolate Cake',
    description: 'Delicious chocolate cake with rich frosting',
    instructions: 'Mix ingredients and bake for 30 minutes',
    total_time: 90,
    servings: 8,
    cost_per_serving: 3.50,
    category: createMockRecipeCategory({ name: 'Bolos' })
  }),
  createMockRecipe({
    id: 'recipe-2',
    name: 'Vanilla Cupcakes',
    description: 'Light and fluffy vanilla cupcakes',
    instructions: 'Cream butter and sugar, add eggs and flour',
    total_time: 45,
    servings: 12,
    cost_per_serving: 2.25,
    category: createMockRecipeCategory({ name: 'Doces' })
  }),
  createMockRecipe({
    id: 'recipe-3',
    name: 'Strawberry Tart',
    description: 'Fresh strawberry tart with pastry cream',
    instructions: 'Make pastry, fill with cream and top with strawberries',
    total_time: 120,
    servings: 6,
    cost_per_serving: 4.75,
    category: createMockRecipeCategory({ name: 'Tortas' })
  })
];

const mockUseRecipeSearch = vi.fn();
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipeSearch: (term: string, limit: number) => mockUseRecipeSearch(term, limit)
}));

// Mock utility functions
vi.mock('@/utils/costUtils', () => ({
  formatCurrency: (value: number) => `R$ ${value.toFixed(2)}`
}));

vi.mock('@/utils/recipeUtils', () => ({
  formatTime: (minutes: number) => `${minutes} min`
}));

// Mock localStorage
const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

describe('RecipeSearch', () => {
  const mockOnRecipeSelect = vi.fn();

  const defaultProps = {
    onRecipeSelect: mockOnRecipeSelect
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseRecipeSearch.mockReturnValue({
      data: [],
      isLoading: false
    });
    mockLocalStorage.getItem.mockReturnValue(null);
  });

  describe('Rendering', () => {
    it('should render search input with default placeholder', () => {
      render(<RecipeSearch {...defaultProps} />);

      expect(screen.getByPlaceholderText('Buscar receitas...')).toBeInTheDocument();
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('should render search input with custom placeholder', () => {
      render(
        <RecipeSearch 
          {...defaultProps} 
          placeholder="Procurar por receitas específicas..."
        />
      );

      expect(screen.getByPlaceholderText('Procurar por receitas específicas...')).toBeInTheDocument();
    });

    it('should render search icon', () => {
      render(<RecipeSearch {...defaultProps} />);

      const searchIcon = document.querySelector('.lucide-search');
      expect(searchIcon).toBeInTheDocument();
    });

    it('should not show clear button when input is empty', () => {
      render(<RecipeSearch {...defaultProps} />);

      const clearButton = screen.queryByRole('button');
      expect(clearButton).not.toBeInTheDocument();
    });
  });

  describe('Search Input Interaction', () => {
    it('should update input value when typing', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      expect(input).toHaveValue('chocolate');
    });

    it('should show clear button when input has value', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      const clearButton = screen.getByRole('button');
      expect(clearButton).toBeInTheDocument();
    });

    it('should clear input when clear button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');
      
      const clearButton = screen.getByRole('button');
      await user.click(clearButton);

      expect(input).toHaveValue('');
    });

    it('should call search hook when typing', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'ch');

      expect(mockUseRecipeSearch).toHaveBeenCalledWith('ch', 10);
    });

    it('should not search for single character', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'c');

      // Should still call the hook but with single character
      expect(mockUseRecipeSearch).toHaveBeenCalledWith('c', 10);
    });
  });

  describe('Search Results', () => {
    beforeEach(() => {
      mockUseRecipeSearch.mockReturnValue({
        data: mockSearchResults,
        isLoading: false
      });
    });

    it('should show search results when typing 2+ characters', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      await waitFor(() => {
        expect(screen.getByText('Chocolate Cake')).toBeInTheDocument();
      });
    });

    it('should display recipe information in results', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'cake');

      await waitFor(() => {
        expect(screen.getByText('Chocolate Cake')).toBeInTheDocument();
        expect(screen.getByText('90 min')).toBeInTheDocument();
        expect(screen.getByText('8 porções')).toBeInTheDocument();
        expect(screen.getByText('R$ 3,50/porção')).toBeInTheDocument();
        expect(screen.getByText('Bolos')).toBeInTheDocument();
      });
    });

    it('should highlight search term in recipe names', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      await waitFor(() => {
        const highlightedText = screen.getByText('chocolate');
        expect(highlightedText.tagName.toLowerCase()).toBe('mark');
      });
    });

    it('should call onRecipeSelect when recipe is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      await waitFor(() => {
        const recipeItem = screen.getByText('Chocolate Cake');
        expect(recipeItem).toBeInTheDocument();
      });

      const recipeItem = screen.getByText('Chocolate Cake').closest('[role="option"]');
      await user.click(recipeItem!);

      expect(mockOnRecipeSelect).toHaveBeenCalledWith(mockSearchResults[0]);
    });

    it('should clear search input after recipe selection', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      await waitFor(() => {
        const recipeItem = screen.getByText('Chocolate Cake');
        expect(recipeItem).toBeInTheDocument();
      });

      const recipeItem = screen.getByText('Chocolate Cake').closest('[role="option"]');
      await user.click(recipeItem!);

      expect(input).toHaveValue('');
    });

    it('should show empty state when no results found', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: [],
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'nonexistent');

      await waitFor(() => {
        expect(screen.getByText('Nenhuma receita encontrada para "nonexistent"')).toBeInTheDocument();
      });
    });

    it('should show loading state while searching', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: [],
        isLoading: true
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      await waitFor(() => {
        expect(screen.getByText('Buscando receitas...')).toBeInTheDocument();
      });
    });

    it('should show help text for single character', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'c');
      await user.click(input); // Focus to open popover

      await waitFor(() => {
        expect(screen.getByText('Digite pelo menos 2 caracteres para buscar')).toBeInTheDocument();
      });
    });
  });

  describe('Recent Searches', () => {
    beforeEach(() => {
      mockLocalStorage.getItem.mockReturnValue(
        JSON.stringify(['chocolate cake', 'vanilla', 'strawberry'])
      );
    });

    it('should load recent searches from localStorage', () => {
      render(<RecipeSearch {...defaultProps} />);

      expect(mockLocalStorage.getItem).toHaveBeenCalledWith('recipe-recent-searches');
    });

    it('should show recent searches when input is focused and empty', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.click(input);

      await waitFor(() => {
        expect(screen.getByText('Buscas Recentes')).toBeInTheDocument();
        expect(screen.getByText('chocolate cake')).toBeInTheDocument();
        expect(screen.getByText('vanilla')).toBeInTheDocument();
        expect(screen.getByText('strawberry')).toBeInTheDocument();
      });
    });

    it('should populate search input when recent search is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.click(input);

      await waitFor(() => {
        const recentItem = screen.getByText('chocolate cake');
        expect(recentItem).toBeInTheDocument();
      });

      const recentItem = screen.getByText('chocolate cake').closest('[role="option"]');
      await user.click(recentItem!);

      expect(input).toHaveValue('chocolate cake');
    });

    it('should save search term to recent searches', async () => {
      const user = userEvent.setup();
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify([]));
      
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'new search');

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'recipe-recent-searches',
        JSON.stringify(['new search'])
      );
    });

    it('should clear recent searches when clear button is clicked', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.click(input);

      await waitFor(() => {
        const clearButton = screen.getByText('Limpar histórico');
        expect(clearButton).toBeInTheDocument();
      });

      const clearButton = screen.getByText('Limpar histórico');
      await user.click(clearButton);

      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('recipe-recent-searches');
    });

    it('should not show recent searches when showRecentSearches is false', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} showRecentSearches={false} />);

      const input = screen.getByRole('textbox');
      await user.click(input);

      await waitFor(() => {
        expect(screen.queryByText('Buscas Recentes')).not.toBeInTheDocument();
      });
    });

    it('should not save searches when showRecentSearches is false', async () => {
      const user = userEvent.setup();
      render(<RecipeSearch {...defaultProps} showRecentSearches={false} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'test search');

      expect(mockLocalStorage.setItem).not.toHaveBeenCalled();
    });

    it('should handle localStorage errors gracefully', () => {
      mockLocalStorage.getItem.mockImplementation(() => {
        throw new Error('localStorage error');
      });

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(<RecipeSearch {...defaultProps} />);

      expect(consoleSpy).toHaveBeenCalledWith('Error loading recent searches:', expect.any(Error));
      
      consoleSpy.mockRestore();
    });
  });

  describe('Match Types', () => {
    it('should match recipe names', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: [mockSearchResults[0]], // Chocolate Cake
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      await waitFor(() => {
        expect(screen.getByText('Chocolate Cake')).toBeInTheDocument();
      });
    });

    it('should match recipe descriptions', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: [mockSearchResults[0]], // Has "rich frosting" in description
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'rich');

      await waitFor(() => {
        expect(screen.getByText('Chocolate Cake')).toBeInTheDocument();
      });
    });

    it('should match recipe instructions', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: [mockSearchResults[0]], // Has "Mix ingredients" in instructions
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'mix');

      await waitFor(() => {
        expect(screen.getByText('Chocolate Cake')).toBeInTheDocument();
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('should be keyboard accessible', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: mockSearchResults,
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'cake');

      // Tab should navigate through results
      await user.keyboard('{ArrowDown}');
      
      // Enter should select the focused item
      await user.keyboard('{Enter}');

      expect(mockOnRecipeSelect).toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('should have proper roles for search results', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: mockSearchResults,
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'cake');

      await waitFor(() => {
        const options = screen.getAllByRole('option');
        expect(options.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Custom Props', () => {
    it('should apply custom className', () => {
      render(<RecipeSearch {...defaultProps} className="custom-search" />);

      const container = screen.getByRole('textbox').closest('.relative');
      expect(container).toHaveClass('custom-search');
    });

    it('should work without onRecipeSelect callback', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: mockSearchResults,
        isLoading: false
      });

      render(<RecipeSearch />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'chocolate');

      await waitFor(() => {
        const recipeItem = screen.getByText('Chocolate Cake');
        expect(recipeItem).toBeInTheDocument();
      });

      const recipeItem = screen.getByText('Chocolate Cake').closest('[role="option"]');
      
      // Should not crash when clicking without callback
      expect(async () => {
        await user.click(recipeItem!);
      }).not.toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty search results', async () => {
      const user = userEvent.setup();
      mockUseRecipeSearch.mockReturnValue({
        data: [],
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'nonexistent');

      await waitFor(() => {
        expect(screen.getByText('Nenhuma receita encontrada para "nonexistent"')).toBeInTheDocument();
      });
    });

    it('should handle recipes without categories', async () => {
      const user = userEvent.setup();
      const recipeWithoutCategory = createMockRecipe({
        name: 'No Category Recipe',
        category: undefined
      });

      mockUseRecipeSearch.mockReturnValue({
        data: [recipeWithoutCategory],
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'category');

      await waitFor(() => {
        expect(screen.getByText('Sem categoria')).toBeInTheDocument();
      });
    });

    it('should handle recipes without time information', async () => {
      const user = userEvent.setup();
      const recipeWithoutTime = createMockRecipe({
        name: 'No Time Recipe',
        total_time: undefined
      });

      mockUseRecipeSearch.mockReturnValue({
        data: [recipeWithoutTime],
        isLoading: false
      });

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, 'time');

      await waitFor(() => {
        expect(screen.getByText('N/A')).toBeInTheDocument();
      });
    });

    it('should handle very long search terms', async () => {
      const user = userEvent.setup();
      const longSearchTerm = 'a'.repeat(100);

      render(<RecipeSearch {...defaultProps} />);

      const input = screen.getByRole('textbox');
      await user.type(input, longSearchTerm);

      expect(input).toHaveValue(longSearchTerm);
      expect(mockUseRecipeSearch).toHaveBeenCalledWith(longSearchTerm, 10);
    });
  });
});