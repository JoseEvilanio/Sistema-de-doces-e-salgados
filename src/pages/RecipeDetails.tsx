// Recipe details page
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';
import { RecipeScaler } from '@/components/recipes/RecipeScaler';
import { CostAnalysisDisplay } from '@/components/recipes/CostAnalysisDisplay';
import { RecipeExporter } from '@/components/recipes/RecipeExporter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  useRecipe,
  useDeleteRecipe,
  useDuplicateRecipe
} from '@/hooks/useRecipes';
import { Recipe, ScaledRecipe } from '@/types/recipe';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';

const RecipeDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [scaledRecipe, setScaledRecipe] = useState<ScaledRecipe | null>(null);
  const [showExporter, setShowExporter] = useState(false);

  const { 
    data: recipe, 
    isLoading, 
    error, 
    refetch 
  } = useRecipe(id || '');

  const deleteRecipeMutation = useDeleteRecipe();
  const duplicateRecipeMutation = useDuplicateRecipe();

  const handleBack = () => {
    navigate('/receitas');
  };

  const handleEdit = (recipe: Recipe) => {
    // TODO: Navigate to edit page
    console.log('Edit recipe:', recipe);
    navigate(`/receitas/${recipe.id}/editar`);
  };

  const handleDuplicate = async (recipe: Recipe) => {
    try {
      const duplicated = await duplicateRecipeMutation.mutateAsync(recipe.id);
      navigate(`/receitas/${duplicated.id}`);
    } catch (error) {
      console.error('Error duplicating recipe:', error);
    }
  };

  const handleDelete = async (recipe: Recipe) => {
    try {
      await deleteRecipeMutation.mutateAsync(recipe.id);
      navigate('/receitas');
    } catch (error) {
      console.error('Error deleting recipe:', error);
    }
  };

  const handleShare = (recipe: Recipe) => {
    // TODO: Implement sharing functionality
    console.log('Share recipe:', recipe);
    if (navigator.share) {
      navigator.share({
        title: recipe.name,
        text: recipe.description || `Receita: ${recipe.name}`,
        url: window.location.href,
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const handleExport = (recipe: Recipe) => {
    setShowExporter(true);
  };

  const handleViewHistory = (recipe: Recipe) => {
    // TODO: Navigate to history page
    console.log('View history:', recipe);
  };

  const handleScaledRecipeChange = (scaled: ScaledRecipe) => {
    setScaledRecipe(scaled);
  };

  const handleCreateScaledRecipe = (scaled: ScaledRecipe) => {
    // TODO: Create new recipe from scaled version
    console.log('Create scaled recipe:', scaled);
  };

  if (isLoading) {
    return (
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
          <div className="space-y-6">
            {/* Header Skeleton */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <Skeleton className="h-8 w-64 mb-2" />
                <Skeleton className="h-4 w-96 mb-4" />
                <Skeleton className="h-4 w-48" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-10 w-20" />
                <Skeleton className="h-10 w-10" />
              </div>
            </div>

            {/* Stats Skeleton */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-4 w-16 mb-2 mx-auto" />
                    <Skeleton className="h-8 w-12 mx-auto" />
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Content Skeleton */}
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
          </div>
        </main>
    );
  }

  if (error) {
    return (
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <span>Erro ao carregar receita: {error.message}</span>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar Novamente
              </Button>
            </AlertDescription>
          </Alert>
        </main>
    );
  }

  if (!recipe) {
    return (
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold text-brown-warm mb-4">
              Receita não encontrada
            </h1>
            <p className="text-muted-foreground mb-6">
              A receita que você está procurando não existe ou foi removida.
            </p>
            <Button onClick={handleBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar para Receitas
            </Button>
          </div>
        </main>
    );
  }

  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
        <Tabs defaultValue="details" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="details">Detalhes</TabsTrigger>
            <TabsTrigger value="scaler">Escalar</TabsTrigger>
            <TabsTrigger value="analysis">Análise</TabsTrigger>
            <TabsTrigger value="history">Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="details">
            <RecipeDetails
              recipe={recipe as any}
              onEdit={handleEdit}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onBack={handleBack}
              onShare={handleShare}
              onExport={handleExport}
              onViewHistory={handleViewHistory}
            />
          </TabsContent>

          <TabsContent value="scaler">
            <RecipeScaler
              recipe={recipe as any}
              onScaledRecipeChange={handleScaledRecipeChange}
              onCreateScaledRecipe={handleCreateScaledRecipe}
            />
          </TabsContent>

          <TabsContent value="analysis">
            <CostAnalysisDisplay
              recipe={recipe as any}
              profitMargin={200}
            />
          </TabsContent>

          <TabsContent value="history">
            <Card>
              <CardContent className="p-8 text-center">
                <h3 className="text-lg font-semibold mb-2">Histórico da Receita</h3>
                <p className="text-muted-foreground mb-4">
                  O histórico de modificações será implementado em breve
                </p>
                <Button variant="outline" onClick={() => console.log('View history')}>
                  Ver Histórico Completo
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Recipe Exporter Modal */}
        {recipe && (
          <RecipeExporter
            recipe={recipe as any}
            isOpen={showExporter}
            onClose={() => setShowExporter(false)}
          />
        )}
      </main>
  );
};

export default RecipeDetailsPage;