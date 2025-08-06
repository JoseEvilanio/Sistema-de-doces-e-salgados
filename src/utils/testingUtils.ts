// Comprehensive testing utilities for final testing and bug detection
import { Recipe, RecipeFormData, Ingredient } from '@/types/recipe';

// Test data generators
export const TestDataGenerators = {
  // Generate test recipe data
  generateRecipe(overrides: Partial<Recipe> = {}): Recipe {
    const baseRecipe: Recipe = {
      id: `test-recipe-${Date.now()}`,
      name: 'Receita de Teste',
      description: 'Uma receita criada para testes automatizados',
      servings: 4,
      prep_time: 30,
      cook_time: 45,
      difficulty: 'medio',
      instructions: 'Instruções de teste para a receita',
      cost_per_serving: 12.50,
      total_cost: 50.00,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      user_id: 'test-user-id',
      category_id: 'test-category-id',
      category: {
        id: 'test-category-id',
        name: 'Categoria de Teste',
        description: 'Categoria para testes',
        created_at: new Date().toISOString(),
        user_id: 'test-user-id'
      },
      ingredients: [
        {
          id: 'test-ingredient-1',
          recipe_id: `test-recipe-${Date.now()}`,
          ingredient_id: 'ingredient-1',
          quantity: 2,
          unit: 'xícaras',
          ingredient: {
            id: 'ingredient-1',
            name: 'Farinha de Trigo',
            unit: 'kg',
            cost_per_unit: 5.00,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            user_id: 'test-user-id'
          }
        }
      ]
    };

    return { ...baseRecipe, ...overrides };
  },

  // Generate test ingredient data
  generateIngredient(overrides: Partial<Ingredient> = {}): Ingredient {
    const baseIngredient: Ingredient = {
      id: `test-ingredient-${Date.now()}`,
      name: 'Ingrediente de Teste',
      unit: 'kg',
      cost_per_unit: 10.00,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      user_id: 'test-user-id'
    };

    return { ...baseIngredient, ...overrides };
  },

  // Generate test form data
  generateRecipeFormData(overrides: Partial<RecipeFormData> = {}): RecipeFormData {
    const baseFormData: RecipeFormData = {
      name: 'Nova Receita de Teste',
      description: 'Descrição da receita de teste',
      servings: 6,
      prep_time: 20,
      cook_time: 30,
      difficulty: 'facil',
      instructions: 'Instruções detalhadas da receita de teste',
      category_id: 'test-category-id',
      ingredients: [
        {
          ingredient_id: 'ingredient-1',
          quantity: 1,
          unit: 'kg'
        }
      ]
    };

    return { ...baseFormData, ...overrides };
  },

  // Generate multiple test recipes
  generateRecipes(count: number, overrides: Partial<Recipe> = {}): Recipe[] {
    return Array.from({ length: count }, (_, index) => 
      this.generateRecipe({
        ...overrides,
        id: `test-recipe-${index + 1}`,
        name: `Receita de Teste ${index + 1}`,
        cost_per_serving: 10 + (index * 2.5)
      })
    );
  }
};

// Validation utilities
export const ValidationUtils = {
  // Validate recipe data structure
  validateRecipe(recipe: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!recipe) {
      errors.push('Recipe object is null or undefined');
      return { isValid: false, errors };
    }

    // Required fields
    if (!recipe.id) errors.push('Recipe ID is required');
    if (!recipe.name || typeof recipe.name !== 'string') errors.push('Recipe name is required and must be a string');
    if (!recipe.servings || typeof recipe.servings !== 'number' || recipe.servings <= 0) {
      errors.push('Servings must be a positive number');
    }
    if (!recipe.user_id) errors.push('User ID is required');

    // Optional but typed fields
    if (recipe.prep_time !== undefined && (typeof recipe.prep_time !== 'number' || recipe.prep_time < 0)) {
      errors.push('Prep time must be a non-negative number');
    }
    if (recipe.cook_time !== undefined && (typeof recipe.cook_time !== 'number' || recipe.cook_time < 0)) {
      errors.push('Cook time must be a non-negative number');
    }
    if (recipe.difficulty && !['facil', 'medio', 'dificil'].includes(recipe.difficulty)) {
      errors.push('Difficulty must be one of: facil, medio, dificil');
    }

    // Cost validation
    if (recipe.cost_per_serving !== undefined) {
      if (typeof recipe.cost_per_serving !== 'number' || recipe.cost_per_serving < 0) {
        errors.push('Cost per serving must be a non-negative number');
      }
    }

    // Ingredients validation
    if (recipe.ingredients && Array.isArray(recipe.ingredients)) {
      recipe.ingredients.forEach((ingredient: any, index: number) => {
        if (!ingredient.ingredient_id) {
          errors.push(`Ingredient ${index + 1}: ingredient_id is required`);
        }
        if (!ingredient.quantity || typeof ingredient.quantity !== 'number' || ingredient.quantity <= 0) {
          errors.push(`Ingredient ${index + 1}: quantity must be a positive number`);
        }
        if (!ingredient.unit || typeof ingredient.unit !== 'string') {
          errors.push(`Ingredient ${index + 1}: unit is required and must be a string`);
        }
      });
    }

    return { isValid: errors.length === 0, errors };
  },

  // Validate form data
  validateFormData(formData: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!formData) {
      errors.push('Form data is null or undefined');
      return { isValid: false, errors };
    }

    // Required fields
    if (!formData.name || formData.name.trim().length === 0) {
      errors.push('Recipe name is required');
    }
    if (!formData.servings || formData.servings <= 0) {
      errors.push('Servings must be a positive number');
    }
    if (!formData.ingredients || !Array.isArray(formData.ingredients) || formData.ingredients.length === 0) {
      errors.push('At least one ingredient is required');
    }

    // Validate ingredients
    if (formData.ingredients && Array.isArray(formData.ingredients)) {
      formData.ingredients.forEach((ingredient: any, index: number) => {
        if (!ingredient.ingredient_id) {
          errors.push(`Ingredient ${index + 1}: Please select an ingredient`);
        }
        if (!ingredient.quantity || ingredient.quantity <= 0) {
          errors.push(`Ingredient ${index + 1}: Quantity must be greater than 0`);
        }
        if (!ingredient.unit || ingredient.unit.trim().length === 0) {
          errors.push(`Ingredient ${index + 1}: Unit is required`);
        }
      });
    }

    return { isValid: errors.length === 0, errors };
  }
};

// Performance testing utilities
export const PerformanceUtils = {
  // Measure function execution time
  async measureExecutionTime<T>(
    name: string, 
    fn: () => Promise<T> | T
  ): Promise<{ result: T; executionTime: number }> {
    const startTime = performance.now();
    const result = await fn();
    const endTime = performance.now();
    const executionTime = endTime - startTime;

    console.log(`[Performance] ${name}: ${executionTime.toFixed(2)}ms`);
    
    return { result, executionTime };
  },

  // Test component render performance
  measureRenderPerformance(componentName: string, renderCount: number = 100) {
    const times: number[] = [];
    
    for (let i = 0; i < renderCount; i++) {
      const startTime = performance.now();
      // Simulate render work
      const endTime = performance.now();
      times.push(endTime - startTime);
    }

    const averageTime = times.reduce((sum, time) => sum + time, 0) / times.length;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);

    console.log(`[Render Performance] ${componentName}:`, {
      average: `${averageTime.toFixed(2)}ms`,
      min: `${minTime.toFixed(2)}ms`,
      max: `${maxTime.toFixed(2)}ms`,
      samples: renderCount
    });

    return { averageTime, minTime, maxTime };
  },

  // Memory usage monitoring
  getMemoryUsage(): { used: number; total: number; percentage: number } | null {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      const used = Math.round(memory.usedJSHeapSize / 1024 / 1024);
      const total = Math.round(memory.totalJSHeapSize / 1024 / 1024);
      const percentage = Math.round((used / total) * 100);

      return { used, total, percentage };
    }
    return null;
  }
};

// Error simulation utilities for testing error handling
export const ErrorSimulation = {
  // Simulate network errors
  simulateNetworkError(errorType: 'timeout' | 'server_error' | 'not_found' | 'unauthorized' = 'server_error') {
    const errors = {
      timeout: new Error('Request timeout'),
      server_error: new Error('Internal server error'),
      not_found: new Error('Resource not found'),
      unauthorized: new Error('Unauthorized access')
    };

    throw errors[errorType];
  },

  // Simulate validation errors
  simulateValidationError(field: string, message: string) {
    const error = new Error(`Validation failed: ${message}`);
    (error as any).field = field;
    (error as any).type = 'validation';
    throw error;
  },

  // Simulate random errors for stress testing
  simulateRandomError(probability: number = 0.1) {
    if (Math.random() < probability) {
      const errorTypes = ['timeout', 'server_error', 'not_found', 'unauthorized'] as const;
      const randomType = errorTypes[Math.floor(Math.random() * errorTypes.length)];
      this.simulateNetworkError(randomType);
    }
  }
};

// Integration testing utilities
export const IntegrationTestUtils = {
  // Test complete recipe creation flow
  async testRecipeCreationFlow(formData: RecipeFormData): Promise<{
    success: boolean;
    errors: string[];
    executionTime: number;
  }> {
    const startTime = performance.now();
    const errors: string[] = [];

    try {
      // Validate form data
      const validation = ValidationUtils.validateFormData(formData);
      if (!validation.isValid) {
        errors.push(...validation.errors);
        return { success: false, errors, executionTime: performance.now() - startTime };
      }

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 100));

      // Simulate cost calculation
      const totalCost = formData.ingredients.reduce((sum, ingredient) => {
        return sum + (ingredient.quantity * 5); // Mock cost calculation
      }, 0);

      console.log(`Recipe creation test completed. Total cost: R$ ${totalCost.toFixed(2)}`);

      return { success: true, errors: [], executionTime: performance.now() - startTime };
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Unknown error');
      return { success: false, errors, executionTime: performance.now() - startTime };
    }
  },

  // Test search and filtering functionality
  async testSearchAndFilter(
    recipes: Recipe[], 
    searchTerm: string, 
    filters: { category?: string; difficulty?: string }
  ): Promise<{
    results: Recipe[];
    executionTime: number;
    resultCount: number;
  }> {
    const startTime = performance.now();

    let filteredRecipes = [...recipes];

    // Apply search
    if (searchTerm) {
      filteredRecipes = filteredRecipes.filter(recipe =>
        recipe.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recipe.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply filters
    if (filters.category) {
      filteredRecipes = filteredRecipes.filter(recipe =>
        recipe.category?.name === filters.category
      );
    }

    if (filters.difficulty) {
      filteredRecipes = filteredRecipes.filter(recipe =>
        recipe.difficulty === filters.difficulty
      );
    }

    const executionTime = performance.now() - startTime;

    console.log(`Search and filter test completed. Found ${filteredRecipes.length} results in ${executionTime.toFixed(2)}ms`);

    return {
      results: filteredRecipes,
      executionTime,
      resultCount: filteredRecipes.length
    };
  },

  // Test cost calculation accuracy
  testCostCalculation(recipe: Recipe): {
    isAccurate: boolean;
    calculatedCost: number;
    expectedCost: number;
    difference: number;
  } {
    // Calculate cost based on ingredients
    const calculatedTotal = recipe.ingredients?.reduce((sum, ingredient) => {
      const ingredientCost = (ingredient.ingredient?.cost_per_unit || 0) * ingredient.quantity;
      return sum + ingredientCost;
    }, 0) || 0;

    const calculatedPerServing = calculatedTotal / recipe.servings;
    const expectedCost = recipe.cost_per_serving;
    const difference = Math.abs(calculatedPerServing - expectedCost);
    const isAccurate = difference < 0.01; // Allow 1 cent difference

    console.log(`Cost calculation test:`, {
      calculated: calculatedPerServing.toFixed(2),
      expected: expectedCost.toFixed(2),
      difference: difference.toFixed(2),
      accurate: isAccurate
    });

    return {
      isAccurate,
      calculatedCost: calculatedPerServing,
      expectedCost,
      difference
    };
  }
};

// Accessibility testing utilities
export const AccessibilityUtils = {
  // Check for missing alt text on images
  checkImageAltText(): string[] {
    const issues: string[] = [];
    const images = document.querySelectorAll('img');
    
    images.forEach((img, index) => {
      if (!img.alt || img.alt.trim() === '') {
        issues.push(`Image ${index + 1} is missing alt text`);
      }
    });

    return issues;
  },

  // Check for proper heading hierarchy
  checkHeadingHierarchy(): string[] {
    const issues: string[] = [];
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let previousLevel = 0;

    headings.forEach((heading, index) => {
      const currentLevel = parseInt(heading.tagName.charAt(1));
      
      if (index === 0 && currentLevel !== 1) {
        issues.push('Page should start with an h1 heading');
      }
      
      if (currentLevel > previousLevel + 1) {
        issues.push(`Heading level jumps from h${previousLevel} to h${currentLevel} (should be sequential)`);
      }
      
      previousLevel = currentLevel;
    });

    return issues;
  },

  // Check for proper ARIA labels
  checkAriaLabels(): string[] {
    const issues: string[] = [];
    
    // Check buttons without accessible names
    const buttons = document.querySelectorAll('button');
    buttons.forEach((button, index) => {
      const hasText = button.textContent?.trim();
      const hasAriaLabel = button.getAttribute('aria-label');
      const hasAriaLabelledBy = button.getAttribute('aria-labelledby');
      
      if (!hasText && !hasAriaLabel && !hasAriaLabelledBy) {
        issues.push(`Button ${index + 1} lacks accessible name`);
      }
    });

    // Check form inputs without labels
    const inputs = document.querySelectorAll('input, select, textarea');
    inputs.forEach((input, index) => {
      const hasLabel = document.querySelector(`label[for="${input.id}"]`);
      const hasAriaLabel = input.getAttribute('aria-label');
      const hasAriaLabelledBy = input.getAttribute('aria-labelledby');
      
      if (!hasLabel && !hasAriaLabel && !hasAriaLabelledBy) {
        issues.push(`Form input ${index + 1} lacks proper label`);
      }
    });

    return issues;
  },

  // Run all accessibility checks
  runAccessibilityAudit(): {
    issues: string[];
    score: number;
    recommendations: string[];
  } {
    const allIssues = [
      ...this.checkImageAltText(),
      ...this.checkHeadingHierarchy(),
      ...this.checkAriaLabels()
    ];

    const totalChecks = 10; // Approximate number of checks
    const score = Math.max(0, Math.round(((totalChecks - allIssues.length) / totalChecks) * 100));

    const recommendations = [
      'Add alt text to all images',
      'Ensure proper heading hierarchy (h1 → h2 → h3)',
      'Provide accessible names for all interactive elements',
      'Use sufficient color contrast (4.5:1 for normal text)',
      'Ensure keyboard navigation works for all functionality'
    ];

    return { issues: allIssues, score, recommendations };
  }
};

// Comprehensive test runner
export const TestRunner = {
  // Run all tests
  async runAllTests(): Promise<{
    passed: number;
    failed: number;
    results: Array<{ name: string; passed: boolean; details: any }>;
  }> {
    const results: Array<{ name: string; passed: boolean; details: any }> = [];

    // Test data validation
    try {
      const testRecipe = TestDataGenerators.generateRecipe();
      const validation = ValidationUtils.validateRecipe(testRecipe);
      results.push({
        name: 'Recipe Validation',
        passed: validation.isValid,
        details: validation
      });
    } catch (error) {
      results.push({
        name: 'Recipe Validation',
        passed: false,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }

    // Test form validation
    try {
      const testFormData = TestDataGenerators.generateRecipeFormData();
      const validation = ValidationUtils.validateFormData(testFormData);
      results.push({
        name: 'Form Validation',
        passed: validation.isValid,
        details: validation
      });
    } catch (error) {
      results.push({
        name: 'Form Validation',
        passed: false,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }

    // Test cost calculation
    try {
      const testRecipe = TestDataGenerators.generateRecipe();
      const costTest = IntegrationTestUtils.testCostCalculation(testRecipe);
      results.push({
        name: 'Cost Calculation',
        passed: costTest.isAccurate,
        details: costTest
      });
    } catch (error) {
      results.push({
        name: 'Cost Calculation',
        passed: false,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }

    // Test accessibility
    try {
      const accessibilityAudit = AccessibilityUtils.runAccessibilityAudit();
      results.push({
        name: 'Accessibility Audit',
        passed: accessibilityAudit.score >= 80,
        details: accessibilityAudit
      });
    } catch (error) {
      results.push({
        name: 'Accessibility Audit',
        passed: false,
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }

    const passed = results.filter(r => r.passed).length;
    const failed = results.filter(r => !r.passed).length;

    console.log(`Test Results: ${passed} passed, ${failed} failed`);
    results.forEach(result => {
      console.log(`${result.passed ? '✅' : '❌'} ${result.name}`, result.details);
    });

    return { passed, failed, results };
  }
};