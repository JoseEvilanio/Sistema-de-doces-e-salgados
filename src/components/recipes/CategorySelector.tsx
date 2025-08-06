// Enhanced category selector with quick add functionality
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Tag, Palette } from 'lucide-react';
import { RecipeCategory } from '@/types/recipe';
import { useRecipeCategories, useCreateCategory } from '@/hooks/useRecipeCategories';
import { toast } from 'sonner';

// Quick category creation schema
const quickCategorySchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(50, 'Nome muito longo'),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Cor inválida'),
});

type QuickCategoryValues = z.infer<typeof quickCategorySchema>;

// Predefined colors for quick selection
const QUICK_COLORS = [
  '#8B4513', // Brown
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#45B7D1', // Blue
  '#96CEB4', // Green
  '#FFEAA7', // Yellow
  '#DDA0DD', // Plum
  '#F4A460', // Sandy Brown
];

interface CategorySelectorProps {
  value?: string;
  onValueChange: (value: string | undefined) => void;
  placeholder?: string;
  className?: string;
  error?: string;
}

interface QuickAddCategoryProps {
  onCategoryAdded?: (category: RecipeCategory) => void;
}

const QuickAddCategory: React.FC<QuickAddCategoryProps> = ({ onCategoryAdded }) => {
  const [isOpen, setIsOpen] = useState(false);
  const createMutation = useCreateCategory();
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<QuickCategoryValues>({
    resolver: zodResolver(quickCategorySchema),
    defaultValues: {
      name: '',
      color: '#8B4513'
    }
  });

  const selectedColor = watch('color');

  const onSubmit = async (data: QuickCategoryValues) => {
    try {
      const newCategory = await createMutation.mutateAsync({
        name: data.name.trim(),
        color: data.color
      });
      
      onCategoryAdded?.(newCategory);
      setIsOpen(false);
      reset();
      toast.success('Categoria criada com sucesso!');
    } catch (error) {
      console.error('Error creating category:', error);
    }
  };

  const loading = isSubmitting || createMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" type="button">
          <Plus className="h-4 w-4 mr-2" />
          Nova Categoria
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Criar Categoria Rápida</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="quick-name">Nome da Categoria *</Label>
            <Input
              id="quick-name"
              {...register('name')}
              placeholder="Ex: Bolos, Doces, Salgados"
              className={errors.name ? 'border-destructive' : ''}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          {/* Color Selection */}
          <div className="space-y-2">
            <Label>Cor</Label>
            <div className="flex items-center gap-2">
              <div 
                className="w-6 h-6 rounded-full border-2 border-gray-300"
                style={{ backgroundColor: selectedColor }}
              />
              <div className="flex gap-1">
                {QUICK_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setValue('color', color)}
                    className={`w-6 h-6 rounded-full border transition-all hover:scale-110 ${
                      selectedColor === color ? 'border-gray-800 ring-1 ring-gray-400' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button
              type="submit"
              disabled={loading}
              className="flex-1"
              size="sm"
            >
              {loading ? 'Criando...' : 'Criar'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={loading}
              size="sm"
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  value,
  onValueChange,
  placeholder = "Selecionar categoria",
  className,
  error
}) => {
  const { data: categories = [], isLoading } = useRecipeCategories();

  const handleCategoryAdded = (newCategory: RecipeCategory) => {
    // Automatically select the newly created category
    onValueChange(newCategory.id);
  };

  const selectedCategory = categories.find(cat => cat.id === value);

  return (
    <div className={className}>
      <div className="flex gap-2">
        <div className="flex-1">
          <Select value={value || 'none'} onValueChange={(val) => onValueChange(val === 'none' ? undefined : val)}>
            <SelectTrigger className={error ? 'border-destructive' : ''}>
              <SelectValue placeholder={placeholder}>
                {selectedCategory && (
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: selectedCategory.color }}
                    />
                    {selectedCategory.name}
                  </div>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-gray-300" />
                  Sem categoria
                </div>
              </SelectItem>
              {isLoading ? (
                <SelectItem value="loading" disabled>
                  Carregando categorias...
                </SelectItem>
              ) : (
                categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: category.color }}
                      />
                      <span>{category.name}</span>
                      {category.description && (
                        <span className="text-xs text-muted-foreground ml-2">
                          {category.description}
                        </span>
                      )}
                    </div>
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
        
        <QuickAddCategory onCategoryAdded={handleCategoryAdded} />
      </div>
      
      {error && (
        <p className="text-sm text-destructive mt-1">{error}</p>
      )}
      
      {/* Category Preview */}
      {selectedCategory && (
        <div className="mt-2">
          <Badge 
            variant="outline" 
            className="text-xs"
            style={{ 
              borderColor: selectedCategory.color,
              color: selectedCategory.color 
            }}
          >
            <Tag className="h-3 w-3 mr-1" />
            {selectedCategory.name}
            {selectedCategory.description && ` - ${selectedCategory.description}`}
          </Badge>
        </div>
      )}
    </div>
  );
};