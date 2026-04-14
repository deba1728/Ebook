"use client";
import Link from "next/link";
import Image from "next/image";
import { Library, BookOpen, Users, BarChart3, Shield, ArrowRight, CheckCircle2 } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background selection:bg-primary/20">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border transition-all">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
              <Library className="h-5 w-5 text-primary" />
            </div>
            <span className="font-bold text-xl tracking-tight">PPD E-Book</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium hover:text-primary transition-colors">Sign In</Link>
            <Link href="/register" className="btn-primary py-2 px-5 rounded-full shadow-lg shadow-primary/25">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,hsl(var(--primary)/0.08),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,hsl(var(--primary)/0.05),transparent_40%)]" />
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
            
            <div className="text-center lg:text-left animate-fade-in">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/5 text-primary text-sm font-medium mb-8 border border-primary/10 shadow-sm">
                <Shield className="h-4 w-4" /> Secure & Scalable Platform
              </div>
              
              <h1 className="text-5xl lg:text-7xl font-extrabold mb-8 leading-[1.1] tracking-tight text-foreground">
                The future of <br className="hidden lg:block"/>
                <span className="gradient-text">library management</span>
              </h1>
              
              <p className="text-lg lg:text-xl text-muted-foreground leading-relaxed mb-10 max-w-2xl mx-auto lg:mx-0">
                A minimal, professional operating system for your library. Issue books, track inventory, and manage fines effortlessly in a beautifully designed administrative workspace.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link href="/login" className="btn-primary h-14 px-8 text-base rounded-full shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-transform">
                  Launch App <ArrowRight className="h-5 w-5" />
                </Link>
              </div>

              <div className="mt-12 flex flex-wrap gap-4 items-center justify-center lg:justify-start text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Role-based Access</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Realtime Inventory</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-success" /> Fine Processing</span>
              </div>
            </div>

            <div className="relative lg:h-[600px] flex items-center justify-center animate-slide-in opacity-0" style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}>
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-full blur-[100px] -z-10" />
              <Image 
                src="/landing_hero.png" 
                alt="Library Dashboard" 
                width={800} 
                height={800} 
                className="w-full max-w-[600px] hover:-translate-y-2 transition-transform duration-700 pointer-events-none drop-shadow-2xl"
                priority
              />
            </div>
            
          </div>
        </div>
      </section>

      {/* Features Showcase */}
      <section className="bg-white dark:bg-card border-y border-border relative overflow-hidden py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4 tracking-tight">Everything you need. Nothing you don&apos;t.</h2>
            <p className="text-muted-foreground text-lg">We stripped away the clutter to build a lightning-fast library tool designed for modern institutions.</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { icon: BookOpen, title: "Catalog Engine", desc: "Centralized book tracking, instant category filtering, and real-time stock availability out of the box." },
              { icon: Users, title: "Patron Access", desc: "Dedicated read-only portals for students to safely search the catalog and track their active borrowing." },
              { icon: ArrowRight, title: "One-Click Transacts", desc: "A robust lending core allowing administrators to issue, return, and cleanly log transaction histories." },
            ].map((f, i) => (
              <div key={f.title} className="glass-card-hover p-8 group border-transparent hover:border-primary/20" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                  <f.icon className="h-6 w-6 text-primary group-hover:text-white transition-colors" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{f.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer bg-background border-t border-border px-6 py-12 text-center text-sm text-muted-foreground">
        <p className="font-medium">© 2026 PPD E-Book. Enterprise Library Solutions.</p>
      </footer>
    </div>
  );
}
