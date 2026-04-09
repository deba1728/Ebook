"use client";
import Link from "next/link";
import { Library, BookOpen, Users, BarChart3, Shield, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,hsl(var(--primary)/0.12),transparent_60%)]" />
        <nav className="relative z-10 flex items-center justify-between px-6 lg:px-12 py-5">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/20">
              <Library className="h-5 w-5 text-primary" />
            </div>
            <span className="font-bold text-lg">PPD E-Book</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-ghost btn-sm">Sign In</Link>
            <Link href="/register" className="btn-primary btn-sm">Get Started</Link>
          </div>
        </nav>

        <div className="relative z-10 text-center px-6 py-20 lg:py-32 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <Shield className="h-3.5 w-3.5" /> Library Management System
          </div>
          <h1 className="text-4xl lg:text-6xl font-extrabold mb-6 leading-tight">
            Modern <span className="gradient-text">E-Book Management</span> for Libraries
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
            Streamline your library operations with our complete management system. Track books, manage members, handle transactions, and generate reports — all in one place.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login" className="btn-primary h-12 px-8 text-base">
              Sign In <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/register" className="btn-secondary h-12 px-8 text-base">
              Create Account
            </Link>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="px-6 lg:px-12 py-20 max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-center mb-12">Everything you need</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: BookOpen, title: "Book Catalog", desc: "Manage your entire library catalog with search, categories, and stock tracking" },
            { icon: Users, title: "Member Portal", desc: "Student registration, borrowing limits, and self-service book search" },
            { icon: ArrowRight, title: "Transactions", desc: "Issue, return, and renew books with automatic fine calculation" },
            { icon: BarChart3, title: "Analytics", desc: "Comprehensive reports on inventory, overdue books, and purchase history" },
          ].map((f) => (
            <div key={f.title} className="glass-card-hover p-6 group">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8 text-center text-sm text-muted-foreground">
        <p>© 2026 PPD E-Book Management System. Built with Next.js, Prisma & PostgreSQL.</p>
      </footer>
    </div>
  );
}
