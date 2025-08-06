// Recipe details component for viewing complete recipe information
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Clock, 
  Users, 
  ChefHat, 
  DollarSign, 
  Edit, 
  Copy, 
  Trash2, 
  MoreVertical,
  ArrowLeft,
  Share2,
  Download,
  History,
  Calculator,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';
import { Recipe, RecipeWithDetails } from '@/types/recipe';
import { formatTime, getDifficultyInfo, formatQuantity } from '@/utils/recipeUtils';
import { formatCurrency, formatPercentage } from '@/utils/costUtils';
import { CostCalculator } from './CostCalculator';
import { cn } from '@/lib/utils';

interface RecipeDetailsProps {
  recipe: RecipeWithDetails;
  onEdit?: (recipe: Recipe) => void;
  onDuplicate?: (recipe: Recipe) => void;
  onDelete?: (recipe: Recipe) => void;
  onBack?: () => void;
  onShare?: (recipe: Recipe) => void;
  onExport?: (recipe: Recipe) => void;
  onViewHistory?: (recipe: Recipe) => void;
  className?: string;
}

interface DeleteConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  recipeName: string;
}

const DeleteConfirmationDialog: React.FC<DeleteConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  recipeName
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Confirmar Exclusão
          </DialogTitle>
          <DialogDescription>
            Tem certeza que deseja deletar a receita "{recipeName}"? 
            Esta ação não pode ser desfeita.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            <Trash2 className="h-4 w-4 mr-2" />
            Deletar Receita
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const RecipeDetails: React.FC<RecipeDetailsProps> = ({
  recipe,
  onEdit,
  onDuplicate,
  onDelete,
  onBack,
  onShare,
  onExport,
  onViewHistory,
  className
}) => {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const difficultyInfo = getDifficultyInfo(recipe.difficulty);
  const totalTime = recipe.total_time || 0;

  const handleDelete = () => {
    setShowDeleteDialog(false);
    onDelete?.(recipe);
  };

  const recipeIngredients = recipe.ingredients?.map(ri => ({
    ingredient_id: ri.ingredient_id,
    quantity: ri.quantity,
    unit: ri.unit,
    notes: ri.notes
  })) || [];

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            {onBack && (
              <Button variant="ghost" size="sm" onClick={onBack}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold text-brown-warm truncate">
                {recipe.name}
              </h1>
              {recipe.description && (
                <p className="text-muted-foreground mt-1">
                  {recipe.description}
                </p>
              )}
            </div>
          </div>

          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span>
              Criada em {new Date(recipe.created_at).toLocaleDateString('pt-BR')}
            </span>
            {recipe.updated_at !== recipe.created_at && (
              <span>
                Atualizada em {new Date(recipe.updated_at).toLocaleDateString('pt-BR')}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => onEdit?.(recipe)}>
            <Edit className="h-4 w-4 mr-2" />
            Editar
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onDuplicate?.(recipe)}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onShare?.(recipe)}>
                <Share2 className="h-4 w-4 mr-2" />
                Compartilhar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onExport?.(recipe)}>
                <Download className="h-4 w-4 mr-2" />
                Exportar PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onViewHistory?.(recipe)}>
                <History className="h-4 w-4 mr-2" />
                Ver Histórico
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => setShowDeleteDialog(true)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Deletar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Tempo Total</span>
            </div>
            <p className="text-2xl font-bold text-brown-warm">
              {totalTime > 0 ? formatTime(totalTime) : 'N/A'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Porções</span>
            </div>
            <p className="text-2xl font-bold text-brown-warm">
              {recipe.servings}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Custo/Porção</span>
            </div>
            <p className="text-2xl font-bold text-green-600">
              {formatCurrency(recipe.cost_per_serving)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <ChefHat className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Dificuldade</span>
            </div>
            <Badge 
              variant="outline" 
              className={cn(
                "text-sm px-2 py-1",
                difficultyInfo.color === 'green' && "text-green-600 border-green-200",
                difficultyInfo.color === 'yellow' && "text-yellow-600 border-yellow-200",
                difficultyInfo.color === 'red' && "text-red-600 border-red-200"
              )}
            >
              {difficultyInfo.label}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Category and Times */}
      <div className="flex flex-wrap items-center gap-4">
        {recipe.category && (
          <Badge 
            variant="outline" 
            className="text-sm px-3 py-1"
            style={{ 
              borderColor: recipe.category.color,
              color: recipe.category.color 
            }}
          >
            {recipe.category.name}
          </Badge>
        )}

        {recipe.prep_time && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <span>Preparo: {formatTime(recipe.prep_time)}</span>
          </div>
        )}

        {recipe.cook_time && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <span>Cozimento: {formatTime(recipe.cook_time)}</span>
          </div>
        )}
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="ingredients">Ingredientes</TabsTrigger>
          <TabsTrigger value="instructions">Preparo</TabsTrigger>
          <TabsTrigger value="costs">Custos</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ingredients Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-brown-warm">Ingredientes</CardTitle>
              </CardHeader>
              <CardContent>
                {recipe.ingredients && recipe.ingredients.length > 0 ? (
                  <div className="space-y-2">
                    {recipe.ingredients.slice(0, 5).map((ingredient, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span>{ingredient.ingredient?.name || 'Ingrediente desconhecido'}</span>
                        <span className="text-muted-foreground">
                          {formatQuantity(ingredient.quantity, ingredient.unit)}
                        </span>
                      </div>
                    ))}
                    {recipe.ingredients.length > 5 && (
                      <p className="text-sm text-muted-foreground">
                        +{recipe.ingredients.length - 5} ingredientes...
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Nenhum ingrediente cadastrado</p>
                )}
              </CardContent>
            </Card>

            {/* Instructions Preview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-brown-warm">Modo de Preparo</CardTitle>
              </CardHeader>
              <CardContent>
                {recipe.instructions ? (
                  <div className="prose prose-sm max-w-none">
                    <p className="text-sm whitespace-pre-line line-clamp-6">
                      {recipe.instructions}
                    </p>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Nenhuma instrução cadastrada</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Notes */}
          {recipe.notes && (
            <Card>
              <CardHeader>
                <CardTitle className="text-brown-warm">Observações</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-line">{recipe.notes}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Ingredients Tab */}
        <TabsContent value="ingredients">
          <Card>
            <CardHeader>
              <CardTitle className="text-brown-warm">Lista de Ingredientes</CardTitle>
            </CardHeader>
            <CardContent>
              {recipe.ingredients && recipe.ingredients.length > 0 ? (
                <div className="space-y-4">
                  {recipe.ingredients.map((ingredient, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium">
                          {ingredient.ingredient?.name || 'Ingrediente desconhecido'}
                        </h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                          <span>{formatQuantity(ingredient.quantity, ingredient.unit)}</span>
                          {ingredient.ingredient && (
                            <span>
                              {formatCurrency(ingredient.ingredient.cost_per_unit)}/{ingredient.ingredient.unit}
                            </span>
                          )}
                          {ingredient.ingredient?.supplier && (
                            <span>• {ingredient.ingredient.supplier}</span>
                          )}
                        </div>
                        {ingredient.notes && (
                          <p className="text-sm text-muted-foreground mt-1 italic">
                            {ingredient.notes}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-brown-warm">
                          {formatCurrency(ingredient.cost)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ChefHat className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">Nenhum ingrediente cadastrado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Instructions Tab */}
        <TabsContent value="instructions">
          <Card>
            <CardHeader>
              <CardTitle className="text-brown-warm">Modo de Preparo</CardTitle>
            </CardHeader>
            <CardContent>
              {recipe.instructions ? (
                <div className="prose prose-sm max-w-none">
                  <div className="whitespace-pre-line text-sm leading-relaxed">
                    {recipe.instructions}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <ChefHat className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">Nenhuma instrução cadastrada</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Costs Tab */}
        <TabsContent value="costs">
          <CostCalculator
            ingredients={recipeIngredients}
            servings={recipe.servings}
            profitMargin={200}
          />
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmationDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        recipeName={recipe.name}
      />
    </div>
  );
};