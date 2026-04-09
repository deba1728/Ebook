"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { api } from "@/lib/api-client";
import { BookOpen, ArrowLeftRight, DollarSign, Bell, Clock, AlertTriangle } from "lucide-react";
import Link from "next/link";

export default function StudentDashboard() {
  const { data: session } = useSession();
  const [activeLoans, setActiveLoans] = useState<any[]>([]);
  const [finesData, setFinesData] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [txRes, fineRes, notifRes] = await Promise.all([
        api.transactions.list("status=ACTIVE&pageSize=5"),
        api.fines.list("status=UNPAID"),
        api.notifications.list("pageSize=5&unreadOnly=true"),
      ]);
      if (txRes.success) setActiveLoans(txRes.data as any[]);
      if (fineRes.success) setFinesData(fineRes.data);
      if (notifRes.success) setNotifications((notifRes.data as any)?.notifications || []);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return <div className="space-y-6"><div className="h-8 w-48 skeleton" /><div className="grid sm:grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <div key={i} className="h-28 skeleton rounded-xl" />)}</div><div className="h-64 skeleton rounded-xl" /></div>;
  }

  const unpaidFines = Number((finesData as any)?.summary?.unpaidFines || 0);

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Welcome, {session?.user?.name}!</h1>
        <p className="text-sm text-muted-foreground mt-1">Your library dashboard</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link href="/student/history" className="stat-card group">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center"><BookOpen className="h-5 w-5 text-blue-500" /></div>
            <div><p className="text-xs text-muted-foreground">Active Loans</p><p className="text-2xl font-bold">{activeLoans.length}</p></div>
          </div>
        </Link>
        <Link href="/student/fines" className="stat-card group">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${unpaidFines > 0 ? "bg-red-500/10" : "bg-emerald-500/10"} flex items-center justify-center`}>
              <DollarSign className={`h-5 w-5 ${unpaidFines > 0 ? "text-red-500" : "text-emerald-500"}`} />
            </div>
            <div><p className="text-xs text-muted-foreground">Unpaid Fines</p><p className={`text-2xl font-bold ${unpaidFines > 0 ? "text-red-500" : ""}`}>₹{unpaidFines}</p></div>
          </div>
        </Link>
        <Link href="/student/notifications" className="stat-card group">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center"><Bell className="h-5 w-5 text-amber-500" /></div>
            <div><p className="text-xs text-muted-foreground">Notifications</p><p className="text-2xl font-bold">{notifications.length}</p></div>
          </div>
        </Link>
      </div>

      {/* Active Loans */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" />Currently Borrowed</h3>
          <Link href="/student/history" className="text-xs text-primary hover:underline">View all →</Link>
        </div>
        {activeLoans.length > 0 ? (
          <div className="space-y-3">
            {activeLoans.map((t: any) => {
              const dueDate = new Date(t.dueDate);
              const daysLeft = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
              const isOverdue = daysLeft < 0;
              const isDueSoon = daysLeft <= 3 && daysLeft >= 0;

              return (
                <div key={t.id} className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg">
                  <div className="w-10 h-12 rounded bg-primary/10 flex items-center justify-center shrink-0">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{t.book?.title}</p>
                    <p className="text-xs text-muted-foreground">{t.book?.author}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`flex items-center gap-1 text-xs font-medium ${isOverdue ? "text-destructive" : isDueSoon ? "text-warning" : "text-muted-foreground"}`}>
                      {isOverdue ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {isOverdue ? `${Math.abs(daysLeft)}d overdue` : isDueSoon ? `${daysLeft}d left` : `Due ${dueDate.toLocaleDateString()}`}
                    </div>
                    <span className={isOverdue ? "badge-destructive" : isDueSoon ? "badge-warning" : "badge-success"}>
                      {isOverdue ? "OVERDUE" : isDueSoon ? "DUE SOON" : "ACTIVE"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">No active loans. <Link href="/student/books" className="text-primary hover:underline">Browse books →</Link></p>
        )}
      </div>

      {/* Recent Notifications */}
      {notifications.length > 0 && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold flex items-center gap-2"><Bell className="h-4 w-4 text-warning" />Recent Notifications</h3>
            <Link href="/student/notifications" className="text-xs text-primary hover:underline">View all →</Link>
          </div>
          <div className="space-y-2">
            {notifications.map((n: any) => (
              <div key={n.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.type === "OVERDUE" ? "bg-destructive" : n.type === "DUE_REMINDER" ? "bg-warning" : "bg-primary"}`} />
                <div><p className="text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground mt-0.5">{n.message}</p></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
