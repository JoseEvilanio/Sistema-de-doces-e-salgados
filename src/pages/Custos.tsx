import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, TrendingUp, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  CostCalculator, 
  CostSummaryCards, 
  CostAnalysisTable, 
  ProfitabilityChart, 
  ExportReportDialog,
  ErrorBoundaryWrapper,
  InlineError
} from "@/components/costs";
import { useRecipes } from "@/hooks/useRecipes";
import { useRecipesRetry } from "@/hooks/useRetryQuery";
import { Recipe } from "@/types/recipe";

const Custos = () => {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showExportDialog, setShowExportDialog] = useState(false);
  
  // Buscar receitas para verificar se há dados para exportar
  const { data: recipesData, isLoading, error } = useRecipes({}, 1, 100);
  const recipes = recipesData?.data || [];
  const hasRecipes = recipes.length > 0;
  
  // Retry functionality
  const { retry, canRetry } = useRecipesRetry();

  const handleRecipeSelect = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
  };

  const handleExportReport = () => {
    setShowExportDialog(true);
  };

  return (
    <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 h-full">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-brown-warm">Calcular Custos</h1>
        <Button 
          variant="default" 
          className="gap-2"
          onClick={handleExportReport}
          disabled={isLoading}
        >
          <Download className="h-4 w-4" />
          Exportar Relatório
        </Button>
      </div>

      {/* Mostrar erro geral se houver */}
      {error && (
        <InlineError 
          error={error}
          onRetry={canRetry ? () => retry(error) : undefined}
          className="mb-6"
        />
      )}

      <ErrorBoundaryWrapper>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calculator */}
          <div className="lg:col-span-1">
            <CostCalculator />
          </div>

          {/* Analysis Results */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary Cards */}
            <CostSummaryCards />

            {/* Cost Analysis Table */}
            <CostAnalysisTable onRecipeSelect={handleRecipeSelect} />

            {/* Profitability Chart */}
            <ProfitabilityChart selectedRecipe={selectedRecipe} />
          </div>
        </div>
      </ErrorBoundaryWrapper>

      {/* Export Dialog */}
      <ExportReportDialog
        open={showExportDialog}
        onOpenChange={setShowExportDialog}
        recipes={recipes}
      />
    </main>
  );
};

export default Custos;