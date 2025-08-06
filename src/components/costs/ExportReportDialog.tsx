import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Download, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Recipe } from '@/types/recipe';
import { useReportExport } from '@/hooks/useReportExport';

interface ExportReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recipes: Recipe[];
}

export const ExportReportDialog: React.FC<ExportReportDialogProps> = ({
  open,
  onOpenChange,
  recipes
}) => {
  const { 
    exportReport, 
    getExportPreview, 
    validateExportData, 
    isExporting 
  } = useReportExport();

  const validation = validateExportData(recipes);
  const preview = validation.isValid ? getExportPreview(recipes) : null;

  const handleExport = () => {
    if (validation.isValid) {
      exportReport(recipes);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Exportar Relatório de Custos
          </DialogTitle>
          <DialogDescription>
            Gere um relatório completo com análise de custos das suas receitas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Validation Status */}
          {validation.isValid ? (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Dados válidos para exportação.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {validation.message}
              </AlertDescription>
            </Alert>
          )}

          {/* Preview Information */}
          {preview && (
            <>
              <Separator />
              <div className="space-y-3">
                <h4 className="font-medium">Resumo do Relatório</h4>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Total de Receitas</p>
                    <p className="font-semibold">{preview.totalRecipes}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Com Custos Definidos</p>
                    <p className="font-semibold">{preview.recipesWithCosts}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tamanho Estimado</p>
                    <p className="font-semibold">{preview.estimatedFileSize}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Categorias</p>
                    <p className="font-semibold">{preview.categories.length}</p>
                  </div>
                </div>

                {/* Categories */}
                {preview.categories.length > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Categorias incluídas:</p>
                    <div className="flex flex-wrap gap-1">
                      {preview.categories.map((category) => (
                        <Badge key={category} variant="outline" className="text-xs">
                          {category}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <Separator />
              
              {/* Report Contents */}
              <div className="space-y-2">
                <h4 className="font-medium">O relatório incluirá:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Resumo executivo com estatísticas gerais</li>
                  <li>• Análise detalhada por receita</li>
                  <li>• Distribuição por faixa de custo</li>
                  <li>• Recomendações de otimização</li>
                  <li>• Cálculos de margem e rentabilidade</li>
                </ul>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isExporting}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleExport}
            disabled={!validation.isValid || isExporting}
            className="gap-2"
          >
            {isExporting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Exportando...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Exportar CSV
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};