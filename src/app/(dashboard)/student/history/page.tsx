"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { ArrowLeftRight, BookOpen, Clock, RefreshCw, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";

export default function StudentHistoryPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (filter) params.set("status", filter);
    api.transactions.list(params.toString()).then(res => {
      if (res.success) { setTransactions(res.data as any[]); setPagination(res.pagination); }
      setLoading(false);
    });
  }, [page, filter]);

  const handleRenew = async (id: string) => {
    const res = await api.transactions.renew({ transactionId: id });
    if (res.success) { toast.success(res.message || "Renewed!"); setPage(1); }
    else toast.error(res.error || "Renewal failed");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold">Borrowing History</h1><p className="text-sm text-muted-foreground">Your past and current loans</p></div>

      <div className="flex gap-2 flex-wrap">
        {["", "ACTIVE", "OVERDUE", "RETURNED"].map(f => (
          <button key={f} onClick={() => { setFilter(f); setPage(1); }} className={`btn-sm rounded-full ${filter === f ? "btn-primary" : "btn-secondary"}`}>{f || "All"}</button>
        ))}
      </div>

      {loading ? <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}</div> : (
        <div className="space-y-3">
          {transactions.map((t: any) => {
            const dueDate = new Date(t.dueDate);
            const daysLeft = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            const isOverdue = t.status === "OVERDUE" || (t.status === "ACTIVE" && daysLeft < 0);

            return (
              <div key={t.id} className="glass-card p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-10 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <BookOpen className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{t.book?.title}</p>
                  <p className="text-xs text-muted-foreground">{t.book?.author} • ISBN: {t.book?.isbn}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span>Issued: {new Date(t.issueDate).toLocaleDateString()}</span>
                    <span className={isOverdue ? "text-destructive font-medium" : ""}>
                      <Clock className="h-3 w-3 inline mr-0.5" />
                      Due: {dueDate.toLocaleDateString()}
                      {t.status === "ACTIVE" && (isOverdue ? ` (${Math.abs(daysLeft)}d overdue)` : daysLeft <= 3 ? ` (${daysLeft}d left)` : "")}
                    </span>
                    {t.returnDate && <span>Returned: {new Date(t.returnDate).toLocaleDateString()}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {t.fine && <span className="badge-destructive">₹{Number(t.fine.amount)}</span>}
                  <span className={t.status === "ACTIVE" ? "badge-success" : t.status === "OVERDUE" ? "badge-destructive" : t.status === "RETURNED" ? "badge-secondary" : "badge-warning"}>{t.status}</span>
                  {t.status === "ACTIVE" && !isOverdue && (
                    <button onClick={() => handleRenew(t.id)} className="btn-ghost btn-sm text-xs" title="Renew"><RefreshCw className="h-3.5 w-3.5" /></button>
                  )}
                </div>
              </div>
            );
          })}
          {transactions.length === 0 && <div className="text-center text-muted-foreground py-16">No borrowing history found</div>}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {page} of {pagination.totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary btn-sm"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => setPage(p => p + 1)} disabled={page === pagination.totalPages} className="btn-secondary btn-sm"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </div>
  );
}
