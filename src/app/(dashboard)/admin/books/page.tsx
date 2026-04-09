"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { BookOpen, Plus, Search, Edit, Trash2, X, Loader2, ChevronLeft, ChevronRight } from "lucide-react";

export default function BooksPage() {
  const [books, setBooks] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [editBook, setEditBook] = useState<any>(null);
  const [formData, setFormData] = useState({ title: "", author: "", isbn: "", categoryId: "", publisher: "", publicationYear: "", totalStock: "0", availableStock: "0", description: "", location: "" });
  const [saving, setSaving] = useState(false);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "10" });
    if (search) params.set("search", search);
    const res = await api.books.list(params.toString());
    if (res.success) { setBooks(res.data as any[]); setPagination(res.pagination); }
    setLoading(false);
  }, [page, search]);

  useEffect(() => { loadBooks(); }, [loadBooks]);
  useEffect(() => { api.categories.list().then(r => { if (r.success) setCategories(r.data as any[]); }); }, []);

  const openAdd = () => { setEditBook(null); setFormData({ title: "", author: "", isbn: "", categoryId: "", publisher: "", publicationYear: "", totalStock: "0", availableStock: "0", description: "", location: "" }); setShowForm(true); };
  const openEdit = (book: any) => { setEditBook(book); setFormData({ title: book.title, author: book.author, isbn: book.isbn, categoryId: book.categoryId || "", publisher: book.publisher || "", publicationYear: book.publicationYear?.toString() || "", totalStock: book.totalStock.toString(), availableStock: book.availableStock.toString(), description: book.description || "", location: book.location || "" }); setShowForm(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...formData, publicationYear: formData.publicationYear ? parseInt(formData.publicationYear) : null, totalStock: parseInt(formData.totalStock), availableStock: parseInt(formData.availableStock), categoryId: formData.categoryId || null };
    const res = editBook ? await api.books.update(editBook.id, payload) : await api.books.create(payload);
    if (res.success) { toast.success(editBook ? "Book updated" : "Book created"); setShowForm(false); loadBooks(); }
    else toast.error(res.error || "Failed");
    setSaving(false);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    const res = await api.books.delete(id);
    if (res.success) { toast.success("Book deleted"); loadBooks(); }
    else toast.error(res.error || "Failed to delete");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Books</h1>
          <p className="text-sm text-muted-foreground">Manage your library catalog</p>
        </div>
        <button onClick={openAdd} className="btn-primary"><Plus className="h-4 w-4" />Add Book</button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="input-field pl-10" placeholder="Search by title, author, ISBN..." />
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 skeleton rounded-lg" />)}</div>
      ) : (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground">Title</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden md:table-cell">Author</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden lg:table-cell">ISBN</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden lg:table-cell">Category</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Stock</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Status</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map((book: any) => (
                <tr key={book.id} className="table-row">
                  <td className="table-cell">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-10 rounded bg-primary/10 flex items-center justify-center shrink-0">
                        <BookOpen className="h-4 w-4 text-primary" />
                      </div>
                      <span className="font-medium truncate max-w-[200px]">{book.title}</span>
                    </div>
                  </td>
                  <td className="table-cell text-muted-foreground hidden md:table-cell">{book.author}</td>
                  <td className="table-cell text-muted-foreground font-mono text-xs hidden lg:table-cell">{book.isbn}</td>
                  <td className="table-cell hidden lg:table-cell"><span className="badge-secondary">{book.category?.name || "—"}</span></td>
                  <td className="table-cell text-center">{book.availableStock}/{book.totalStock}</td>
                  <td className="table-cell text-center">
                    <span className={book.status === "AVAILABLE" ? "badge-success" : book.status === "LOW_STOCK" ? "badge-warning" : "badge-destructive"}>
                      {book.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="table-cell text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(book)} className="btn-icon"><Edit className="h-4 w-4" /></button>
                      <button onClick={() => handleDelete(book.id, book.title)} className="btn-icon text-destructive"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {books.length === 0 && (
                <tr><td colSpan={7} className="table-cell text-center text-muted-foreground py-12">No books found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {pagination.page} of {pagination.totalPages} ({pagination.total} books)</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary btn-sm"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages} className="btn-secondary btn-sm"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowForm(false)}>
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-lg font-semibold">{editBook ? "Edit Book" : "Add Book"}</h2>
              <button onClick={() => setShowForm(false)} className="btn-icon"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-1"><label className="label">Title *</label><input className="input-field" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required /></div>
                <div className="space-y-1"><label className="label">Author *</label><input className="input-field" value={formData.author} onChange={e => setFormData({...formData, author: e.target.value})} required /></div>
                <div className="space-y-1"><label className="label">ISBN *</label><input className="input-field" value={formData.isbn} onChange={e => setFormData({...formData, isbn: e.target.value})} required /></div>
                <div className="space-y-1"><label className="label">Category</label><select className="input-field" value={formData.categoryId} onChange={e => setFormData({...formData, categoryId: e.target.value})}><option value="">Select...</option>{categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="space-y-1"><label className="label">Publisher</label><input className="input-field" value={formData.publisher} onChange={e => setFormData({...formData, publisher: e.target.value})} /></div>
                <div className="space-y-1"><label className="label">Year</label><input type="number" className="input-field" value={formData.publicationYear} onChange={e => setFormData({...formData, publicationYear: e.target.value})} /></div>
                <div className="space-y-1"><label className="label">Location</label><input className="input-field" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} placeholder="e.g. Shelf A-1" /></div>
                <div className="space-y-1"><label className="label">Total Stock</label><input type="number" min="0" className="input-field" value={formData.totalStock} onChange={e => setFormData({...formData, totalStock: e.target.value})} /></div>
                <div className="space-y-1"><label className="label">Available Stock</label><input type="number" min="0" className="input-field" value={formData.availableStock} onChange={e => setFormData({...formData, availableStock: e.target.value})} /></div>
                <div className="col-span-2 space-y-1"><label className="label">Description</label><textarea className="input-field min-h-[80px]" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{editBook ? "Update" : "Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
