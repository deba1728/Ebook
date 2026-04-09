"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { BarChart3, BookOpen, AlertTriangle, Package, ShoppingCart, DollarSign } from "lucide-react";

const REPORT_TYPES = [
  { key: "issued", label: "Issued Books", icon: BookOpen },
  { key: "overdue", label: "Overdue", icon: AlertTriangle },
  { key: "inventory", label: "Inventory", icon: Package },
  { key: "purchases", label: "Purchases", icon: ShoppingCart },
  { key: "fines", label: "Fines", icon: DollarSign },
];

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState("issued");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.reports.get(activeReport).then((res) => {
      if (res.success) setData(res.data);
      setLoading(false);
    });
  }, [activeReport]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold">Reports</h1><p className="text-sm text-muted-foreground">Library analytics and reports</p></div>

      {/* Report Type Selector */}
      <div className="flex gap-2 flex-wrap">
        {REPORT_TYPES.map((r) => (
          <button key={r.key} onClick={() => setActiveReport(r.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeReport === r.key ? "bg-primary text-primary-foreground shadow-lg" : "bg-card border border-border hover:bg-accent"}`}>
            <r.icon className="h-4 w-4" />{r.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4"><div className="h-24 skeleton rounded-xl" /><div className="h-64 skeleton rounded-xl" /></div>
      ) : data && (
        <div className="space-y-6">
          {/* Summary */}
          {data.summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(data.summary).filter(([k]) => k !== "statusBreakdown").map(([key, value]) => (
                <div key={key} className="stat-card">
                  <p className="text-xs text-muted-foreground capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</p>
                  <p className="text-2xl font-bold mt-1">{typeof value === "number" && key.includes("mount") || key.includes("ine") ? `₹${value}` : String(value)}</p>
                </div>
              ))}
            </div>
          )}

          {/* Data Table */}
          {data.transactions && (
            <div className="table-container">
              <table className="w-full">
                <thead className="table-header">
                  <tr>
                    <th className="table-cell text-left text-xs font-medium text-muted-foreground">Book</th>
                    <th className="table-cell text-left text-xs font-medium text-muted-foreground">Member</th>
                    <th className="table-cell text-center text-xs font-medium text-muted-foreground">Status</th>
                    <th className="table-cell text-left text-xs font-medium text-muted-foreground">Due Date</th>
                    {activeReport === "overdue" && <th className="table-cell text-center text-xs font-medium text-muted-foreground">Overdue Days</th>}
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((t: any) => (
                    <tr key={t.id} className="table-row">
                      <td className="table-cell font-medium">{t.book?.title}</td>
                      <td className="table-cell text-muted-foreground">{t.user?.name}</td>
                      <td className="table-cell text-center"><span className={t.status === "ACTIVE" ? "badge-success" : t.status === "OVERDUE" ? "badge-destructive" : "badge-secondary"}>{t.status}</span></td>
                      <td className="table-cell text-muted-foreground">{new Date(t.dueDate).toLocaleDateString()}</td>
                      {activeReport === "overdue" && <td className="table-cell text-center font-semibold text-destructive">{t.overdueDays}d</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Low Stock Books */}
          {data.lowStockBooks && data.lowStockBooks.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" />Low Stock Books</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.lowStockBooks.map((b: any) => (
                  <div key={b.id} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                    <div className="w-8 h-10 rounded bg-warning/10 flex items-center justify-center"><BookOpen className="h-4 w-4 text-warning" /></div>
                    <div className="flex-1 min-w-0"><p className="font-medium text-sm truncate">{b.title}</p><p className="text-xs text-muted-foreground">Stock: {b.availableStock}/{b.totalStock}</p></div>
                    <span className={b.status === "OUT_OF_STOCK" ? "badge-destructive" : "badge-warning"}>{b.status.replace("_", " ")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Defaulters */}
          {data.topDefaulters && data.topDefaulters.length > 0 && (
            <div className="glass-card p-6">
              <h3 className="font-semibold mb-4">Top Defaulters</h3>
              <div className="space-y-3">
                {data.topDefaulters.map((d: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center text-xs font-bold text-destructive">{i + 1}</div>
                      <div><p className="font-medium text-sm">{d.user?.name}</p><p className="text-xs text-muted-foreground">{d._count} unpaid fine(s)</p></div>
                    </div>
                    <span className="font-semibold text-destructive">₹{Number(d._sum?.amount || 0)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
