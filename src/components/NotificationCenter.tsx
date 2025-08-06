// Notification center component for displaying and managing notifications
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator,
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Bell, 
  BellRing, 
  Check, 
  CheckCheck, 
  X, 
  Trash2, 
  Filter,
  AlertCircle,
  CheckCircle,
  AlertTriangle,
  Info,
  Loader2,
  Clock,
  ChefHat,
  Calculator,
  Tag,
  Upload,
  Settings
} from 'lucide-react';
import { 
  useNotifications, 
  Notification, 
  NotificationType, 
  NotificationCategory,
  NotificationPriority 
} from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Notification icons mapping
const NOTIFICATION_ICONS = {
  [NotificationType.SUCCESS]: CheckCircle,
  [NotificationType.ERROR]: AlertCircle,
  [NotificationType.WARNING]: AlertTriangle,
  [NotificationType.INFO]: Info,
  [NotificationType.LOADING]: Loader2
};

// Category icons mapping
const CATEGORY_ICONS = {
  [NotificationCategory.RECIPE_CRUD]: ChefHat,
  [NotificationCategory.INGREDIENT_MANAGEMENT]: ChefHat,
  [NotificationCategory.COST_CALCULATION]: Calculator,
  [NotificationCategory.CATEGORY_MANAGEMENT]: Tag,
  [NotificationCategory.FILE_OPERATIONS]: Upload,
  [NotificationCategory.SYSTEM]: Settings,
  [NotificationCategory.USER_ACTION]: Info
};

// Notification colors
const NOTIFICATION_COLORS = {
  [NotificationType.SUCCESS]: 'text-green-600 bg-green-50',
  [NotificationType.ERROR]: 'text-red-600 bg-red-50',
  [NotificationType.WARNING]: 'text-orange-600 bg-orange-50',
  [NotificationType.INFO]: 'text-blue-600 bg-blue-50',
  [NotificationType.LOADING]: 'text-gray-600 bg-gray-50'
};

// Priority colors
const PRIORITY_COLORS = {
  [NotificationPriority.LOW]: 'border-l-gray-300',
  [NotificationPriority.NORMAL]: 'border-l-blue-300',
  [NotificationPriority.HIGH]: 'border-l-orange-300',
  [NotificationPriority.URGENT]: 'border-l-red-500'
};

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: (id: string) => void;
  onDismiss: (id: string) => void;
  compact?: boolean;
}

const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onMarkAsRead,
  onDismiss,
  compact = false
}) => {
  const Icon = NOTIFICATION_ICONS[notification.type];
  const CategoryIcon = CATEGORY_ICONS[notification.category];
  const colorClass = NOTIFICATION_COLORS[notification.type];
  const priorityClass = PRIORITY_COLORS[notification.priority];

  const timeAgo = formatDistanceToNow(notification.timestamp, {
    addSuffix: true,
    locale: ptBR
  });

  return (
    <Card className={`${priorityClass} border-l-4 ${!notification.read ? 'bg-muted/30' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={`p-2 rounded-full ${colorClass}`}>
            <Icon className="h-4 w-4" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-medium text-sm truncate">
                {notification.title}
              </h4>
              {!notification.read && (
                <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
              )}
            </div>

            <p className="text-sm text-muted-foreground mb-2">
              {notification.message}
            </p>

            {!compact && (
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <CategoryIcon className="h-3 w-3" />
                  <span>{notification.category.replace('_', ' ').toLowerCase()}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{timeAgo}</span>
                </div>
                {notification.priority !== NotificationPriority.NORMAL && (
                  <Badge variant="outline" className="text-xs">
                    {notification.priority.toLowerCase()}
                  </Badge>
                )}
              </div>
            )}

            {/* Actions */}
            {notification.actions && notification.actions.length > 0 && (
              <div className="flex gap-2 mt-3">
                {notification.actions.map((action, index) => (
                  <Button
                    key={index}
                    size="sm"
                    variant={action.style === 'primary' ? 'default' : 
                           action.style === 'destructive' ? 'destructive' : 'outline'}
                    onClick={action.action}
                    className="text-xs"
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1">
            {!notification.read && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onMarkAsRead(notification.id)}
                title="Marcar como lida"
              >
                <Check className="h-3 w-3" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDismiss(notification.id)}
              title="Dispensar"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface NotificationCenterProps {
  className?: string;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ className }) => {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearAllNotifications,
    getUnreadNotifications
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread' | NotificationCategory>('all');

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notification.read;
    return notification.category === filter;
  });

  const hasNotifications = notifications.length > 0;
  const hasUnread = unreadCount > 0;

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={`relative ${className}`}>
          {hasUnread ? (
            <BellRing className="h-5 w-5" />
          ) : (
            <Bell className="h-5 w-5" />
          )}
          {hasUnread && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-96 p-0">
        {/* Header */}
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Notificações</h3>
            {hasUnread && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs"
              >
                <CheckCheck className="h-3 w-3 mr-1" />
                Marcar todas como lidas
              </Button>
            )}
          </div>

          {/* Filter */}
          <div className="flex gap-1">
            <Button
              variant={filter === 'all' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilter('all')}
              className="text-xs"
            >
              Todas ({notifications.length})
            </Button>
            <Button
              variant={filter === 'unread' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilter('unread')}
              className="text-xs"
            >
              Não lidas ({unreadCount})
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="text-xs">
                  <Filter className="h-3 w-3 mr-1" />
                  Filtrar
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setFilter(NotificationCategory.RECIPE_CRUD)}>
                  <ChefHat className="h-4 w-4 mr-2" />
                  Receitas
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter(NotificationCategory.COST_CALCULATION)}>
                  <Calculator className="h-4 w-4 mr-2" />
                  Custos
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter(NotificationCategory.CATEGORY_MANAGEMENT)}>
                  <Tag className="h-4 w-4 mr-2" />
                  Categorias
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilter(NotificationCategory.SYSTEM)}>
                  <Settings className="h-4 w-4 mr-2" />
                  Sistema
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Notifications List */}
        <ScrollArea className="max-h-96">
          {filteredNotifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {filter === 'unread' 
                  ? 'Nenhuma notificação não lida'
                  : filter === 'all'
                  ? 'Nenhuma notificação'
                  : 'Nenhuma notificação nesta categoria'
                }
              </p>
            </div>
          ) : (
            <div className="p-2 space-y-2">
              {filteredNotifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onMarkAsRead={markAsRead}
                  onDismiss={dismissNotification}
                  compact
                />
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Footer */}
        {hasNotifications && (
          <>
            <Separator />
            <div className="p-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllNotifications}
                className="w-full text-xs text-muted-foreground"
              >
                <Trash2 className="h-3 w-3 mr-2" />
                Limpar todas as notificações
              </Button>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// Compact notification bell for header
export const NotificationBell: React.FC<{ className?: string }> = ({ className }) => {
  const { unreadCount } = useNotifications();
  const hasUnread = unreadCount > 0;

  return (
    <div className={`relative ${className}`}>
      {hasUnread ? (
        <BellRing className="h-5 w-5 text-brown-warm" />
      ) : (
        <Bell className="h-5 w-5 text-muted-foreground" />
      )}
      {hasUnread && (
        <div className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        </div>
      )}
    </div>
  );
};

// Toast-style notification component for inline display
interface InlineNotificationProps {
  notification: Notification;
  onDismiss?: () => void;
  className?: string;
}

export const InlineNotification: React.FC<InlineNotificationProps> = ({
  notification,
  onDismiss,
  className
}) => {
  const Icon = NOTIFICATION_ICONS[notification.type];
  const colorClass = NOTIFICATION_COLORS[notification.type];

  return (
    <Card className={`${className} border-l-4 ${PRIORITY_COLORS[notification.priority]}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-full ${colorClass}`}>
            <Icon className="h-4 w-4" />
          </div>
          
          <div className="flex-1">
            <h4 className="font-medium text-sm mb-1">
              {notification.title}
            </h4>
            <p className="text-sm text-muted-foreground">
              {notification.message}
            </p>
            
            {notification.actions && notification.actions.length > 0 && (
              <div className="flex gap-2 mt-3">
                {notification.actions.map((action, index) => (
                  <Button
                    key={index}
                    size="sm"
                    variant={action.style === 'primary' ? 'default' : 'outline'}
                    onClick={action.action}
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
          
          {onDismiss && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDismiss}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};