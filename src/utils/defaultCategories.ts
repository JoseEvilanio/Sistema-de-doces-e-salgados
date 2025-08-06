// Default recipe categories for initial setup
import { RecipeCategory } from '@/types/recipe';

export const DEFAULT_CATEGORIES: Omit<RecipeCategory, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    name: 'Bolos',
    description: 'Bolos tradicionais, bolos de festa e cupcakes',
    color: '#8B4513'
  },
  {
    name: 'Doces',
    description: 'Brigadeiros, beijinhos, trufas e outros docinhos',
    color: '#FF6B6B'
  },
  {
    name: 'Tortas',
    description: 'Tortas doces e salgadas, quiches e empadas',
    color: '#4ECDC4'
  },
  {
    name: 'Pães',
    description: 'Pães doces, salgados e especiais',
    color: '#F4A460'
  },
  {
    name: 'Biscoitos',
    description: 'Cookies, biscoitos decorados e bolachas',
    color: '#96CEB4'
  },
  {
    name: 'Sobremesas',
    description: 'Pudins, mousses, pavês e outras sobremesas',
    color: '#DDA0DD'
  },
  {
    name: 'Salgados',
    description: 'Coxinhas, pastéis, esfirras e outros salgados',
    color: '#45B7D1'
  },
  {
    name: 'Especiais',
    description: 'Receitas especiais, sazonais ou temáticas',
    color: '#FFEAA7'
  }
];

/**
 * Function to create default categories in the database
 * This should be called during initial setup or when no categories exist
 */
export const createDefaultCategories = async () => {
  const { RecipeCategoryService } = await import('@/services/recipeCategoryService');
  
  try {
    const existingCategories = await RecipeCategoryService.getCategories();
    
    // Only create default categories if none exist
    if (existingCategories.length === 0) {
      console.log('Creating default categories...');
      
      for (const categoryData of DEFAULT_CATEGORIES) {
        try {
          await RecipeCategoryService.createCategory(categoryData);
          console.log(`Created category: ${categoryData.name}`);
        } catch (error) {
          console.error(`Error creating category ${categoryData.name}:`, error);
        }
      }
      
      console.log('Default categories created successfully!');
      return true;
    } else {
      console.log('Categories already exist, skipping default creation');
      return false;
    }
  } catch (error) {
    console.error('Error creating default categories:', error);
    throw error;
  }
};