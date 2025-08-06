// Component to initialize default categories when needed
import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Tag, CheckCircle, AlertCircle } from 'lucide-react';
import { useRecipeCategories } from '@/hooks/useRecipeCategories';
import { createDefaultCategories } from '@/utils/defaultCategories';
import { toast } from 'sonner';

interface CategoryInitializerProps {
  onInitialized?: () => void;
}

export const CategoryInitializer: React.FC<CategoryInitializerProps> = ({ onInitialized }) => {
  const [isInitializing, setIsInitializing] = useState(false);
  const [initializationComplete, setInitializationComplete] = useState(false);
  const { data: categories = [], isLoading, refetch } = useRecipeCategories();

  const shouldShowInitializer = !isLoading && categories.length === 0 && !initializationComplete;

  const handleInitializeCategories = async () => {
    setIsInitializing(true);
    
    try {
      const created = await createDefaultCategories();
      
      if (created) {
        toast.success('Categorias padrão criadas com sucesso!');
        setInitializationComplete(true);
        
        // Refetch categories to update the UI
        await refetch();
        
        onInitialized?.();
      } else {
        toast.info('Categorias já existem no sistema');
        setInitializationComplete(true);
      }
    } catch (error) {
      console.error('Error initializing categories:', error);
      toast.error('Erro ao criar categorias padrão');
    } finally {
      setIsInitializing(false);
    }
  };

  // Auto-initialize if no categories exist after loading
  useEffect(() => {
    if (!isLoading && categories.length === 0 && !initializationComplete && !isInitializing) {
      // Auto-initialize after a short delay to avoid immediate execution
      const timer = setTimeout(() => {
        handleInitializeCategories();
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [isLoading, categories.length, initializationComplete, isInitializing]);

  if (isLoading) {
    return (
      <Alert>
        <Loader2 className="h-4 w-4 animate-spin" />
        <AlertDescription>
          Carregando categorias...
        </AlertDescription>
      </Alert>
    );
  }

  if (initializationComplete && categories.length > 0) {
    return (
      <Alert>
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-600">
          Categorias inicializadas com sucesso! {categories.length} categorias disponíveis.
        </AlertDescription>
      </Alert>
    );
  }

  if (shouldShowInitializer) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-brown-warm">
            <Tag className="h-5 w-5" />
            Configuração Inicial de Categorias
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Nenhuma categoria encontrada. Vamos criar algumas categorias padrão para você começar a organizar suas receitas.
            </AlertDescription>
          </Alert>
          
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              As seguintes categorias serão criadas:
            </p>
            <div className="flex flex-wrap gap-2">
              {['Bolos', 'Doces', 'Tortas', 'Pães', 'Biscoitos', 'Sobremesas', 'Salgados', 'Especiais'].map((name) => (
                <span key={name} className="px-2 py-1 bg-muted rounded-md text-xs">
                  {name}
                </span>
              ))}
            </div>
          </div>
          
          <Button
            onClick={handleInitializeCategories}
            disabled={isInitializing}
            className="w-full"
          >
            {isInitializing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Criando categorias...
              </>
            ) : (
              <>
                <Tag className="h-4 w-4 mr-2" />
                Criar Categorias Padrão
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return null;
};