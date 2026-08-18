import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import {
  LayoutDashboard,
  Activity,
  UtensilsCrossed,
  LineChart,
  Database,
  Smartphone,
  UserCheck,
  Flame,
  Award,
} from "lucide-react";

export const metadata: Metadata = {
  title: "NutriAx Pro - Plataforma Nutricional de Alta Performance",
  description: "Sistema avançado de avaliação, acompanhamento e prescrição nutricional",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="h-full bg-slate-50 text-slate-900 flex flex-col md:flex-row antialiased">
        {/* Sidebar Navigation */}
        <aside className="w-full md:w-64 bg-slate-900 text-white flex flex-col shrink-0 border-r border-slate-800">
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="bg-emerald-500 text-slate-950 p-2 rounded-xl font-bold shadow-lg shadow-emerald-500/20">
              <Flame className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-black tracking-tight text-lg leading-none text-white">
                Nutri<span className="text-emerald-400">Ax</span> Pro
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">Performance & Nutrição</p>
            </div>
          </div>

          {/* Active Patient Card Badge */}
          <div className="mx-3 my-4 p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
            <div className="flex items-center gap-2 mb-1">
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-200">Paciente Ativo</span>
            </div>
            <p className="font-bold text-sm text-white truncate">Paulo Vitor R de Sousa</p>
            <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
              <span>38 anos | 1,96 m</span>
              <span className="text-emerald-400 font-medium">116 kg</span>
            </div>
          </div>

          <nav className="px-3 py-2 flex-1 space-y-1 overflow-y-auto">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <LayoutDashboard className="w-4 h-4 text-emerald-400" />
              Dashboard & Radar
            </Link>

            <Link
              href="/dashboard/evaluation"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Activity className="w-4 h-4 text-emerald-400" />
              Avaliação & Antropometria
            </Link>

            <Link
              href="/dashboard/prescription"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <UtensilsCrossed className="w-4 h-4 text-emerald-400" />
              Prescrição & Macros
            </Link>

            <Link
              href="/dashboard/evolution"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <LineChart className="w-4 h-4 text-emerald-400" />
              Evolução Temporal
            </Link>

            <Link
              href="/dashboard/foods"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Database className="w-4 h-4 text-emerald-400" />
              Base de Alimentos (TACO)
            </Link>

            <div className="pt-4 pb-1 px-3">
              <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                Área do Paciente
              </span>
            </div>

            <Link
              href="/patient-app"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-300 bg-emerald-950/40 border border-emerald-800/40 hover:bg-emerald-900/50 transition-colors"
            >
              <Smartphone className="w-4 h-4 text-emerald-400" />
              App do Paciente (Mobile)
            </Link>
          </nav>

          <div className="p-4 border-t border-slate-800 text-center text-xs text-slate-500">
            NutriAx Pro v2.4 • 2026
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-50">
          {children}
        </main>
      </body>
    </html>
  );
}
