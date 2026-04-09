"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { Bell, Check, CheckCheck, AlertTriangle, Clock, Info } from "lucide-react";

export default function StudentNotificationsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.notifications.list("pageSize=50").then(res => { if (res.success) setData(res.data); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    const res = await api.notifications.markRead({ markAllRead: true });
    if (res.success) { toast.success("All marked as read"); load(); }
  };

  const markRead = async (id: string) => {
    await api.notifications.markRead({ ids: [id] });
    load();
  };

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const iconMap: Record<string, typeof Bell> = { DUE_REMINDER: Clock, OVERDUE: AlertTriangle, FINE: Info, SYSTEM: Bell, BOOK_AVAILABLE: Bell };
  const colorMap: Record<string, string> = { DUE_REMINDER: "text-warning bg-warning/10", OVERDUE: "text-destructive bg-destructive/10", FINE: "text-primary bg-primary/10", SYSTEM: "text-muted-foreground bg-muted", BOOK_AVAILABLE: "text-success bg-success/10" };

  if (loading) return <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Notifications</h1><p className="text-sm text-muted-foreground">{unreadCount} unread</p></div>
        {unreadCount > 0 && <button onClick={markAllRead} className="btn-secondary btn-sm"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>}
      </div>

      <div className="space-y-2">
        {notifications.map((n: any) => {
          const Icon = iconMap[n.type] || Bell;
          const color = colorMap[n.type] || "text-muted-foreground bg-muted";
          return (
            <div key={n.id} onClick={() => !n.isRead && markRead(n.id)} className={`glass-card p-4 flex items-start gap-3 cursor-pointer transition-all ${!n.isRead ? "border-l-2 border-l-primary bg-primary/[0.02]" : "opacity-70"}`}>
              <div className={`w-9 h-9 rounded-lg ${color} flex items-center justify-center shrink-0 mt-0.5`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm">{n.title}</p>
                  {!n.isRead && <div className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{n.message}</p>
                <p className="text-[10px] text-muted-foreground/60 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
            </div>
          );
        })}
        {notifications.length === 0 && <div className="text-center text-muted-foreground py-16">No notifications yet</div>}
      </div>
    </div>
  );
}
