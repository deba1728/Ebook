"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import { Package, Plus, X, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

export default function InventoryPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [books, setBooks] = useState<any[]>([]);
  const [form, setForm] = useState({ bookId: "", action: "ADDED", quantityChange: "1", reason: "" });
  const [saving, setSaving] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    const res = await api.inventory.list(`page=${page}&pageSize=15`);
    if (res.success) { setLogs(res.data as any[]); setPagination(res.pagination); }
    setLoading(false);
  }, [page]);

  useEffect(() => { loadLogs(); }, [loadLogs]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const change = form.action === "REMOVED" || form.action === "LOST" || form.action === "DAMAGED" ? -Math.abs(parseInt(form.quantityChange)) : Math.abs(parseInt(form.quantityChange));
    const res = await api.inventory.adjust({ bookId: form.bookId, action: form.action, quantityChange: change, reason: form.reason || null });
    if (res.success) { toast.success("Inventory adjusted"); setShowForm(false); loadLogs(); }
    else toast.error(res.error || "Failed");
    setSaving(false);
  };

  const actionColors: Record<string, string> = { ADDED: "badge-success", REMOVED: "badge-destructive", DAMAGED: "badge-warning", LOST: "badge-destructive", ADJUSTED: "badge-secondary", PURCHASE_RECEIVED: "badge-primary" };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold">Inventory</h1><p className="text-sm text-muted-foreground">Stock changes and audit trail</p></div>
        <button onClick={() => { api.books.list("pageSize=100").then(r => { if (r.success) setBooks(r.data as any[]); }); setShowForm(true); }} className="btn-primary"><Plus className="h-4 w-4" />Adjust Stock</button>
      </div>

      {loading ? <div className="space-y-3">{[...Array(6)].map((_, i) => <div key={i} className="h-14 skeleton rounded-lg" />)}</div> : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground">Book</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Action</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Change</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground hidden md:table-cell">Before → After</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden lg:table-cell">Reason</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden lg:table-cell">By</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground">Date</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log: any) => (
                <tr key={log.id} className="table-row">
                  <td className="table-cell font-medium truncate max-w-[200px]">{log.book?.title}</td>
                  <td className="table-cell text-center"><span className={actionColors[log.action] || "badge-secondary"}>{log.action.replace("_", " ")}</span></td>
                  <td className="table-cell text-center font-mono"><span className={log.quantityChange > 0 ? "text-success" : "text-destructive"}>{log.quantityChange > 0 ? "+" : ""}{log.quantityChange}</span></td>
                  <td className="table-cell text-center hidden md:table-cell text-muted-foreground">{log.previousStock} → {log.newStock}</td>
                  <td className="table-cell text-muted-foreground text-xs hidden lg:table-cell truncate max-w-[200px]">{log.reason || "—"}</td>
                  <td className="table-cell text-muted-foreground hidden lg:table-cell">{log.performedBy?.name || "—"}</td>
                  <td className="table-cell text-muted-foreground text-sm">{new Date(log.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {logs.length === 0 && <tr><td colSpan={7} className="table-cell text-center text-muted-foreground py-12">No inventory logs</td></tr>}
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

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowForm(false)}>
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border"><h2 className="text-lg font-semibold">Adjust Stock</h2><button onClick={() => setShowForm(false)} className="btn-icon"><X className="h-4 w-4" /></button></div>
            <form onSubmit={handleAdjust} className="p-6 space-y-4">
              <div className="space-y-1"><label className="label">Book *</label><select className="input-field" value={form.bookId} onChange={e => setForm({...form, bookId: e.target.value})} required><option value="">Select...</option>{books.map((b: any) => <option key={b.id} value={b.id}>{b.title} (Current: {b.availableStock})</option>)}</select></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><label className="label">Action</label><select className="input-field" value={form.action} onChange={e => setForm({...form, action: e.target.value})}><option value="ADDED">Add Stock</option><option value="REMOVED">Remove</option><option value="DAMAGED">Damaged</option><option value="LOST">Lost</option><option value="ADJUSTED">Adjusted</option></select></div>
                <div className="space-y-1"><label className="label">Quantity</label><input type="number" min="1" className="input-field" value={form.quantityChange} onChange={e => setForm({...form, quantityChange: e.target.value})} /></div>
              </div>
              <div className="space-y-1"><label className="label">Reason</label><input className="input-field" value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} placeholder="Optional reason" /></div>
              <div className="flex gap-3 justify-end"><button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button><button type="submit" disabled={saving} className="btn-primary">{saving && <Loader2 className="h-4 w-4 animate-spin" />}Adjust</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
