// Category management component for creating, editing and deleting recipe categories
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Loader2, 
  Plus, 
  Edit, 
  Trash2, 
  MoreVertical, 
  Tag, 
  Palette,
  AlertCircle,
  Info
} from 'lucide-react';
import { RecipeCategory } from '@/types/recipe';
import { 
  useRecipeCategories, 
  useCreateCategory, 
  useUpdateCategory, 
  useDeleteCategory,
  useCategoryStats
} from '@/hooks/useRecipeCategories';
import { toast } from 'sonner';

// Validation schema for category form
const categoryFormSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(50, 'Nome muito longo'),
  description: z.string().max(200, 'Descrição muito longa').optional(),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Cor deve ser um código hexadecimal válido'),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

// Predefined colors for categories
const CATEGORY_COLORS = [
  '#8B4513', // Brown (default)
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#45B7D1', // Blue
  '#96CEB4', // Green
  '#FFEAA7', // Yellow
  '#DDA0DD', // Plum
  '#F4A460', // Sandy Brown
  '#20B2AA', // Light Sea Green
  '#FF7F50', // Coral
  '#9370DB', // Medium Purple
  '#32CD32', // Lime Green
];

interface CategoryFormProps {
  category?: RecipeCategory;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const CategoryForm: React.FC<CategoryFormProps> = ({ category, onSuccess, onCancel }) => {
  const isEditing = !!category;
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: category ? {
      name: category.name,
      description: category.description || '',
      color: category.color
    } : {
      name: '',
      description: '',
      color: '#8B4513'
    }
  });

  const selectedColor = watch('color');

  const onSubmit = async (data: CategoryFormValues) => {
    try {
      if (isEditing) {
        await updateMutation.mutateAsync({
          id: category.id,
          data: {
            name: data.name.trim(),
            description: data.description?.trim() || undefined,
            color: data.color
          }
        });
      } else {
        await createMutation.mutateAsync({
          name: data.name.trim(),
          description: data.description?.trim() || undefined,
          color: data.color
        });
      }
      onSuccess?.();
    } catch (error) {
      console.error('Error saving category:', error);
    }
  };

  const loading = isSubmitting || createMutation.isPending || updateMutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Name */}
      <div className="space-y-2">
        <Label htmlFor="name">Nome da Categoria *</Label>
        <Input
          id="name"
          {...register('name')}
          placeholder="Ex: Bolos, Doces, Salgados"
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
          placeholder="Breve descrição da categoria..."
          rows={3}
          className={errors.description ? 'border-destructive' : ''}
        />
        {errors.description && (
          <p className="text-sm text-destructive">{errors.description.message}</p>
        )}
      </div>

      {/* Color Picker */}
      <div className="space-y-2">
        <Label>Cor da Categoria *</Label>
        <div className="space-y-3">
          {/* Color Preview */}
          <div className="flex items-center gap-3">
            <div 
              className="w-8 h-8 rounded-full border-2 border-gray-300"
              style={{ backgroundColor: selectedColor }}
            />
            <Input
              type="color"
              {...register('color')}
              className="w-20 h-10 p-1 border rounded cursor-pointer"
            />
            <span className="text-sm text-muted-foreground">{selectedColor}</span>
          </div>
          
          {/* Predefined Colors */}
          <div className="grid grid-cols-6 gap-2">
            {CATEGORY_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setValue('color', color)}
                className={`w-8 h-8 rounded-full border-2 transition-all hover:scale-110 ${
                  selectedColor === color ? 'border-gray-800 ring-2 ring-gray-300' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>
        {errors.color && (
          <p className="text-sm text-destructive">{errors.color.message}</p>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4">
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
              <Tag className="h-4 w-4 mr-2" />
              {isEditing ? 'Atualizar' : 'Criar'} Categoria
            </>
          )}
        </Button>
        
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
          >
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
};

interface CategoryCardProps {
  category: RecipeCategory;
  recipeCount: number;
  onEdit: (category: RecipeCategory) => void;
  onDelete: (category: RecipeCategory) => void;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ 
  category, 
  recipeCount, 
  onEdit, 
  onDelete 
}) => {
  return (
    <Card className="relative">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div 
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: category.color }}
            />
            <CardTitle className="text-lg">{category.name}</CardTitle>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(category)}>
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onDelete(category)}
                className="text-destructive"
                disabled={recipeCount > 0}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Deletar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      
      <CardContent>
        {category.description && (
          <p className="text-sm text-muted-foreground mb-3">
            {category.description}
          </p>
        )}
        
        <div className="flex items-center justify-between">
          <Badge variant="outline" className="text-xs">
            {recipeCount} {recipeCount === 1 ? 'receita' : 'receitas'}
          </Badge>
          
          <div className="text-xs text-muted-foreground">
            {new Date(category.created_at).toLocaleDateString('pt-BR')}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const CategoryManager: React.FC = () => {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<RecipeCategory | null>(null);
  
  const { data: categories = [], isLoading } = useRecipeCategories();
  const { data: categoryStats = [] } = useCategoryStats();
  const deleteMutation = useDeleteCategory();

  const handleEdit = (category: RecipeCategory) => {
    setEditingCategory(category);
  };

  const handleDelete = async (category: RecipeCategory) => {
    const recipeCount = categoryStats.find(stat => stat.category.id === category.id)?.recipe_count || 0;
    
    if (recipeCount > 0) {
      toast.error(`Não é possível deletar esta categoria pois ela tem ${recipeCount} receita(s) associada(s)`);
      return;
    }

    const confirmed = window.confirm(
      `Tem certeza que deseja deletar a categoria "${category.name}"?`
    );
    
    if (confirmed) {
      try {
        await deleteMutation.mutateAsync(category.id);
      } catch (error) {
        console.error('Error deleting category:', error);
      }
    }
  };

  const handleFormSuccess = () => {
    setIsCreateDialogOpen(false);
    setEditingCategory(null);
  };

  const handleFormCancel = () => {
    setIsCreateDialogOpen(false);
    setEditingCategory(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-brown-warm" />
          <p className="text-sm text-muted-foreground">Carregando categorias...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-brown-warm">Gerenciar Categorias</h2>
          <p className="text-muted-foreground">
            Organize suas receitas em categorias personalizadas
          </p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Nova Categoria
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Nova Categoria</DialogTitle>
            </DialogHeader>
            <CategoryForm 
              onSuccess={handleFormSuccess}
              onCancel={handleFormCancel}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Info Alert */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          As categorias ajudam a organizar suas receitas. Você pode criar categorias como "Bolos", "Doces", "Salgados", etc.
        </AlertDescription>
      </Alert>

      {/* Categories Grid */}
      {categories.length === 0 ? (
        <Card className="p-8">
          <div className="text-center">
            <Tag className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Nenhuma categoria criada</h3>
            <p className="text-muted-foreground mb-4">
              Crie sua primeira categoria para organizar suas receitas
            </p>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Primeira Categoria
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((category) => {
            const stats = categoryStats.find(stat => stat.category.id === category.id);
            return (
              <CategoryCard
                key={category.id}
                category={category}
                recipeCount={stats?.recipe_count || 0}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            );
          })}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingCategory} onOpenChange={(open) => !open && setEditingCategory(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Categoria</DialogTitle>
          </DialogHeader>
          {editingCategory && (
            <CategoryForm 
              category={editingCategory}
              onSuccess={handleFormSuccess}
              onCancel={handleFormCancel}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};