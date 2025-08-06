// Edit recipe page
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RecipeForm } from '@/components/recipes/RecipeForm';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  useRecipe,
  useUpdateRecipe
} from '@/hooks/useRecipes';
import { RecipeFormData } from '@/types/recipe';
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const EditarReceita = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const { 
    data: recipe, 
    isLoading, 
    error, 
    refetch 
  } = useRecipe(id || '');
  
  const updateRecipeMutation = useUpdateRecipe();

  const handleSubmit = async (data: RecipeFormData) => {
    if (!id) return;
    
    try {
      await updateRecipeMutation.mutateAsync({ id, data });
      toast.success('Receita atualizada com sucesso!');
      navigate(`/receitas/${id}`);
    } catch (error) {
      console.error('Error updating recipe:', error);
      // Error is handled by the mutation hook
    }
  };

  const handleCancel = () => {
    if (id) {
      navigate(`/receitas/${id}`);
    } else {
      navigate('/receitas');
    }
  };

  if (isLoading) {
    return (
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
        <div className="space-y-6">
          {/* Header Skeleton */}
          <div className="flex items-center gap-4 mb-6">
            <Skeleton className="h-10 w-10" />
            <div>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>

          {/* Form Skeleton */}
          <div className="space-y-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="border rounded-lg p-6">
                <Skeleton className="h-6 w-32 mb-4" />
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              </div>
            ))}
          </div>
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
            A receita que você está tentando editar não existe ou foi removida.
          </p>
          <Button onClick={() => navigate('/receitas')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar para Receitas
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
      <RecipeForm
        recipe={recipe as any}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        isLoading={updateRecipeMutation.isPending}
      />
    </main>
  );
};

export default EditarReceita;