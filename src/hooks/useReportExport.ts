// Hook for report export functionality
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ReportExportService } from '@/services/reportExportService';
import { Recipe } from '@/types/recipe';
import { useToast } from '@/hooks/use-toast';

export const useReportExport = () => {
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const exportMutation = useMutation({
    mutationFn: async (recipes: Recipe[]) => {
      setIsExporting(true);
      
      // Validate data
      const validation = ReportExportService.validateExportData(recipes);
      if (!validation.isValid) {
        throw new Error(validation.message);
      }

      // Generate report data
      const reportData = ReportExportService.generateReportData(recipes);
      
      // Export to CSV
      ReportExportService.exportToCSV(reportData);
      
      return reportData;
    },
    onSuccess: (data) => {
      setIsExporting(false);
      toast({
        title: "Relatório exportado com sucesso!",
        description: `${data.summary.totalRecipes} receitas analisadas. Arquivo baixado.`,
      });
    },
    onError: (error: Error) => {
      setIsExporting(false);
      toast({
        title: "Erro ao exportar relatório",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const exportReport = (recipes: Recipe[]) => {
    exportMutation.mutate(recipes);
  };

  const getExportPreview = (recipes: Recipe[]) => {
    return ReportExportService.getExportPreview(recipes);
  };

  const validateExportData = (recipes: Recipe[]) => {
    return ReportExportService.validateExportData(recipes);
  };

  return {
    exportReport,
    getExportPreview,
    validateExportData,
    isExporting: isExporting || exportMutation.isPending,
    error: exportMutation.error,
    isSuccess: exportMutation.isSuccess,
  };
};