"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { DollarSign, Clock } from "lucide-react";

export default function StudentFinesPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fines.list().then(res => { if (res.success) setData(res.data); setLoading(false); });
  }, []);

  if (loading) return <div className="space-y-4"><div className="h-24 skeleton rounded-xl" /><div className="h-48 skeleton rounded-xl" /></div>;

  const fines = data?.fines || [];
  const summary = data?.summary || {};

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold">My Fines</h1><p className="text-sm text-muted-foreground">View your fines and payment status</p></div>

      <div className="grid grid-cols-2 gap-4">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center"><DollarSign className="h-5 w-5 text-amber-500" /></div>
            <div><p className="text-xs text-muted-foreground">Total Fines</p><p className="text-2xl font-bold">₹{Number(summary.totalFines || 0)}</p></div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-lg ${Number(summary.unpaidFines) > 0 ? "bg-red-500/10" : "bg-emerald-500/10"} flex items-center justify-center`}>
              <DollarSign className={`h-5 w-5 ${Number(summary.unpaidFines) > 0 ? "text-red-500" : "text-emerald-500"}`} />
            </div>
            <div><p className="text-xs text-muted-foreground">Unpaid</p><p className={`text-2xl font-bold ${Number(summary.unpaidFines) > 0 ? "text-red-500" : ""}`}>₹{Number(summary.unpaidFines || 0)}</p></div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {fines.map((f: any) => (
          <div key={f.id} className="glass-card p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg ${f.status === "UNPAID" ? "bg-red-500/10" : f.status === "PAID" ? "bg-emerald-500/10" : "bg-gray-500/10"} flex items-center justify-center shrink-0`}>
              <DollarSign className={`h-5 w-5 ${f.status === "UNPAID" ? "text-red-500" : f.status === "PAID" ? "text-emerald-500" : "text-gray-500"}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium">{f.transaction?.book?.title}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                <span className={f.reason === "OVERDUE" ? "badge-warning" : f.reason === "LOST" ? "badge-destructive" : "badge-secondary"}>{f.reason}</span>
                <span><Clock className="h-3 w-3 inline mr-0.5" />{new Date(f.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-lg font-bold">₹{Number(f.amount)}</p>
              <span className={f.status === "UNPAID" ? "badge-destructive" : f.status === "PAID" ? "badge-success" : "badge-secondary"}>{f.status}</span>
            </div>
          </div>
        ))}
        {fines.length === 0 && <div className="text-center text-muted-foreground py-16">🎉 No fines! Keep up the good work.</div>}
      </div>
    </div>
  );
}
