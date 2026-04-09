"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { DollarSign, Check, XCircle, ChevronLeft, ChevronRight } from "lucide-react";

export default function FinesPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [filter, setFilter] = useState("");

  const loadFines = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (filter) params.set("status", filter);
    const res = await api.fines.list(params.toString());
    if (res.success) { setData(res.data); setPagination(res.pagination); }
    setLoading(false);
  }, [page, filter]);

  useEffect(() => { loadFines(); }, [loadFines]);

  const handleUpdate = async (id: string, status: "PAID" | "WAIVED") => {
    const res = await api.fines.update(id, { status });
    if (res.success) { toast.success(`Fine marked as ${status.toLowerCase()}`); loadFines(); }
    else toast.error(res.error || "Failed");
  };

  const fines = data?.fines || [];
  const summary = data?.summary || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Fines</h1>
        <p className="text-sm text-muted-foreground">Track and manage fines</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center"><DollarSign className="h-5 w-5 text-amber-500" /></div>
            <div><p className="text-sm text-muted-foreground">Total Fines</p><p className="text-2xl font-bold">₹{Number(summary.totalFines || 0)}</p></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center"><DollarSign className="h-5 w-5 text-red-500" /></div>
            <div><p className="text-sm text-muted-foreground">Unpaid Fines</p><p className="text-2xl font-bold text-red-500">₹{Number(summary.unpaidFines || 0)}</p></div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {["", "UNPAID", "PAID", "WAIVED"].map((f) => (
          <button key={f} onClick={() => { setFilter(f); setPage(1); }} className={`btn-sm rounded-full ${filter === f ? "btn-primary" : "btn-secondary"}`}>
            {f || "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 skeleton rounded-lg" />)}</div>
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground">Member</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden md:table-cell">Book</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Amount</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Reason</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Status</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {fines.map((f: any) => (
                <tr key={f.id} className="table-row">
                  <td className="table-cell font-medium">{f.user?.name}</td>
                  <td className="table-cell text-muted-foreground hidden md:table-cell truncate max-w-[200px]">{f.transaction?.book?.title}</td>
                  <td className="table-cell text-center font-semibold">₹{Number(f.amount)}</td>
                  <td className="table-cell text-center"><span className={f.reason === "OVERDUE" ? "badge-warning" : f.reason === "LOST" ? "badge-destructive" : "badge-secondary"}>{f.reason}</span></td>
                  <td className="table-cell text-center"><span className={f.status === "UNPAID" ? "badge-destructive" : f.status === "PAID" ? "badge-success" : "badge-secondary"}>{f.status}</span></td>
                  <td className="table-cell text-right">
                    {f.status === "UNPAID" && (
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => handleUpdate(f.id, "PAID")} className="btn-ghost btn-sm text-xs text-success" title="Mark Paid"><Check className="h-3.5 w-3.5" />Paid</button>
                        <button onClick={() => handleUpdate(f.id, "WAIVED")} className="btn-ghost btn-sm text-xs text-muted-foreground" title="Waive"><XCircle className="h-3.5 w-3.5" />Waive</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {fines.length === 0 && <tr><td colSpan={6} className="table-cell text-center text-muted-foreground py-12">No fines found</td></tr>}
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
    </div>
  );
}
