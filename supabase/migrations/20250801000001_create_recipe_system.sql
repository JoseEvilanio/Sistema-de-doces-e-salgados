-- Create recipe system tables
-- This migration creates the complete database schema for the recipe management system

-- Create recipe categories table
CREATE TABLE public.recipe_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#8B4513',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create ingredients table
CREATE TABLE public.ingredients (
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
CREATE TABLE public.recipes (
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
CREATE TABLE public.recipe_ingredients (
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
CREATE TABLE public.recipe_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'deleted', 'duplicated')),
  changes JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX idx_ingredients_user_id ON public.ingredients(user_id);
CREATE INDEX idx_ingredients_name ON public.ingredients(name);
CREATE INDEX idx_recipes_user_id ON public.recipes(user_id);
CREATE INDEX idx_recipes_category_id ON public.recipes(category_id);
CREATE INDEX idx_recipes_name ON public.recipes(name);
CREATE INDEX idx_recipes_is_active ON public.recipes(is_active);
CREATE INDEX idx_recipe_ingredients_recipe_id ON public.recipe_ingredients(recipe_id);
CREATE INDEX idx_recipe_ingredients_ingredient_id ON public.recipe_ingredients(ingredient_id);
CREATE INDEX idx_recipe_history_recipe_id ON public.recipe_history(recipe_id);
CREATE INDEX idx_recipe_history_user_id ON public.recipe_history(user_id);

-- Enable Row Level Security
ALTER TABLE public.recipe_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_history ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for recipe_categories (public read, admin write)
CREATE POLICY "Recipe categories are viewable by everyone" 
ON public.recipe_categories 
FOR SELECT 
USING (true);

-- Create RLS policies for ingredients
CREATE POLICY "Users can view their own ingredients" 
ON public.ingredients 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ingredients" 
ON public.ingredients 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ingredients" 
ON public.ingredients 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ingredients" 
ON public.ingredients 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create RLS policies for recipes
CREATE POLICY "Users can view their own recipes" 
ON public.recipes 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own recipes" 
ON public.recipes 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own recipes" 
ON public.recipes 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own recipes" 
ON public.recipes 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create RLS policies for recipe_ingredients
CREATE POLICY "Users can view recipe ingredients for their recipes" 
ON public.recipe_ingredients 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE recipes.id = recipe_ingredients.recipe_id 
    AND recipes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert recipe ingredients for their recipes" 
ON public.recipe_ingredients 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE recipes.id = recipe_ingredients.recipe_id 
    AND recipes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update recipe ingredients for their recipes" 
ON public.recipe_ingredients 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE recipes.id = recipe_ingredients.recipe_id 
    AND recipes.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete recipe ingredients for their recipes" 
ON public.recipe_ingredients 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.recipes 
    WHERE recipes.id = recipe_ingredients.recipe_id 
    AND recipes.user_id = auth.uid()
  )
);

-- Create RLS policies for recipe_history
CREATE POLICY "Users can view history for their recipes" 
ON public.recipe_history 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert history for their recipes" 
ON public.recipe_history 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Insert default recipe categories
INSERT INTO public.recipe_categories (name, description, color) VALUES
('Bolos', 'Bolos e tortas doces', '#8B4513'),
('Cupcakes', 'Cupcakes e muffins', '#D2691E'),
('Doces', 'Brigadeiros, beijinhos e doces diversos', '#CD853F'),
('Pães', 'Pães doces e salgados', '#DEB887'),
('Biscoitos', 'Cookies e biscoitos decorados', '#F4A460'),
('Sobremesas', 'Pudins, mousses e sobremesas geladas', '#DAA520'),
('Salgados', 'Salgadinhos e tortas salgadas', '#B8860B'),
('Outros', 'Outras receitas', '#A0522D');

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_recipe_categories_updated_at 
    BEFORE UPDATE ON public.recipe_categories 
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ingredients_updated_at 
    BEFORE UPDATE ON public.ingredients 
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_recipes_updated_at 
    BEFORE UPDATE ON public.recipes 
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to automatically calculate recipe costs
CREATE OR REPLACE FUNCTION public.calculate_recipe_cost(recipe_id_param UUID)
RETURNS DECIMAL AS $$
DECLARE
    total_cost DECIMAL(10,2) := 0;
    ingredient_cost DECIMAL(10,2);
BEGIN
    -- Calculate total cost by summing all ingredient costs
    SELECT COALESCE(SUM(ri.cost), 0) INTO total_cost
    FROM public.recipe_ingredients ri
    WHERE ri.recipe_id = recipe_id_param;
    
    RETURN total_cost;
END;
$$ LANGUAGE plpgsql;

-- Create function to update recipe costs when ingredients change
CREATE OR REPLACE FUNCTION public.update_recipe_costs()
RETURNS TRIGGER AS $$
DECLARE
    recipe_record RECORD;
    new_total_cost DECIMAL(10,2);
    new_cost_per_serving DECIMAL(10,2);
BEGIN
    -- Get the recipe details
    SELECT * INTO recipe_record 
    FROM public.recipes 
    WHERE id = COALESCE(NEW.recipe_id, OLD.recipe_id);
    
    -- Calculate new total cost
    new_total_cost := public.calculate_recipe_cost(recipe_record.id);
    
    -- Calculate cost per serving
    IF recipe_record.servings > 0 THEN
        new_cost_per_serving := new_total_cost / recipe_record.servings;
    ELSE
        new_cost_per_serving := new_total_cost;
    END IF;
    
    -- Update the recipe with new costs
    UPDATE public.recipes 
    SET 
        total_cost = new_total_cost,
        cost_per_serving = new_cost_per_serving,
        updated_at = now()
    WHERE id = recipe_record.id;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update recipe costs
CREATE TRIGGER update_recipe_cost_on_ingredient_change
    AFTER INSERT OR UPDATE OR DELETE ON public.recipe_ingredients
    FOR EACH ROW EXECUTE FUNCTION public.update_recipe_costs();

-- Create function to log recipe history
CREATE OR REPLACE FUNCTION public.log_recipe_history()
RETURNS TRIGGER AS $$
DECLARE
    action_type TEXT;
    changes_json JSONB := '{}';
BEGIN
    -- Determine action type
    IF TG_OP = 'INSERT' THEN
        action_type := 'created';
        changes_json := to_jsonb(NEW);
    ELSIF TG_OP = 'UPDATE' THEN
        action_type := 'updated';
        changes_json := jsonb_build_object(
            'old', to_jsonb(OLD),
            'new', to_jsonb(NEW)
        );
    ELSIF TG_OP = 'DELETE' THEN
        action_type := 'deleted';
        changes_json := to_jsonb(OLD);
    END IF;
    
    -- Insert history record
    INSERT INTO public.recipe_history (recipe_id, user_id, action, changes)
    VALUES (
        COALESCE(NEW.id, OLD.id),
        COALESCE(NEW.user_id, OLD.user_id),
        action_type,
        changes_json
    );
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create trigger to log recipe history
CREATE TRIGGER log_recipe_history_trigger
    AFTER INSERT OR UPDATE OR DELETE ON public.recipes
    FOR EACH ROW EXECUTE FUNCTION public.log_recipe_history();