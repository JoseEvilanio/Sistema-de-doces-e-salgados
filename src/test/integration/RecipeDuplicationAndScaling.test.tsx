// Integration tests for recipe duplication and scaling functionality
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';
import { RecipeScaler } from '@/components/recipes/RecipeScaler';
import { createMockRecipe, createMockIngredient, createMockRecipeCategory } from '@/test/utils';

// Mock services
const mockRecipeService = {
  duplicateRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  getRecipeById: vi.fn(),
};

const mockCostCalculationService = {
  scaleRecipe: vi.fn(),
  calculateRecipeCost: vi.fn(),
  calculateCostPerServing: vi.fn(),
};

vi.mock('@/services/recipeService', () => ({
  RecipeService: mockRecipeService,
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
  createMockIngredient({
    id: 'ing-4',
    name: 'Manteiga',
    unit: 'kg',
    cost_per_unit: 12.00
  })
];

const mockCategory = createMockRecipeCategory({
  id: 'cat-1',
  name: 'Bolos',
  color: '#8B4513'
});

const mockRecipe = createMockRecipe({
  id: 'recipe-1',
  name: 'Bolo de Chocolate Original',
  description: 'Um delicioso bolo de chocolate',
  category: mockCategory,
  difficulty: 'medio',
  prep_time: 30,
  cook_time: 45,
  servings: 8,
  total_cost: 24.00,
  cost_per_serving: 3.00,
  instructions: 'Misture os ingredientes secos. Adicione os líquidos. Asse por 45 minutos.',
  ingredients: [
    {
      id: 'ri-1',
      recipe_id: 'recipe-1',
      ingredient_id: 'ing-1',
      quantity: 0.5,
      unit: 'kg',
      cost: 2.75,
      ingredient: mockIngredients[0]
    },
    {
      id: 'ri-2',
      recipe_id: 'recipe-1',
      ingredient_id: 'ing-2',
      quantity: 0.3,
      unit: 'kg',
      cost: 1.26,
      ingredient: mockIngredients[1]
    },
    {
      id: 'ri-3',
      recipe_id: 'recipe-1',
      ingredient_id: 'ing-3',
      quantity: 4,
      unit: 'unidade',
      cost: 3.00,
      ingredient: mockIngredients[2]
    }
  ]
});

// Mock hooks
vi.mock('@/hooks/useMockRecipes', () => ({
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

describe('Recipe Duplication and Scaling Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default service mocks
    mockCostCalculationService.calculateRecipeCost.mockReturnValue(24.00);
    mockCostCalculationService.calculateCostPerServing.mockReturnValue(3.00);
  });

  describe('Recipe Duplication Flow', () => {
    it('should duplicate recipe with all data and allow editing', async () => {
      const user = userEvent.setup();
      const mockOnDuplicate = vi.fn();
      const mockOnEdit = vi.fn();

      // Mock successful duplication
      const duplicatedRecipe = {
        ...mockRecipe,
        id: 'recipe-duplicate',
        name: 'Bolo de Chocolate Original - Cópia',
        created_at: new Date().toISOString()
      };

      mockRecipeService.duplicateRecipe.mockResolvedValue(duplicatedRecipe);

      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={mockRecipe}
            onEdit={mockOnEdit}
            onDuplicate={mockOnDuplicate}
          />
        </TestWrapper>
      );

      // Find and click duplicate button
      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      // Should call the duplication service
      await waitFor(() => {
        expect(mockRecipeService.duplicateRecipe).toHaveBeenCalledWith('recipe-1');
      });

      // Should call the onDuplicate callback with the new recipe
      await waitFor(() => {
        expect(mockOnDuplicate).toHaveBeenCalledWith(duplicatedRecipe);
      });
    });

    it('should handle duplication with name conflicts', async () => {
      const user = userEvent.setup();
      const mockOnDuplicate = vi.fn();

      // Mock duplication with name conflict resolution
      const duplicatedRecipe = {
        ...mockRecipe,
        id: 'recipe-duplicate-2',
        name: 'Bolo de Chocolate Original - Cópia 2',
      };

      mockRecipeService.duplicateRecipe.mockResolvedValue(duplicatedRecipe);

      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={mockRecipe}
            onDuplicate={mockOnDuplicate}
          />
        </TestWrapper>
      );

      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      await waitFor(() => {
        expect(mockOnDuplicate).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Bolo de Chocolate Original - Cópia 2'
          })
        );
      });
    });

    it('should preserve all recipe data during duplication', async () => {
      const user = userEvent.setup();
      const mockOnDuplicate = vi.fn();

      const duplicatedRecipe = {
        ...mockRecipe,
        id: 'recipe-duplicate',
        name: 'Bolo de Chocolate Original - Cópia',
        ingredients: mockRecipe.ingredients?.map(ing => ({
          ...ing,
          id: `${ing.id}-copy`,
          recipe_id: 'recipe-duplicate'
        }))
      };

      mockRecipeService.duplicateRecipe.mockResolvedValue(duplicatedRecipe);

      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={mockRecipe}
            onDuplicate={mockOnDuplicate}
          />
        </TestWrapper>
      );

      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      await waitFor(() => {
        expect(mockOnDuplicate).toHaveBeenCalledWith(
          expect.objectContaining({
            description: mockRecipe.description,
            category: mockRecipe.category,
            difficulty: mockRecipe.difficulty,
            prep_time: mockRecipe.prep_time,
            cook_time: mockRecipe.cook_time,
            servings: mockRecipe.servings,
            instructions: mockRecipe.instructions,
            ingredients: expect.arrayContaining([
              expect.objectContaining({
                ingredient_id: 'ing-1',
                quantity: 0.5,
                unit: 'kg'
              }),
              expect.objectContaining({
                ingredient_id: 'ing-2',
                quantity: 0.3,
                unit: 'kg'
              }),
              expect.objectContaining({
                ingredient_id: 'ing-3',
                quantity: 4,
                unit: 'unidade'
              })
            ])
          })
        );
      });
    });

    it('should handle duplication errors gracefully', async () => {
      const user = userEvent.setup();
      const mockOnDuplicate = vi.fn();
      const mockOnError = vi.fn();

      // Mock duplication error
      mockRecipeService.duplicateRecipe.mockRejectedValue(new Error('Duplication failed'));

      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={mockRecipe}
            onDuplicate={mockOnDuplicate}
            onError={mockOnError}
          />
        </TestWrapper>
      );

      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      await waitFor(() => {
        expect(mockRecipeService.duplicateRecipe).toHaveBeenCalled();
      });

      // Should not call onDuplicate on error
      expect(mockOnDuplicate).not.toHaveBeenCalled();

      // Error should be handled (in real implementation, would show error message)
      // The button should remain functional
      expect(duplicateButton).not.toBeDisabled();
    });
  });

  describe('Recipe Scaling Flow', () => {
    it('should scale recipe ingredients and recalculate costs', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      // Mock scaled recipe
      const scaledRecipe = {
        ...mockRecipe,
        servings: 12, // Scaled from 8 to 12 (1.5x)
        total_cost: 36.00, // 24.00 * 1.5
        cost_per_serving: 3.00, // Same per serving
        ingredients: mockRecipe.ingredients?.map(ing => ({
          ...ing,
          quantity: ing.quantity * 1.5,
          cost: ing.cost * 1.5
        }))
      };

      mockCostCalculationService.scaleRecipe.mockReturnValue(scaledRecipe);
      mockCostCalculationService.calculateRecipeCost.mockReturnValue(36.00);
      mockCostCalculationService.calculateCostPerServing.mockReturnValue(3.00);

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={mockRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      // Find servings input and change it
      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '12');

      // Should trigger scaling calculation
      await waitFor(() => {
        expect(mockCostCalculationService.scaleRecipe).toHaveBeenCalledWith(mockRecipe, 12);
      });

      // Should show scaled ingredients
      await waitFor(() => {
        // Farinha: 0.5kg * 1.5 = 0.75kg
        expect(screen.getByText('0.75 kg')).toBeInTheDocument();
        // Açúcar: 0.3kg * 1.5 = 0.45kg
        expect(screen.getByText('0.45 kg')).toBeInTheDocument();
        // Ovos: 4 * 1.5 = 6
        expect(screen.getByText('6 unidade')).toBeInTheDocument();
      });

      // Should show updated costs
      expect(screen.getByText('R$ 36,00')).toBeInTheDocument(); // Total cost
      expect(screen.getByText('R$ 3,00')).toBeInTheDocument(); // Cost per serving

      // Should call onChange callback
      expect(mockOnScaleChange).toHaveBeenCalledWith(scaledRecipe);
    });

    it('should handle fractional scaling accurately', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      // Scale down to 4 servings (0.5x)
      const scaledRecipe = {
        ...mockRecipe,
        servings: 4,
        total_cost: 12.00,
        cost_per_serving: 3.00,
        ingredients: mockRecipe.ingredients?.map(ing => ({
          ...ing,
          quantity: ing.quantity * 0.5,
          cost: ing.cost * 0.5
        }))
      };

      mockCostCalculationService.scaleRecipe.mockReturnValue(scaledRecipe);

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={mockRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '4');

      await waitFor(() => {
        expect(mockCostCalculationService.scaleRecipe).toHaveBeenCalledWith(mockRecipe, 4);
      });

      // Should show scaled ingredients with proper precision
      await waitFor(() => {
        // Farinha: 0.5kg * 0.5 = 0.25kg
        expect(screen.getByText('0.25 kg')).toBeInTheDocument();
        // Açúcar: 0.3kg * 0.5 = 0.15kg
        expect(screen.getByText('0.15 kg')).toBeInTheDocument();
        // Ovos: 4 * 0.5 = 2
        expect(screen.getByText('2 unidade')).toBeInTheDocument();
      });
    });

    it('should handle unit conversions during scaling', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      // Mock recipe with ingredients that might need unit conversion
      const recipeWithConversions = {
        ...mockRecipe,
        ingredients: [
          {
            id: 'ri-1',
            recipe_id: 'recipe-1',
            ingredient_id: 'ing-1',
            quantity: 500, // 500g
            unit: 'g',
            cost: 2.75,
            ingredient: { ...mockIngredients[0], unit: 'kg' } // Base unit is kg
          }
        ]
      };

      // Scale to 16 servings (2x) - 500g becomes 1000g = 1kg
      const scaledRecipe = {
        ...recipeWithConversions,
        servings: 16,
        ingredients: [
          {
            id: 'ri-1',
            recipe_id: 'recipe-1',
            ingredient_id: 'ing-1',
            quantity: 1, // Converted to 1kg
            unit: 'kg',
            cost: 5.50,
            ingredient: mockIngredients[0]
          }
        ]
      };

      mockCostCalculationService.scaleRecipe.mockReturnValue(scaledRecipe);

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={recipeWithConversions}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '16');

      await waitFor(() => {
        // Should show converted unit
        expect(screen.getByText('1 kg')).toBeInTheDocument();
      });
    });

    it('should provide scaling warnings for very small quantities', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      // Scale down to 1 serving (0.125x from 8)
      const scaledRecipe = {
        ...mockRecipe,
        servings: 1,
        ingredients: mockRecipe.ingredients?.map(ing => ({
          ...ing,
          quantity: ing.quantity * 0.125,
          cost: ing.cost * 0.125
        }))
      };

      mockCostCalculationService.scaleRecipe.mockReturnValue(scaledRecipe);

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={mockRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '1');

      await waitFor(() => {
        // Should show very small quantities
        // Farinha: 0.5 * 0.125 = 0.0625kg = 62.5g
        expect(screen.getByText('0.0625 kg')).toBeInTheDocument();
      });

      // Should show warning about precision
      expect(screen.getByText(/atenção.*quantidades muito pequenas/i)).toBeInTheDocument();
    });

    it('should reset scaling to original recipe', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={mockRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      // Scale to different amount first
      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '12');

      // Reset to original
      const resetButton = screen.getByRole('button', { name: /resetar.*original/i });
      await user.click(resetButton);

      // Should reset to original servings
      expect(servingsInput).toHaveValue(8);

      // Should call onChange with original recipe
      await waitFor(() => {
        expect(mockOnScaleChange).toHaveBeenCalledWith(mockRecipe);
      });
    });

    it('should handle invalid scaling inputs', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={mockRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);

      // Try zero servings
      await user.clear(servingsInput);
      await user.type(servingsInput, '0');

      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText(/deve servir pelo menos 1 pessoa/i)).toBeInTheDocument();
      });

      // Should not call scaling service
      expect(mockCostCalculationService.scaleRecipe).not.toHaveBeenCalledWith(mockRecipe, 0);

      // Try negative servings
      await user.clear(servingsInput);
      await user.type(servingsInput, '-5');

      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText(/deve servir pelo menos 1 pessoa/i)).toBeInTheDocument();
      });
    });
  });

  describe('Integration Between Duplication and Scaling', () => {
    it('should allow scaling a duplicated recipe', async () => {
      const user = userEvent.setup();
      const mockOnDuplicate = vi.fn();
      const mockOnScaleChange = vi.fn();

      // First duplicate the recipe
      const duplicatedRecipe = {
        ...mockRecipe,
        id: 'recipe-duplicate',
        name: 'Bolo de Chocolate Original - Cópia'
      };

      mockRecipeService.duplicateRecipe.mockResolvedValue(duplicatedRecipe);

      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={mockRecipe}
            onDuplicate={mockOnDuplicate}
          />
        </TestWrapper>
      );

      // Duplicate the recipe
      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      await waitFor(() => {
        expect(mockOnDuplicate).toHaveBeenCalledWith(duplicatedRecipe);
      });

      // Now render the scaler with the duplicated recipe
      const { rerender } = render(
        <TestWrapper>
          <RecipeScaler 
            recipe={duplicatedRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      // Scale the duplicated recipe
      const scaledDuplicatedRecipe = {
        ...duplicatedRecipe,
        servings: 16,
        total_cost: 48.00,
        ingredients: duplicatedRecipe.ingredients?.map(ing => ({
          ...ing,
          quantity: ing.quantity * 2,
          cost: ing.cost * 2
        }))
      };

      mockCostCalculationService.scaleRecipe.mockReturnValue(scaledDuplicatedRecipe);

      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '16');

      await waitFor(() => {
        expect(mockCostCalculationService.scaleRecipe).toHaveBeenCalledWith(duplicatedRecipe, 16);
      });

      expect(mockOnScaleChange).toHaveBeenCalledWith(scaledDuplicatedRecipe);
    });

    it('should maintain recipe identity through duplication and scaling', async () => {
      const user = userEvent.setup();
      const mockOnDuplicate = vi.fn();
      const mockOnScaleChange = vi.fn();

      const duplicatedRecipe = {
        ...mockRecipe,
        id: 'recipe-duplicate',
        name: 'Bolo de Chocolate Original - Cópia'
      };

      mockRecipeService.duplicateRecipe.mockResolvedValue(duplicatedRecipe);

      render(
        <TestWrapper>
          <RecipeDetails 
            recipe={mockRecipe}
            onDuplicate={mockOnDuplicate}
          />
        </TestWrapper>
      );

      const duplicateButton = screen.getByRole('button', { name: /duplicar/i });
      await user.click(duplicateButton);

      await waitFor(() => {
        expect(mockOnDuplicate).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 'recipe-duplicate',
            name: 'Bolo de Chocolate Original - Cópia',
            // Should preserve all other properties
            description: mockRecipe.description,
            instructions: mockRecipe.instructions,
            category: mockRecipe.category
          })
        );
      });
    });
  });

  describe('Performance and User Experience', () => {
    it('should handle rapid scaling changes smoothly', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={mockRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);

      // Rapid changes
      await user.clear(servingsInput);
      await user.type(servingsInput, '4', { delay: 10 });
      await user.clear(servingsInput);
      await user.type(servingsInput, '12', { delay: 10 });
      await user.clear(servingsInput);
      await user.type(servingsInput, '6', { delay: 10 });

      // Should handle all changes
      await waitFor(() => {
        expect(mockCostCalculationService.scaleRecipe).toHaveBeenCalledWith(mockRecipe, 6);
      });

      // Should remain responsive
      expect(servingsInput).toHaveValue(6);
    });

    it('should provide immediate visual feedback during scaling', async () => {
      const user = userEvent.setup();
      const mockOnScaleChange = vi.fn();

      const scaledRecipe = {
        ...mockRecipe,
        servings: 10,
        total_cost: 30.00,
        cost_per_serving: 3.00
      };

      mockCostCalculationService.scaleRecipe.mockReturnValue(scaledRecipe);

      render(
        <TestWrapper>
          <RecipeScaler 
            recipe={mockRecipe}
            onScaleChange={mockOnScaleChange}
          />
        </TestWrapper>
      );

      const servingsInput = screen.getByLabelText(/nova quantidade.*porções/i);
      await user.clear(servingsInput);
      await user.type(servingsInput, '10');

      // Should immediately show updated costs
      await waitFor(() => {
        expect(screen.getByText('R$ 30,00')).toBeInTheDocument();
      });

      // Should show scaling factor
      expect(screen.getByText(/fator de escala.*1\.25x/i)).toBeInTheDocument();
    });
  });
});