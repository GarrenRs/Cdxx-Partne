import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useLanguage } from '@/i18n';
import type { Notification } from '@shared/schema';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';

export function NotificationBell() {
  const { t, language, dir } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    refetchInterval: 30000,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to mark notification as read');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/notifications/read-all', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to mark all as read');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const latestNotifications = notifications.slice(0, 5);

  const handleMarkAsRead = (notificationId: string) => {
    markAsReadMutation.mutate(notificationId);
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  const getNotificationTitle = (notification: Notification) => {
    return language === 'ar' ? notification.titleAr : notification.titleEn;
  };

  const getNotificationMessage = (notification: Notification) => {
    return language === 'ar' ? notification.messageAr : notification.messageEn;
  };

  const getTimeAgo = (date: Date | string) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return '';
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative text-gray-300 hover:text-amber-400 hover:bg-amber-500/10 border border-amber-500/20"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1"
            >
              <Badge 
                variant="default" 
                className="h-5 min-w-5 px-1 flex items-center justify-center bg-gradient-to-r from-amber-500 to-yellow-600 text-black font-bold text-xs border-0"
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </Badge>
            </motion.div>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent 
        className={`w-80 sm:w-96 p-0 bg-gradient-to-br from-gray-900 to-black border-2 border-amber-500/20 shadow-2xl shadow-amber-500/10 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}
        align={dir === 'rtl' ? 'start' : 'end'}
        dir={dir}
      >
        <div className="flex items-center justify-between p-4 border-b border-amber-500/20">
          <h3 className="font-semibold text-amber-400 text-lg">
            {t('notifications.title')}
          </h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllAsRead}
              disabled={markAllAsReadMutation.isPending}
              className="text-xs text-gray-400 hover:text-amber-400 hover:bg-amber-500/10"
            >
              {t('notifications.markAllAsRead')}
            </Button>
          )}
        </div>

        <ScrollArea className="h-[400px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-amber-500 border-t-transparent" />
            </div>
          ) : latestNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4">
              <Bell className="h-12 w-12 text-gray-600 mb-3" />
              <p className="text-gray-400 text-sm text-center">
                {t('notifications.noNotifications')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-amber-500/10">
              <AnimatePresence mode="popLayout">
                {latestNotifications.map((notification) => (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`p-4 hover:bg-amber-500/5 transition-colors cursor-pointer ${
                      !notification.isRead ? 'bg-amber-500/5' : ''
                    }`}
                    onClick={() => {
                      if (!notification.isRead) {
                        handleMarkAsRead(notification.id);
                      }
                      if (notification.actionUrl) {
                        window.location.href = notification.actionUrl;
                      }
                    }}
                  >
                    <div className={`flex items-start gap-3 ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
                      <div className={`flex-1 ${dir === 'rtl' ? 'text-right' : 'text-left'}`}>
                        <div className={`flex items-center gap-2 mb-1 ${dir === 'rtl' ? 'flex-row-reverse justify-end' : ''}`}>
                          <p className="font-medium text-sm text-amber-400">
                            {getNotificationTitle(notification)}
                          </p>
                          {!notification.isRead && (
                            <div className="w-2 h-2 rounded-full bg-amber-500" />
                          )}
                        </div>
                        <p className="text-xs text-gray-400 mb-2 line-clamp-2">
                          {getNotificationMessage(notification)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {notification.createdAt && getTimeAgo(notification.createdAt)}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>

        {latestNotifications.length > 0 && (
          <>
            <Separator className="bg-amber-500/20" />
            <div className="p-3 text-center">
              <Button
                variant="ghost"
                size="sm"
                className="text-sm text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 w-full"
                onClick={() => setIsOpen(false)}
              >
                {t('notifications.viewAll')}
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
