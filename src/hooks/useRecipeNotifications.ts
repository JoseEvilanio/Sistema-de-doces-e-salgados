// Hook for integrating notifications with recipe operations
import { useCallback, useEffect } from 'react';
import { useNotifications } from './useNotifications';
import { useErrorHandling } from './useErrorHandling';
import { Recipe, RecipeFormData } from '@/types/recipe';

// Progress tracking for long operations
interface OperationProgress {
  id: string;
  operation: string;
  progress: number;
  total: number;
  currentStep: string;
}

export const useRecipeNotifications = () => {
  const {
    notifyRecipeCreated,
    notifyRecipeUpdated,
    notifyRecipeDeleted,
    notifyRecipeDuplicated,
    notifyCostWarning,
    notifyOfflineMode,
    notifyBackOnline,
    showNotification,
    NotificationType,
    NotificationPriority,
    NotificationCategory
  } = useNotifications();

  const { handleRecipeError } = useErrorHandling();

  // Track online/offline status
  useEffect(() => {
    const handleOnline = () => {
      notifyBackOnline();
    };

    const handleOffline = () => {
      notifyOfflineMode();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [notifyBackOnline, notifyOfflineMode]);

  // Recipe creation with progress tracking
  const notifyRecipeCreationStart = useCallback((recipeName: string) => {
    return showNotification(
      NotificationType.LOADING,
      'Criando Receita',
      `Salvando "${recipeName}"...`,
      {
        persistent: true,
        category: NotificationCategory.RECIPE_CRUD,
        priority: NotificationPriority.NORMAL,
        metadata: { recipeName, operation: 'create' }
      }
    );
  }, [showNotification]);

  const notifyRecipeCreationSuccess = useCallback((
    recipeName: string, 
    recipeId: string,
    loadingNotificationId?: string
  ) => {
    // Dismiss loading notification if provided
    if (loadingNotificationId) {
      // This would dismiss the loading notification
    }

    return notifyRecipeCreated(recipeName, recipeId);
  }, [notifyRecipeCreated]);

  const notifyRecipeCreationError = useCallback((
    recipeName: string,
    error: any,
    loadingNotificationId?: string
  ) => {
    // Dismiss loading notification if provided
    if (loadingNotificationId) {
      // This would dismiss the loading notification
    }

    return showNotification(
      NotificationType.ERROR,
      'Erro ao Criar Receita',
      `Não foi possível criar "${recipeName}". ${error.message || 'Tente novamente.'}`,
      {
        category: NotificationCategory.RECIPE_CRUD,
        priority: NotificationPriority.HIGH,
        duration: 6000,
        actions: [{
          label: 'Tentar Novamente',
          action: () => {
            // This would retry the operation
            showNotification(
              NotificationType.INFO,
              'Funcionalidade em Desenvolvimento',
              'A função de retry automático estará disponível em breve.'
            );
          },
          style: 'primary'
        }],
        metadata: { recipeName, error: error.message }
      }
    );
  }, [showNotification]);

  // Recipe update notifications
  const notifyRecipeUpdateStart = useCallback((recipeName: string) => {
    return showNotification(
      NotificationType.LOADING,
      'Atualizando Receita',
      `Salvando alterações em "${recipeName}"...`,
      {
        persistent: true,
        category: NotificationCategory.RECIPE_CRUD,
        priority: NotificationPriority.NORMAL,
        metadata: { recipeName, operation: 'update' }
      }
    );
  }, [showNotification]);

  const notifyRecipeUpdateSuccess = useCallback((
    recipeName: string,
    recipeId: string,
    changes?: string[],
    loadingNotificationId?: string
  ) => {
    const changesSummary = changes && changes.length > 0 
      ? ` (${changes.join(', ')} alterado${changes.length > 1 ? 's' : ''})`
      : '';

    return showNotification(
      NotificationType.SUCCESS,
      'Receita Atualizada',
      `"${recipeName}" foi atualizada com sucesso${changesSummary}!`,
      {
        category: NotificationCategory.RECIPE_CRUD,
        priority: NotificationPriority.NORMAL,
        duration: 4000,
        actions: [{
          label: 'Ver Receita',
          action: () => window.location.href = `/receitas/${recipeId}`,
          style: 'primary'
        }],
        metadata: { recipeName, recipeId, changes }
      }
    );
  }, [showNotification]);

  // Cost-related notifications
  const notifyHighCostIngredient = useCallback((
    recipeName: string,
    ingredientName: string,
    cost: number,
    percentage: number
  ) => {
    return notifyCostWarning(
      recipeName,
      `${ingredientName} representa ${percentage.toFixed(1)}% do custo total (R$ ${cost.toFixed(2)})`
    );
  }, [notifyCostWarning]);

  const notifyMissingIngredientPrice = useCallback((
    recipeName: string,
    ingredientNames: string[]
  ) => {
    const message = ingredientNames.length === 1
      ? `O ingrediente "${ingredientNames[0]}" não tem preço cadastrado`
      : `${ingredientNames.length} ingredientes não têm preço cadastrado`;

    return showNotification(
      NotificationType.WARNING,
      'Preços em Falta',
      `${message} na receita "${recipeName}". O cálculo de custos pode estar incorreto.`,
      {
        category: NotificationCategory.COST_CALCULATION,
        priority: NotificationPriority.HIGH,
        duration: 8000,
        actions: [{
          label: 'Cadastrar Preços',
          action: () => {
            // Navigate to ingredient management
            window.location.href = '/stock';
          },
          style: 'primary'
        }],
        metadata: { recipeName, missingIngredients: ingredientNames }
      }
    );
  }, [showNotification]);

  const notifyCostIncrease = useCallback((
    recipeName: string,
    oldCost: number,
    newCost: number,
    increasePercentage: number
  ) => {
    return showNotification(
      NotificationType.WARNING,
      'Aumento de Custo Detectado',
      `O custo da receita "${recipeName}" aumentou ${increasePercentage.toFixed(1)}% (de R$ ${oldCost.toFixed(2)} para R$ ${newCost.toFixed(2)})`,
      {
        category: NotificationCategory.COST_CALCULATION,
        priority: NotificationPriority.HIGH,
        duration: 8000,
        actions: [{
          label: 'Analisar Custos',
          action: () => {
            // Navigate to cost analysis
            showNotification(
              NotificationType.INFO,
              'Navegando',
              'Redirecionando para análise de custos...'
            );
          },
          style: 'primary'
        }],
        metadata: { recipeName, oldCost, newCost, increasePercentage }
      }
    );
  }, [showNotification]);

  // Bulk operations notifications
  const notifyBulkOperationStart = useCallback((
    operation: string,
    count: number
  ) => {
    return showNotification(
      NotificationType.LOADING,
      `${operation} em Lote`,
      `Processando ${count} receita${count > 1 ? 's' : ''}...`,
      {
        persistent: true,
        category: NotificationCategory.RECIPE_CRUD,
        priority: NotificationPriority.NORMAL,
        metadata: { operation, count }
      }
    );
  }, [showNotification]);

  const notifyBulkOperationProgress = useCallback((
    operation: string,
    completed: number,
    total: number,
    currentItem?: string
  ) => {
    const percentage = Math.round((completed / total) * 100);
    const message = currentItem 
      ? `${percentage}% concluído - processando "${currentItem}"`
      : `${percentage}% concluído (${completed}/${total})`;

    return showNotification(
      NotificationType.LOADING,
      `${operation} em Lote`,
      message,
      {
        persistent: true,
        category: NotificationCategory.RECIPE_CRUD,
        priority: NotificationPriority.NORMAL,
        metadata: { operation, completed, total, percentage, currentItem }
      }
    );
  }, [showNotification]);

  const notifyBulkOperationComplete = useCallback((
    operation: string,
    successCount: number,
    failureCount: number,
    total: number
  ) => {
    const allSuccessful = failureCount === 0;
    const type = allSuccessful ? NotificationType.SUCCESS : NotificationType.WARNING;
    
    let message = `${successCount} receita${successCount > 1 ? 's' : ''} processada${successCount > 1 ? 's' : ''} com sucesso`;
    if (failureCount > 0) {
      message += `, ${failureCount} falharam`;
    }

    return showNotification(
      type,
      `${operation} Concluído`,
      message,
      {
        category: NotificationCategory.RECIPE_CRUD,
        priority: allSuccessful ? NotificationPriority.NORMAL : NotificationPriority.HIGH,
        duration: allSuccessful ? 4000 : 8000,
        actions: failureCount > 0 ? [{
          label: 'Ver Detalhes',
          action: () => {
            showNotification(
              NotificationType.INFO,
              'Detalhes da Operação',
              `${successCount} sucessos, ${failureCount} falhas de um total de ${total} itens.`
            );
          },
          style: 'secondary'
        }] : undefined,
        metadata: { operation, successCount, failureCount, total }
      }
    );
  }, [showNotification]);

  // File operation notifications
  const notifyImageUploadStart = useCallback((fileName: string) => {
    return showNotification(
      NotificationType.LOADING,
      'Enviando Imagem',
      `Carregando "${fileName}"...`,
      {
        persistent: true,
        category: NotificationCategory.FILE_OPERATIONS,
        priority: NotificationPriority.LOW,
        metadata: { fileName, operation: 'upload' }
      }
    );
  }, [showNotification]);

  const notifyImageUploadSuccess = useCallback((fileName: string, recipeName?: string) => {
    const message = recipeName 
      ? `Imagem "${fileName}" adicionada à receita "${recipeName}"`
      : `Imagem "${fileName}" carregada com sucesso`;

    return showNotification(
      NotificationType.SUCCESS,
      'Imagem Carregada',
      message,
      {
        category: NotificationCategory.FILE_OPERATIONS,
        priority: NotificationPriority.LOW,
        duration: 3000,
        metadata: { fileName, recipeName }
      }
    );
  }, [showNotification]);

  const notifyPDFExportStart = useCallback((recipeNames: string[]) => {
    const message = recipeNames.length === 1
      ? `Gerando PDF da receita "${recipeNames[0]}"`
      : `Gerando PDF de ${recipeNames.length} receitas`;

    return showNotification(
      NotificationType.LOADING,
      'Exportando PDF',
      message,
      {
        persistent: true,
        category: NotificationCategory.FILE_OPERATIONS,
        priority: NotificationPriority.NORMAL,
        metadata: { recipeNames, operation: 'pdf_export' }
      }
    );
  }, [showNotification]);

  const notifyPDFExportSuccess = useCallback((fileName: string, recipeCount: number) => {
    const message = recipeCount === 1
      ? `PDF "${fileName}" gerado com sucesso`
      : `PDF com ${recipeCount} receitas gerado: "${fileName}"`;

    return showNotification(
      NotificationType.SUCCESS,
      'PDF Exportado',
      message,
      {
        category: NotificationCategory.FILE_OPERATIONS,
        priority: NotificationPriority.NORMAL,
        duration: 5000,
        actions: [{
          label: 'Baixar',
          action: () => {
            // This would trigger the download
            showNotification(
              NotificationType.INFO,
              'Download',
              'Iniciando download do arquivo...'
            );
          },
          style: 'primary'
        }],
        metadata: { fileName, recipeCount }
      }
    );
  }, [showNotification]);

  // Validation notifications
  const notifyValidationErrors = useCallback((
    recipeName: string,
    errors: Array<{ field: string; message: string }>
  ) => {
    const errorCount = errors.length;
    const firstError = errors[0];
    
    const message = errorCount === 1
      ? `${firstError.field}: ${firstError.message}`
      : `${errorCount} erros encontrados na receita "${recipeName}"`;

    return showNotification(
      NotificationType.ERROR,
      'Dados Inválidos',
      message,
      {
        category: NotificationCategory.USER_ACTION,
        priority: NotificationPriority.HIGH,
        duration: 8000,
        actions: [{
          label: 'Ver Detalhes',
          action: () => {
            const errorList = errors.map(e => `• ${e.field}: ${e.message}`).join('\n');
            showNotification(
              NotificationType.INFO,
              'Erros de Validação',
              errorList
            );
          },
          style: 'secondary'
        }],
        metadata: { recipeName, errors }
      }
    );
  }, [showNotification]);

  return {
    // Recipe CRUD notifications
    notifyRecipeCreationStart,
    notifyRecipeCreationSuccess,
    notifyRecipeCreationError,
    notifyRecipeUpdateStart,
    notifyRecipeUpdateSuccess,
    notifyRecipeDeleted,
    notifyRecipeDuplicated,

    // Cost notifications
    notifyHighCostIngredient,
    notifyMissingIngredientPrice,
    notifyCostIncrease,

    // Bulk operations
    notifyBulkOperationStart,
    notifyBulkOperationProgress,
    notifyBulkOperationComplete,

    // File operations
    notifyImageUploadStart,
    notifyImageUploadSuccess,
    notifyPDFExportStart,
    notifyPDFExportSuccess,

    // Validation
    notifyValidationErrors,

    // Network status
    notifyOfflineMode,
    notifyBackOnline,

    // Generic notification
    showNotification
  };
};