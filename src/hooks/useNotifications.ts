// Advanced notification system for recipe operations
import { useState, useCallback, useEffect } from 'react';
import { toast } from 'sonner';

// Notification types
export enum NotificationType {
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
  WARNING = 'WARNING',
  INFO = 'INFO',
  LOADING = 'LOADING'
}

// Notification priorities
export enum NotificationPriority {
  LOW = 'LOW',
  NORMAL = 'NORMAL',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

// Notification categories for recipe operations
export enum NotificationCategory {
  RECIPE_CRUD = 'RECIPE_CRUD',
  INGREDIENT_MANAGEMENT = 'INGREDIENT_MANAGEMENT',
  COST_CALCULATION = 'COST_CALCULATION',
  CATEGORY_MANAGEMENT = 'CATEGORY_MANAGEMENT',
  FILE_OPERATIONS = 'FILE_OPERATIONS',
  SYSTEM = 'SYSTEM',
  USER_ACTION = 'USER_ACTION'
}

// Notification interface
export interface Notification {
  id: string;
  type: NotificationType;
  priority: NotificationPriority;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: Date;
  duration?: number;
  persistent?: boolean;
  actions?: NotificationAction[];
  metadata?: Record<string, any>;
  read?: boolean;
  dismissed?: boolean;
}

// Notification actions
export interface NotificationAction {
  label: string;
  action: () => void;
  style?: 'primary' | 'secondary' | 'destructive';
}

// Notification templates for common recipe operations
const NOTIFICATION_TEMPLATES = {
  // Recipe CRUD operations
  RECIPE_CREATED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.RECIPE_CRUD,
    title: 'Receita Criada',
    duration: 4000
  },
  RECIPE_UPDATED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.RECIPE_CRUD,
    title: 'Receita Atualizada',
    duration: 3000
  },
  RECIPE_DELETED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.RECIPE_CRUD,
    title: 'Receita Excluída',
    duration: 3000
  },
  RECIPE_DUPLICATED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.RECIPE_CRUD,
    title: 'Receita Duplicada',
    duration: 4000
  },

  // Ingredient operations
  INGREDIENT_ADDED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.LOW,
    category: NotificationCategory.INGREDIENT_MANAGEMENT,
    title: 'Ingrediente Adicionado',
    duration: 3000
  },
  INGREDIENT_UPDATED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.LOW,
    category: NotificationCategory.INGREDIENT_MANAGEMENT,
    title: 'Ingrediente Atualizado',
    duration: 3000
  },

  // Cost calculations
  COST_CALCULATED: {
    type: NotificationType.INFO,
    priority: NotificationPriority.LOW,
    category: NotificationCategory.COST_CALCULATION,
    title: 'Custos Atualizados',
    duration: 2000
  },
  COST_WARNING: {
    type: NotificationType.WARNING,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.COST_CALCULATION,
    title: 'Atenção nos Custos',
    duration: 5000
  },

  // File operations
  IMAGE_UPLOADED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.LOW,
    category: NotificationCategory.FILE_OPERATIONS,
    title: 'Imagem Carregada',
    duration: 3000
  },
  PDF_EXPORTED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.FILE_OPERATIONS,
    title: 'PDF Exportado',
    duration: 4000
  },

  // System notifications
  SYNC_COMPLETED: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.LOW,
    category: NotificationCategory.SYSTEM,
    title: 'Sincronização Concluída',
    duration: 2000
  },
  OFFLINE_MODE: {
    type: NotificationType.WARNING,
    priority: NotificationPriority.HIGH,
    category: NotificationCategory.SYSTEM,
    title: 'Modo Offline',
    persistent: true
  },
  BACK_ONLINE: {
    type: NotificationType.SUCCESS,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.SYSTEM,
    title: 'Conexão Restaurada',
    duration: 3000
  },

  // Errors
  OPERATION_FAILED: {
    type: NotificationType.ERROR,
    priority: NotificationPriority.HIGH,
    category: NotificationCategory.SYSTEM,
    title: 'Operação Falhou',
    duration: 6000
  },
  VALIDATION_ERROR: {
    type: NotificationType.ERROR,
    priority: NotificationPriority.NORMAL,
    category: NotificationCategory.USER_ACTION,
    title: 'Dados Inválidos',
    duration: 5000
  }
};

// Main notification hook
export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Create a new notification
  const createNotification = useCallback((
    template: keyof typeof NOTIFICATION_TEMPLATES,
    message: string,
    options?: Partial<Notification>
  ): string => {
    const templateData = NOTIFICATION_TEMPLATES[template];
    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const notification: Notification = {
      id,
      ...templateData,
      message,
      timestamp: new Date(),
      read: false,
      dismissed: false,
      ...options
    };

    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);

    // Show toast notification
    showToast(notification);

    return id;
  }, []);

  // Show custom notification
  const showNotification = useCallback((
    type: NotificationType,
    title: string,
    message: string,
    options?: Partial<Omit<Notification, 'id' | 'type' | 'title' | 'message' | 'timestamp'>>
  ): string => {
    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const notification: Notification = {
      id,
      type,
      title,
      message,
      timestamp: new Date(),
      priority: NotificationPriority.NORMAL,
      category: NotificationCategory.USER_ACTION,
      read: false,
      dismissed: false,
      ...options
    };

    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);

    showToast(notification);

    return id;
  }, []);

  // Show toast based on notification
  const showToast = useCallback((notification: Notification) => {
    const toastOptions = {
      duration: notification.persistent ? Infinity : (notification.duration || 4000),
      description: notification.message,
      action: notification.actions?.[0] ? {
        label: notification.actions[0].label,
        onClick: notification.actions[0].action
      } : undefined
    };

    switch (notification.type) {
      case NotificationType.SUCCESS:
        toast.success(notification.title, toastOptions);
        break;
      case NotificationType.ERROR:
        toast.error(notification.title, toastOptions);
        break;
      case NotificationType.WARNING:
        toast.warning(notification.title, toastOptions);
        break;
      case NotificationType.INFO:
        toast.info(notification.title, toastOptions);
        break;
      case NotificationType.LOADING:
        toast.loading(notification.title, toastOptions);
        break;
    }
  }, []);

  // Recipe-specific notification methods
  const notifyRecipeCreated = useCallback((recipeName: string, recipeId?: string) => {
    return createNotification('RECIPE_CREATED', `"${recipeName}" foi criada com sucesso!`, {
      actions: recipeId ? [{
        label: 'Ver Receita',
        action: () => window.location.href = `/receitas/${recipeId}`,
        style: 'primary' as const
      }] : undefined,
      metadata: { recipeName, recipeId }
    });
  }, [createNotification]);

  const notifyRecipeUpdated = useCallback((recipeName: string, recipeId?: string) => {
    return createNotification('RECIPE_UPDATED', `"${recipeName}" foi atualizada com sucesso!`, {
      actions: recipeId ? [{
        label: 'Ver Receita',
        action: () => window.location.href = `/receitas/${recipeId}`,
        style: 'primary' as const
      }] : undefined,
      metadata: { recipeName, recipeId }
    });
  }, [createNotification]);

  const notifyRecipeDeleted = useCallback((recipeName: string) => {
    return createNotification('RECIPE_DELETED', `"${recipeName}" foi excluída com sucesso!`, {
      actions: [{
        label: 'Desfazer',
        action: () => {
          // This would implement undo functionality
          showNotification(NotificationType.INFO, 'Funcionalidade em Desenvolvimento', 'A função desfazer estará disponível em breve.');
        },
        style: 'secondary' as const
      }],
      metadata: { recipeName }
    });
  }, [createNotification, showNotification]);

  const notifyRecipeDuplicated = useCallback((originalName: string, newName: string, newRecipeId?: string) => {
    return createNotification('RECIPE_DUPLICATED', `"${originalName}" foi duplicada como "${newName}"!`, {
      actions: newRecipeId ? [{
        label: 'Editar Nova Receita',
        action: () => window.location.href = `/receitas/${newRecipeId}/editar`,
        style: 'primary' as const
      }] : undefined,
      metadata: { originalName, newName, newRecipeId }
    });
  }, [createNotification]);

  const notifyCostWarning = useCallback((recipeName: string, issue: string) => {
    return createNotification('COST_WARNING', `${issue} na receita "${recipeName}"`, {
      priority: NotificationPriority.HIGH,
      actions: [{
        label: 'Revisar Custos',
        action: () => {
          // Navigate to cost analysis
          showNotification(NotificationType.INFO, 'Navegando', 'Redirecionando para análise de custos...');
        },
        style: 'primary' as const
      }],
      metadata: { recipeName, issue }
    });
  }, [createNotification, showNotification]);

  const notifyOfflineMode = useCallback(() => {
    return createNotification('OFFLINE_MODE', 'Você está trabalhando offline. As alterações serão sincronizadas quando a conexão for restaurada.', {
      actions: [{
        label: 'Tentar Reconectar',
        action: () => window.location.reload(),
        style: 'primary' as const
      }]
    });
  }, [createNotification]);

  const notifyBackOnline = useCallback((pendingOperations?: number) => {
    const message = pendingOperations && pendingOperations > 0
      ? `Sincronizando ${pendingOperations} operação(ões) pendente(s)...`
      : 'Todas as funcionalidades estão disponíveis novamente.';
    
    return createNotification('BACK_ONLINE', message, {
      metadata: { pendingOperations }
    });
  }, [createNotification]);

  // Mark notification as read
  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(notification => 
      notification.id === id 
        ? { ...notification, read: true }
        : notification
    ));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(notification => ({ ...notification, read: true })));
    setUnreadCount(0);
  }, []);

  // Dismiss notification
  const dismissNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
    setUnreadCount(prev => {
      const notification = notifications.find(n => n.id === id);
      return notification && !notification.read ? Math.max(0, prev - 1) : prev;
    });
  }, [notifications]);

  // Clear all notifications
  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  // Get notifications by category
  const getNotificationsByCategory = useCallback((category: NotificationCategory) => {
    return notifications.filter(notification => notification.category === category);
  }, [notifications]);

  // Get unread notifications
  const getUnreadNotifications = useCallback(() => {
    return notifications.filter(notification => !notification.read);
  }, [notifications]);

  // Auto-cleanup old notifications
  useEffect(() => {
    const cleanup = setInterval(() => {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      setNotifications(prev => prev.filter(notification => 
        notification.persistent || notification.timestamp > oneDayAgo
      ));
    }, 60 * 60 * 1000); // Run every hour

    return () => clearInterval(cleanup);
  }, []);

  return {
    // State
    notifications,
    unreadCount,
    
    // Generic methods
    showNotification,
    createNotification,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearAllNotifications,
    
    // Recipe-specific methods
    notifyRecipeCreated,
    notifyRecipeUpdated,
    notifyRecipeDeleted,
    notifyRecipeDuplicated,
    notifyCostWarning,
    notifyOfflineMode,
    notifyBackOnline,
    
    // Utility methods
    getNotificationsByCategory,
    getUnreadNotifications,
    
    // Constants
    NotificationType,
    NotificationPriority,
    NotificationCategory
  };
};