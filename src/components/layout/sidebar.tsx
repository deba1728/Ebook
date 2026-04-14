"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { cn } from "@/lib/cn";
import {
  LayoutDashboard, BookOpen, Users, ArrowLeftRight, DollarSign,
  ShoppingCart, Package, BarChart3, Settings, LogOut, ChevronLeft,
  Menu, Search, Library, Bell, X
} from "lucide-react";
import { useState, useEffect } from "react";
import { ThemeToggle } from "./theme-toggle";

const adminLinks = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/books", label: "Books", icon: BookOpen },
  { href: "/admin/members", label: "Members", icon: Users },
  { href: "/admin/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/admin/fines", label: "Fines", icon: DollarSign },
  { href: "/admin/purchases", label: "Purchases", icon: ShoppingCart },
  { href: "/admin/inventory", label: "Inventory", icon: Package },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
];

const studentLinks = [
  { href: "/student", label: "Dashboard", icon: LayoutDashboard },
  { href: "/student/books", label: "Search Books", icon: Search },
  { href: "/student/history", label: "My History", icon: ArrowLeftRight },
  { href: "/student/fines", label: "My Fines", icon: DollarSign },
  { href: "/student/notifications", label: "Notifications", icon: Bell },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = session?.user?.role === "ADMIN" || session?.user?.role === "LIBRARIAN";
  const links = isAdmin ? adminLinks : studentLinks;

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  return (
    <>
      {/* Mobile toggle */}
      <button onClick={() => setMobileOpen(true)} className="lg:hidden fixed top-4 left-4 z-50 btn-icon bg-card border border-border shadow-md">
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed top-0 left-0 z-40 h-screen bg-sidebar text-sidebar-foreground border-r border-border/10 transition-all duration-300 flex flex-col",
        collapsed ? "w-[68px]" : "w-64",
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        {/* Header */}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/20">
            <Library className="h-5 w-5 text-primary" />
          </div>
          {!collapsed && (
            <div className="animate-fade-in">
              <h1 className="font-bold text-sm">PPD E-Book</h1>
              <p className="text-[10px] text-sidebar-foreground/50">{isAdmin ? "Admin Panel" : "Student Portal"}</p>
            </div>
          )}
          <button onClick={() => setMobileOpen(false)} className="lg:hidden ml-auto btn-icon text-sidebar-foreground/70">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const isActive = pathname === link.href || (link.href !== "/admin" && link.href !== "/student" && pathname.startsWith(link.href));
            return (
              <Link key={link.href} href={link.href} className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
                isActive
                  ? "bg-primary/10 text-primary border-l-2 border-primary pl-2.5 shadow-[inset_0px_2px_12px_rgba(0,0,0,0.02)]"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-black/5 dark:hover:bg-white/5"
              )}>
                <link.icon className={cn("h-[18px] w-[18px] shrink-0", isActive && "drop-shadow-lg")} />
                {!collapsed && <span className="animate-fade-in">{link.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-white/10 p-3 space-y-2 shrink-0">
          {!collapsed && session?.user && (
            <div className="px-3 py-2 rounded-lg bg-white/5 animate-fade-in">
              <p className="text-xs font-medium truncate">{session.user.name}</p>
              <p className="text-[10px] text-sidebar-foreground/50 truncate">{session.user.email}</p>
            </div>
          )}
          <div className="flex items-center gap-1">
            <ThemeToggle collapsed={collapsed} />
            {!collapsed && (
              <button onClick={() => signOut({ callbackUrl: "/login" })} className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-sidebar-foreground/70 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
          </div>
          <button onClick={() => setCollapsed(!collapsed)} className="hidden lg:flex items-center justify-center w-full py-1.5 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground/70 hover:bg-white/5 transition-colors">
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </button>
        </div>
      </aside>
    </>
  );
}
