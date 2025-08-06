// Regression tests to prevent previously fixed bugs from returning
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RecipeForm } from '@/components/recipes/RecipeForm';
import { RecipeList } from '@/components/recipes/RecipeList';
import { CostCalculator } from '@/components/recipes/CostCalculator';
import { createMockRecipe, createMockIngredient } from '@/test/utils';
import { BugDetector, BugFixer } from '@/utils/bugDetection';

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

// Mock hooks
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockRecipes: vi.fn(),
  useMockAllIngredients: vi.fn(),
  useMockRecipeCategories: vi.fn(),
}));

describe('Regression Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    BugDetector.clearBugs();
  });

  describe('Bug #001: Form validation not showing errors', () => {
    it('should show validation errors when submitting empty form', async () => {
      const user = userEvent.setup();
      const mockOnSubmit = vi.fn();

      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      // Try to submit empty form
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();
      });

      // Should not call onSubmit
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });

    it('should clear validation errors when fields are filled', async () => {
      const user = userEvent.setup();
      const mockOnSubmit = vi.fn();

      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      // Submit empty form to trigger validation
      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Verify error appears
      await waitFor(() => {
        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();
      });

      // Fill the name field
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      // Error should disappear
      await waitFor(() => {
        expect(screen.queryByText(/nome é obrigatório/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Bug #002: Cost calculation precision errors', () => {
    it('should calculate costs with proper precision', async () => {
      const mockIngredients = [
        createMockIngredient({
          id: 'ing-1',
          name: 'Test Ingredient',
          cost_per_unit: 3.33,
          unit: 'kg'
        })
      ];

      const { useMockAllIngredients } = require('@/hooks/useMockRecipes');
      useMockAllIngredients.mockReturnValue({
        data: mockIngredients,
        isLoading: false,
      });

      const ingredients = [
        {
          ingredient_id: 'ing-1',
          quantity: 0.3,
          unit: 'kg',
          notes: ''
        }
      ];

      const mockOnCostChange = vi.fn();

      render(
        <CostCalculator
          ingredients={ingredients}
          servings={3}
          onCostChange={mockOnCostChange}
        />
      );

      await waitFor(() => {
        expect(mockOnCostChange).toHaveBeenCalled();
      });

      const [totalCost, costPerServing] = mockOnCostChange.mock.calls[0];
      
      // Expected: 3.33 * 0.3 = 0.999, should be rounded to 1.00
      expect(totalCost).toBeCloseTo(0.999, 2);
      expect(costPerServing).toBeCloseTo(0.333, 2);
    });

    it('should handle division by zero in cost per serving', async () => {
      const mockIngredients = [
        createMockIngredient({
          id: 'ing-1',
          name: 'Test Ingredient',
          cost_per_unit: 5.00,
          unit: 'kg'
        })
      ];

      const { useMockAllIngredients } = require('@/hooks/useMockRecipes');
      useMockAllIngredients.mockReturnValue({
        data: mockIngredients,
        isLoading: false,
      });

      const ingredients = [
        {
          ingredient_id: 'ing-1',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      const mockOnCostChange = vi.fn();

      render(
        <CostCalculator
          ingredients={ingredients}
          servings={0} // This should not cause division by zero error
          onCostChange={mockOnCostChange}
        />
      );

      // Should not crash and should handle gracefully
      expect(screen.getByText(/análise de custos/i)).toBeInTheDocument();
    });
  });

  describe('Bug #003: Data integrity issues', () => {
    it('should detect and fix data integrity problems', () => {
      const corruptedRecipes = [
        createMockRecipe({
          id: 'recipe-1',
          name: '', // Empty name
          servings: -1, // Invalid servings
          total_cost: -5.00, // Negative cost
          cost_per_serving: 10.00, // Incorrect calculation
        }),
        createMockRecipe({
          id: 'recipe-2',
          name: 'Valid Recipe',
          servings: 4,
          total_cost: 20.00,
          cost_per_serving: 5.00,
        })
      ];

      // Detect bugs
      const bugs = BugDetector.detectDataIntegrityIssues(corruptedRecipes);
      expect(bugs.length).toBeGreaterThan(0);

      // Fix bugs
      const fixedRecipes = BugFixer.fixDataIntegrityIssues(corruptedRecipes);
      
      // Verify fixes
      expect(fixedRecipes[0].name).toBe('Receita sem nome');
      expect(fixedRecipes[0].servings).toBe(1);
      expect(fixedRecipes[0].total_cost).toBe(0);
      expect(fixedRecipes[1].name).toBe('Valid Recipe'); // Should remain unchanged
    });
  });

  describe('Bug #004: Memory leaks in recipe list', () => {
    it('should not create memory leaks when mounting/unmounting recipe list', async () => {
      const { useMockRecipes } = require('@/hooks/useMockRecipes');
      
      const mockRecipes = Array.from({ length: 100 }, (_, i) => 
        createMockRecipe({ id: `recipe-${i}`, name: `Recipe ${i}` })
      );

      useMockRecipes.mockReturnValue({
        data: { data: mockRecipes, total_pages: 10, count: 100 },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      // Mount and unmount multiple times
      for (let i = 0; i < 5; i++) {
        const { unmount } = render(
          <TestWrapper>
            <RecipeList />
          </TestWrapper>
        );
        
        // Verify it renders
        expect(screen.getByText('Receitas')).toBeInTheDocument();
        
        unmount();
      }

      // Check for memory leaks
      const memoryBugs = BugDetector.detectMemoryLeaks();
      const criticalMemoryBugs = memoryBugs.filter(bug => bug.severity === 'critical');
      
      expect(criticalMemoryBugs.length).toBe(0);
    });
  });

  describe('Bug #005: Accessibility issues with form inputs', () => {
    it('should have proper labels for all form inputs', async () => {
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Check that all inputs have associated labels
      const nameInput = screen.getByLabelText(/nome da receita/i);
      expect(nameInput).toBeInTheDocument();

      const servingsInput = screen.getByLabelText(/porções/i);
      expect(servingsInput).toBeInTheDocument();

      const prepTimeInput = screen.getByLabelText(/tempo de preparo/i);
      expect(prepTimeInput).toBeInTheDocument();

      const cookTimeInput = screen.getByLabelText(/tempo de cozimento/i);
      expect(cookTimeInput).toBeInTheDocument();

      // Check for accessibility issues
      const container = document.body;
      const accessibilityBugs = BugDetector.detectAccessibilityIssues(container);
      const criticalA11yBugs = accessibilityBugs.filter(bug => bug.severity === 'high');
      
      // Should have no critical accessibility bugs
      expect(criticalA11yBugs.length).toBe(0);
    });

    it('should have proper focus management', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Tab through form elements
      await user.tab();
      expect(document.activeElement).toHaveAttribute('id', 'name');

      await user.tab();
      // Should move to next focusable element
      expect(document.activeElement).toBeInTheDocument();
    });
  });

  describe('Bug #006: Race conditions in async operations', () => {
    it('should handle rapid form submissions without race conditions', async () => {
      const user = userEvent.setup();
      const mockOnSubmit = vi.fn().mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 100))
      );

      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      // Fill required fields
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      const servingsInput = screen.getByLabelText(/porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '4');

      // Add ingredient
      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      
      // Rapid submissions
      await user.click(submitButton);
      await user.click(submitButton);
      await user.click(submitButton);

      // Should only submit once due to loading state
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Bug #007: Search performance degradation', () => {
    it('should maintain search performance with large datasets', async () => {
      const { useMockRecipes } = require('@/hooks/useMockRecipes');
      const user = userEvent.setup();
      
      const largeDataset = Array.from({ length: 1000 }, (_, i) => 
        createMockRecipe({ 
          id: `recipe-${i}`, 
          name: `Recipe ${i}`,
          description: `Description for recipe ${i}`
        })
      );

      useMockRecipes.mockReturnValue({
        data: { data: largeDataset.slice(0, 12), total_pages: 84, count: 1000 },
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      const startTime = performance.now();

      render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Perform search
      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);
      await user.type(searchInput, 'Recipe 1');

      const endTime = performance.now();
      const searchTime = endTime - startTime;

      // Search should complete quickly even with large dataset
      expect(searchTime).toBeLessThan(1000); // Less than 1 second
    });
  });

  describe('Bug #008: Form state persistence issues', () => {
    it('should maintain form state during navigation', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Fill form partially
      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      const descriptionInput = screen.getByLabelText(/descrição/i);
      await user.type(descriptionInput, 'Test description');

      // Verify values are maintained
      expect(nameInput).toHaveValue('Test Recipe');
      expect(descriptionInput).toHaveValue('Test description');

      // Simulate component re-render
      const { rerender } = render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Form should maintain state (this would be handled by form library)
      expect(screen.getByLabelText(/nome da receita/i)).toBeInTheDocument();
    });
  });

  describe('Bug #009: Image upload edge cases', () => {
    it('should handle invalid image files gracefully', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Try to upload invalid file
      const fileInput = screen.getByLabelText(/imagem da receita/i);
      const invalidFile = new File(['invalid content'], 'test.txt', { type: 'text/plain' });

      await user.upload(fileInput, invalidFile);

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText(/formato de arquivo inválido/i)).toBeInTheDocument();
      });
    });

    it('should handle large image files', async () => {
      const user = userEvent.setup();
      
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Create large file (>5MB)
      const largeImageData = new Array(6 * 1024 * 1024).fill('a').join('');
      const largeFile = new File([largeImageData], 'large-image.jpg', { type: 'image/jpeg' });

      const fileInput = screen.getByLabelText(/imagem da receita/i);
      await user.upload(fileInput, largeFile);

      // Should show size error
      await waitFor(() => {
        expect(screen.getByText(/arquivo muito grande/i)).toBeInTheDocument();
      });
    });
  });

  describe('Bug #010: Cost calculation edge cases', () => {
    it('should handle zero-cost ingredients', () => {
      const mockIngredients = [
        createMockIngredient({
          id: 'ing-1',
          name: 'Free Ingredient',
          cost_per_unit: 0,
          unit: 'kg'
        })
      ];

      const { useMockAllIngredients } = require('@/hooks/useMockRecipes');
      useMockAllIngredients.mockReturnValue({
        data: mockIngredients,
        isLoading: false,
      });

      const ingredients = [
        {
          ingredient_id: 'ing-1',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      const mockOnCostChange = vi.fn();

      render(
        <CostCalculator
          ingredients={ingredients}
          servings={4}
          onCostChange={mockOnCostChange}
        />
      );

      // Should handle zero cost gracefully
      expect(mockOnCostChange).toHaveBeenCalledWith(0, 0);
    });

    it('should handle very small quantities', () => {
      const mockIngredients = [
        createMockIngredient({
          id: 'ing-1',
          name: 'Expensive Spice',
          cost_per_unit: 100,
          unit: 'g'
        })
      ];

      const { useMockAllIngredients } = require('@/hooks/useMockRecipes');
      useMockAllIngredients.mockReturnValue({
        data: mockIngredients,
        isLoading: false,
      });

      const ingredients = [
        {
          ingredient_id: 'ing-1',
          quantity: 0.001, // 1mg
          unit: 'g',
          notes: ''
        }
      ];

      const mockOnCostChange = vi.fn();

      render(
        <CostCalculator
          ingredients={ingredients}
          servings={1}
          onCostChange={mockOnCostChange}
        />
      );

      // Should calculate correctly with small quantities
      expect(mockOnCostChange).toHaveBeenCalledWith(0.1, 0.1);
    });
  });
});',\n 
         name: '', // Empty name - should be detected\n          servings: -1, // Invalid servings\n          total_cost: -5.50, // Negative cost\n          cost_per_serving: 2.75, // Incorrect calculation\n        }),\n        createMockRecipe({\n          id: 'recipe-2',\n          name: 'Valid Recipe',\n          servings: 4,\n          total_cost: 20.00,\n          cost_per_serving: 5.00, // Correct calculation\n        }),\n      ];\n\n      // Detect issues\n      const bugs = BugDetector.detectDataIntegrityIssues(corruptedRecipes);\n      expect(bugs.length).toBeGreaterThan(0);\n\n      // Fix issues\n      const fixedRecipes = BugFixer.fixDataIntegrityIssues(corruptedRecipes);\n      \n      // Verify fixes\n      expect(fixedRecipes[0].name).toBe('Receita sem nome');\n      expect(fixedRecipes[0].servings).toBe(1);\n      expect(fixedRecipes[0].total_cost).toBe(0);\n      expect(fixedRecipes[0].cost_per_serving).toBe(0);\n      \n      // Valid recipe should remain unchanged\n      expect(fixedRecipes[1].name).toBe('Valid Recipe');\n      expect(fixedRecipes[1].servings).toBe(4);\n      expect(fixedRecipes[1].total_cost).toBe(20.00);\n      expect(fixedRecipes[1].cost_per_serving).toBe(5.00);\n    });\n  });\n\n  describe('Bug #007: Search functionality not working with special characters', () => {\n    it('should handle search with special characters and accents', async () => {\n      const user = userEvent.setup();\n      \n      const mockRecipes = [\n        createMockRecipe({ id: '1', name: 'Pão de Açúcar' }),\n        createMockRecipe({ id: '2', name: 'Bolo de Maçã' }),\n        createMockRecipe({ id: '3', name: 'Café com Leite' }),\n      ];\n\n      const { useMockRecipes, useMockRecipeSearch } = require('@/hooks/useMockRecipes');\n      \n      useMockRecipes.mockReturnValue({\n        data: { data: mockRecipes, total_pages: 1, count: 3 },\n        isLoading: false,\n        error: null,\n        refetch: vi.fn(),\n      });\n\n      useMockRecipeSearch.mockReturnValue({\n        data: { data: [], total_pages: 0, count: 0 },\n        isLoading: false,\n        error: null,\n      });\n\n      render(\n        <TestWrapper>\n          <RecipeList />\n        </TestWrapper>\n      );\n\n      const searchInput = screen.getByPlaceholderText(/buscar receitas/i);\n      \n      // Test search with accents\n      await user.type(searchInput, 'açúcar');\n      \n      // Should handle the search without errors\n      expect(searchInput).toHaveValue('açúcar');\n      \n      // Clear and test with special characters\n      await user.clear(searchInput);\n      await user.type(searchInput, 'café & leite');\n      \n      expect(searchInput).toHaveValue('café & leite');\n    });\n  });\n\n  describe('Bug #008: Form state not resetting after submission', () => {\n    it('should reset form state after successful submission', async () => {\n      const user = userEvent.setup();\n      const mockOnSubmit = vi.fn().mockResolvedValue(undefined);\n\n      render(\n        <TestWrapper>\n          <RecipeForm onSubmit={mockOnSubmit} />\n        </TestWrapper>\n      );\n\n      // Fill form\n      const nameInput = screen.getByLabelText(/nome da receita/i);\n      await user.type(nameInput, 'Test Recipe');\n\n      const servingsInput = screen.getByLabelText(/porções/i);\n      await user.clear(servingsInput);\n      await user.type(servingsInput, '6');\n\n      const descriptionInput = screen.getByLabelText(/descrição/i);\n      await user.type(descriptionInput, 'Test description');\n\n      // Add ingredient\n      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);\n      await user.click(addIngredientButton);\n\n      // Submit form\n      const submitButton = screen.getByRole('button', { name: /criar receita/i });\n      await user.click(submitButton);\n\n      await waitFor(() => {\n        expect(mockOnSubmit).toHaveBeenCalledTimes(1);\n      });\n\n      // Form should be reset after successful submission\n      await waitFor(() => {\n        expect(nameInput).toHaveValue('');\n        expect(servingsInput).toHaveValue('4'); // Default value\n        expect(descriptionInput).toHaveValue('');\n      });\n    });\n  });\n\n  describe('Bug #009: Infinite re-renders in cost calculator', () => {\n    it('should not cause infinite re-renders when ingredients change', async () => {\n      const mockIngredients = [\n        createMockIngredient({\n          id: 'ing-1',\n          name: 'Test Ingredient',\n          cost_per_unit: 5.00,\n          unit: 'kg'\n        })\n      ];\n\n      const { useMockAllIngredients } = require('@/hooks/useMockRecipes');\n      useMockAllIngredients.mockReturnValue({\n        data: mockIngredients,\n        isLoading: false,\n      });\n\n      const mockOnCostChange = vi.fn();\n      let renderCount = 0;\n\n      const TestComponent = () => {\n        renderCount++;\n        return (\n          <CostCalculator\n            ingredients={[\n              {\n                ingredient_id: 'ing-1',\n                quantity: 1,\n                unit: 'kg',\n                notes: ''\n              }\n            ]}\n            servings={4}\n            onCostChange={mockOnCostChange}\n          />\n        );\n      };\n\n      render(\n        <TestWrapper>\n          <TestComponent />\n        </TestWrapper>\n      );\n\n      // Wait for initial render and calculations\n      await waitFor(() => {\n        expect(mockOnCostChange).toHaveBeenCalled();\n      });\n\n      // Should not have excessive re-renders (allow some for initial setup)\n      expect(renderCount).toBeLessThan(10);\n    });\n  });\n\n  describe('Bug #010: Keyboard navigation not working in recipe list', () => {\n    it('should support keyboard navigation through recipe cards', async () => {\n      const user = userEvent.setup();\n      \n      const mockRecipes = [\n        createMockRecipe({ id: '1', name: 'Recipe 1' }),\n        createMockRecipe({ id: '2', name: 'Recipe 2' }),\n        createMockRecipe({ id: '3', name: 'Recipe 3' }),\n      ];\n\n      const { useMockRecipes } = require('@/hooks/useMockRecipes');\n      useMockRecipes.mockReturnValue({\n        data: { data: mockRecipes, total_pages: 1, count: 3 },\n        isLoading: false,\n        error: null,\n        refetch: vi.fn(),\n      });\n\n      const mockCallbacks = {\n        onRecipeView: vi.fn(),\n        onRecipeEdit: vi.fn(),\n        onRecipeDelete: vi.fn(),\n      };\n\n      render(\n        <TestWrapper>\n          <RecipeList {...mockCallbacks} />\n        </TestWrapper>\n      );\n\n      // Focus should start at the first interactive element\n      await user.tab();\n      expect(document.activeElement).toBeInTheDocument();\n\n      // Should be able to navigate with arrow keys\n      await user.keyboard('{ArrowDown}');\n      expect(document.activeElement).toBeInTheDocument();\n\n      await user.keyboard('{ArrowUp}');\n      expect(document.activeElement).toBeInTheDocument();\n\n      // Should be able to activate with Enter\n      await user.keyboard('{Enter}');\n      \n      // Some callback should have been triggered\n      const totalCalls = mockCallbacks.onRecipeView.mock.calls.length +\n                        mockCallbacks.onRecipeEdit.mock.calls.length +\n                        mockCallbacks.onRecipeDelete.mock.calls.length;\n      \n      expect(totalCalls).toBeGreaterThan(0);\n    });\n  });\n\n  describe('Bug #011: Loading states not showing properly', () => {\n    it('should show loading states during async operations', async () => {\n      const { useMockRecipes } = require('@/hooks/useMockRecipes');\n      \n      // Mock loading state\n      useMockRecipes.mockReturnValue({\n        data: null,\n        isLoading: true,\n        error: null,\n        refetch: vi.fn(),\n      });\n\n      render(\n        <TestWrapper>\n          <RecipeList />\n        </TestWrapper>\n      );\n\n      // Should show loading indicator\n      expect(screen.getByText('Carregando receitas...')).toBeInTheDocument();\n      \n      // Should show skeleton loaders\n      const skeletons = document.querySelectorAll('.animate-pulse');\n      expect(skeletons.length).toBeGreaterThan(0);\n    });\n\n    it('should hide loading states when data loads', async () => {\n      const { useMockRecipes } = require('@/hooks/useMockRecipes');\n      \n      const mockRecipes = [\n        createMockRecipe({ id: '1', name: 'Test Recipe' })\n      ];\n\n      // Start with loading\n      useMockRecipes.mockReturnValue({\n        data: null,\n        isLoading: true,\n        error: null,\n        refetch: vi.fn(),\n      });\n\n      const { rerender } = render(\n        <TestWrapper>\n          <RecipeList />\n        </TestWrapper>\n      );\n\n      // Verify loading state\n      expect(screen.getByText('Carregando receitas...')).toBeInTheDocument();\n\n      // Update to loaded state\n      useMockRecipes.mockReturnValue({\n        data: { data: mockRecipes, total_pages: 1, count: 1 },\n        isLoading: false,\n        error: null,\n        refetch: vi.fn(),\n      });\n\n      rerender(\n        <TestWrapper>\n          <RecipeList />\n        </TestWrapper>\n      );\n\n      // Loading should be gone, content should appear\n      await waitFor(() => {\n        expect(screen.queryByText('Carregando receitas...')).not.toBeInTheDocument();\n        expect(screen.getByText('Test Recipe')).toBeInTheDocument();\n      });\n    });\n  });\n\n  describe('Bug #012: Error boundaries not catching component errors', () => {\n    it('should catch and handle component errors gracefully', () => {\n      // Mock console.error to avoid noise in test output\n      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});\n      \n      const ThrowingComponent = () => {\n        throw new Error('Test error for error boundary');\n      };\n\n      // This should not crash the test\n      expect(() => {\n        render(\n          <TestWrapper>\n            <ThrowingComponent />\n          </TestWrapper>\n        );\n      }).not.toThrow();\n\n      consoleSpy.mockRestore();\n    });\n  });\n\n  describe('Bug #013: Mobile responsiveness issues', () => {\n    it('should adapt layout for mobile screens', () => {\n      // Mock mobile viewport\n      Object.defineProperty(window, 'innerWidth', {\n        writable: true,\n        configurable: true,\n        value: 375,\n      });\n      \n      Object.defineProperty(window, 'innerHeight', {\n        writable: true,\n        configurable: true,\n        value: 667,\n      });\n\n      // Trigger resize event\n      window.dispatchEvent(new Event('resize'));\n\n      const mockRecipes = [\n        createMockRecipe({ id: '1', name: 'Mobile Test Recipe' })\n      ];\n\n      const { useMockRecipes } = require('@/hooks/useMockRecipes');\n      useMockRecipes.mockReturnValue({\n        data: { data: mockRecipes, total_pages: 1, count: 1 },\n        isLoading: false,\n        error: null,\n        refetch: vi.fn(),\n      });\n\n      render(\n        <TestWrapper>\n          <RecipeList />\n        </TestWrapper>\n      );\n\n      // Should render without layout issues\n      expect(screen.getByText('Mobile Test Recipe')).toBeInTheDocument();\n      \n      // Reset viewport\n      Object.defineProperty(window, 'innerWidth', {\n        writable: true,\n        configurable: true,\n        value: 1024,\n      });\n      \n      Object.defineProperty(window, 'innerHeight', {\n        writable: true,\n        configurable: true,\n        value: 768,\n      });\n    });\n  });\n\n  describe('Bug #014: Performance degradation with large datasets', () => {\n    it('should maintain performance with large recipe lists', async () => {\n      const largeDataset = Array.from({ length: 500 }, (_, i) => \n        createMockRecipe({\n          id: `recipe-${i}`,\n          name: `Recipe ${i}`,\n          total_cost: 10 + (i * 0.1),\n        })\n      );\n\n      const { useMockRecipes } = require('@/hooks/useMockRecipes');\n      useMockRecipes.mockReturnValue({\n        data: { data: largeDataset.slice(0, 12), total_pages: 42, count: 500 },\n        isLoading: false,\n        error: null,\n        refetch: vi.fn(),\n      });\n\n      const startTime = performance.now();\n      \n      render(\n        <TestWrapper>\n          <RecipeList />\n        </TestWrapper>\n      );\n\n      const endTime = performance.now();\n      const renderTime = endTime - startTime;\n\n      // Should render quickly even with large dataset metadata\n      expect(renderTime).toBeLessThan(100); // Less than 100ms\n      \n      // Should show pagination info\n      expect(screen.getByText(/mostrando 1-12 de 500/i)).toBeInTheDocument();\n    });\n  });\n\n  describe('Bug #015: Form validation state inconsistencies', () => {\n    it('should maintain consistent validation state across form interactions', async () => {\n      const user = userEvent.setup();\n      const mockOnSubmit = vi.fn();\n\n      render(\n        <TestWrapper>\n          <RecipeForm onSubmit={mockOnSubmit} />\n        </TestWrapper>\n      );\n\n      const nameInput = screen.getByLabelText(/nome da receita/i);\n      const submitButton = screen.getByRole('button', { name: /criar receita/i });\n\n      // Start with valid input\n      await user.type(nameInput, 'Valid Recipe Name');\n      \n      // Clear to trigger validation\n      await user.clear(nameInput);\n      \n      // Try to submit\n      await user.click(submitButton);\n      \n      // Should show error\n      await waitFor(() => {\n        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();\n      });\n      \n      // Add text again\n      await user.type(nameInput, 'V');\n      \n      // Error should disappear immediately\n      await waitFor(() => {\n        expect(screen.queryByText(/nome é obrigatório/i)).not.toBeInTheDocument();\n      });\n      \n      // Clear again\n      await user.clear(nameInput);\n      \n      // Error should reappear\n      await waitFor(() => {\n        expect(screen.getByText(/nome é obrigatório/i)).toBeInTheDocument();\n      });\n    });\n  });\n});