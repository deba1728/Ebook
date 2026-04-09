"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { BookOpen, Users, ArrowLeftRight, DollarSign, AlertTriangle, Package, TrendingUp, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface Stats {
  totalBooks: number;
  totalMembers: number;
  activeIssues: number;
  overdueBooks: number;
  unpaidFines: number;
  totalStock: number;
}

const CHART_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [inventoryData, setInventoryData] = useState<any>(null);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const [booksRes, membersRes, transRes, finesRes, invRes] = await Promise.all([
        api.books.list("pageSize=1"),
        api.members.list("pageSize=1"),
        api.transactions.list("pageSize=5"),
        api.fines.list("status=UNPAID"),
        api.reports.get("inventory"),
      ]);

      const overdueRes = await api.reports.get("overdue");

      setStats({
        totalBooks: booksRes.pagination?.total || 0,
        totalMembers: membersRes.pagination?.total || 0,
        activeIssues: transRes.pagination?.total || 0,
        overdueBooks: (overdueRes.data as any)?.summary?.totalOverdue || 0,
        unpaidFines: Number((finesRes.data as any)?.summary?.unpaidFines || 0),
        totalStock: (invRes.data as any)?.summary?.totalCopies || 0,
      });

      setInventoryData(invRes.data);
      setRecentTransactions((transRes.data as any[]) || []);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-8 w-48 skeleton" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (<div key={i} className="h-32 skeleton rounded-xl" />))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="h-80 skeleton rounded-xl" />
          <div className="h-80 skeleton rounded-xl" />
        </div>
      </div>
    );
  }

  const statCards = [
    { label: "Total Books", value: stats?.totalBooks || 0, icon: BookOpen, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Members", value: stats?.totalMembers || 0, icon: Users, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Active Issues", value: stats?.activeIssues || 0, icon: ArrowLeftRight, color: "text-violet-500", bg: "bg-violet-500/10" },
    { label: "Overdue", value: stats?.overdueBooks || 0, icon: AlertTriangle, color: "text-red-500", bg: "bg-red-500/10" },
    { label: "Unpaid Fines", value: `₹${stats?.unpaidFines || 0}`, icon: DollarSign, color: "text-amber-500", bg: "bg-amber-500/10" },
    { label: "Total Stock", value: stats?.totalStock || 0, icon: Package, color: "text-cyan-500", bg: "bg-cyan-500/10" },
  ];

  const categoryData = (inventoryData?.categoryBreakdown || []).map((c: any) => ({
    name: c.category,
    books: c.bookCount,
    stock: c.totalStock,
  }));

  const statusData = (inventoryData?.statusBreakdown || []).map((s: any) => ({
    name: s.status.replace("_", " "),
    value: s._count,
  }));

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of your library operations</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat) => (
          <div key={stat.label} className="stat-card">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 rounded-lg ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`h-[18px] w-[18px] ${stat.color}`} />
              </div>
              <TrendingUp className="h-3.5 w-3.5 text-muted-foreground/50" />
            </div>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Category Distribution */}
        <div className="glass-card p-6">
          <h3 className="font-semibold mb-4">Books by Category</h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={categoryData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
                <Bar dataKey="stock" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-muted-foreground text-center py-10">No category data available</p>}
        </div>

        {/* Status Distribution */}
        <div className="glass-card p-6">
          <h3 className="font-semibold mb-4">Book Availability</h3>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                  {statusData.map((_: any, i: number) => (
                    <Cell key={`cell-${i}`} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-muted-foreground text-center py-10">No status data available</p>}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="glass-card p-6">
        <h3 className="font-semibold mb-4">Recent Transactions</h3>
        {recentTransactions.length > 0 ? (
          <div className="table-container">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  <th className="table-cell text-left text-xs font-medium text-muted-foreground">Book</th>
                  <th className="table-cell text-left text-xs font-medium text-muted-foreground">Member</th>
                  <th className="table-cell text-left text-xs font-medium text-muted-foreground">Type</th>
                  <th className="table-cell text-left text-xs font-medium text-muted-foreground">Status</th>
                  <th className="table-cell text-left text-xs font-medium text-muted-foreground">Due Date</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((t: any) => (
                  <tr key={t.id} className="table-row">
                    <td className="table-cell font-medium">{t.book?.title}</td>
                    <td className="table-cell text-muted-foreground">{t.user?.name}</td>
                    <td className="table-cell"><span className="badge-primary">{t.type}</span></td>
                    <td className="table-cell">
                      <span className={t.status === "ACTIVE" ? "badge-success" : t.status === "OVERDUE" ? "badge-destructive" : "badge-secondary"}>
                        {t.status}
                      </span>
                    </td>
                    <td className="table-cell text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(t.dueDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-muted-foreground text-center py-6">No recent transactions</p>}
      </div>
    </div>
  );
}
