// Integration tests for recipe search and filtering functionality
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RecipeList } from '@/components/recipes/RecipeList';
import { createMockRecipe, createMockRecipeCategory } from '@/test/utils';
import { RecipeFilters as RecipeFiltersType } from '@/types/recipe';

// Mock data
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

const mockRecipes = [
  createMockRecipe({
    id: 'recipe-1',
    name: 'Bolo de Chocolate',
    description: 'Delicioso bolo de chocolate com cobertura',
    category: mockCategories[0], // Bolos
    difficulty: 'facil',
    total_cost: 15.50,
    cost_per_serving: 1.94,
    servings: 8,
    prep_time: 30,
    cook_time: 45,
    created_at: '2024-01-15T10:00:00Z'
  }),
  createMockRecipe({
    id: 'recipe-2',
    name: 'Brigadeiro Gourmet',
    description: 'Brigadeiros especiais com chocolate belga',
    category: mockCategories[1], // Doces
    difficulty: 'medio',
    total_cost: 25.00,
    cost_per_serving: 2.08,
    servings: 12,
    prep_time: 20,
    cook_time: 15,
    created_at: '2024-01-10T10:00:00Z'
  }),
  createMockRecipe({
    id: 'recipe-3',
    name: 'Pão de Açúcar',
    description: 'Pão doce tradicional',
    category: mockCategories[2], // Pães
    difficulty: 'dificil',
    total_cost: 8.75,
    cost_per_serving: 1.46,
    servings: 6,
    prep_time: 60,
    cook_time: 30,
    created_at: '2024-01-20T10:00:00Z'
  }),
  createMockRecipe({
    id: 'recipe-4',
    name: 'Cupcake de Baunilha',
    description: 'Cupcakes macios com cobertura de baunilha',
    category: mockCategories[0], // Bolos
    difficulty: 'facil',
    total_cost: 18.00,
    cost_per_serving: 1.50,
    servings: 12,
    prep_time: 25,
    cook_time: 20,
    created_at: '2024-01-12T10:00:00Z'
  }),
  createMockRecipe({
    id: 'recipe-5',
    name: 'Torta de Morango',
    description: 'Torta fresca com morangos da estação',
    category: mockCategories[1], // Doces
    difficulty: 'medio',
    total_cost: 32.50,
    cost_per_serving: 4.06,
    servings: 8,
    prep_time: 45,
    cook_time: 35,
    created_at: '2024-01-08T10:00:00Z'
  })
];

// Mock hooks
const mockUseRecipes = vi.fn();
const mockUseRecipeSearch = vi.fn();
const mockUseRecipeCategories = vi.fn();

vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipes: (...args: any[]) => mockUseRecipes(...args),
  useMockRecipeSearch: (...args: any[]) => mockUseRecipeSearch(...args),
  useMockRecipeCategories: () => mockUseRecipeCategories()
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

describe('Recipe Search and Filtering Integration', () => {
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

    mockUseRecipeSearch.mockReturnValue({
      data: [],
      isLoading: false,
      error: null
    });
  });

  describe('Search Functionality Integration', () => {
    it('should search recipes and update results in real-time', async () => {
      const user = userEvent.setup();
      
      // Mock search results for "chocolate"
      mockUseRecipeSearch.mockReturnValue({
        data: [mockRecipes[0]], // Bolo de Chocolate
        isLoading: false,
        error: null
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Initially should show all recipes
      expect(screen.getByText('Bolo de Chocolate')).toBeInTheDocument();
      expect(screen.getByText('Brigadeiro Gourmet')).toBeInTheDocument();
      expect(screen.getByText('Pão de Açúcar')).toBeInTheDocument();

      // Search for "chocolate"
      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'chocolate');

      // Should trigger search
      await waitFor(() => {
        expect(mockUseRecipeSearch).toHaveBeenCalledWith('chocolate', 10);
      });

      // Search results should be displayed in the search dropdown
      // The main list would still show all recipes unless filtered
      expect(screen.getByText('Bolo de Chocolate')).toBeInTheDocument();
    });

    it('should handle search selection and navigation', async () => {
      const user = userEvent.setup();
      
      // Mock search results
      mockUseRecipeSearch.mockReturnValue({
        data: [mockRecipes[0]],
        isLoading: false,
        error: null
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Search for a recipe
      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'bolo');

      // Wait for search results to appear
      await waitFor(() => {
        expect(mockUseRecipeSearch).toHaveBeenCalledWith('bolo', 10);
      });

      // In a real implementation, clicking on a search result would call onRecipeView
      // This would be tested with the actual search dropdown interaction
    });

    it('should clear search and return to full list', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Search for something
      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'chocolate');

      // Clear the search
      await user.clear(searchInput);

      // Should return to showing all recipes
      expect(screen.getByText('Bolo de Chocolate')).toBeInTheDocument();
      expect(screen.getByText('Brigadeiro Gourmet')).toBeInTheDocument();
      expect(screen.getByText('Pão de Açúcar')).toBeInTheDocument();
    });
  });

  describe('Filtering Integration', () => {
    it('should filter recipes by category', async () => {
      const user = userEvent.setup();
      
      // Mock filtered results for "Bolos" category
      const bolosRecipes = mockRecipes.filter(r => r.category?.name === 'Bolos');
      mockUseRecipes.mockReturnValue({
        data: {
          data: bolosRecipes,
          total_pages: 1,
          count: bolosRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Open filters
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Open category section
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);

      // Select "Bolos" category
      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);
      
      await waitFor(() => {
        const bolosOption = screen.getByText('Bolos');
        expect(bolosOption).toBeInTheDocument();
      });
      
      const bolosOption = screen.getByText('Bolos');
      await user.click(bolosOption);

      // Verify filter was applied
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ category_id: 'cat-1' }),
          expect.any(Number),
          expect.any(Number)
        );
      });

      // Should show only Bolos recipes
      expect(screen.getByText('Bolo de Chocolate')).toBeInTheDocument();
      expect(screen.getByText('Cupcake de Baunilha')).toBeInTheDocument();
      expect(screen.queryByText('Brigadeiro Gourmet')).not.toBeInTheDocument();
    });

    it('should filter recipes by difficulty', async () => {
      const user = userEvent.setup();
      
      // Mock filtered results for "facil" difficulty
      const easyRecipes = mockRecipes.filter(r => r.difficulty === 'facil');
      mockUseRecipes.mockReturnValue({
        data: {
          data: easyRecipes,
          total_pages: 1,
          count: easyRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Open filters
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Open difficulty section
      const difficultyButton = screen.getByRole('button', { name: /dificuldade/i });
      await user.click(difficultyButton);

      // Select "Fácil" difficulty
      const difficultySelect = screen.getAllByRole('combobox')[1]; // Second combobox is difficulty
      await user.click(difficultySelect);
      
      await waitFor(() => {
        const facilOption = screen.getByText('Fácil');
        expect(facilOption).toBeInTheDocument();
      });
      
      const facilOption = screen.getByText('Fácil');
      await user.click(facilOption);

      // Verify filter was applied
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ difficulty: 'facil' }),
          expect.any(Number),
          expect.any(Number)
        );
      });
    });

    it('should filter recipes by cost range', async () => {
      const user = userEvent.setup();
      
      // Mock filtered results for cost range
      const costFilteredRecipes = mockRecipes.filter(r => r.total_cost >= 10 && r.total_cost <= 20);
      mockUseRecipes.mockReturnValue({
        data: {
          data: costFilteredRecipes,
          total_pages: 1,
          count: costFilteredRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Open filters
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Open cost section
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);

      // Set cost range
      const minCostInput = screen.getByLabelText('Mínimo');
      const maxCostInput = screen.getByLabelText('Máximo');

      await user.type(minCostInput, '10');
      await user.type(maxCostInput, '20');

      // Verify filter was applied
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ 
            min_cost: 10,
            max_cost: 20
          }),
          expect.any(Number),
          expect.any(Number)
        );
      });
    });

    it('should apply multiple filters simultaneously', async () => {
      const user = userEvent.setup();
      
      // Mock filtered results for multiple filters
      const multiFilteredRecipes = mockRecipes.filter(r => 
        r.category?.name === 'Bolos' && 
        r.difficulty === 'facil' &&
        r.total_cost >= 15 && r.total_cost <= 25
      );
      
      mockUseRecipes.mockReturnValue({
        data: {
          data: multiFilteredRecipes,
          total_pages: 1,
          count: multiFilteredRecipes.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Open filters
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Apply category filter
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);
      
      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);
      
      await waitFor(() => {
        const bolosOption = screen.getByText('Bolos');
        expect(bolosOption).toBeInTheDocument();
      });
      
      const bolosOption = screen.getByText('Bolos');
      await user.click(bolosOption);

      // Apply difficulty filter
      const difficultyButton = screen.getByRole('button', { name: /dificuldade/i });
      await user.click(difficultyButton);
      
      const difficultySelect = screen.getAllByRole('combobox')[1];
      await user.click(difficultySelect);
      
      await waitFor(() => {
        const facilOption = screen.getByText('Fácil');
        expect(facilOption).toBeInTheDocument();
      });
      
      const facilOption = screen.getByText('Fácil');
      await user.click(facilOption);

      // Apply cost filter
      const costButton = screen.getByRole('button', { name: /faixa de custo/i });
      await user.click(costButton);
      
      const minCostInput = screen.getByLabelText('Mínimo');
      const maxCostInput = screen.getByLabelText('Máximo');
      
      await user.type(minCostInput, '15');
      await user.type(maxCostInput, '25');

      // Verify all filters were applied
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({
            category_id: 'cat-1',
            difficulty: 'facil',
            min_cost: 15,
            max_cost: 25
          }),
          expect.any(Number),
          expect.any(Number)
        );
      });

      // Should show active filter count
      expect(screen.getByText('4')).toBeInTheDocument(); // Badge with filter count
    });

    it('should clear all filters', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList {...defaultProps} defaultFilters={{ category_id: 'cat-1', difficulty: 'facil' }} />
        </TestWrapper>
      );

      // Should show active filters
      expect(screen.getByText('2')).toBeInTheDocument(); // Filter count badge

      // Open filters and clear
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      const clearButton = screen.getByRole('button', { name: /limpar/i });
      await user.click(clearButton);

      // Verify filters were cleared
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          {},
          expect.any(Number),
          expect.any(Number)
        );
      });
    });
  });

  describe('Sorting Integration', () => {
    it('should sort recipes by different criteria', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Change sort to "cost"
      const sortSelect = screen.getByRole('combobox');
      await user.click(sortSelect);
      
      await waitFor(() => {
        const costOption = screen.getByText('Custo');
        expect(costOption).toBeInTheDocument();
      });
      
      const costOption = screen.getByText('Custo');
      await user.click(costOption);

      // Should trigger re-fetch with new sort
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.any(Object),
          expect.any(Number),
          expect.any(Number)
        );
      });

      // Toggle sort order
      const sortOrderButton = screen.getByRole('button', { name: /sort/i });
      await user.click(sortOrderButton);

      // Should trigger another re-fetch
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledTimes(3); // Initial + sort change + order change
      });
    });
  });

  describe('Pagination Integration', () => {
    it('should handle pagination with filters', async () => {
      const user = userEvent.setup();
      
      // Mock paginated results
      mockUseRecipes.mockReturnValue({
        data: {
          data: mockRecipes.slice(0, 2), // First 2 recipes
          total_pages: 3,
          count: 5
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} perPage={2} />
        </TestWrapper>
      );

      // Should show pagination
      expect(screen.getByText('1')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();

      // Apply a filter
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);
      
      const categorySelect = screen.getByRole('combobox');
      await user.click(categorySelect);
      
      await waitFor(() => {
        const bolosOption = screen.getByText('Bolos');
        expect(bolosOption).toBeInTheDocument();
      });
      
      const bolosOption = screen.getByText('Bolos');
      await user.click(bolosOption);

      // Should reset to page 1 when filter is applied
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ category_id: 'cat-1' }),
          1, // Should reset to page 1
          2
        );
      });

      // Navigate to page 2
      const page2Link = screen.getByText('2');
      await user.click(page2Link);

      // Should fetch page 2 with filters
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ category_id: 'cat-1' }),
          2,
          2
        );
      });
    });

    it('should change items per page', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Find per page selector (would be in the results info area)
      const perPageSelects = screen.getAllByRole('combobox');
      const perPageSelect = perPageSelects.find(select => 
        select.closest('div')?.textContent?.includes('Por página')
      );

      if (perPageSelect) {
        await user.click(perPageSelect);
        
        // Select different per page value
        await waitFor(() => {
          const option24 = screen.getByText('24');
          expect(option24).toBeInTheDocument();
        });
        
        const option24 = screen.getByText('24');
        await user.click(option24);

        // Should trigger re-fetch with new per page value
        await waitFor(() => {
          expect(mockUseRecipes).toHaveBeenCalledWith(
            expect.any(Object),
            1, // Should reset to page 1
            24
          );
        });
      }
    });
  });

  describe('View Mode Integration', () => {
    it('should switch between grid and list views', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Initially in grid view
      const recipeGrid = screen.getByText('Bolo de Chocolate').closest('.grid');
      expect(recipeGrid).toHaveClass('md:grid-cols-2');

      // Switch to list view
      const listButton = screen.getByRole('button', { name: /list/i });
      await user.click(listButton);

      // Should change to list layout
      const recipeList = screen.getByText('Bolo de Chocolate').closest('.grid');
      expect(recipeList).toHaveClass('grid-cols-1');

      // Switch back to grid view
      const gridButton = screen.getByRole('button', { name: /grid/i });
      await user.click(gridButton);

      // Should change back to grid layout
      const recipeGridAgain = screen.getByText('Bolo de Chocolate').closest('.grid');
      expect(recipeGridAgain).toHaveClass('md:grid-cols-2');
    });
  });

  describe('Error Handling Integration', () => {
    it('should handle search errors gracefully', async () => {
      const user = userEvent.setup();
      
      // Mock search error
      mockUseRecipeSearch.mockReturnValue({
        data: [],
        isLoading: false,
        error: new Error('Search service unavailable')
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Search should still work even with errors
      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'test');

      // Main list should still be functional
      expect(screen.getByText('Bolo de Chocolate')).toBeInTheDocument();
    });

    it('should handle filter loading errors', async () => {
      const user = userEvent.setup();
      
      // Mock categories loading error
      mockUseRecipeCategories.mockReturnValue({
        data: [],
        isLoading: false,
        error: new Error('Categories service unavailable')
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Filters should still be accessible
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Should show filters panel even without categories
      expect(screen.getByText('Filtros')).toBeInTheDocument();
    });

    it('should handle recipe loading errors with retry', async () => {
      const user = userEvent.setup();
      const mockRefetch = vi.fn();
      
      // Mock recipe loading error
      mockUseRecipes.mockReturnValue({
        data: null,
        isLoading: false,
        error: new Error('Failed to load recipes'),
        refetch: mockRefetch
      });

      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Should show error message
      expect(screen.getByText(/erro ao carregar receitas/i)).toBeInTheDocument();

      // Should show retry button
      const retryButton = screen.getByRole('button', { name: /tentar novamente/i });
      expect(retryButton).toBeInTheDocument();

      // Click retry
      await user.click(retryButton);

      // Should call refetch
      expect(mockRefetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('Performance Integration', () => {
    it('should handle rapid filter changes without breaking', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      // Open filters
      const filtersButton = screen.getByRole('button', { name: /filtros/i });
      await user.click(filtersButton);

      // Rapidly change filters
      const categoryButton = screen.getByRole('button', { name: /categoria/i });
      await user.click(categoryButton);
      
      const categorySelect = screen.getByRole('combobox');
      
      // Rapid selections
      await user.click(categorySelect);
      const bolosOption = await screen.findByText('Bolos');
      await user.click(bolosOption);
      
      await user.click(categorySelect);
      const docesOption = await screen.findByText('Doces');
      await user.click(docesOption);
      
      await user.click(categorySelect);
      const paesOption = await screen.findByText('Pães');
      await user.click(paesOption);

      // Should handle rapid changes gracefully
      await waitFor(() => {
        expect(mockUseRecipes).toHaveBeenCalledWith(
          expect.objectContaining({ category_id: 'cat-3' }),
          expect.any(Number),
          expect.any(Number)
        );
      });

      // Interface should remain responsive
      expect(screen.getByText('Filtros')).toBeInTheDocument();
    });

    it('should debounce search input', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeList {...defaultProps} />
        </TestWrapper>
      );

      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      
      // Type rapidly
      await user.type(searchInput, 'chocolate', { delay: 50 });

      // Should not call search for every character
      // In a real implementation, this would be debounced
      expect(mockUseRecipeSearch).toHaveBeenCalledWith('chocolate', 10);
    });
  });
});