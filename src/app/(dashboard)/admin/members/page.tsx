"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { Users, Plus, Search, Edit, UserX, X, Loader2, ChevronLeft, ChevronRight, BookOpen, AlertTriangle } from "lucide-react";

export default function MembersPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [editMember, setEditMember] = useState<any>(null);
  const [formData, setFormData] = useState({ name: "", email: "", password: "", phone: "", borrowingLimit: "5", status: "ACTIVE" });
  const [saving, setSaving] = useState(false);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (search) params.set("search", search);
    const res = await api.members.list(params.toString());
    if (res.success) { setMembers(res.data as any[]); setPagination(res.pagination); }
    setLoading(false);
  }, [page, search]);

  useEffect(() => { loadMembers(); }, [loadMembers]);

  const openAdd = () => { setEditMember(null); setFormData({ name: "", email: "", password: "", phone: "", borrowingLimit: "5", status: "ACTIVE" }); setShowForm(true); };
  const openEdit = (m: any) => { setEditMember(m); setFormData({ name: m.name, email: m.email, password: "", phone: m.phone || "", borrowingLimit: m.borrowingLimit.toString(), status: m.status }); setShowForm(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = editMember
      ? { name: formData.name, email: formData.email, phone: formData.phone || null, borrowingLimit: parseInt(formData.borrowingLimit), status: formData.status }
      : { name: formData.name, email: formData.email, password: formData.password, phone: formData.phone || null, borrowingLimit: parseInt(formData.borrowingLimit) };
    const res = editMember ? await api.members.update(editMember.id, payload) : await api.members.create(payload);
    if (res.success) { toast.success(editMember ? "Member updated" : "Member created"); setShowForm(false); loadMembers(); }
    else toast.error(res.error || "Failed");
    setSaving(false);
  };

  const handleDeactivate = async (id: string, name: string) => {
    if (!confirm(`Deactivate "${name}"?`)) return;
    const res = await api.members.delete(id);
    if (res.success) { toast.success("Member deactivated"); loadMembers(); }
    else toast.error(res.error || "Failed");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold">Members</h1><p className="text-sm text-muted-foreground">Manage student accounts</p></div>
        <button onClick={openAdd} className="btn-primary"><Plus className="h-4 w-4" />Add Member</button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="input-field pl-10" placeholder="Search by name, email, membership ID..." />
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 skeleton rounded-lg" />)}</div>
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground">Member</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden md:table-cell">Email</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden lg:table-cell">Membership ID</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Books</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Fines</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Status</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m: any) => (
                <tr key={m.id} className="table-row">
                  <td className="table-cell">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">{m.name.charAt(0)}</div>
                      <span className="font-medium">{m.name}</span>
                    </div>
                  </td>
                  <td className="table-cell text-muted-foreground hidden md:table-cell">{m.email}</td>
                  <td className="table-cell font-mono text-xs hidden lg:table-cell">{m.membershipId}</td>
                  <td className="table-cell text-center">
                    <div className="flex items-center justify-center gap-1"><BookOpen className="h-3 w-3" />{m._count?.transactions || 0}</div>
                  </td>
                  <td className="table-cell text-center">
                    {(m._count?.fines || 0) > 0 ? <span className="badge-destructive flex items-center gap-1 justify-center"><AlertTriangle className="h-3 w-3" />{m._count.fines}</span> : <span className="text-muted-foreground">0</span>}
                  </td>
                  <td className="table-cell text-center">
                    <span className={m.status === "ACTIVE" ? "badge-success" : m.status === "SUSPENDED" ? "badge-warning" : "badge-secondary"}>{m.status}</span>
                  </td>
                  <td className="table-cell text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(m)} className="btn-icon"><Edit className="h-4 w-4" /></button>
                      <button onClick={() => handleDeactivate(m.id, m.name)} className="btn-icon text-destructive"><UserX className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {members.length === 0 && <tr><td colSpan={7} className="table-cell text-center text-muted-foreground py-12">No members found</td></tr>}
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
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-semibold">{editMember ? "Edit Member" : "Add Member"}</h2>
              <button onClick={() => setShowForm(false)} className="btn-icon"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="space-y-1"><label className="label">Name *</label><input className="input-field" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required /></div>
              <div className="space-y-1"><label className="label">Email *</label><input type="email" className="input-field" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required /></div>
              {!editMember && <div className="space-y-1"><label className="label">Password *</label><input type="password" className="input-field" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required placeholder="Min 8 chars" /></div>}
              <div className="space-y-1"><label className="label">Phone</label><input className="input-field" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><label className="label">Borrowing Limit</label><input type="number" min="1" max="20" className="input-field" value={formData.borrowingLimit} onChange={e => setFormData({...formData, borrowingLimit: e.target.value})} /></div>
                {editMember && <div className="space-y-1"><label className="label">Status</label><select className="input-field" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="INACTIVE">Inactive</option></select></div>}
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{editMember ? "Update" : "Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
