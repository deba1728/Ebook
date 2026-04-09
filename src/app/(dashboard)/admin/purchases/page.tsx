"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { ShoppingCart, Plus, Truck, X, Loader2, Building2, Package } from "lucide-react";

export default function PurchasesPage() {
  const [tab, setTab] = useState<"orders" | "suppliers">("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [supplierForm, setSupplierForm] = useState({ name: "", email: "", phone: "", contactPerson: "", address: "" });
  const [orderForm, setOrderForm] = useState({ supplierId: "", notes: "", items: [{ bookId: "", quantity: "1", unitPrice: "0" }] });
  const [books, setBooks] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [o, s] = await Promise.all([api.purchases.orders.list(), api.purchases.suppliers.list()]);
    if (o.success) setOrders(o.data as any[]);
    if (s.success) setSuppliers(s.data as any[]);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const loadBooks = async () => { const r = await api.books.list("pageSize=100"); if (r.success) setBooks(r.data as any[]); };

  const handleSupplierSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await api.purchases.suppliers.create(supplierForm);
    if (res.success) { toast.success("Supplier created"); setShowSupplierForm(false); loadData(); }
    else toast.error(res.error || "Failed");
    setSaving(false);
  };

  const handleOrderSave = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const items = orderForm.items.map(i => ({ bookId: i.bookId, quantity: parseInt(i.quantity), unitPrice: parseFloat(i.unitPrice) }));
    const res = await api.purchases.orders.create({ supplierId: orderForm.supplierId, notes: orderForm.notes, items });
    if (res.success) { toast.success("Order created"); setShowOrderForm(false); loadData(); }
    else toast.error(res.error || "Failed");
    setSaving(false);
  };

  const handleReceive = async (id: string) => {
    if (!confirm("Mark this order as received? Stock will be updated.")) return;
    const res = await api.purchases.orders.update(id, { status: "RECEIVED" });
    if (res.success) { toast.success("Order received & stock updated"); loadData(); }
    else toast.error(res.error || "Failed");
  };

  const addItem = () => setOrderForm({ ...orderForm, items: [...orderForm.items, { bookId: "", quantity: "1", unitPrice: "0" }] });
  const removeItem = (i: number) => setOrderForm({ ...orderForm, items: orderForm.items.filter((_, idx) => idx !== i) });
  const updateItem = (i: number, field: string, value: string) => { const items = [...orderForm.items]; (items[i] as any)[field] = value; setOrderForm({ ...orderForm, items }); };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold">Purchases</h1><p className="text-sm text-muted-foreground">Manage suppliers and purchase orders</p></div>
        <div className="flex gap-2">
          <button onClick={() => setShowSupplierForm(true)} className="btn-secondary"><Building2 className="h-4 w-4" />Add Supplier</button>
          <button onClick={() => { loadBooks(); setShowOrderForm(true); }} className="btn-primary"><Plus className="h-4 w-4" />New Order</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted/50 rounded-lg w-fit">
        <button onClick={() => setTab("orders")} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === "orders" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>Orders</button>
        <button onClick={() => setTab("suppliers")} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${tab === "suppliers" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>Suppliers</button>
      </div>

      {loading ? <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-16 skeleton rounded-lg" />)}</div> : tab === "orders" ? (
        <div className="table-container">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground">Order #</th>
                <th className="table-cell text-left text-xs font-medium text-muted-foreground hidden md:table-cell">Supplier</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Items</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Amount</th>
                <th className="table-cell text-center text-xs font-medium text-muted-foreground">Status</th>
                <th className="table-cell text-right text-xs font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o: any) => (
                <tr key={o.id} className="table-row">
                  <td className="table-cell font-mono text-sm">{o.orderNumber}</td>
                  <td className="table-cell text-muted-foreground hidden md:table-cell">{o.supplier?.name}</td>
                  <td className="table-cell text-center">{o._count?.items || 0}</td>
                  <td className="table-cell text-center font-semibold">₹{Number(o.totalAmount)}</td>
                  <td className="table-cell text-center">
                    <span className={o.status === "RECEIVED" ? "badge-success" : o.status === "ORDERED" ? "badge-primary" : o.status === "CANCELLED" ? "badge-destructive" : "badge-secondary"}>{o.status}</span>
                  </td>
                  <td className="table-cell text-right">
                    {o.status === "ORDERED" && <button onClick={() => handleReceive(o.id)} className="btn-ghost btn-sm text-xs text-success"><Truck className="h-3.5 w-3.5" />Receive</button>}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={6} className="table-cell text-center text-muted-foreground py-12">No orders found</td></tr>}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {suppliers.map((s: any) => (
            <div key={s.id} className="glass-card-hover p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center"><Building2 className="h-5 w-5 text-primary" /></div>
                <div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted-foreground">{s.contactPerson}</p></div>
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                {s.email && <p>📧 {s.email}</p>}
                {s.phone && <p>📞 {s.phone}</p>}
                <p>📦 {s._count?.purchaseOrders || 0} orders</p>
              </div>
              <span className={`mt-3 inline-block ${s.status === "ACTIVE" ? "badge-success" : "badge-secondary"}`}>{s.status}</span>
            </div>
          ))}
          {suppliers.length === 0 && <p className="col-span-full text-center text-muted-foreground py-12">No suppliers yet</p>}
        </div>
      )}

      {/* Supplier Form Modal */}
      {showSupplierForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowSupplierForm(false)}>
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border"><h2 className="text-lg font-semibold">Add Supplier</h2><button onClick={() => setShowSupplierForm(false)} className="btn-icon"><X className="h-4 w-4" /></button></div>
            <form onSubmit={handleSupplierSave} className="p-6 space-y-4">
              <div className="space-y-1"><label className="label">Name *</label><input className="input-field" value={supplierForm.name} onChange={e => setSupplierForm({...supplierForm, name: e.target.value})} required /></div>
              <div className="space-y-1"><label className="label">Contact Person</label><input className="input-field" value={supplierForm.contactPerson} onChange={e => setSupplierForm({...supplierForm, contactPerson: e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><label className="label">Email</label><input type="email" className="input-field" value={supplierForm.email} onChange={e => setSupplierForm({...supplierForm, email: e.target.value})} /></div>
                <div className="space-y-1"><label className="label">Phone</label><input className="input-field" value={supplierForm.phone} onChange={e => setSupplierForm({...supplierForm, phone: e.target.value})} /></div>
              </div>
              <div className="space-y-1"><label className="label">Address</label><textarea className="input-field" value={supplierForm.address} onChange={e => setSupplierForm({...supplierForm, address: e.target.value})} /></div>
              <div className="flex gap-3 justify-end"><button type="button" onClick={() => setShowSupplierForm(false)} className="btn-secondary">Cancel</button><button type="submit" disabled={saving} className="btn-primary">{saving && <Loader2 className="h-4 w-4 animate-spin" />}Create</button></div>
            </form>
          </div>
        </div>
      )}

      {/* Order Form Modal */}
      {showOrderForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setShowOrderForm(false)}>
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-6 border-b border-border"><h2 className="text-lg font-semibold">New Purchase Order</h2><button onClick={() => setShowOrderForm(false)} className="btn-icon"><X className="h-4 w-4" /></button></div>
            <form onSubmit={handleOrderSave} className="p-6 space-y-4">
              <div className="space-y-1"><label className="label">Supplier *</label><select className="input-field" value={orderForm.supplierId} onChange={e => setOrderForm({...orderForm, supplierId: e.target.value})} required><option value="">Choose...</option>{suppliers.filter((s: any) => s.status === "ACTIVE").map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div className="space-y-3">
                <div className="flex items-center justify-between"><label className="label">Items</label><button type="button" onClick={addItem} className="btn-ghost btn-sm text-xs"><Plus className="h-3 w-3" />Add Item</button></div>
                {orderForm.items.map((item, i) => (
                  <div key={i} className="flex gap-2 items-end p-3 bg-muted/30 rounded-lg">
                    <div className="flex-1 space-y-1"><label className="text-xs text-muted-foreground">Book</label><select className="input-field text-sm" value={item.bookId} onChange={e => updateItem(i, "bookId", e.target.value)} required><option value="">Select...</option>{books.map((b: any) => <option key={b.id} value={b.id}>{b.title}</option>)}</select></div>
                    <div className="w-20 space-y-1"><label className="text-xs text-muted-foreground">Qty</label><input type="number" min="1" className="input-field text-sm" value={item.quantity} onChange={e => updateItem(i, "quantity", e.target.value)} /></div>
                    <div className="w-24 space-y-1"><label className="text-xs text-muted-foreground">Price</label><input type="number" min="0" step="0.01" className="input-field text-sm" value={item.unitPrice} onChange={e => updateItem(i, "unitPrice", e.target.value)} /></div>
                    {orderForm.items.length > 1 && <button type="button" onClick={() => removeItem(i)} className="btn-icon text-destructive mb-0.5"><X className="h-4 w-4" /></button>}
                  </div>
                ))}
              </div>
              <div className="space-y-1"><label className="label">Notes</label><textarea className="input-field" value={orderForm.notes} onChange={e => setOrderForm({...orderForm, notes: e.target.value})} /></div>
              <div className="flex gap-3 justify-end"><button type="button" onClick={() => setShowOrderForm(false)} className="btn-secondary">Cancel</button><button type="submit" disabled={saving} className="btn-primary">{saving && <Loader2 className="h-4 w-4 animate-spin" />}Create Order</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
