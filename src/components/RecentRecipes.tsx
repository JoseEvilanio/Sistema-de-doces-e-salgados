import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, Users, DollarSign, AlertCircle, ChefHat } from "lucide-react";
import { useRecipes } from "@/hooks/useRecipes";
import { formatCurrency } from "@/utils/costUtils";
import { useNavigate } from "react-router-dom";

interface RecentRecipesProps {
  className?: string;
  maxRecipes?: number;
}

export const RecentRecipes: React.FC<RecentRecipesProps> = ({ 
  className,
  maxRecipes = 5 
}) => {
  const navigate = useNavigate();
  
  // Buscar receitas recentes (ordenadas por data de criação)
  const { data: recipesData, isLoading, error } = useRecipes({}, 1, maxRecipes);
  const recipes = recipesData?.data || [];

  // Função para formatar tempo
  const formatTime = (minutes?: number): string => {
    if (!minutes) return 'N/A';
    
    if (minutes < 60) {
      return `${minutes} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}min` : `${hours}h`;
    }
  };

  // Função para calcular tempo desde criação
  const getTimeAgo = (dateString: string): string => {
    const now = new Date();
    const created = new Date(dateString);
    const diffInMs = now.getTime() - created.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) {
      const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
      if (diffInHours === 0) {
        const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
        return diffInMinutes <= 1 ? 'Agora mesmo' : `${diffInMinutes} min atrás`;
      }
      return diffInHours === 1 ? '1 hora atrás' : `${diffInHours} horas atrás`;
    } else if (diffInDays === 1) {
      return 'Ontem';
    } else if (diffInDays < 7) {
      return `${diffInDays} dias atrás`;
    } else if (diffInDays < 30) {
      const weeks = Math.floor(diffInDays / 7);
      return weeks === 1 ? '1 semana atrás' : `${weeks} semanas atrás`;
    } else {
      const months = Math.floor(diffInDays / 30);
      return months === 1 ? '1 mês atrás' : `${months} meses atrás`;
    }
  };

  // Função para determinar status da receita
  const getRecipeStatus = (recipe: any): { status: string; label: string } => {
    const daysSinceCreated = Math.floor(
      (new Date().getTime() - new Date(recipe.created_at).getTime()) / (1000 * 60 * 60 * 24)
    );
    
    // Receita nova (menos de 7 dias)
    if (daysSinceCreated <= 7) {
      return { status: 'novo', label: 'Nova' };
    }
    
    // Receita premium (custo alto)
    if (recipe.cost_per_serving > 5) {
      return { status: 'premium', label: 'Premium' };
    }
    
    // Receita popular (muitas porções)
    if (recipe.servings >= 12) {
      return { status: 'popular', label: 'Popular' };
    }
    
    return { status: 'normal', label: '' };
  };

  // Função para estilizar badges de status
  const getStatusBadge = (status: string) => {
    const variants = {
      popular: "bg-rose-light text-brown-warm",
      novo: "bg-green-100 text-green-700",
      premium: "bg-yellow-100 text-yellow-700",
      normal: "bg-muted text-muted-foreground"
    };
    return variants[status as keyof typeof variants] || "bg-muted text-muted-foreground";
  };

  // Handler para navegar para receita
  const handleRecipeClick = (recipeId: string) => {
    navigate(`/receitas/${recipeId}`);
  };

  // Estado de loading
  if (isLoading) {
    return (
      <Card className={`bg-gradient-card shadow-card ${className}`}>
        <CardHeader>
          <CardTitle className="text-brown-warm">Receitas Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-cream">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-5 w-12" />
                  </div>
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-3 w-12" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Estado de erro
  if (error) {
    return (
      <Card className={`bg-gradient-card shadow-card ${className}`}>
        <CardHeader>
          <CardTitle className="text-brown-warm">Receitas Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Erro ao carregar receitas recentes. Tente novamente.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Estado vazio
  if (recipes.length === 0) {
    return (
      <Card className={`bg-gradient-card shadow-card ${className}`}>
        <CardHeader>
          <CardTitle className="text-brown-warm">Receitas Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <ChefHat className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground mb-2">
              Nenhuma receita criada ainda
            </p>
            <button
              onClick={() => navigate('/nova-receita')}
              className="text-sm text-brown-warm hover:underline"
            >
              Criar primeira receita
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`bg-gradient-card shadow-card ${className}`}>
      <CardHeader>
        <CardTitle className="text-brown-warm">Receitas Recentes</CardTitle>
        <p className="text-sm text-muted-foreground">
          {recipes.length} receita{recipes.length !== 1 ? 's' : ''} criada{recipes.length !== 1 ? 's' : ''} recentemente
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recipes.map((recipe) => {
            const { status, label } = getRecipeStatus(recipe);
            const totalTime = (recipe.prep_time || 0) + (recipe.cook_time || 0);
            
            return (
              <div
                key={recipe.id}
                onClick={() => handleRecipeClick(recipe.id)}
                className="flex items-center justify-between p-3 rounded-lg bg-cream hover:bg-beige transition-colors cursor-pointer group"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-brown-warm group-hover:text-brown-dark transition-colors">
                      {recipe.name}
                    </h4>
                    {label && (
                      <Badge className={getStatusBadge(status)}>
                        {label}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatTime(totalTime)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {recipe.servings}
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      {formatCurrency(recipe.cost_per_serving || 0)}
                    </span>
                  </div>
                  {recipe.category && (
                    <div className="mt-1">
                      <span className="text-xs text-muted-foreground">
                        {recipe.category.name}
                      </span>
                    </div>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {getTimeAgo(recipe.created_at)}
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Link para ver todas as receitas */}
        <div className="mt-4 pt-4 border-t">
          <button
            onClick={() => navigate('/receitas')}
            className="w-full text-sm text-brown-warm hover:underline"
          >
            Ver todas as receitas
          </button>
        </div>
      </CardContent>
    </Card>
  );
};