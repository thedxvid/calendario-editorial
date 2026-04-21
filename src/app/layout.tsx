import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Calendário Editorial — CODA",
  description: "Linha editorial e planejamento de conteúdos com IA.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
        <Toaster position="top-right" theme="light" richColors />
      </body>
    </html>
  );
}
