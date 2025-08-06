// Test utilities and helpers
import { vi } from 'vitest';
import { Recipe, Ingredient, RecipeCategory, RecipeIngredient } from '@/types/recipe';

// Mock data generators
export const createMockRecipe = (overrides: Partial<Recipe> = {}): Recipe => ({
  id: 'recipe-1',
  user_id: 'user-1',
  name: 'Cupcake de Chocolate',
  description: 'Delicioso cupcake de chocolate com cobertura',
  category_id: 'category-1',
  prep_time: 30,
  cook_time: 25,
  total_time: 55,
  servings: 12,
  difficulty: 'medio',
  instructions: '1. Pré-aqueça o forno\n2. Misture os ingredientes\n3. Asse por 25 minutos',
  notes: 'Pode ser congelado por até 3 meses',
  image_url: 'https://example.com/cupcake.jpg',
  total_cost: 15.50,
  cost_per_serving: 1.29,
  is_active: true,
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockIngredient = (overrides: Partial<Ingredient> = {}): Ingredient => ({
  id: 'ingredient-1',
  user_id: 'user-1',
  name: 'Farinha de Trigo',
  unit: 'kg',
  cost_per_unit: 4.50,
  supplier: 'Fornecedor ABC',
  notes: 'Farinha especial para bolos',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockRecipeCategory = (overrides: Partial<RecipeCategory> = {}): RecipeCategory => ({
  id: 'category-1',
  name: 'Bolos',
  description: 'Bolos tradicionais e especiais',
  color: '#8B4513',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

export const createMockRecipeIngredient = (overrides: Partial<RecipeIngredient> = {}): RecipeIngredient => ({
  id: 'recipe-ingredient-1',
  recipe_id: 'recipe-1',
  ingredient_id: 'ingredient-1',
  quantity: 2,
  unit: 'kg',
  cost: 9.00,
  notes: 'Usar farinha peneirada',
  created_at: '2024-01-01T00:00:00Z',
  ...overrides,
});

// Supabase mock helpers
export const createSupabaseMock = () => {
  const mockSelect = vi.fn().mockReturnThis();
  const mockInsert = vi.fn().mockReturnThis();
  const mockUpdate = vi.fn().mockReturnThis();
  const mockDelete = vi.fn().mockReturnThis();
  const mockEq = vi.fn().mockReturnThis();
  const mockGte = vi.fn().mockReturnThis();
  const mockLte = vi.fn().mockReturnThis();
  const mockOr = vi.fn().mockReturnThis();
  const mockOrder = vi.fn().mockReturnThis();
  const mockRange = vi.fn().mockReturnThis();
  const mockSingle = vi.fn().mockReturnThis();
  const mockLimit = vi.fn().mockReturnThis();

  const mockFrom = vi.fn(() => ({
    select: mockSelect,
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
    eq: mockEq,
    gte: mockGte,
    lte: mockLte,
    or: mockOr,
    order: mockOrder,
    range: mockRange,
    single: mockSingle,
    limit: mockLimit,
  }));

  return {
    from: mockFrom,
    select: mockSelect,
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
    eq: mockEq,
    gte: mockGte,
    lte: mockLte,
    or: mockOr,
    order: mockOrder,
    range: mockRange,
    single: mockSingle,
    limit: mockLimit,
  };
};

// Error mock helpers
export const createSupabaseError = (code: string, message: string) => ({
  code,
  message,
  details: null,
  hint: null,
});

// Success response mock
export const createSupabaseResponse = <T>(data: T, count?: number) => ({
  data,
  error: null,
  count,
  status: 200,
  statusText: 'OK',
});

// Error response mock
export const createSupabaseErrorResponse = (error: any) => ({
  data: null,
  error,
  count: null,
  status: 400,
  statusText: 'Bad Request',
});

// Async test helpers
export const waitFor = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const flushPromises = () => new Promise(resolve => setImmediate(resolve));

// Mock console methods for testing
export const mockConsole = () => {
  const originalConsole = { ...console };
  
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  return originalConsole;
};

// Date mock helpers
export const mockDate = (date: string | Date) => {
  const mockDate = new Date(date);
  vi.setSystemTime(mockDate);
  return mockDate;
};

export const restoreDate = () => {
  vi.useRealTimers();
};

// Local storage mock
export const mockLocalStorage = () => {
  const store: Record<string, string> = {};
  
  const mockStorage = {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      Object.keys(store).forEach(key => delete store[key]);
    }),
    length: 0,
    key: vi.fn(),
  };

  Object.defineProperty(window, 'localStorage', {
    value: mockStorage,
    writable: true,
  });

  return mockStorage;
};

// Network mock helpers
export const mockFetch = (response: any, options: { ok?: boolean; status?: number } = {}) => {
  const mockResponse = {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: vi.fn().mockResolvedValue(response),
    text: vi.fn().mockResolvedValue(JSON.stringify(response)),
  };

  global.fetch = vi.fn().mockResolvedValue(mockResponse);
  return mockResponse;
};

// Form data helpers
export const createFormData = (data: Record<string, any>) => {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value instanceof File) {
      formData.append(key, value);
    } else {
      formData.append(key, String(value));
    }
  });
  return formData;
};

// File mock helpers
export const createMockFile = (name: string, content: string, type: string = 'text/plain') => {
  return new File([content], name, { type });
};

export const createMockImageFile = (name: string = 'test.jpg') => {
  return new File(['fake-image-content'], name, { type: 'image/jpeg' });
};