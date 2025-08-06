// Mock data for testing the recipe system
import { Recipe, Ingredient, RecipeCategory } from '@/types/recipe';

export const mockCategories: RecipeCategory[] = [
  { id: '1', name: 'Bolos', description: 'Bolos e tortas doces', color: '#8B4513', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '2', name: 'Cupcakes', description: 'Cupcakes e muffins', color: '#D2691E', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '3', name: 'Doces', description: 'Brigadeiros, beijinhos e doces diversos', color: '#CD853F', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '4', name: 'Pães', description: 'Pães doces e salgados', color: '#DEB887', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '5', name: 'Biscoitos', description: 'Cookies e biscoitos decorados', color: '#F4A460', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '6', name: 'Sobremesas', description: 'Pudins, mousses e sobremesas geladas', color: '#DAA520', created_at: '2024-01-01', updated_at: '2024-01-01' },
];

export const mockIngredients: Ingredient[] = [
  { id: '1', user_id: 'user1', name: 'Farinha de Trigo', unit: 'g', cost_per_unit: 0.002, supplier: 'Mercado Central', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '2', user_id: 'user1', name: 'Açúcar Cristal', unit: 'g', cost_per_unit: 0.003, supplier: 'Mercado Central', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '3', user_id: 'user1', name: 'Ovos', unit: 'unidade', cost_per_unit: 0.30, supplier: 'Granja Local', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '4', user_id: 'user1', name: 'Manteiga', unit: 'g', cost_per_unit: 0.008, supplier: 'Laticínios Silva', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '5', user_id: 'user1', name: 'Chocolate em Pó', unit: 'g', cost_per_unit: 0.015, supplier: 'Distribuidora Doces', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '6', user_id: 'user1', name: 'Leite', unit: 'ml', cost_per_unit: 0.004, supplier: 'Laticínios Silva', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '7', user_id: 'user1', name: 'Fermento em Pó', unit: 'g', cost_per_unit: 0.020, supplier: 'Mercado Central', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
  { id: '8', user_id: 'user1', name: 'Baunilha', unit: 'ml', cost_per_unit: 0.050, supplier: 'Aromas & Sabores', notes: '', created_at: '2024-01-01', updated_at: '2024-01-01' },
];

export const mockRecipes: Recipe[] = [
  {
    id: '1',
    user_id: 'user1',
    name: 'Cupcake de Chocolate',
    description: 'Deliciosos cupcakes de chocolate com cobertura cremosa',
    category_id: '2',
    prep_time: 20,
    cook_time: 25,
    total_time: 45,
    servings: 12,
    difficulty: 'facil',
    instructions: '1. Pré-aqueça o forno a 180°C\n2. Misture os ingredientes secos\n3. Adicione os líquidos\n4. Asse por 25 minutos',
    notes: 'Pode ser decorado com buttercream',
    image_url: '',
    total_cost: 8.50,
    cost_per_serving: 0.71,
    is_active: true,
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z',
    category: mockCategories[1],
    ingredients: [
      { id: '1', recipe_id: '1', ingredient_id: '1', quantity: 200, unit: 'g', cost: 0.40, notes: '', created_at: '2024-01-15T10:00:00Z', ingredient: mockIngredients[0] },
      { id: '2', recipe_id: '1', ingredient_id: '2', quantity: 150, unit: 'g', cost: 0.45, notes: '', created_at: '2024-01-15T10:00:00Z', ingredient: mockIngredients[1] },
      { id: '3', recipe_id: '1', ingredient_id: '3', quantity: 2, unit: 'unidade', cost: 0.60, notes: '', created_at: '2024-01-15T10:00:00Z', ingredient: mockIngredients[2] },
      { id: '4', recipe_id: '1', ingredient_id: '4', quantity: 100, unit: 'g', cost: 0.80, notes: '', created_at: '2024-01-15T10:00:00Z', ingredient: mockIngredients[3] },
      { id: '5', recipe_id: '1', ingredient_id: '5', quantity: 30, unit: 'g', cost: 0.45, notes: '', created_at: '2024-01-15T10:00:00Z', ingredient: mockIngredients[4] },
    ]
  },
  {
    id: '2',
    user_id: 'user1',
    name: 'Bolo de Cenoura',
    description: 'Bolo de cenoura tradicional com cobertura de chocolate',
    category_id: '1',
    prep_time: 30,
    cook_time: 40,
    total_time: 70,
    servings: 16,
    difficulty: 'medio',
    instructions: '1. Bata as cenouras no liquidificador\n2. Misture com os outros ingredientes\n3. Asse em forma untada\n4. Faça a cobertura',
    notes: 'A cobertura deve ser feita ainda quente',
    image_url: '',
    total_cost: 12.80,
    cost_per_serving: 0.80,
    is_active: true,
    created_at: '2024-01-10T14:30:00Z',
    updated_at: '2024-01-10T14:30:00Z',
    category: mockCategories[0],
    ingredients: [
      { id: '6', recipe_id: '2', ingredient_id: '1', quantity: 300, unit: 'g', cost: 0.60, notes: '', created_at: '2024-01-10T14:30:00Z', ingredient: mockIngredients[0] },
      { id: '7', recipe_id: '2', ingredient_id: '2', quantity: 200, unit: 'g', cost: 0.60, notes: '', created_at: '2024-01-10T14:30:00Z', ingredient: mockIngredients[1] },
      { id: '8', recipe_id: '2', ingredient_id: '3', quantity: 3, unit: 'unidade', cost: 0.90, notes: '', created_at: '2024-01-10T14:30:00Z', ingredient: mockIngredients[2] },
    ]
  },
  {
    id: '3',
    user_id: 'user1',
    name: 'Brigadeiro Gourmet',
    description: 'Brigadeiros cremosos com chocolate belga',
    category_id: '3',
    prep_time: 15,
    cook_time: 10,
    total_time: 25,
    servings: 30,
    difficulty: 'facil',
    instructions: '1. Misture todos os ingredientes na panela\n2. Cozinhe mexendo sempre\n3. Deixe esfriar\n4. Faça as bolinhas',
    notes: 'Use chocolate de boa qualidade',
    image_url: '',
    total_cost: 15.60,
    cost_per_serving: 0.52,
    is_active: true,
    created_at: '2024-01-08T16:00:00Z',
    updated_at: '2024-01-08T16:00:00Z',
    category: mockCategories[2],
    ingredients: [
      { id: '9', recipe_id: '3', ingredient_id: '5', quantity: 100, unit: 'g', cost: 1.50, notes: '', created_at: '2024-01-08T16:00:00Z', ingredient: mockIngredients[4] },
      { id: '10', recipe_id: '3', ingredient_id: '6', quantity: 400, unit: 'ml', cost: 1.60, notes: '', created_at: '2024-01-08T16:00:00Z', ingredient: mockIngredients[5] },
      { id: '11', recipe_id: '3', ingredient_id: '4', quantity: 50, unit: 'g', cost: 0.40, notes: '', created_at: '2024-01-08T16:00:00Z', ingredient: mockIngredients[3] },
    ]
  },
  {
    id: '4',
    user_id: 'user1',
    name: 'Cookies de Aveia',
    description: 'Cookies crocantes de aveia com gotas de chocolate',
    category_id: '5',
    prep_time: 25,
    cook_time: 15,
    total_time: 40,
    servings: 24,
    difficulty: 'facil',
    instructions: '1. Misture os ingredientes secos\n2. Adicione manteiga e ovos\n3. Forme os cookies\n4. Asse até dourar',
    notes: 'Não asse demais para manter macios',
    image_url: '',
    total_cost: 9.20,
    cost_per_serving: 0.38,
    is_active: true,
    created_at: '2024-01-05T11:15:00Z',
    updated_at: '2024-01-05T11:15:00Z',
    category: mockCategories[4],
    ingredients: [
      { id: '12', recipe_id: '4', ingredient_id: '1', quantity: 150, unit: 'g', cost: 0.30, notes: '', created_at: '2024-01-05T11:15:00Z', ingredient: mockIngredients[0] },
      { id: '13', recipe_id: '4', ingredient_id: '2', quantity: 100, unit: 'g', cost: 0.30, notes: '', created_at: '2024-01-05T11:15:00Z', ingredient: mockIngredients[1] },
      { id: '14', recipe_id: '4', ingredient_id: '4', quantity: 80, unit: 'g', cost: 0.64, notes: '', created_at: '2024-01-05T11:15:00Z', ingredient: mockIngredients[3] },
    ]
  },
  {
    id: '5',
    user_id: 'user1',
    name: 'Pudim de Leite',
    description: 'Pudim cremoso com calda de caramelo',
    category_id: '6',
    prep_time: 20,
    cook_time: 60,
    total_time: 80,
    servings: 8,
    difficulty: 'medio',
    instructions: '1. Faça o caramelo\n2. Bata os ingredientes do pudim\n3. Despeje na forma\n4. Asse em banho-maria',
    notes: 'Deixe esfriar completamente antes de desenformar',
    image_url: '',
    total_cost: 6.40,
    cost_per_serving: 0.80,
    is_active: true,
    created_at: '2024-01-03T09:30:00Z',
    updated_at: '2024-01-03T09:30:00Z',
    category: mockCategories[5],
    ingredients: [
      { id: '15', recipe_id: '5', ingredient_id: '6', quantity: 500, unit: 'ml', cost: 2.00, notes: '', created_at: '2024-01-03T09:30:00Z', ingredient: mockIngredients[5] },
      { id: '16', recipe_id: '5', ingredient_id: '3', quantity: 4, unit: 'unidade', cost: 1.20, notes: '', created_at: '2024-01-03T09:30:00Z', ingredient: mockIngredients[2] },
      { id: '17', recipe_id: '5', ingredient_id: '2', quantity: 200, unit: 'g', cost: 0.60, notes: '', created_at: '2024-01-03T09:30:00Z', ingredient: mockIngredients[1] },
    ]
  },
  {
    id: '6',
    user_id: 'user1',
    name: 'Pão de Açúcar',
    description: 'Pão doce macio e aromático',
    category_id: '4',
    prep_time: 45,
    cook_time: 35,
    total_time: 80,
    servings: 20,
    difficulty: 'dificil',
    instructions: '1. Faça a massa e deixe crescer\n2. Modele os pães\n3. Deixe crescer novamente\n4. Asse até dourar',
    notes: 'Importante respeitar o tempo de crescimento',
    image_url: '',
    total_cost: 7.80,
    cost_per_serving: 0.39,
    is_active: true,
    created_at: '2024-01-01T08:00:00Z',
    updated_at: '2024-01-01T08:00:00Z',
    category: mockCategories[3],
    ingredients: [
      { id: '18', recipe_id: '6', ingredient_id: '1', quantity: 500, unit: 'g', cost: 1.00, notes: '', created_at: '2024-01-01T08:00:00Z', ingredient: mockIngredients[0] },
      { id: '19', recipe_id: '6', ingredient_id: '2', quantity: 80, unit: 'g', cost: 0.24, notes: '', created_at: '2024-01-01T08:00:00Z', ingredient: mockIngredients[1] },
      { id: '20', recipe_id: '6', ingredient_id: '7', quantity: 10, unit: 'g', cost: 0.20, notes: '', created_at: '2024-01-01T08:00:00Z', ingredient: mockIngredients[6] },
    ]
  }
];

export const getMockRecipes = (page: number = 1, perPage: number = 12) => {
  const start = (page - 1) * perPage;
  const end = start + perPage;
  const paginatedRecipes = mockRecipes.slice(start, end);
  
  return {
    data: paginatedRecipes,
    count: mockRecipes.length,
    page,
    per_page: perPage,
    total_pages: Math.ceil(mockRecipes.length / perPage)
  };
};