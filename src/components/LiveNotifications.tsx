// Live notifications component for real-time operation feedback
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  X, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle, 
  AlertCircle, 
  Info, 
  AlertTriangle,
  Loader2,
  Clock
} from 'lucide-react';
import { useNotifications, Notification, NotificationType } from '@/hooks/useNotifications';
import { useProgressNotification, ProgressNotification } from '@/components/ProgressNotification';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Live notification item component
interface LiveNotificationItemProps {
  notification: Notification;
  onDismiss: (id: string) => void;
  compact?: boolean;
}

const LiveNotificationItem: React.FC<LiveNotificationItemProps> = ({
  notification,
  onDismiss,
  compact = false
}) => {
  const getIcon = () => {
    switch (notification.type) {
      case NotificationType.SUCCESS:
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case NotificationType.ERROR:
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case NotificationType.WARNING:
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case NotificationType.INFO:
        return <Info className="h-4 w-4 text-blue-500" />;
      case NotificationType.LOADING:
        return <Loader2 className="h-4 w-4 text-gray-500 animate-spin" />;
      default:
        return <Info className="h-4 w-4 text-gray-500" />;
    }
  };

  const getBorderColor = () => {
    switch (notification.type) {
      case NotificationType.SUCCESS:
        return 'border-l-green-500';
      case NotificationType.ERROR:
        return 'border-l-red-500';
      case NotificationType.WARNING:
        return 'border-l-orange-500';
      case NotificationType.INFO:
        return 'border-l-blue-500';
      case NotificationType.LOADING:
        return 'border-l-gray-500';
      default:
        return 'border-l-gray-300';
    }
  };

  const timeAgo = formatDistanceToNow(notification.timestamp, {
    addSuffix: true,
    locale: ptBR
  });

  return (
    <Card className={`${getBorderColor()} border-l-4 mb-2`}>
      <CardContent className="p-3">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            {getIcon()}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <h4 className="font-medium text-sm truncate">
                {notification.title}
              </h4>
              <div className="flex items-center gap-2">
                {!notification.read && (
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDismiss(notification.id)}
                  className="h-6 w-6 p-0"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
            
            <p className="text-sm text-muted-foreground mb-2">
              {notification.message}
            </p>
            
            {!compact && (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{timeAgo}</span>
                </div>
                <Badge variant="outline" className="text-xs">
                  {notification.category.replace('_', ' ').toLowerCase()}
                </Badge>
              </div>
            )}
            
            {notification.actions && notification.actions.length > 0 && (
              <div className="flex gap-2 mt-2">
                {notification.actions.map((action, index) => (
                  <Button
                    key={index}
                    size="sm"
                    variant={action.style === 'primary' ? 'default' : 'outline'}
                    onClick={action.action}
                    className="text-xs h-6"
                  >
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Main live notifications component
interface LiveNotificationsProps {
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  maxVisible?: number;
  autoHide?: boolean;
  className?: string;
}

export const LiveNotifications: React.FC<LiveNotificationsProps> = ({
  position = 'top-right',
  maxVisible = 5,
  autoHide = true,
  className
}) => {
  const { 
    notifications, 
    dismissNotification, 
    getUnreadNotifications 
  } = useNotifications();
  
  const { progressNotifications } = useProgressNotification();
  
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [visibleNotifications, setVisibleNotifications] = useState<Notification[]>([]);

  // Filter and sort notifications for live display
  useEffect(() => {
    const recentNotifications = notifications
      .filter(n => !n.dismissed)
      .filter(n => {
        if (autoHide && n.type !== NotificationType.LOADING && !n.persistent) {
          const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
          return n.timestamp > fiveMinutesAgo;
        }
        return true;
      })
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, maxVisible);

    setVisibleNotifications(recentNotifications);
  }, [notifications, maxVisible, autoHide]);

  const getPositionClasses = () => {
    switch (position) {
      case 'top-left':
        return 'top-4 left-4';
      case 'top-right':
        return 'top-4 right-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      default:
        return 'top-4 right-4';
    }
  };

  const hasNotifications = visibleNotifications.length > 0 || progressNotifications.length > 0;
  const unreadCount = getUnreadNotifications().length;

  if (!hasNotifications) {
    return null;
  }

  return (
    <div className={`fixed ${getPositionClasses()} z-50 w-96 max-w-[calc(100vw-2rem)] ${className}`}>
      {/* Header */}
      <Card className="mb-2">
        <CardContent className="p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-sm">Notificações</h3>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {unreadCount}
                </Badge>
              )}
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="h-6 w-6 p-0"
            >
              {isCollapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Notifications List */}
      {!isCollapsed && (
        <ScrollArea className="max-h-96">
          <div className="space-y-2">
            {/* Progress Notifications */}
            {progressNotifications.map((progress) => (
              <ProgressNotification
                key={progress.id}
                {...progress}
                onDismiss={() => {
                  // Handle progress notification dismissal
                }}
              />
            ))}
            
            {/* Regular Notifications */}
            {visibleNotifications.map((notification) => (
              <LiveNotificationItem
                key={notification.id}
                notification={notification}
                onDismiss={dismissNotification}
                compact
              />
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};

// Hook for managing live notifications display
export const useLiveNotifications = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [position, setPosition] = useState<'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'>('top-right');
  const [maxVisible, setMaxVisible] = useState(5);
  const [autoHide, setAutoHide] = useState(true);

  // Load settings from localStorage
  useEffect(() => {
    const settings = localStorage.getItem('liveNotificationSettings');
    if (settings) {
      try {
        const parsed = JSON.parse(settings);
        setIsEnabled(parsed.isEnabled ?? true);
        setPosition(parsed.position ?? 'top-right');
        setMaxVisible(parsed.maxVisible ?? 5);
        setAutoHide(parsed.autoHide ?? true);
      } catch (error) {
        console.error('Error loading live notification settings:', error);
      }
    }
  }, []);

  // Save settings to localStorage
  const saveSettings = (newSettings: {
    isEnabled?: boolean;
    position?: typeof position;
    maxVisible?: number;
    autoHide?: boolean;
  }) => {
    const currentSettings = {
      isEnabled,
      position,
      maxVisible,
      autoHide,
      ...newSettings
    };

    localStorage.setItem('liveNotificationSettings', JSON.stringify(currentSettings));
    
    if (newSettings.isEnabled !== undefined) setIsEnabled(newSettings.isEnabled);
    if (newSettings.position !== undefined) setPosition(newSettings.position);
    if (newSettings.maxVisible !== undefined) setMaxVisible(newSettings.maxVisible);
    if (newSettings.autoHide !== undefined) setAutoHide(newSettings.autoHide);
  };

  return {
    isEnabled,
    position,
    maxVisible,
    autoHide,
    saveSettings,
    setIsEnabled: (enabled: boolean) => saveSettings({ isEnabled: enabled }),
    setPosition: (pos: typeof position) => saveSettings({ position: pos }),
    setMaxVisible: (max: number) => saveSettings({ maxVisible: max }),
    setAutoHide: (auto: boolean) => saveSettings({ autoHide: auto })
  };
};