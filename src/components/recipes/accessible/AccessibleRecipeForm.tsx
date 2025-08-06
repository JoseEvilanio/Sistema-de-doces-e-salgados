// Accessibility-enhanced recipe form component
import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { Progress } from '@/components/ui/progress';
import { 
  Loader2, 
  Save, 
  X, 
  Clock, 
  Users, 
  ChefHat, 
  AlertCircle, 
  Info,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { 
  Recipe, 
  RecipeFormData, 
  recipeFormSchema, 
  RecipeFormValues,
  DifficultyLevel,
  RecipeFormIngredient 
} from '@/types/recipe';
import { IngredientSelector } from '@/components/ingredients/IngredientSelector';
import { CostCalculator } from '../CostCalculator';
import { ImageUpload } from '../ImageUpload';
import { CategorySelector } from '../CategorySelector';
import { useRecipeCategories } from '@/hooks/useRecipeCategories';
import { formatTime, getDifficultyInfo } from '@/utils/recipeUtils';
import { formatCurrency } from '@/utils/costUtils';
import { toast } from 'sonner';

interface AccessibleRecipeFormProps {
  recipe?: Recipe;
  onSubmit: (data: RecipeFormData) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
  className?: string;
}

const DIFFICULTY_OPTIONS: { value: DifficultyLevel; label: string; color: string; description: string }[] = [
  { 
    value: 'facil', 
    label: 'Fácil', 
    color: 'green',
    description: 'Receita simples, adequada para iniciantes'
  },
  { 
    value: 'medio', 
    label: 'Médio', 
    color: 'yellow',
    description: 'Receita com complexidade moderada, requer alguma experiência'
  },
  { 
    value: 'dificil', 
    label: 'Difícil', 
    color: 'red',
    description: 'Receita complexa, requer experiência avançada'
  },
];

// Accessible form field wrapper with enhanced error handling
const AccessibleFormField = React.memo<{
  id: string;
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  helpText?: string;
}>(({ id, label, description, error, required, children, helpText }) => {
  const errorId = `${id}-error`;
  const descriptionId = `${id}-description`;
  const helpId = `${id}-help`;

  return (
    <div className="space-y-2">
      <Label 
        htmlFor={id} 
        className={cn(
          "text-sm font-medium",
          error && "text-destructive",
          required && "after:content-['*'] after:ml-1 after:text-destructive"
        )}
      >
        {label}
      </Label>
      
      {description && (
        <p id={descriptionId} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
      
      <div className="relative">
        {React.cloneElement(children as React.ReactElement, {
          id,
          'aria-describedby': [
            description && descriptionId,
            error && errorId,
            helpText && helpId
          ].filter(Boolean).join(' '),
          'aria-invalid': !!error,
          'aria-required': required,
          className: cn(
            (children as React.ReactElement).props.className,
            error && "border-destructive focus:border-destructive focus:ring-destructive"
          )
        })}
        
        {error && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
          </div>
        )}
      </div>
      
      {error && (
        <div 
          id={errorId} 
          className="flex items-center gap-2 text-sm text-destructive"
          role="alert"
          aria-live="polite"
        >
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          {error}
        </div>
      )}
      
      {helpText && !error && (
        <p id={helpId} className="text-sm text-muted-foreground">
          {helpText}
        </p>
      )}
    </div>
  );
});

AccessibleFormField.displayName = 'AccessibleFormField';

// Progress indicator for form completion
const FormProgress = React.memo<{
  completedFields: number;
  totalFields: number;
  requiredFields: string[];
  currentValues: any;
}>(({ completedFields, totalFields, requiredFields, currentValues }) => {
  const progress = (completedFields / totalFields) * 100;
  const missingRequired = requiredFields.filter(field => !currentValues[field]);
  
  return (
    <div className="space-y-2" role="region" aria-label="Progresso do formulário">
      <div className="flex items-center justify-between text-sm">
        <span>Progresso do formulário</span>
        <span aria-live="polite">
          {completedFields} de {totalFields} campos preenchidos
        </span>
      </div>
      
      <Progress 
        value={progress} 
        className="h-2"
        aria-label={`Progresso: ${Math.round(progress)}% completo`}
      />
      
      {missingRequired.length > 0 && (
        <div className="text-sm text-muted-foreground">
          <span className="sr-only">Campos obrigatórios pendentes:</span>
          Campos obrigatórios pendentes: {missingRequired.length}
        </div>
      )}
    </div>
  );
});

FormProgress.displayName = 'FormProgress';

export const AccessibleRecipeForm: React.FC<AccessibleRecipeFormProps> = ({
  recipe,
  onSubmit,
  onCancel,
  isLoading = false,
  className
}) => {
  const [ingredients, setIngredients] = useState<RecipeFormIngredient[]>(
    recipe?.ingredients?.map(ing => ({
      ingredient_id: ing.ingredient_id,
      quantity: ing.quantity,
      unit: ing.unit,
      notes: ing.notes || ''
    })) || []
  );
  
  const [totalCost, setTotalCost] = useState(0);
  const [costPerServing, setCostPerServing] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [imageUrl, setImageUrl] = useState(recipe?.image_url || '');
  
  const formRef = useRef<HTMLFormElement>(null);
  const firstErrorRef = useRef<HTMLElement>(null);
  const { data: categories = [] } = useRecipeCategories();

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isValid, touchedFields },
    setValue,
    trigger,
    reset
  } = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: {
      name: recipe?.name || '',
      description: recipe?.description || '',
      category_id: recipe?.category_id || '',
      difficulty: recipe?.difficulty || undefined,
      prep_time: recipe?.prep_time || undefined,
      cook_time: recipe?.cook_time || undefined,
      servings: recipe?.servings || 1,
      instructions: recipe?.instructions || '',
      notes: recipe?.notes || '',
    },
    mode: 'onChange'
  });

  const watchedValues = watch();
  const isEditMode = !!recipe;

  // Calculate form completion progress
  const { completedFields, totalFields } = React.useMemo(() => {
    const fields = [
      'name', 'description', 'category_id', 'difficulty', 
      'prep_time', 'cook_time', 'servings', 'instructions', 'notes'
    ];
    
    const completed = fields.filter(field => {
      const value = watchedValues[field as keyof RecipeFormValues];
      return value !== undefined && value !== '' && value !== null;
    }).length + (ingredients.length > 0 ? 1 : 0) + (imageUrl ? 1 : 0);
    
    return { completedFields: completed, totalFields: fields.length + 2 };
  }, [watchedValues, ingredients.length, imageUrl]);

  const requiredFields = ['name', 'servings'];

  // Track unsaved changes
  useEffect(() => {
    const hasChanges = Object.keys(touchedFields).length > 0 || 
                      ingredients.length > 0 || 
                      imageUrl !== (recipe?.image_url || '');
    setHasUnsavedChanges(hasChanges);
  }, [touchedFields, ingredients, imageUrl, recipe?.image_url]);

  // Calculate total time
  const totalTime = (watchedValues.prep_time || 0) + (watchedValues.cook_time || 0);

  // Handle cost calculation updates
  const handleCostChange = useCallback((newTotalCost: number, newCostPerServing: number) => {
    setTotalCost(newTotalCost);
    setCostPerServing(newCostPerServing);
  }, []);

  // Handle form submission with accessibility announcements
  const handleFormSubmit = async (data: RecipeFormValues) => {
    try {
      // Announce form submission to screen readers
      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', 'polite');
      announcement.setAttribute('aria-atomic', 'true');
      announcement.className = 'sr-only';
      announcement.textContent = isEditMode ? 'Atualizando receita...' : 'Criando receita...';
      document.body.appendChild(announcement);

      const formData: RecipeFormData = {
        ...data,
        ingredients,
        image_url: imageUrl || undefined,
        total_cost: totalCost,
        cost_per_serving: costPerServing,
      };

      await onSubmit(formData);
      
      // Success announcement
      announcement.textContent = isEditMode ? 'Receita atualizada com sucesso!' : 'Receita criada com sucesso!';
      
      setTimeout(() => {
        document.body.removeChild(announcement);
      }, 1000);
      
      setHasUnsavedChanges(false);
    } catch (error) {
      // Error announcement
      const announcement = document.createElement('div');
      announcement.setAttribute('aria-live', 'assertive');
      announcement.setAttribute('aria-atomic', 'true');
      announcement.className = 'sr-only';
      announcement.textContent = 'Erro ao salvar receita. Verifique os dados e tente novamente.';
      document.body.appendChild(announcement);
      
      setTimeout(() => {
        document.body.removeChild(announcement);
      }, 3000);
    }
  };

  // Handle form errors with focus management
  const handleFormError = useCallback(() => {
    // Find first error field and focus it
    const errorFields = Object.keys(errors);
    if (errorFields.length > 0) {
      const firstErrorField = errorFields[0];
      const errorElement = document.getElementById(firstErrorField);
      if (errorElement) {
        errorElement.focus();
        errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [errors]);

  // Warn about unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'Você tem alterações não salvas. Deseja realmente sair?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (isValid && !isLoading) {
          handleSubmit(handleFormSubmit, handleFormError)();
        }
      }
      
      // Escape to cancel
      if (e.key === 'Escape' && onCancel) {
        if (hasUnsavedChanges) {
          const confirmed = window.confirm('Você tem alterações não salvas. Deseja realmente cancelar?');
          if (confirmed) {
            onCancel();
          }
        } else {
          onCancel();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isValid, isLoading, hasUnsavedChanges, onCancel, handleSubmit, handleFormSubmit, handleFormError]);

  return (
    <div className={cn("space-y-6", className)}>
      {/* Form header with progress */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-brown-warm">
            {isEditMode ? 'Editar Receita' : 'Nova Receita'}
          </h1>
          <p className="text-muted-foreground">
            {isEditMode 
              ? 'Modifique os dados da sua receita abaixo'
              : 'Preencha os dados para criar uma nova receita'
            }
          </p>
        </div>
        
        <FormProgress
          completedFields={completedFields}
          totalFields={totalFields}
          requiredFields={requiredFields}
          currentValues={watchedValues}
        />
      </div>

      {/* Keyboard shortcuts help */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Atalhos do teclado:</strong> Ctrl+S para salvar, Esc para cancelar
        </AlertDescription>
      </Alert>

      <form 
        ref={formRef}
        onSubmit={handleSubmit(handleFormSubmit, handleFormError)}
        className="space-y-6"
        noValidate
        aria-label={isEditMode ? 'Formulário de edição de receita' : 'Formulário de criação de receita'}
      >
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ChefHat className="h-5 w-5" />
              Informações Básicas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <AccessibleFormField
                    id="name"
                    label="Nome da Receita"
                    description="Digite um nome descritivo para sua receita"
                    error={errors.name?.message}
                    required
                    helpText="Exemplo: Bolo de Chocolate com Cobertura"
                  >
                    <Input
                      {...field}
                      placeholder="Ex: Bolo de Chocolate"
                      autoComplete="off"
                      maxLength={100}
                    />
                  </AccessibleFormField>
                )}
              />

              <Controller
                name="category_id"
                control={control}
                render={({ field }) => (
                  <AccessibleFormField
                    id="category_id"
                    label="Categoria"
                    description="Selecione a categoria da receita"
                    error={errors.category_id?.message}
                    helpText="Ajuda a organizar suas receitas"
                  >
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-full" 
                                style={{ backgroundColor: category.color }}
                                aria-hidden="true"
                              />
                              {category.name}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </AccessibleFormField>
                )}
              />
            </div>

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <AccessibleFormField
                  id="description"
                  label="Descrição"
                  description="Descreva brevemente sua receita"
                  error={errors.description?.message}
                  helpText="Uma descrição atrativa ajuda outros a entender sua receita"
                >
                  <Textarea
                    {...field}
                    placeholder="Descreva sua receita..."
                    rows={3}
                    maxLength={500}
                  />
                </AccessibleFormField>
              )}
            />
          </CardContent>
        </Card>

        {/* Time and Difficulty */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Tempo e Dificuldade
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Controller
                name="prep_time"
                control={control}
                render={({ field }) => (
                  <AccessibleFormField
                    id="prep_time"
                    label="Tempo de Preparo"
                    description="Em minutos"
                    error={errors.prep_time?.message}
                    helpText="Tempo para preparar os ingredientes"
                  >
                    <Input
                      {...field}
                      type="number"
                      min="0"
                      max="1440"
                      placeholder="30"
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </AccessibleFormField>
                )}
              />

              <Controller
                name="cook_time"
                control={control}
                render={({ field }) => (
                  <AccessibleFormField
                    id="cook_time"
                    label="Tempo de Cozimento"
                    description="Em minutos"
                    error={errors.cook_time?.message}
                    helpText="Tempo no forno ou fogão"
                  >
                    <Input
                      {...field}
                      type="number"
                      min="0"
                      max="1440"
                      placeholder="45"
                      onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </AccessibleFormField>
                )}
              />

              <Controller
                name="servings"
                control={control}
                render={({ field }) => (
                  <AccessibleFormField
                    id="servings"
                    label="Porções"
                    description="Número de porções"
                    error={errors.servings?.message}
                    required
                    helpText="Quantas pessoas a receita serve"
                  >
                    <Input
                      {...field}
                      type="number"
                      min="1"
                      max="100"
                      placeholder="8"
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </AccessibleFormField>
                )}
              />
            </div>

            {totalTime > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-2 text-blue-800">
                  <Clock className="h-4 w-4" />
                  <span className="font-medium">Tempo Total: {formatTime(totalTime)}</span>
                </div>
              </div>
            )}

            <Controller
              name="difficulty"
              control={control}
              render={({ field }) => (
                <AccessibleFormField
                  id="difficulty"
                  label="Dificuldade"
                  description="Nível de dificuldade da receita"
                  error={errors.difficulty?.message}
                  helpText="Ajuda outros cozinheiros a avaliar se conseguem fazer"
                >
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a dificuldade" />
                    </SelectTrigger>
                    <SelectContent>
                      {DIFFICULTY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-xs border-current",
                                option.color === 'green' && "text-green-600 border-green-200",
                                option.color === 'yellow' && "text-yellow-600 border-yellow-200",
                                option.color === 'red' && "text-red-600 border-red-200"
                              )}
                            >
                              {option.label}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {option.description}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </AccessibleFormField>
              )}
            />
          </CardContent>
        </Card>

        {/* Ingredients */}
        <Card>
          <CardHeader>
            <CardTitle>Ingredientes</CardTitle>
          </CardHeader>
          <CardContent>
            <IngredientSelector
              ingredients={ingredients}
              onChange={setIngredients}
              aria-label="Lista de ingredientes da receita"
            />
            {ingredients.length === 0 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Adicione pelo menos um ingrediente para continuar
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Cost Calculator */}
        {ingredients.length > 0 && (
          <CostCalculator
            ingredients={ingredients}
            servings={watchedValues.servings || 1}
            onCostChange={handleCostChange}
          />
        )}

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Instruções e Observações</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Controller
              name="instructions"
              control={control}
              render={({ field }) => (
                <AccessibleFormField
                  id="instructions"
                  label="Modo de Preparo"
                  description="Descreva passo a passo como fazer a receita"
                  error={errors.instructions?.message}
                  helpText="Seja detalhado para que outros possam seguir facilmente"
                >
                  <Textarea
                    {...field}
                    placeholder="1. Pré-aqueça o forno a 180°C...&#10;2. Em uma tigela, misture..."
                    rows={6}
                    maxLength={2000}
                  />
                </AccessibleFormField>
              )}
            />

            <Controller
              name="notes"
              control={control}
              render={({ field }) => (
                <AccessibleFormField
                  id="notes"
                  label="Observações"
                  description="Dicas extras, substituições ou observações importantes"
                  error={errors.notes?.message}
                  helpText="Informações adicionais que podem ser úteis"
                >
                  <Textarea
                    {...field}
                    placeholder="Dicas, substituições, observações..."
                    rows={3}
                    maxLength={1000}
                  />
                </AccessibleFormField>
              )}
            />
          </CardContent>
        </Card>

        {/* Image Upload */}
        <Card>
          <CardHeader>
            <CardTitle>Imagem da Receita</CardTitle>
          </CardHeader>
          <CardContent>
            <ImageUpload
              onImageChange={setImageUrl}
              currentImage={imageUrl}
              aria-label="Upload de imagem da receita"
            />
          </CardContent>
        </Card>

        {/* Form Actions */}
        <div className="flex items-center justify-between gap-4 pt-6 border-t">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {hasUnsavedChanges && (
              <>
                <AlertCircle className="h-4 w-4 text-orange-500" />
                <span>Alterações não salvas</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (hasUnsavedChanges) {
                    const confirmed = window.confirm('Você tem alterações não salvas. Deseja realmente cancelar?');
                    if (confirmed) {
                      onCancel();
                    }
                  } else {
                    onCancel();
                  }
                }}
                disabled={isLoading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
            )}

            <Button
              type="submit"
              disabled={isLoading || !isValid || ingredients.length === 0}
              className="min-w-[120px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isEditMode ? 'Atualizando...' : 'Criando...'}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {isEditMode ? 'Atualizar Receita' : 'Criar Receita'}
                </>
              )}
            </Button>
          </div>
        </div>
      </form>

      {/* Screen reader status updates */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {isLoading && (isEditMode ? 'Atualizando receita...' : 'Criando receita...')}
      </div>
    </div>
  );
};