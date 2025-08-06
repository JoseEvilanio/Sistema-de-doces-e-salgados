// Ingredient form component for creating and editing ingredients
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Save, X } from 'lucide-react';
import { 
  Ingredient, 
  IngredientFormData, 
  ingredientFormSchema, 
  IngredientFormValues,
  UnitType 
} from '@/types/recipe';
import { useCreateIngredient, useUpdateIngredient } from '@/hooks/useIngredients';
import { formatUnitName } from '@/utils/recipeUtils';

interface IngredientFormProps {
  ingredient?: Ingredient;
  onSuccess?: (ingredient: Ingredient) => void;
  onCancel?: () => void;
  className?: string;
}

const UNIT_OPTIONS: { value: UnitType; label: string }[] = [
  { value: 'g', label: 'Gramas (g)' },
  { value: 'kg', label: 'Quilogramas (kg)' },
  { value: 'ml', label: 'Mililitros (ml)' },
  { value: 'l', label: 'Litros (l)' },
  { value: 'unidade', label: 'Unidades' },
  { value: 'colher_sopa', label: 'Colheres de sopa' },
  { value: 'colher_cha', label: 'Colheres de chá' },
  { value: 'xicara', label: 'Xícaras' },
];

export const IngredientForm: React.FC<IngredientFormProps> = ({
  ingredient,
  onSuccess,
  onCancel,
  className
}) => {
  const isEditing = !!ingredient;
  const createMutation = useCreateIngredient();
  const updateMutation = useUpdateIngredient();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<IngredientFormValues>({
    resolver: zodResolver(ingredientFormSchema),
    defaultValues: ingredient ? {
      name: ingredient.name,
      unit: ingredient.unit,
      cost_per_unit: ingredient.cost_per_unit,
      supplier: ingredient.supplier || '',
      notes: ingredient.notes || '',
    } : {
      name: '',
      unit: 'g',
      cost_per_unit: 0,
      supplier: '',
      notes: '',
    }
  });

  const selectedUnit = watch('unit');
  const isLoading = isSubmitting || createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (data: IngredientFormValues) => {
    try {
      const formData: IngredientFormData = {
        name: data.name.trim(),
        unit: data.unit,
        cost_per_unit: Number(data.cost_per_unit),
        supplier: data.supplier?.trim() || undefined,
        notes: data.notes?.trim() || undefined,
      };

      let result: Ingredient;

      if (isEditing) {
        result = await updateMutation.mutateAsync({
          id: ingredient.id,
          data: formData
        });
      } else {
        result = await createMutation.mutateAsync(formData);
      }

      onSuccess?.(result);
    } catch (error) {
      // Error handling is done in the mutation hooks
      console.error('Form submission error:', error);
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-brown-warm flex items-center gap-2">
          {isEditing ? 'Editar Ingrediente' : 'Novo Ingrediente'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name Field */}
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Ingrediente *</Label>
            <Input
              id="name"
              {...register('name')}
              placeholder="Ex: Farinha de trigo"
              className={errors.name ? 'border-destructive' : ''}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          {/* Unit and Cost Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Unit Field */}
            <div className="space-y-2">
              <Label htmlFor="unit">Unidade de Medida *</Label>
              <Select
                value={selectedUnit}
                onValueChange={(value: UnitType) => setValue('unit', value)}
              >
                <SelectTrigger className={errors.unit ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Selecione a unidade" />
                </SelectTrigger>
                <SelectContent>
                  {UNIT_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.unit && (
                <p className="text-sm text-destructive">{errors.unit.message}</p>
              )}
            </div>

            {/* Cost Field */}
            <div className="space-y-2">
              <Label htmlFor="cost_per_unit">
                Custo por {formatUnitName(selectedUnit)} *
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                  R$
                </span>
                <Input
                  id="cost_per_unit"
                  type="number"
                  step="0.01"
                  min="0"
                  {...register('cost_per_unit', { valueAsNumber: true })}
                  placeholder="0,00"
                  className={`pl-8 ${errors.cost_per_unit ? 'border-destructive' : ''}`}
                />
              </div>
              {errors.cost_per_unit && (
                <p className="text-sm text-destructive">{errors.cost_per_unit.message}</p>
              )}
            </div>
          </div>

          {/* Supplier Field */}
          <div className="space-y-2">
            <Label htmlFor="supplier">Fornecedor</Label>
            <Input
              id="supplier"
              {...register('supplier')}
              placeholder="Ex: Mercado Central"
              className={errors.supplier ? 'border-destructive' : ''}
            />
            {errors.supplier && (
              <p className="text-sm text-destructive">{errors.supplier.message}</p>
            )}
          </div>

          {/* Notes Field */}
          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Observações sobre o ingrediente..."
              rows={3}
              className={errors.notes ? 'border-destructive' : ''}
            />
            {errors.notes && (
              <p className="text-sm text-destructive">{errors.notes.message}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-4">
            <Button
              type="submit"
              disabled={isLoading}
              className="flex-1"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isEditing ? 'Atualizando...' : 'Criando...'}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {isEditing ? 'Atualizar' : 'Criar'} Ingrediente
                </>
              )}
            </Button>
            
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isLoading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};