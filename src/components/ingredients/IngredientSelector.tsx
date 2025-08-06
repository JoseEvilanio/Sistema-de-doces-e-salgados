// Ingredient selector component with autocomplete and cost calculation
import React, { useState, useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Trash2, Plus, Calculator, Check, ChevronsUpDown } from 'lucide-react';
import { 
  RecipeFormIngredient, 
  recipeFormIngredientSchema, 
  RecipeFormIngredientValues,
  Ingredient,
  UnitType 
} from '@/types/recipe';
import { useAllIngredients } from '@/hooks/useIngredients';
import { IngredientQuickAdd } from './IngredientQuickAdd';
import { calculateIngredientCost } from '@/utils/costUtils';
import { formatCurrency } from '@/utils/costUtils';
import { formatQuantity, areUnitsCompatible } from '@/utils/recipeUtils';
import { cn } from '@/lib/utils';

interface IngredientSelectorProps {
  ingredients: RecipeFormIngredient[];
  onChange: (ingredients: RecipeFormIngredient[]) => void;
  className?: string;
}

interface IngredientRowProps {
  ingredient: RecipeFormIngredient;
  index: number;
  availableIngredients: Ingredient[];
  onUpdate: (index: number, ingredient: RecipeFormIngredient) => void;
  onRemove: (index: number) => void;
}

const UNIT_OPTIONS: { value: string; label: string }[] = [
  { value: 'g', label: 'g' },
  { value: 'kg', label: 'kg' },
  { value: 'ml', label: 'ml' },
  { value: 'l', label: 'l' },
  { value: 'unidade', label: 'unidade' },
  { value: 'colher_sopa', label: 'col. sopa' },
  { value: 'colher_cha', label: 'col. chá' },
  { value: 'xicara', label: 'xícara' },
];

const IngredientRow: React.FC<IngredientRowProps> = ({
  ingredient,
  index,
  availableIngredients,
  onUpdate,
  onRemove
}) => {
  const [isIngredientOpen, setIsIngredientOpen] = useState(false);
  
  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<RecipeFormIngredientValues>({
    resolver: zodResolver(recipeFormIngredientSchema),
    defaultValues: ingredient,
    mode: 'onChange'
  });

  const watchedValues = watch();
  const selectedIngredient = availableIngredients.find(ing => ing.id === watchedValues.ingredient_id);

  // Update parent when form values change
  useEffect(() => {
    const subscription = watch((value) => {
      if (value.ingredient_id && value.quantity && value.unit) {
        onUpdate(index, value as RecipeFormIngredient);
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, onUpdate, index]);

  // Calculate cost for this ingredient
  const ingredientCost = useMemo(() => {
    if (!selectedIngredient || !watchedValues.quantity || !watchedValues.unit) {
      return 0;
    }
    return calculateIngredientCost(selectedIngredient, watchedValues.quantity, watchedValues.unit);
  }, [selectedIngredient, watchedValues.quantity, watchedValues.unit]);

  // Check if units are compatible
  const unitsCompatible = useMemo(() => {
    if (!selectedIngredient || !watchedValues.unit) return true;
    return areUnitsCompatible(watchedValues.unit, selectedIngredient.unit);
  }, [selectedIngredient, watchedValues.unit]);

  // Filter available units based on selected ingredient
  const compatibleUnits = useMemo(() => {
    if (!selectedIngredient) return UNIT_OPTIONS;
    
    return UNIT_OPTIONS.filter(unit => 
      areUnitsCompatible(unit.value, selectedIngredient.unit)
    );
  }, [selectedIngredient]);

  const handleIngredientSelect = (ingredientId: string) => {
    setValue('ingredient_id', ingredientId);
    setIsIngredientOpen(false);
    
    // Auto-select compatible unit if current unit is not compatible
    const newIngredient = availableIngredients.find(ing => ing.id === ingredientId);
    if (newIngredient && !areUnitsCompatible(watchedValues.unit, newIngredient.unit)) {
      setValue('unit', newIngredient.unit);
    }
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Ingredient Selector */}
        <div className="md:col-span-4">
          <Label>Ingrediente *</Label>
          <Popover open={isIngredientOpen} onOpenChange={setIsIngredientOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={isIngredientOpen}
                className={cn(
                  "w-full justify-between",
                  !watchedValues.ingredient_id && "text-muted-foreground",
                  errors.ingredient_id && "border-destructive"
                )}
              >
                {selectedIngredient?.name || "Selecionar ingrediente..."}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0">
              <Command>
                <CommandInput placeholder="Buscar ingrediente..." />
                <CommandList>
                  <CommandEmpty>
                    <div className="p-4 text-center">
                      <p className="text-sm text-muted-foreground mb-2">
                        Nenhum ingrediente encontrado
                      </p>
                      <IngredientQuickAdd
                        trigger={
                          <Button variant="outline" size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            Criar Ingrediente
                          </Button>
                        }
                        onIngredientAdded={(newIngredient) => {
                          handleIngredientSelect(newIngredient.id);
                        }}
                      />
                    </div>
                  </CommandEmpty>
                  <CommandGroup>
                    {availableIngredients.map((ing) => (
                      <CommandItem
                        key={ing.id}
                        value={ing.name}
                        onSelect={() => handleIngredientSelect(ing.id)}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            watchedValues.ingredient_id === ing.id ? "opacity-100" : "opacity-0"
                          )}
                        />
                        <div className="flex-1">
                          <div className="font-medium">{ing.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {formatCurrency(ing.cost_per_unit)}/{ing.unit}
                          </div>
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          {errors.ingredient_id && (
            <p className="text-sm text-destructive mt-1">{errors.ingredient_id.message}</p>
          )}
        </div>

        {/* Quantity */}
        <div className="md:col-span-2">
          <Label>Quantidade *</Label>
          <Input
            type="number"
            step="0.001"
            min="0"
            {...register('quantity', { valueAsNumber: true })}
            placeholder="0"
            className={errors.quantity ? 'border-destructive' : ''}
          />
          {errors.quantity && (
            <p className="text-sm text-destructive mt-1">{errors.quantity.message}</p>
          )}
        </div>

        {/* Unit */}
        <div className="md:col-span-2">
          <Label>Unidade *</Label>
          <Controller
            name="unit"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className={errors.unit ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Unidade" />
                </SelectTrigger>
                <SelectContent>
                  {compatibleUnits.map((unit) => (
                    <SelectItem key={unit.value} value={unit.value}>
                      {unit.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.unit && (
            <p className="text-sm text-destructive mt-1">{errors.unit.message}</p>
          )}
          {!unitsCompatible && (
            <p className="text-sm text-orange-600 mt-1">
              Unidade incompatível com o ingrediente
            </p>
          )}
        </div>

        {/* Cost Display */}
        <div className="md:col-span-2">
          <Label>Custo</Label>
          <div className="flex items-center h-10 px-3 py-2 border rounded-md bg-muted">
            <Calculator className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="font-medium text-brown-warm">
              {formatCurrency(ingredientCost)}
            </span>
          </div>
        </div>

        {/* Remove Button */}
        <div className="md:col-span-2 flex items-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRemove(index)}
            className="w-full text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Notes (full width) */}
        <div className="md:col-span-12">
          <Label>Observações</Label>
          <Textarea
            {...register('notes')}
            placeholder="Observações sobre este ingrediente na receita..."
            rows={2}
            className="resize-none"
          />
        </div>

        {/* Ingredient Info */}
        {selectedIngredient && (
          <div className="md:col-span-12">
            <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
              <Badge variant="secondary">
                {formatQuantity(watchedValues.quantity || 0, watchedValues.unit || '')}
              </Badge>
              <Badge variant="outline">
                {selectedIngredient.supplier || 'Sem fornecedor'}
              </Badge>
              {selectedIngredient.notes && (
                <Badge variant="outline" className="max-w-xs truncate">
                  {selectedIngredient.notes}
                </Badge>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

export const IngredientSelector: React.FC<IngredientSelectorProps> = ({
  ingredients,
  onChange,
  className
}) => {
  const { data: availableIngredients = [], isLoading } = useAllIngredients();

  const handleAddIngredient = () => {
    const newIngredient: RecipeFormIngredient = {
      ingredient_id: '',
      quantity: 0,
      unit: 'g',
      notes: ''
    };
    onChange([...ingredients, newIngredient]);
  };

  const handleUpdateIngredient = (index: number, ingredient: RecipeFormIngredient) => {
    const updated = [...ingredients];
    updated[index] = ingredient;
    onChange(updated);
  };

  const handleRemoveIngredient = (index: number) => {
    const updated = ingredients.filter((_, i) => i !== index);
    onChange(updated);
  };

  const totalCost = useMemo(() => {
    return ingredients.reduce((total, ingredient) => {
      const availableIngredient = availableIngredients.find(ing => ing.id === ingredient.ingredient_id);
      if (availableIngredient && ingredient.quantity && ingredient.unit) {
        return total + calculateIngredientCost(availableIngredient, ingredient.quantity, ingredient.unit);
      }
      return total;
    }, 0);
  }, [ingredients, availableIngredients]);

  if (isLoading) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brown-warm mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Carregando ingredientes...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">Ingredientes da Receita</Label>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-brown-warm">
            Total: {formatCurrency(totalCost)}
          </Badge>
          <IngredientQuickAdd
            trigger={
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Novo Ingrediente
              </Button>
            }
          />
        </div>
      </div>

      {ingredients.length === 0 ? (
        <Card className="p-8">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">
              Nenhum ingrediente adicionado ainda
            </p>
            <Button onClick={handleAddIngredient} variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Primeiro Ingrediente
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {ingredients.map((ingredient, index) => (
            <IngredientRow
              key={index}
              ingredient={ingredient}
              index={index}
              availableIngredients={availableIngredients}
              onUpdate={handleUpdateIngredient}
              onRemove={handleRemoveIngredient}
            />
          ))}
        </div>
      )}

      {ingredients.length > 0 && (
        <div className="flex justify-between items-center pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={handleAddIngredient}
          >
            <Plus className="h-4 w-4 mr-2" />
            Adicionar Ingrediente
          </Button>
          
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Custo total dos ingredientes</p>
            <p className="text-lg font-semibold text-brown-warm">
              {formatCurrency(totalCost)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};