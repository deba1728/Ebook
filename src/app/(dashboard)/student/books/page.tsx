"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import { Search, BookOpen, Filter, ChevronLeft, ChevronRight, MapPin } from "lucide-react";

export default function StudentBooksPage() {
  const [books, setBooks] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);
  const [selectedBook, setSelectedBook] = useState<any>(null);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "12" });
    if (search) params.set("search", search);
    if (categoryFilter) params.set("categoryId", categoryFilter);
    const res = await api.books.list(params.toString());
    if (res.success) { setBooks(res.data as any[]); setPagination(res.pagination); }
    setLoading(false);
  }, [page, search, categoryFilter]);

  useEffect(() => { loadBooks(); }, [loadBooks]);
  useEffect(() => { api.categories.list().then(r => { if (r.success) setCategories(r.data as any[]); }); }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold">Browse Books</h1><p className="text-sm text-muted-foreground">Search and explore the library catalog</p></div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="input-field pl-10" placeholder="Search by title, author, ISBN..." />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <select className="input-field pl-10 pr-8 w-full sm:w-48" value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {/* Book Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="h-56 skeleton rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {books.map((book: any) => (
            <div key={book.id} onClick={() => setSelectedBook(book)} className="glass-card-hover p-5 cursor-pointer group">
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-16 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0 group-hover:from-primary/30 transition-colors">
                  <BookOpen className="h-6 w-6 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm leading-tight truncate">{book.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{book.author}</p>
                </div>
              </div>
              {book.category && <span className="badge-secondary text-[10px] mb-2 inline-block">{book.category.name}</span>}
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/50">
                <span className={`text-xs font-medium ${book.availableStock > 3 ? "text-success" : book.availableStock > 0 ? "text-warning" : "text-destructive"}`}>
                  {book.availableStock > 0 ? `${book.availableStock} available` : "Out of stock"}
                </span>
                <span className={book.status === "AVAILABLE" ? "badge-success" : book.status === "LOW_STOCK" ? "badge-warning" : "badge-destructive"}>
                  {book.status.replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
          {books.length === 0 && <div className="col-span-full text-center text-muted-foreground py-16">No books found matching your search</div>}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{pagination.total} books found</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary btn-sm"><ChevronLeft className="h-4 w-4" /></button>
            <span className="flex items-center px-3 text-sm text-muted-foreground">{page}/{pagination.totalPages}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page === pagination.totalPages} className="btn-secondary btn-sm"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* Book Detail Modal */}
      {selectedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setSelectedBook(null)}>
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-16 h-20 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0">
                  <BookOpen className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{selectedBook.title}</h2>
                  <p className="text-muted-foreground">{selectedBook.author}</p>
                  {selectedBook.category && <span className="badge-primary mt-2 inline-block">{selectedBook.category.name}</span>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-muted/30 rounded-lg"><p className="text-xs text-muted-foreground">ISBN</p><p className="font-mono font-medium mt-0.5">{selectedBook.isbn}</p></div>
                <div className="p-3 bg-muted/30 rounded-lg"><p className="text-xs text-muted-foreground">Publisher</p><p className="font-medium mt-0.5">{selectedBook.publisher || "—"}</p></div>
                <div className="p-3 bg-muted/30 rounded-lg"><p className="text-xs text-muted-foreground">Year</p><p className="font-medium mt-0.5">{selectedBook.publicationYear || "—"}</p></div>
                <div className="p-3 bg-muted/30 rounded-lg"><p className="text-xs text-muted-foreground">Availability</p><p className={`font-bold mt-0.5 ${selectedBook.availableStock > 0 ? "text-success" : "text-destructive"}`}>{selectedBook.availableStock} / {selectedBook.totalStock}</p></div>
                {selectedBook.location && (
                  <div className="col-span-2 p-3 bg-muted/30 rounded-lg flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Location</p><p className="font-medium mt-0.5">{selectedBook.location}</p></div></div>
                )}
              </div>
              {selectedBook.description && <p className="text-sm text-muted-foreground mt-4 leading-relaxed">{selectedBook.description}</p>}
              <button onClick={() => setSelectedBook(null)} className="btn-secondary w-full mt-6">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
