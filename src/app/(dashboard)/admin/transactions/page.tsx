"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { ArrowLeftRight, BookPlus, RotateCcw, RefreshCw, Search, X, Loader2, ChevronLeft, ChevronRight, Clock } from "lucide-react";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [filter, setFilter] = useState("");
  const [showIssue, setShowIssue] = useState(false);
  const [showReturn, setShowReturn] = useState(false);
  const [issueForm, setIssueForm] = useState({ userId: "", bookId: "" });
  const [returnForm, setReturnForm] = useState({ transactionId: "", condition: "GOOD" });
  const [members, setMembers] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (filter) params.set("status", filter);
    const res = await api.transactions.list(params.toString());
    if (res.success) { setTransactions(res.data as any[]); setPagination(res.pagination); }
    setLoading(false);
  }, [page, filter]);

  useEffect(() => { loadTransactions(); }, [loadTransactions]);

  const loadFormData = async () => {
    const [m, b] = await Promise.all([api.members.list("pageSize=100"), api.books.list("pageSize=100&status=AVAILABLE")]);
    if (m.success) setMembers(m.data as any[]);
    if (b.success) setBooks(b.data as any[]);
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await api.transactions.issue(issueForm);
    if (res.success) { toast.success("Book issued successfully"); setShowIssue(false); loadTransactions(); }
    else toast.error(res.error || "Issue failed");
    setSaving(false);
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await api.transactions.return(returnForm);
    if (res.success) { toast.success(res.message || "Book returned"); setShowReturn(false); loadTransactions(); }
    else toast.error(res.error || "Return failed");
    setSaving(false);
  };

  const handleRenew = async (transactionId: string) => {
    const res = await api.transactions.renew({ transactionId });
    if (res.success) { toast.success(res.message || "Book renewed"); loadTransactions(); }
    else toast.error(res.error || "Renewal failed");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold">Transactions</h1><p className="text-sm text-muted-foreground">Issue, return, and renew books</p></div>
        <div className="flex gap-2">
          <button onClick={() => { loadFormData(); setShowIssue(true); }} className="btn-primary"><BookPlus className="h-4 w-4" />Issue Book</button>
          <button onClick={() => { loadTransactions(); setShowReturn(true); }} className="btn-secondary"><RotateCcw className="h-4 w-4" />Return Book</button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["", "ACTIVE", "OVERDUE", "RETURNED", "LOST"].map((f) => (
          <button key={f} onClick={() => { setFilter(f); setPage(1); }} className={`btn-sm rounded-full ${filter === f ? "btn-primary" : "btn-secondary"}`}>
            {f || "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 skeleton rounded-lg" />)}</div>
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground">Book</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden md:table-cell">Member</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Type</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Status</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden lg:table-cell">Due Date</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden lg:table-cell">Fine</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t: any) => (
                <tr key={t.id} className="table-row">
                  <td className="table-cell font-medium truncate max-w-[200px]">{t.book?.title}</td>
                  <td className="table-cell text-muted-foreground hidden md:table-cell">{t.user?.name}</td>
                  <td className="table-cell text-center"><span className="badge-primary">{t.type}</span></td>
                  <td className="table-cell text-center">
                    <span className={t.status === "ACTIVE" ? "badge-success" : t.status === "OVERDUE" ? "badge-destructive" : t.status === "RETURNED" ? "badge-secondary" : "badge-warning"}>{t.status}</span>
                  </td>
                  <td className="table-cell text-muted-foreground hidden lg:table-cell">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(t.dueDate).toLocaleDateString()}</span>
                  </td>
                  <td className="table-cell hidden lg:table-cell">{t.fine ? <span className="badge-destructive">₹{Number(t.fine.amount)}</span> : "—"}</td>
                  <td className="table-cell text-right">
                    <div className="flex items-center justify-end gap-1">
                      {(t.status === "ACTIVE") && (
                        <>
                          <button onClick={() => { setReturnForm({ transactionId: t.id, condition: "GOOD" }); setShowReturn(true); }} className="btn-ghost btn-sm text-xs">Return</button>
                          <button onClick={() => handleRenew(t.id)} className="btn-icon" title="Renew"><RefreshCw className="h-4 w-4" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && <tr><td colSpan={7} className="table-cell text-center text-muted-foreground py-12">No transactions found</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {pagination.page} of {pagination.totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary btn-sm"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => setPage(p => p + 1)} disabled={page === pagination.totalPages} className="btn-secondary btn-sm"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* Issue Modal */}
      {showIssue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowIssue(false)}>
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-semibold">Issue Book</h2>
              <button onClick={() => setShowIssue(false)} className="btn-icon"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleIssue} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="label">Select Member *</label>
                <select className="input-field" value={issueForm.userId} onChange={e => setIssueForm({...issueForm, userId: e.target.value})} required>
                  <option value="">Choose member...</option>
                  {members.map((m: any) => <option key={m.id} value={m.id}>{m.name} ({m.membershipId})</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="label">Select Book *</label>
                <select className="input-field" value={issueForm.bookId} onChange={e => setIssueForm({...issueForm, bookId: e.target.value})} required>
                  <option value="">Choose book...</option>
                  {books.map((b: any) => <option key={b.id} value={b.id}>{b.title} (Stock: {b.availableStock})</option>)}
                </select>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowIssue(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookPlus className="h-4 w-4" />}Issue</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {showReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowReturn(false)}>
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-semibold">Return Book</h2>
              <button onClick={() => setShowReturn(false)} className="btn-icon"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleReturn} className="p-6 space-y-4">
              {!returnForm.transactionId && (
                <div className="space-y-1">
                  <label className="label">Transaction ID *</label>
                  <select className="input-field" value={returnForm.transactionId} onChange={e => setReturnForm({...returnForm, transactionId: e.target.value})} required>
                    <option value="">Select active transaction...</option>
                    {transactions.filter(t => t.status === "ACTIVE" || t.status === "OVERDUE").map((t: any) => <option key={t.id} value={t.id}>{t.book?.title} — {t.user?.name}</option>)}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <label className="label">Book Condition</label>
                <select className="input-field" value={returnForm.condition} onChange={e => setReturnForm({...returnForm, condition: e.target.value})}>
                  <option value="GOOD">Good</option>
                  <option value="DAMAGED">Damaged</option>
                  <option value="LOST">Lost</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowReturn(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}Return</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
