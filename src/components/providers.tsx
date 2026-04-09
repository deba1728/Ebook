"use client";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { Toaster } from "sonner";
import { SessionProvider } from "next-auth/react";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            className: "!bg-card !text-foreground !border-border shadow-lg",
          }}
          richColors
          closeButton
        />
      </NextThemesProvider>
    </SessionProvider>
  );
}
