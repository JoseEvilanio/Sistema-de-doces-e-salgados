# 🔧 Configuração do Banco de Dados - Sistema de Receitas

## ❌ Problema Identificado

O erro `relation "public.ingredients" does not exist` indica que as tabelas do sistema de receitas não foram criadas no banco de dados Supabase.

## ✅ Soluções Disponíveis

### **MÉTODO 1 - Via Painel do Supabase (RECOMENDADO)**

1. **Acesse o Painel do Supabase:**
   - Vá para: https://supabase.com/dashboard/project/axichcfsgzvzilrnowjl/sql

2. **Execute o Script SQL:**
   - Copie o script SQL completo do arquivo `supabase/migrations/20250801000001_create_recipe_system.sql`
   - Cole no SQL Editor do Supabase
   - Clique em "Run" para executar

3. **Verifique a Criação:**
   - Vá para "Table Editor" no painel
   - Confirme que as seguintes tabelas foram criadas:
     - `ingredients`
     - `recipes`
     - `recipe_categories`
     - `recipe_ingredients`
     - `recipe_history`

4. **Recarregue a Aplicação:**
   - Volte para a aplicação e recarregue a página
   - O banner de erro deve desaparecer

### **MÉTODO 2 - Via Supabase CLI**

```bash
# 1. Faça login no Supabase CLI
supabase auth login

# 2. Vincule o projeto (você precisará das credenciais de admin)
supabase link --project-ref axichcfsgzvzilrnowjl

# 3. Execute as migrações
supabase db push
```

### **MÉTODO 3 - Script SQL Manual**

Se você tiver acesso direto ao PostgreSQL, execute o seguinte script:

```sql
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

-- Create indexes for better performance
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

-- Create RLS policies for recipe_categories (public read)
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

-- Insert default recipe categories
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
```

## 🔍 Verificação

Após executar qualquer um dos métodos acima:

1. **Verifique no Painel do Supabase:**
   - Vá para "Table Editor"
   - Confirme que todas as tabelas estão listadas

2. **Teste na Aplicação:**
   - Recarregue a página de gestão de estoque
   - O banner de erro deve desaparecer
   - Você deve conseguir adicionar ingredientes

## 📋 Tabelas Criadas

O script criará as seguintes tabelas:

- **`ingredients`** - Armazena os ingredientes do usuário
- **`recipes`** - Armazena as receitas
- **`recipe_categories`** - Categorias de receitas (pré-populada)
- **`recipe_ingredients`** - Relaciona receitas com ingredientes
- **`recipe_history`** - Histórico de mudanças nas receitas

## 🔐 Segurança

- **Row Level Security (RLS)** habilitado em todas as tabelas
- **Políticas de segurança** garantem que usuários só vejam seus próprios dados
- **Referências de chave estrangeira** mantêm integridade dos dados

## ⚠️ Notas Importantes

1. **Execute apenas um método** - não execute múltiplos métodos
2. **Backup recomendado** - se você já tem dados importantes, faça backup primeiro
3. **Permissões necessárias** - você precisa de acesso de administrador ao projeto Supabase
4. **Recarregue a aplicação** após executar o script

## 🆘 Suporte

Se você continuar enfrentando problemas:

1. Verifique se você está logado no projeto correto do Supabase
2. Confirme que tem permissões de administrador
3. Verifique se não há erros no console do navegador
4. Tente limpar o cache do navegador

---

**Após seguir estas instruções, a página de gestão de estoque deve funcionar corretamente com todas as funcionalidades de edição de preços e formatação em Real brasileiro! 🎉**