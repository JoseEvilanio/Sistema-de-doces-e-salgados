// Utility to check and setup database tables if needed
import { supabase } from '@/integrations/supabase/client';

export class DatabaseSetup {
  /**
   * Check if all required tables exist
   */
  static async checkTablesExist(): Promise<{
    ingredients: boolean;
    recipes: boolean;
    recipe_categories: boolean;
    recipe_ingredients: boolean;
    recipe_history: boolean;
  }> {
    try {
      const results = {
        ingredients: false,
        recipes: false,
        recipe_categories: false,
        recipe_ingredients: false,
        recipe_history: false
      };

      // Check ingredients table
      try {
        const { error: ingredientsError } = await supabase
          .from('ingredients')
          .select('id')
          .limit(1);
        results.ingredients = !ingredientsError;
      } catch (error) {
        results.ingredients = false;
      }

      // Check recipes table
      try {
        const { error: recipesError } = await supabase
          .from('recipes')
          .select('id')
          .limit(1);
        results.recipes = !recipesError;
      } catch (error) {
        results.recipes = false;
      }

      // Check recipe_categories table
      try {
        const { error: categoriesError } = await supabase
          .from('recipe_categories')
          .select('id')
          .limit(1);
        results.recipe_categories = !categoriesError;
      } catch (error) {
        results.recipe_categories = false;
      }

      // Check recipe_ingredients table
      try {
        const { error: recipeIngredientsError } = await supabase
          .from('recipe_ingredients')
          .select('id')
          .limit(1);
        results.recipe_ingredients = !recipeIngredientsError;
      } catch (error) {
        results.recipe_ingredients = false;
      }

      // Check recipe_history table
      try {
        const { error: historyError } = await supabase
          .from('recipe_history')
          .select('id')
          .limit(1);
        results.recipe_history = !historyError;
      } catch (error) {
        results.recipe_history = false;
      }

      return results;
    } catch (error) {
      console.error('Error checking tables:', error);
      return {
        ingredients: false,
        recipes: false,
        recipe_categories: false,
        recipe_ingredients: false,
        recipe_history: false
      };
    }
  }

  /**
   * Get the SQL script to create all tables
   */
  static getCreateTablesSQL(): string {
    return `
-- Create recipe system tables
-- This migration creates the complete database schema for the recipe management system

-- Create recipe categories table
CREATE TABLE IF NOT EXISTS public.recipe_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#8B4513',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create ingredients table
CREATE TABLE IF NOT EXISTS public.ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL CHECK (unit IN ('g', 'kg', 'ml', 'l', 'unidade', 'colher_sopa', 'colher_cha', 'xicara')),
  cost_per_unit DECIMAL(10,2) NOT NULL DEFAULT 0,
  supplier TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, name)
);

-- Create recipes table
CREATE TABLE IF NOT EXISTS public.recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category_id UUID REFERENCES public.recipe_categories(id),
  prep_time INTEGER, -- em minutos
  cook_time INTEGER, -- em minutos
  total_time INTEGER, -- em minutos
  servings INTEGER NOT NULL DEFAULT 1,
  difficulty TEXT CHECK (difficulty IN ('facil', 'medio', 'dificil')),
  instructions TEXT,
  notes TEXT,
  image_url TEXT,
  total_cost DECIMAL(10,2) DEFAULT 0,
  cost_per_serving DECIMAL(10,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create recipe ingredients junction table
CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES public.ingredients(id) ON DELETE CASCADE,
  quantity DECIMAL(10,3) NOT NULL,
  unit TEXT NOT NULL,
  cost DECIMAL(10,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(recipe_id, ingredient_id)
);

-- Create recipe history table for tracking changes
CREATE TABLE IF NOT EXISTS public.recipe_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'deleted', 'duplicated')),
  changes JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for better performance (only if they don't exist)
CREATE INDEX IF NOT EXISTS idx_ingredients_user_id ON public.ingredients(user_id);
CREATE INDEX IF NOT EXISTS idx_ingredients_name ON public.ingredients(name);
CREATE INDEX IF NOT EXISTS idx_recipes_user_id ON public.recipes(user_id);
CREATE INDEX IF NOT EXISTS idx_recipes_category_id ON public.recipes(category_id);
CREATE INDEX IF NOT EXISTS idx_recipes_name ON public.recipes(name);
CREATE INDEX IF NOT EXISTS idx_recipes_is_active ON public.recipes(is_active);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe_id ON public.recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_ingredient_id ON public.recipe_ingredients(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_recipe_history_recipe_id ON public.recipe_history(recipe_id);
CREATE INDEX IF NOT EXISTS idx_recipe_history_user_id ON public.recipe_history(user_id);

-- Enable Row Level Security
ALTER TABLE public.recipe_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for recipe_categories (public read, admin write)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'recipe_categories' 
    AND policyname = 'Recipe categories are viewable by everyone'
  ) THEN
    CREATE POLICY "Recipe categories are viewable by everyone" 
    ON public.recipe_categories 
    FOR SELECT 
    USING (true);
  END IF;
END $$;

-- Create RLS policies for ingredients
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'ingredients' 
    AND policyname = 'Users can view their own ingredients'
  ) THEN
    CREATE POLICY "Users can view their own ingredients" 
    ON public.ingredients 
    FOR SELECT 
    USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'ingredients' 
    AND policyname = 'Users can insert their own ingredients'
  ) THEN
    CREATE POLICY "Users can insert their own ingredients" 
    ON public.ingredients 
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'ingredients' 
    AND policyname = 'Users can update their own ingredients'
  ) THEN
    CREATE POLICY "Users can update their own ingredients" 
    ON public.ingredients 
    FOR UPDATE 
    USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'ingredients' 
    AND policyname = 'Users can delete their own ingredients'
  ) THEN
    CREATE POLICY "Users can delete their own ingredients" 
    ON public.ingredients 
    FOR DELETE 
    USING (auth.uid() = user_id);
  END IF;
END $$;

-- Insert default recipe categories if they don't exist
INSERT INTO public.recipe_categories (name, description, color) 
SELECT * FROM (VALUES
  ('Bolos', 'Bolos e tortas doces', '#8B4513'),
  ('Cupcakes', 'Cupcakes e muffins', '#D2691E'),
  ('Doces', 'Brigadeiros, beijinhos e doces diversos', '#CD853F'),
  ('Pães', 'Pães doces e salgados', '#DEB887'),
  ('Biscoitos', 'Cookies e biscoitos decorados', '#F4A460'),
  ('Sobremesas', 'Pudins, mousses e sobremesas geladas', '#DAA520'),
  ('Salgados', 'Salgadinhos e tortas salgadas', '#B8860B'),
  ('Outros', 'Outras receitas', '#A0522D')
) AS v(name, description, color)
WHERE NOT EXISTS (
  SELECT 1 FROM public.recipe_categories WHERE recipe_categories.name = v.name
);
`;
  }

  /**
   * Display setup instructions for the user
   */
  static getSetupInstructions(): string {
    return `
🔧 CONFIGURAÇÃO DO BANCO DE DADOS NECESSÁRIA

As tabelas do sistema de receitas não foram encontradas no banco de dados.
Para resolver este problema, siga um dos métodos abaixo:

MÉTODO 1 - Via Painel do Supabase (Recomendado):
1. Acesse https://supabase.com/dashboard
2. Selecione seu projeto
3. Vá para "SQL Editor"
4. Execute o script SQL fornecido abaixo
5. Recarregue a aplicação

MÉTODO 2 - Via Supabase CLI:
1. Faça login no Supabase CLI: supabase auth login
2. Vincule o projeto: supabase link --project-ref axichcfsgzvzilrnowjl
3. Execute as migrações: supabase db push

MÉTODO 3 - Migração Manual:
1. Copie o script SQL completo
2. Execute no seu cliente PostgreSQL preferido
3. Verifique se todas as tabelas foram criadas

⚠️ IMPORTANTE: Execute apenas um dos métodos acima.
`;
  }

  /**
   * Check database status and provide user feedback
   */
  static async checkAndReportStatus(): Promise<{
    isReady: boolean;
    missingTables: string[];
    instructions?: string;
    sqlScript?: string;
  }> {
    const tableStatus = await this.checkTablesExist();
    const missingTables = Object.entries(tableStatus)
      .filter(([_, exists]) => !exists)
      .map(([table, _]) => table);

    const isReady = missingTables.length === 0;

    if (!isReady) {
      return {
        isReady: false,
        missingTables,
        instructions: this.getSetupInstructions(),
        sqlScript: this.getCreateTablesSQL()
      };
    }

    return {
      isReady: true,
      missingTables: []
    };
  }
}

// Export utility functions
export const checkDatabaseSetup = DatabaseSetup.checkAndReportStatus;
export const getDatabaseSetupSQL = DatabaseSetup.getCreateTablesSQL;
export const getDatabaseInstructions = DatabaseSetup.getSetupInstructions;