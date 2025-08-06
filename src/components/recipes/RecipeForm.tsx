// Main recipe form component for creating and editing recipes
import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Save, X, Clock, Users, ChefHat, AlertCircle, Info } from 'lucide-react';
import { 
  Recipe, 
  RecipeFormData, 
  recipeFormSchema, 
  RecipeFormValues,
  DifficultyLevel,
  RecipeFormIngredient 
} from '@/types/recipe';
import { IngredientSelector } from '@/components/ingredients/IngredientSelector';
import { CostCalculator } from './CostCalculator';
import { ImageUpload } from './ImageUpload';
import { CategorySelector } from './CategorySelector';
import { useRecipeCategories } from '@/hooks/useRecipeCategories';
import { formatTime, getDifficultyInfo } from '@/utils/recipeUtils';
import { formatCurrency } from '@/utils/costUtils';
import { toast } from 'sonner';

interface RecipeFormProps {
  recipe?: Recipe;
  onSubmit: (data: RecipeFormData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  className?: string;
}



const DIFFICULTY_OPTIONS: { value: DifficultyLevel; label: string; color: string }[] = [
  { value: 'facil', label: 'Fácil', color: 'green' },
  { value: 'medio', label: 'Médio', color: 'yellow' },
  { value: 'dificil', label: 'Difícil', color: 'red' },
];

export const RecipeForm: React.FC<RecipeFormProps> = ({
  recipe,
  onSubmit,
  onCancel,
  isLoading = false,
  className
}) => {
  const isEditing = !!recipe;
  const [totalCost, setTotalCost] = useState(0);
  const [imageUrl, setImageUrl] = useState<string | null>(recipe?.image_url || null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { data: categories = [], isLoading: categoriesLoading } = useRecipeCategories();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: recipe ? {
      name: recipe.name,
      description: recipe.description || '',
      category_id: recipe.category_id || '',
      prep_time: recipe.prep_time || 0,
      cook_time: recipe.cook_time || 0,
      servings: recipe.servings,
      difficulty: recipe.difficulty,
      instructions: recipe.instructions || '',
      notes: recipe.notes || '',
      ingredients: recipe.ingredients?.map(ri => ({
        ingredient_id: ri.ingredient_id,
        quantity: ri.quantity,
        unit: ri.unit,
        notes: ri.notes || ''
      })) || []
    } : {
      name: '',
      description: '',
      category_id: '',
      prep_time: 0,
      cook_time: 0,
      servings: 1,
      difficulty: undefined,
      instructions: '',
      notes: '',
      ingredients: []
    }
  });

  const watchedValues = watch();
  const prepTime = watchedValues.prep_time || 0;
  const cookTime = watchedValues.cook_time || 0;
  const totalTime = prepTime + cookTime;
  const servings = watchedValues.servings || 1;
  const costPerServing = totalCost / servings;

  const loading = isLoading || isSubmitting;

  // Track form changes
  useEffect(() => {
    const subscription = watch(() => {
      setHasUnsavedChanges(true);
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  // Warn user about unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges && !loading) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, loading]);

  const handleFormSubmit = async (data: RecipeFormValues) => {
    try {
      // Validate that we have at least one ingredient
      if (!data.ingredients || data.ingredients.length === 0) {
        toast.error('Adicione pelo menos um ingrediente à receita');
        return;
      }

      // Validate that all ingredients have valid data
      const invalidIngredients = data.ingredients.filter(
        ing => !ing.ingredient_id || !ing.quantity || ing.quantity <= 0 || !ing.unit
      );

      if (invalidIngredients.length > 0) {
        toast.error('Verifique se todos os ingredientes têm dados válidos');
        return;
      }

      const formData: RecipeFormData = {
        name: data.name.trim(),
        description: data.description?.trim() || undefined,
        category_id: data.category_id && data.category_id !== '' ? data.category_id : undefined,
        prep_time: data.prep_time || undefined,
        cook_time: data.cook_time || undefined,
        servings: data.servings,
        difficulty: data.difficulty,
        instructions: data.instructions?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
        ingredients: data.ingredients
      };

      await onSubmit(formData);
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Form submission error:', error);
      toast.error('Erro ao salvar receita. Tente novamente.');
    }
  };

  const handleIngredientsChange = (ingredients: RecipeFormIngredient[]) => {
    setValue('ingredients', ingredients);
    // Trigger validation when ingredients change
    if (ingredients.length === 0) {
      toast.warning('Adicione ingredientes para calcular o custo da receita');
    }
  };

  const handleCostChange = (newTotalCost: number, newCostPerServing: number) => {
    setTotalCost(newTotalCost);
  };

  const handleImageUpload = async (file: File): Promise<string> => {
    // Mock upload - in real implementation, upload to Supabase Storage
    return new Promise((resolve) => {
      setTimeout(() => {
        const url = URL.createObjectURL(file);
        resolve(url);
      }, 2000);
    });
  };

  return (
    <div className={className}>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        {/* Header Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-brown-warm flex items-center gap-2">
              <ChefHat className="h-5 w-5" />
              {isEditing ? 'Editar Receita' : 'Nova Receita'}
            </CardTitle>
            {hasUnsavedChanges && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Você tem alterações não salvas. Lembre-se de salvar antes de sair.
                </AlertDescription>
              </Alert>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Recipe Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Nome da Receita *</Label>
              <Input
                id="name"
                {...register('name')}
                placeholder="Ex: Cupcake de Chocolate"
                className={errors.name ? 'border-destructive' : ''}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Breve descrição da receita..."
                rows={3}
                className={errors.description ? 'border-destructive' : ''}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              )}
            </div>

            {/* Category and Difficulty Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Controller
                  name="category_id"
                  control={control}
                  render={({ field }) => (
                    <CategorySelector
                      value={field.value}
                      onValueChange={field.onChange}
                      placeholder="Selecionar categoria"
                      error={errors.category_id?.message}
                    />
                  )}
                />
              </div>

              {/* Difficulty */}
              <div className="space-y-2">
                <Label htmlFor="difficulty">Dificuldade</Label>
                <Controller
                  name="difficulty"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value || ''} onValueChange={field.onChange}>
                      <SelectTrigger className={errors.difficulty ? 'border-destructive' : ''}>
                        <SelectValue placeholder="Selecionar dificuldade" />
                      </SelectTrigger>
                      <SelectContent>
                        {DIFFICULTY_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className={`text-${option.color}-600`}>
                                {option.label}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.difficulty && (
                  <p className="text-sm text-destructive">{errors.difficulty.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Image Upload Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-brown-warm">Imagem da Receita</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageUpload
              currentImage={imageUrl}
              onImageChange={setImageUrl}
              onImageUpload={handleImageUpload}
            />
          </CardContent>
        </Card>

        {/* Time and Servings Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-brown-warm flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Tempo e Porções
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Prep Time */}
              <div className="space-y-2">
                <Label htmlFor="prep_time">Tempo de Preparo (min)</Label>
                <Input
                  id="prep_time"
                  type="number"
                  min="0"
                  {...register('prep_time', { valueAsNumber: true })}
                  placeholder="30"
                  className={errors.prep_time ? 'border-destructive' : ''}
                />
                {errors.prep_time && (
                  <p className="text-sm text-destructive">{errors.prep_time.message}</p>
                )}
              </div>

              {/* Cook Time */}
              <div className="space-y-2">
                <Label htmlFor="cook_time">Tempo de Cozimento (min)</Label>
                <Input
                  id="cook_time"
                  type="number"
                  min="0"
                  {...register('cook_time', { valueAsNumber: true })}
                  placeholder="25"
                  className={errors.cook_time ? 'border-destructive' : ''}
                />
                {errors.cook_time && (
                  <p className="text-sm text-destructive">{errors.cook_time.message}</p>
                )}
              </div>

              {/* Servings */}
              <div className="space-y-2">
                <Label htmlFor="servings">Porções *</Label>
                <Input
                  id="servings"
                  type="number"
                  min="1"
                  {...register('servings', { valueAsNumber: true })}
                  placeholder="12"
                  className={errors.servings ? 'border-destructive' : ''}
                />
                {errors.servings && (
                  <p className="text-sm text-destructive">{errors.servings.message}</p>
                )}
              </div>
            </div>

            {/* Time Summary */}
            {totalTime > 0 && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>Tempo total: {formatTime(totalTime)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span>{servings} porções</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ingredients Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-brown-warm">Ingredientes</CardTitle>
            {watchedValues.ingredients && watchedValues.ingredients.length === 0 && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Adicione pelo menos um ingrediente para calcular o custo da receita.
                </AlertDescription>
              </Alert>
            )}
          </CardHeader>
          <CardContent>
            <Controller
              name="ingredients"
              control={control}
              render={({ field }) => (
                <IngredientSelector
                  ingredients={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.ingredients && (
              <Alert className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-destructive">
                  {errors.ingredients.message}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Instructions Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-brown-warm">Modo de Preparo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="instructions">Instruções</Label>
              <Textarea
                id="instructions"
                {...register('instructions')}
                placeholder="1. Pré-aqueça o forno a 180°C...&#10;2. Em uma tigela, misture...&#10;3. Adicione os ingredientes secos..."
                rows={8}
                className={errors.instructions ? 'border-destructive' : ''}
              />
              {errors.instructions && (
                <p className="text-sm text-destructive">{errors.instructions.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Observações</Label>
              <Textarea
                id="notes"
                {...register('notes')}
                placeholder="Dicas especiais, variações, observações sobre armazenamento..."
                rows={3}
                className={errors.notes ? 'border-destructive' : ''}
              />
              {errors.notes && (
                <p className="text-sm text-destructive">{errors.notes.message}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Cost Calculator */}
        <CostCalculator
          ingredients={watchedValues.ingredients}
          servings={servings}
          profitMargin={200}
          onCostChange={handleCostChange}
        />

        {/* Recipe Summary */}
        {watchedValues.name && watchedValues.ingredients && watchedValues.ingredients.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-brown-warm">Resumo da Receita</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="space-y-2">
                  <div className="font-medium text-muted-foreground">Informações Básicas</div>
                  <div>Nome: {watchedValues.name}</div>
                  <div>Porções: {servings}</div>
                  {totalTime > 0 && <div>Tempo total: {formatTime(totalTime)}</div>}
                  {watchedValues.difficulty && (
                    <div>Dificuldade: {DIFFICULTY_OPTIONS.find(d => d.value === watchedValues.difficulty)?.label}</div>
                  )}
                </div>
                <div className="space-y-2">
                  <div className="font-medium text-muted-foreground">Custos</div>
                  <div>Custo total: {formatCurrency(totalCost)}</div>
                  <div>Custo por porção: {formatCurrency(costPerServing)}</div>
                  <div>Ingredientes: {watchedValues.ingredients.length}</div>
                </div>
                <div className="space-y-2">
                  <div className="font-medium text-muted-foreground">Status</div>
                  <div className="flex items-center gap-2">
                    {watchedValues.name ? (
                      <Badge variant="outline" className="text-green-600">Nome ✓</Badge>
                    ) : (
                      <Badge variant="outline" className="text-red-600">Nome ✗</Badge>
                    )}
                    {watchedValues.ingredients && watchedValues.ingredients.length > 0 ? (
                      <Badge variant="outline" className="text-green-600">Ingredientes ✓</Badge>
                    ) : (
                      <Badge variant="outline" className="text-red-600">Ingredientes ✗</Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4 pt-4">
          <Button
            type="submit"
            disabled={loading}
            className="flex-1"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {isEditing ? 'Atualizando...' : 'Criando...'}
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {isEditing ? 'Atualizar' : 'Criar'} Receita
              </>
            )}
          </Button>
          
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (hasUnsavedChanges) {
                  const confirmed = window.confirm(
                    'Você tem alterações não salvas. Tem certeza que deseja cancelar?'
                  );
                  if (confirmed) {
                    onCancel();
                  }
                } else {
                  onCancel();
                }
              }}
              disabled={loading}
            >
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
          )}
        </div>
      </form>
    </div>
  );
};