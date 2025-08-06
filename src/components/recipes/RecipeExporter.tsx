// Recipe PDF export component
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Download, 
  FileText, 
  Loader2, 
  CheckCircle,
  Settings,
  Printer,
  Share2
} from 'lucide-react';
import { Recipe, RecipeWithDetails } from '@/types/recipe';
import { formatTime, formatQuantity, getDifficultyInfo } from '@/utils/recipeUtils';
import { formatCurrency } from '@/utils/costUtils';
import { toast } from 'sonner';

interface RecipeExporterProps {
  recipe: RecipeWithDetails;
  isOpen: boolean;
  onClose: () => void;
  onExport?: (recipe: Recipe, options: ExportOptions) => Promise<void>;
}

interface ExportOptions {
  includeImage: boolean;
  includeCosts: boolean;
  includeNutrition: boolean;
  includeInstructions: boolean;
  includeIngredients: boolean;
  includeNotes: boolean;
  format: 'pdf' | 'print';
  layout: 'standard' | 'compact' | 'detailed';
}

const defaultExportOptions: ExportOptions = {
  includeImage: true,
  includeCosts: true,
  includeNutrition: false,
  includeInstructions: true,
  includeIngredients: true,
  includeNotes: true,
  format: 'pdf',
  layout: 'standard'
};

// Mock PDF generation function
const generateRecipePDF = async (recipe: RecipeWithDetails, options: ExportOptions): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      // In a real implementation, this would use a library like jsPDF or Puppeteer
      console.log('Generating PDF for recipe:', recipe.name, 'with options:', options);
      
      // Create a simple HTML content for demonstration
      const htmlContent = generateHTMLContent(recipe, options);
      
      // In a real app, you would:
      // 1. Use jsPDF to generate PDF from HTML
      // 2. Or send to a backend service
      // 3. Or use Puppeteer for server-side generation
      
      // For now, we'll create a downloadable HTML file as demonstration
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${recipe.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_receita.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      resolve();
    }, 2000);
  });
};

const generateHTMLContent = (recipe: RecipeWithDetails, options: ExportOptions): string => {
  const difficultyInfo = getDifficultyInfo(recipe.difficulty);
  
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${recipe.name} - Receita</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background: #fff;
        }
        .header {
            text-align: center;
            border-bottom: 3px solid #8B4513;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .recipe-title {
            color: #8B4513;
            font-size: 2.5em;
            margin-bottom: 10px;
            font-weight: bold;
        }
        .recipe-description {
            font-size: 1.2em;
            color: #666;
            font-style: italic;
        }
        .recipe-meta {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin: 30px 0;
            padding: 20px;
            background: #f8f9fa;
            border-radius: 8px;
        }
        .meta-item {
            text-align: center;
        }
        .meta-label {
            font-weight: bold;
            color: #8B4513;
            display: block;
            margin-bottom: 5px;
        }
        .meta-value {
            font-size: 1.1em;
            color: #333;
        }
        .section {
            margin: 30px 0;
        }
        .section-title {
            color: #8B4513;
            font-size: 1.5em;
            font-weight: bold;
            margin-bottom: 15px;
            border-bottom: 2px solid #8B4513;
            padding-bottom: 5px;
        }
        .ingredients-list {
            list-style: none;
            padding: 0;
        }
        .ingredient-item {
            padding: 8px 0;
            border-bottom: 1px solid #eee;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .ingredient-name {
            font-weight: 500;
        }
        .ingredient-quantity {
            color: #666;
            font-weight: bold;
        }
        .ingredient-cost {
            color: #8B4513;
            font-weight: bold;
        }
        .instructions {
            white-space: pre-line;
            line-height: 1.8;
        }
        .cost-summary {
            background: #f0f8f0;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #28a745;
        }
        .cost-item {
            display: flex;
            justify-content: space-between;
            margin: 5px 0;
        }
        .cost-total {
            font-weight: bold;
            font-size: 1.2em;
            border-top: 2px solid #28a745;
            padding-top: 10px;
            margin-top: 10px;
        }
        .notes {
            background: #fff3cd;
            padding: 15px;
            border-radius: 8px;
            border-left: 4px solid #ffc107;
            font-style: italic;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            color: #666;
            font-size: 0.9em;
        }
        @media print {
            body { margin: 0; padding: 15px; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1 class="recipe-title">${recipe.name}</h1>
        ${recipe.description ? `<p class="recipe-description">${recipe.description}</p>` : ''}
    </div>

    <div class="recipe-meta">
        ${recipe.prep_time ? `
        <div class="meta-item">
            <span class="meta-label">Tempo de Preparo</span>
            <span class="meta-value">${formatTime(recipe.prep_time)}</span>
        </div>` : ''}
        ${recipe.cook_time ? `
        <div class="meta-item">
            <span class="meta-label">Tempo de Cozimento</span>
            <span class="meta-value">${formatTime(recipe.cook_time)}</span>
        </div>` : ''}
        <div class="meta-item">
            <span class="meta-label">Porções</span>
            <span class="meta-value">${recipe.servings}</span>
        </div>
        ${recipe.difficulty ? `
        <div class="meta-item">
            <span class="meta-label">Dificuldade</span>
            <span class="meta-value">${difficultyInfo.label}</span>
        </div>` : ''}
    </div>

    ${options.includeIngredients && recipe.ingredients ? `
    <div class="section">
        <h2 class="section-title">Ingredientes</h2>
        <ul class="ingredients-list">
            ${recipe.ingredients.map(ingredient => `
                <li class="ingredient-item">
                    <span class="ingredient-name">${ingredient.ingredient?.name || 'Ingrediente desconhecido'}</span>
                    <span class="ingredient-quantity">${formatQuantity(ingredient.quantity, ingredient.unit)}</span>
                    ${options.includeCosts ? `<span class="ingredient-cost">${formatCurrency(ingredient.cost)}</span>` : ''}
                </li>
            `).join('')}
        </ul>
    </div>` : ''}

    ${options.includeInstructions && recipe.instructions ? `
    <div class="section">
        <h2 class="section-title">Modo de Preparo</h2>
        <div class="instructions">${recipe.instructions}</div>
    </div>` : ''}

    ${options.includeCosts ? `
    <div class="section">
        <h2 class="section-title">Resumo de Custos</h2>
        <div class="cost-summary">
            <div class="cost-item">
                <span>Custo Total:</span>
                <span>${formatCurrency(recipe.total_cost)}</span>
            </div>
            <div class="cost-item">
                <span>Custo por Porção:</span>
                <span>${formatCurrency(recipe.cost_per_serving)}</span>
            </div>
            <div class="cost-item cost-total">
                <span>Preço Sugerido (200% margem):</span>
                <span>${formatCurrency(recipe.cost_per_serving * 3)}</span>
            </div>
        </div>
    </div>` : ''}

    ${options.includeNotes && recipe.notes ? `
    <div class="section">
        <h2 class="section-title">Observações</h2>
        <div class="notes">${recipe.notes}</div>
    </div>` : ''}

    <div class="footer">
        <p>Receita gerada pelo Sweet Cost Planner em ${new Date().toLocaleDateString('pt-BR')}</p>
        <p>Sistema de Gestão para Confeitarias</p>
    </div>
</body>
</html>`;
};

export const RecipeExporter: React.FC<RecipeExporterProps> = ({
  recipe,
  isOpen,
  onClose,
  onExport
}) => {
  const [options, setOptions] = useState<ExportOptions>(defaultExportOptions);
  const [isExporting, setIsExporting] = useState(false);
  const [exportComplete, setExportComplete] = useState(false);

  const handleOptionChange = (key: keyof ExportOptions, value: any) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportComplete(false);

    try {
      if (onExport) {
        await onExport(recipe, options);
      } else {
        await generateRecipePDF(recipe, options);
      }
      
      setExportComplete(true);
      toast.success('Receita exportada com sucesso!');
      
      // Auto close after success
      setTimeout(() => {
        onClose();
        setExportComplete(false);
      }, 2000);
    } catch (error) {
      console.error('Error exporting recipe:', error);
      toast.error('Erro ao exportar receita');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(generateHTMLContent(recipe, { ...options, format: 'print' }));
      printWindow.document.close();
      printWindow.print();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Exportar Receita
          </DialogTitle>
          <DialogDescription>
            Configure as opções de exportação para "{recipe.name}"
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Format Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Formato de Exportação
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="format-pdf"
                  checked={options.format === 'pdf'}
                  onCheckedChange={() => handleOptionChange('format', 'pdf')}
                />
                <Label htmlFor="format-pdf" className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  Baixar como PDF/HTML
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="format-print"
                  checked={options.format === 'print'}
                  onCheckedChange={() => handleOptionChange('format', 'print')}
                />
                <Label htmlFor="format-print" className="flex items-center gap-2">
                  <Printer className="h-4 w-4" />
                  Imprimir diretamente
                </Label>
              </div>
            </CardContent>
          </Card>

          {/* Content Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Conteúdo a Incluir</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-ingredients"
                    checked={options.includeIngredients}
                    onCheckedChange={(checked) => handleOptionChange('includeIngredients', checked)}
                  />
                  <Label htmlFor="include-ingredients">Ingredientes</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-instructions"
                    checked={options.includeInstructions}
                    onCheckedChange={(checked) => handleOptionChange('includeInstructions', checked)}
                  />
                  <Label htmlFor="include-instructions">Instruções</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-costs"
                    checked={options.includeCosts}
                    onCheckedChange={(checked) => handleOptionChange('includeCosts', checked)}
                  />
                  <Label htmlFor="include-costs">Custos</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-notes"
                    checked={options.includeNotes}
                    onCheckedChange={(checked) => handleOptionChange('includeNotes', checked)}
                  />
                  <Label htmlFor="include-notes">Observações</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-image"
                    checked={options.includeImage}
                    onCheckedChange={(checked) => handleOptionChange('includeImage', checked)}
                  />
                  <Label htmlFor="include-image">Imagem</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-nutrition"
                    checked={options.includeNutrition}
                    onCheckedChange={(checked) => handleOptionChange('includeNutrition', checked)}
                  />
                  <Label htmlFor="include-nutrition">Informações Nutricionais</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Layout Options */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Layout</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[
                  { value: 'standard', label: 'Padrão - Layout equilibrado' },
                  { value: 'compact', label: 'Compacto - Economiza espaço' },
                  { value: 'detailed', label: 'Detalhado - Informações completas' }
                ].map((layout) => (
                  <div key={layout.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`layout-${layout.value}`}
                      checked={options.layout === layout.value}
                      onCheckedChange={() => handleOptionChange('layout', layout.value)}
                    />
                    <Label htmlFor={`layout-${layout.value}`}>{layout.label}</Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Preview Info */}
          <Alert>
            <FileText className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                <p><strong>Receita:</strong> {recipe.name}</p>
                <p><strong>Porções:</strong> {recipe.servings}</p>
                {options.includeCosts && (
                  <p><strong>Custo Total:</strong> {formatCurrency(recipe.total_cost)}</p>
                )}
                <p><strong>Formato:</strong> {options.format === 'pdf' ? 'Download PDF/HTML' : 'Impressão Direta'}</p>
              </div>
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={onClose} disabled={isExporting}>
            Cancelar
          </Button>
          
          {options.format === 'print' && (
            <Button variant="outline" onClick={handlePrint} disabled={isExporting}>
              <Printer className="h-4 w-4 mr-2" />
              Imprimir
            </Button>
          )}
          
          <Button onClick={handleExport} disabled={isExporting}>
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Exportando...
              </>
            ) : exportComplete ? (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Concluído!
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Exportar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};