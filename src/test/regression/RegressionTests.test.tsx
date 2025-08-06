// Regression tests to prevent previously fixed bugs from reoccurring
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RecipeForm } from '@/components/recipes/RecipeForm';
import { RecipeList } from '@/components/recipes/RecipeList';
import { CostCalculator } from '@/components/recipes/CostCalculator';
import { BugDetector, BugFixer } from '@/utils/bugFixUtils';
import { createMockRecipe, createMockIngredient } from '@/test/utils';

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

describe('Regression Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    BugDetector.clearIssues();
  });

  describe('Bug #001: Form validation not working correctly', () => {
    it('should prevent form submission with empty required fields', async () => {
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

    it('should validate servings field correctly', async () => {
      const user = userEvent.setup();
      const mockOnSubmit = vi.fn();

      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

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
  });

  describe('Bug #002: Cost calculation errors with zero quantities', () => {
    it('should handle zero ingredient quantities gracefully', () => {
      const ingredients = [
        {
          ingredient_id: 'ing-1',
          quantity: 0,
          unit: 'kg',
          notes: ''
        }
      ];

      const availableIngredients = [
        { id: 'ing-1', cost_per_unit: 5.50 }
      ];

      const result = BugFixer.validateAndFixCostCalculation(
        ingredients,
        availableIngredients,
        8
      );

      expect(result.totalCost).toBe(0);
      expect(result.costPerServing).toBe(0);
      expect(result.issues).toContain('Ingrediente 1 tem quantidade inválida');
    });

    it('should handle missing ingredients in cost calculation', () => {
      const ingredients = [
        {
          ingredient_id: 'missing-ingredient',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      const availableIngredients = [
        { id: 'ing-1', cost_per_unit: 5.50 }
      ];

      const result = BugFixer.validateAndFixCostCalculation(
        ingredients,
        availableIngredients,
        8
      );

      expect(result.totalCost).toBe(0);
      expect(result.issues).toContain('Ingrediente 1 não encontrado na base de dados');
    });
  });

  describe('Bug #003: Recipe data inconsistencies', () => {
    it('should fix cost per serving calculation mismatch', () => {
      const recipe = createMockRecipe({
        total_cost: 24.00,
        servings: 8,
        cost_per_serving: 5.00 // Incorrect - should be 3.00
      });

      const fixedRecipe = BugFixer.fixRecipeData(recipe);

      expect(fixedRecipe.cost_per_serving).toBe(3.00);
    });

    it('should fix negative cost values', () => {
      const recipe = createMockRecipe({
        total_cost: -10.00,
        cost_per_serving: -1.25,
        servings: 8
      });

      const fixedRecipe = BugFixer.fixRecipeData(recipe);

      expect(fixedRecipe.total_cost).toBe(0);
      expect(fixedRecipe.cost_per_serving).toBe(0);
    });

    it('should fix invalid servings values', () => {
      const recipe = createMockRecipe({
        servings: 0,
        total_cost: 24.00,
        cost_per_serving: 0
      });

      const fixedRecipe = BugFixer.fixRecipeData(recipe);

      expect(fixedRecipe.servings).toBe(1);
      expect(fixedRecipe.cost_per_serving).toBe(24.00);
    });
  });

  describe('Bug #004: Memory leaks in recipe list', () => {
    it('should not create memory leaks when rendering large recipe lists', async () => {
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;

      // Create large recipe list
      const largeRecipeList = Array.from({ length: 100 }, (_, i) => 
        createMockRecipe({
          id: `recipe-${i}`,
          name: `Recipe ${i}`,
        })
      );

      vi.mocked(vi.importActual('@/hooks/useMockRecipes')).useMockRecipes = () => ({
        data: {
          data: largeRecipeList,
          total_pages: 1,
          count: largeRecipeList.length
        },
        isLoading: false,
        error: null,
        refetch: vi.fn()
      });

      const { unmount } = render(
        <TestWrapper>
          <RecipeList />
        </TestWrapper>
      );

      // Unmount component
      unmount();

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }

      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;

      // Memory increase should be reasonable (less than 10MB)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    });
  });

  describe('Bug #005: Form state not preserved during navigation', () => {
    it('should preserve form data when switching between tabs', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Fill form data
      const nameInput = screen.getByLabelText(/nome da receita/i);
      const descriptionInput = screen.getByLabelText(/descrição/i);

      await user.type(nameInput, 'Test Recipe');
      await user.type(descriptionInput, 'Test Description');

      // Simulate tab switch (blur and focus)
      nameInput.blur();
      nameInput.focus();

      // Data should be preserved
      expect(nameInput).toHaveValue('Test Recipe');
      expect(descriptionInput).toHaveValue('Test Description');
    });
  });

  describe('Bug #006: Accessibility issues with screen readers', () => {
    it('should have proper ARIA labels for all interactive elements', () => {
      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Check for proper labels
      expect(screen.getByLabelText(/nome da receita/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/descrição/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/porções/i)).toBeInTheDocument();

      // Check for proper button labels
      expect(screen.getByRole('button', { name: /criar receita/i })).toBeInTheDocument();
    });

    it('should announce form validation errors to screen readers', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      const submitButton = screen.getByRole('button', { name: /criar receita/i });
      await user.click(submitButton);

      // Error messages should have proper ARIA attributes
      await waitFor(() => {
        const errorMessage = screen.getByText(/nome é obrigatório/i);
        expect(errorMessage).toBeInTheDocument();
        expect(errorMessage.closest('[role="alert"]')).toBeInTheDocument();
      });
    });
  });

  describe('Bug #007: Performance issues with cost calculator', () => {
    it('should not cause excessive re-renders when ingredients change', async () => {
      const user = userEvent.setup();
      let renderCount = 0;

      const TestCostCalculator = (props: any) => {
        renderCount++;
        return <CostCalculator {...props} />;
      };

      const ingredients = [
        {
          ingredient_id: 'ing-1',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      const { rerender } = render(
        <TestWrapper>
          <TestCostCalculator 
            ingredients={ingredients}
            servings={8}
          />
        </TestWrapper>
      );

      const initialRenderCount = renderCount;

      // Change servings multiple times
      for (let i = 0; i < 5; i++) {
        rerender(
          <TestWrapper>
            <TestCostCalculator 
              ingredients={ingredients}
              servings={8 + i}
            />
          </TestWrapper>
        );
      }

      // Should not cause excessive re-renders (max 2x the number of changes)
      expect(renderCount - initialRenderCount).toBeLessThanOrEqual(10);
    });
  });

  describe('Bug #008: Data sanitization issues', () => {
    it('should sanitize user input to prevent XSS', () => {
      const maliciousInput = '<script>alert("xss")</script>Recipe Name';
      const sanitized = BugFixer.sanitizeUserInput(maliciousInput);

      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('</script>');
      expect(sanitized).toBe('alert("xss")Recipe Name');
    });

    it('should handle extremely long input strings', () => {
      const longInput = 'a'.repeat(2000);
      const sanitized = BugFixer.sanitizeUserInput(longInput);

      expect(sanitized.length).toBeLessThanOrEqual(1000);
    });

    it('should normalize whitespace in user input', () => {
      const messyInput = '  Recipe   Name  \n\n  with   spaces  ';
      const sanitized = BugFixer.sanitizeUserInput(messyInput);

      expect(sanitized).toBe('Recipe Name with spaces');
    });
  });

  describe('Bug #009: Race conditions in async operations', () => {
    it('should handle rapid form submissions gracefully', async () => {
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

      const addIngredientButton = screen.getByText(/adicionar ingrediente/i);
      await user.click(addIngredientButton);

      const submitButton = screen.getByRole('button', { name: /criar receita/i });

      // Rapid submissions
      await user.click(submitButton);
      await user.click(submitButton);
      await user.click(submitButton);

      // Should only submit once
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Bug #010: Keyboard navigation issues', () => {
    it('should maintain proper tab order in forms', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <RecipeForm onSubmit={vi.fn()} />
        </TestWrapper>
      );

      // Tab through form elements
      await user.tab();
      expect(screen.getByLabelText(/nome da receita/i)).toHaveFocus();

      await user.tab();
      expect(screen.getByLabelText(/descrição/i)).toHaveFocus();

      await user.tab();
      expect(screen.getByRole('combobox', { name: /categoria/i })).toHaveFocus();
    });

    it('should handle Enter key in form fields correctly', async () => {
      const user = userEvent.setup();
      const mockOnSubmit = vi.fn();

      render(
        <TestWrapper>
          <RecipeForm onSubmit={mockOnSubmit} />
        </TestWrapper>
      );

      const nameInput = screen.getByLabelText(/nome da receita/i);
      await user.type(nameInput, 'Test Recipe');

      // Enter in text field should not submit form
      await user.keyboard('{Enter}');
      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Bug Detection Integration', () => {
    it('should detect and report data validation issues', () => {
      const invalidRecipe = createMockRecipe({
        name: '',
        servings: 0,
        total_cost: -10,
        cost_per_serving: 5 // Inconsistent with total_cost/servings
      });

      const issues = BugDetector.detectRecipeDataIssues(invalidRecipe);

      expect(issues).toHaveLength(4);
      expect(issues.some(issue => issue.field === 'name')).toBe(true);
      expect(issues.some(issue => issue.field === 'servings')).toBe(true);
      expect(issues.some(issue => issue.field === 'total_cost')).toBe(true);
      expect(issues.some(issue => issue.field === 'cost_per_serving')).toBe(true);
    });

    it('should detect accessibility issues in components', () => {
      const { container } = render(
        <div>
          <img src="test.jpg" /> {/* Missing alt text */}
          <input type="text" /> {/* Missing label */}
          <button style={{ outline: 'none' }}>Test</button> {/* Missing focus indicator */}
        </div>
      );

      const issues = BugDetector.detectAccessibilityIssues(container);

      expect(issues.length).toBeGreaterThan(0);
      expect(issues.some(issue => issue.message.includes('alt'))).toBe(true);
      expect(issues.some(issue => issue.message.includes('rótulo'))).toBe(true);
    });
  });

  describe('System Health Monitoring', () => {
    it('should track and report system health metrics', async () => {
      // Simulate some issues
      BugDetector.detectPerformanceIssues('TestComponent', 50);
      BugDetector.detectMemoryLeaks('TestComponent', 60 * 1024 * 1024);

      const { SystemHealthChecker } = await import('@/utils/bugFixUtils');
      const health = await SystemHealthChecker.runHealthCheck();

      expect(health.status).toBe('warning');
      expect(health.issues.length).toBeGreaterThan(0);
      expect(health.performance.averageRenderTime).toBeGreaterThan(0);
    });
  });
});