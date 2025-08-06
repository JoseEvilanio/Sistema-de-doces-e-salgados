// Component tests for CostCalculator
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { CostCalculator } from '../CostCalculator';
import { createMockIngredient } from '@/test/utils';
import { RecipeFormIngredient } from '@/types/recipe';

// Mock the hooks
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

const mockUseAllIngredients = vi.fn();
vi.mock('@/hooks/useMockRecipes', () => ({
  useMockAllIngredients: () => mockUseAllIngredients()
}));

// Mock utility functions
vi.mock('@/utils/costUtils', () => ({
  calculateIngredientCost: (ingredient: any, quantity: number, unit: string) => {
    // Simple mock calculation: cost_per_unit * quantity
    return ingredient.cost_per_unit * quantity;
  },
  generateCostBreakdown: vi.fn(),
  calculateSuggestedPrice: (costPerServing: number, profitMargin: number) => {
    return costPerServing * (1 + profitMargin / 100);
  },
  formatCurrency: (value: number) => `R$ ${value.toFixed(2)}`,
  formatPercentage: (value: number, decimals = 0) => `${value.toFixed(decimals)}%`
}));

describe('CostCalculator', () => {
  const mockOnCostChange = vi.fn();

  const defaultProps = {
    ingredients: [] as RecipeFormIngredient[],
    servings: 12,
    profitMargin: 200,
    onCostChange: mockOnCostChange
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAllIngredients.mockReturnValue({
      data: mockIngredients,
      isLoading: false
    });
  });

  describe('Rendering', () => {
    it('should render cost calculator with header', () => {
      render(<CostCalculator {...defaultProps} />);

      expect(screen.getByText('Análise de Custos')).toBeInTheDocument();
      expect(screen.getByText('Custo Total')).toBeInTheDocument();
      expect(screen.getByText('Custo/Porção')).toBeInTheDocument();
      expect(screen.getByText('Preço Sugerido')).toBeInTheDocument();
      expect(screen.getByText('Lucro Total')).toBeInTheDocument();
    });

    it('should render empty state when no ingredients', () => {
      render(<CostCalculator {...defaultProps} />);

      expect(screen.getByText('Adicione ingredientes para ver o breakdown de custos')).toBeInTheDocument();
      expect(screen.getByText('R$ 0,00')).toBeInTheDocument(); // Total cost
    });

    it('should render loading state', () => {
      mockUseAllIngredients.mockReturnValue({
        data: [],
        isLoading: true
      });

      render(<CostCalculator {...defaultProps} />);

      expect(screen.getByText('Calculando custos...')).toBeInTheDocument();
    });
  });

  describe('Cost Calculations', () => {
    const sampleIngredients: RecipeFormIngredient[] = [
      {
        ingredient_id: 'ing-1',
        quantity: 0.5,
        unit: 'kg',
        notes: ''
      },
      {
        ingredient_id: 'ing-2',
        quantity: 0.3,
        unit: 'kg',
        notes: ''
      },
      {
        ingredient_id: 'ing-3',
        quantity: 4,
        unit: 'unidade',
        notes: ''
      }
    ];

    it('should calculate total cost correctly', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      // Expected calculation:
      // Farinha: 5.50 * 0.5 = 2.75
      // Açúcar: 4.20 * 0.3 = 1.26
      // Ovos: 0.75 * 4 = 3.00
      // Total: 7.01
      expect(screen.getByText('R$ 7,01')).toBeInTheDocument();
    });

    it('should calculate cost per serving correctly', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={12}
        />
      );

      // Total cost: 7.01, Servings: 12
      // Cost per serving: 7.01 / 12 = 0.58
      expect(screen.getByText('R$ 0,58')).toBeInTheDocument();
    });

    it('should calculate suggested price with profit margin', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={12}
          profitMargin={200}
        />
      );

      // Cost per serving: 0.58
      // With 200% margin: 0.58 * 3 = 1.75
      expect(screen.getByText('R$ 1,75')).toBeInTheDocument();
    });

    it('should calculate total profit correctly', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={12}
          profitMargin={200}
        />
      );

      // Profit per serving: 1.75 - 0.58 = 1.17
      // Total profit: 1.17 * 12 = 14.04
      expect(screen.getByText('R$ 14,04')).toBeInTheDocument();
    });

    it('should handle zero servings gracefully', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={0}
        />
      );

      // Should not crash and should show total cost as cost per serving
      expect(screen.getByText('R$ 7,01')).toBeInTheDocument();
    });

    it('should call onCostChange when costs are calculated', async () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={12}
        />
      );

      await waitFor(() => {
        expect(mockOnCostChange).toHaveBeenCalledWith(7.01, 0.58);
      });
    });

    it('should recalculate when ingredients change', async () => {
      const { rerender } = render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      // Add another ingredient
      const newIngredients = [
        ...sampleIngredients,
        {
          ingredient_id: 'ing-4',
          quantity: 0.1,
          unit: 'kg',
          notes: ''
        }
      ];

      rerender(
        <CostCalculator 
          {...defaultProps} 
          ingredients={newIngredients}
        />
      );

      // New total: 7.01 + (12.00 * 0.1) = 8.21
      await waitFor(() => {
        expect(screen.getByText('R$ 8,21')).toBeInTheDocument();
      });
    });

    it('should recalculate when servings change', async () => {
      const { rerender } = render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={12}
        />
      );

      rerender(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={6}
        />
      );

      // New cost per serving: 7.01 / 6 = 1.17
      await waitFor(() => {
        expect(screen.getByText('R$ 1,17')).toBeInTheDocument();
      });
    });
  });

  describe('Cost Breakdown', () => {
    const sampleIngredients: RecipeFormIngredient[] = [
      {
        ingredient_id: 'ing-1',
        quantity: 0.5,
        unit: 'kg',
        notes: ''
      },
      {
        ingredient_id: 'ing-2',
        quantity: 0.3,
        unit: 'kg',
        notes: ''
      }
    ];

    it('should display ingredient breakdown', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      expect(screen.getByText('Breakdown por Ingrediente')).toBeInTheDocument();
      expect(screen.getByText('Farinha de Trigo')).toBeInTheDocument();
      expect(screen.getByText('Açúcar')).toBeInTheDocument();
    });

    it('should show ingredient quantities and units', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      expect(screen.getByText('0.5 kg')).toBeInTheDocument();
      expect(screen.getByText('0.3 kg')).toBeInTheDocument();
    });

    it('should show cost per unit for each ingredient', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      expect(screen.getByText('R$ 5,50/kg')).toBeInTheDocument();
      expect(screen.getByText('R$ 4,20/kg')).toBeInTheDocument();
    });

    it('should show individual ingredient costs', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      expect(screen.getByText('R$ 2,75')).toBeInTheDocument(); // Farinha: 5.50 * 0.5
      expect(screen.getByText('R$ 1,26')).toBeInTheDocument(); // Açúcar: 4.20 * 0.3
    });

    it('should show percentage breakdown', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      // Farinha: 2.75 / 4.01 = 68.6%
      // Açúcar: 1.26 / 4.01 = 31.4%
      expect(screen.getByText('69%')).toBeInTheDocument();
      expect(screen.getByText('31%')).toBeInTheDocument();
    });

    it('should sort ingredients by cost (highest first)', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      const ingredientElements = screen.getAllByText(/R\$ \d+,\d+$/);
      const costs = ingredientElements.map(el => el.textContent);
      
      // Should be sorted: R$ 2,75 (Farinha) then R$ 1,26 (Açúcar)
      expect(costs[0]).toBe('R$ 2,75');
      expect(costs[1]).toBe('R$ 1,26');
    });
  });

  describe('Missing Ingredients', () => {
    it('should show warning for missing ingredients', () => {
      const ingredientsWithMissing: RecipeFormIngredient[] = [
        {
          ingredient_id: 'missing-ingredient',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={ingredientsWithMissing}
        />
      );

      expect(screen.getByText(/alguns ingredientes não foram encontrados/i)).toBeInTheDocument();
    });

    it('should exclude missing ingredients from calculations', () => {
      const ingredientsWithMissing: RecipeFormIngredient[] = [
        {
          ingredient_id: 'ing-1',
          quantity: 0.5,
          unit: 'kg',
          notes: ''
        },
        {
          ingredient_id: 'missing-ingredient',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={ingredientsWithMissing}
        />
      );

      // Should only calculate cost for existing ingredient
      // Farinha: 5.50 * 0.5 = 2.75
      expect(screen.getByText('R$ 2,75')).toBeInTheDocument();
    });
  });

  describe('Profitability Insights', () => {
    const sampleIngredients: RecipeFormIngredient[] = [
      {
        ingredient_id: 'ing-1',
        quantity: 0.5,
        unit: 'kg',
        notes: ''
      }
    ];

    it('should show profitability insights when there are costs', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      expect(screen.getByText('Insights de Rentabilidade')).toBeInTheDocument();
      expect(screen.getByText('Margem de Contribuição')).toBeInTheDocument();
      expect(screen.getByText('ROI por Receita')).toBeInTheDocument();
    });

    it('should show optimization tips', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      expect(screen.getByText('💡 Dica de Otimização')).toBeInTheDocument();
    });

    it('should show tip for expensive ingredients', () => {
      const expensiveIngredients: RecipeFormIngredient[] = [
        {
          ingredient_id: 'ing-4', // Manteiga - expensive
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={expensiveIngredients}
        />
      );

      // Since Manteiga is 100% of the cost, should show expensive ingredient tip
      expect(screen.getByText(/representa.*do custo/)).toBeInTheDocument();
    });

    it('should show tip for many ingredients', () => {
      const manyIngredients: RecipeFormIngredient[] = Array.from({ length: 12 }, (_, i) => ({
        ingredient_id: `ing-${i + 1}`,
        quantity: 0.1,
        unit: 'kg',
        notes: ''
      }));

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={manyIngredients}
        />
      );

      expect(screen.getByText(/muitos ingredientes.*considere simplificar/i)).toBeInTheDocument();
    });

    it('should show balanced cost tip', () => {
      const balancedIngredients: RecipeFormIngredient[] = [
        {
          ingredient_id: 'ing-1',
          quantity: 0.3,
          unit: 'kg',
          notes: ''
        },
        {
          ingredient_id: 'ing-2',
          quantity: 0.4,
          unit: 'kg',
          notes: ''
        },
        {
          ingredient_id: 'ing-3',
          quantity: 2,
          unit: 'unidade',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={balancedIngredients}
        />
      );

      expect(screen.getByText(/custos estão bem distribuídos/i)).toBeInTheDocument();
    });
  });

  describe('Custom Props', () => {
    it('should apply custom className', () => {
      render(
        <CostCalculator 
          {...defaultProps} 
          className="custom-class"
        />
      );

      const card = screen.getByText('Análise de Custos').closest('.card');
      expect(card).toHaveClass('custom-class');
    });

    it('should use custom profit margin', () => {
      const sampleIngredients: RecipeFormIngredient[] = [
        {
          ingredient_id: 'ing-1',
          quantity: 0.5,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
          servings={12}
          profitMargin={150}
        />
      );

      // Cost per serving: 2.75 / 12 = 0.23
      // With 150% margin: 0.23 * 2.5 = 0.57
      expect(screen.getByText('R$ 0,57')).toBeInTheDocument();
      expect(screen.getByText('150% margem')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty ingredients array', () => {
      render(<CostCalculator {...defaultProps} ingredients={[]} />);

      expect(screen.getByText('R$ 0,00')).toBeInTheDocument();
      expect(screen.getByText('Adicione ingredientes para ver o breakdown de custos')).toBeInTheDocument();
    });

    it('should handle ingredients with zero cost', () => {
      const zeroIngredients = [
        createMockIngredient({
          id: 'ing-zero',
          name: 'Free Ingredient',
          cost_per_unit: 0
        })
      ];

      mockUseAllIngredients.mockReturnValue({
        data: zeroIngredients,
        isLoading: false
      });

      const ingredients: RecipeFormIngredient[] = [
        {
          ingredient_id: 'ing-zero',
          quantity: 1,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={ingredients}
        />
      );

      expect(screen.getByText('R$ 0,00')).toBeInTheDocument();
    });

    it('should handle very large numbers', () => {
      const expensiveIngredients = [
        createMockIngredient({
          id: 'ing-expensive',
          name: 'Expensive Ingredient',
          cost_per_unit: 999.99
        })
      ];

      mockUseAllIngredients.mockReturnValue({
        data: expensiveIngredients,
        isLoading: false
      });

      const ingredients: RecipeFormIngredient[] = [
        {
          ingredient_id: 'ing-expensive',
          quantity: 10,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={ingredients}
        />
      );

      // Should handle large numbers without crashing
      expect(screen.getByText('R$ 9999,90')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper heading structure', () => {
      render(<CostCalculator {...defaultProps} />);

      expect(screen.getByRole('heading', { name: /análise de custos/i })).toBeInTheDocument();
    });

    it('should have descriptive text for screen readers', () => {
      const sampleIngredients: RecipeFormIngredient[] = [
        {
          ingredient_id: 'ing-1',
          quantity: 0.5,
          unit: 'kg',
          notes: ''
        }
      ];

      render(
        <CostCalculator 
          {...defaultProps} 
          ingredients={sampleIngredients}
        />
      );

      // Check for descriptive labels
      expect(screen.getByText('Custo Total')).toBeInTheDocument();
      expect(screen.getByText('Custo/Porção')).toBeInTheDocument();
      expect(screen.getByText('por unidade')).toBeInTheDocument();
    });
  });
});