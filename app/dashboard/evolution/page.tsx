"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, Scale, Flame, Activity, Calendar } from "lucide-react";

const evolutionData = [
  { date: "26/01/2026", peso: 120.61, massaMagra: 106.5, gorduraPct: 11.6, cintura: 96, ffmi: 27.7 },
  { date: "26/03/2026", peso: 118.4, massaMagra: 107.2, gorduraPct: 9.4, cintura: 93, ffmi: 27.9 },
  { date: "26/05/2026", peso: 116.8, massaMagra: 108.1, gorduraPct: 7.4, cintura: 91, ffmi: 28.1 },
  { date: "25/06/2026", peso: 116.0, massaMagra: 108.55, gorduraPct: 6.42, cintura: 90, ffmi: 28.26 },
];

export default function EvolutionPage() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
            <TrendingUp className="w-4 h-4" /> Histórico & Tendências Temporais
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Evolução Antropométrica e Composição Corporal
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Acompanhamento longitudinal de peso, massa magra, % de gordura e circunferências.
          </p>
        </div>

        <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xl flex items-center gap-3">
          <Calendar className="w-4 h-4 text-emerald-400" />
          <div className="text-xs">
            <span className="block font-semibold">4 Avaliações Registradas</span>
            <span className="text-slate-400">Jan 2026 → Jun 2026</span>
          </div>
        </div>
      </div>

      {/* Metric Cards Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-semibold block">Variação de Peso</span>
          <p className="text-2xl font-black text-slate-900 mt-1">-4,61 <span className="text-xs font-normal">kg</span></p>
          <span className="text-[11px] text-emerald-600 font-bold">120,6 kg → 116,0 kg</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-semibold block">Ganho de Massa Magra</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">+2,05 <span className="text-xs font-normal">kg</span></p>
          <span className="text-[11px] text-slate-500 font-medium">106,5 kg → 108,55 kg</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-semibold block">Redução de % Gordura</span>
          <p className="text-2xl font-black text-amber-500 mt-1">-5,18 <span className="text-xs font-normal">%</span></p>
          <span className="text-[11px] text-slate-500 font-medium">11,6% → 6,42%</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-semibold block">Redução de Cintura</span>
          <p className="text-2xl font-black text-slate-900 mt-1">-6 <span className="text-xs font-normal">cm</span></p>
          <span className="text-[11px] text-emerald-600 font-bold">96 cm → 90 cm</span>
        </div>
      </div>

      {/* Chart 1: Peso vs Massa Magra */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-600" />
            Evolução de Peso Corporal (kg) vs Massa Magra (kg)
          </h2>
          <span className="text-xs text-slate-500 font-medium">Recomposição Corporal Ativa</span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={evolutionData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
              <YAxis domain={["auto", "auto"]} stroke="#64748b" fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", border: "none", color: "#fff", fontSize: "12px" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
              <Line type="monotone" dataKey="peso" name="Peso Corporal (kg)" stroke="#0284c7" strokeWidth={3} dot={{ r: 5 }} />
              <Line type="monotone" dataKey="massaMagra" name="Massa Magra (kg)" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: % Gordura vs Cintura */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              % de Gordura Corporal (JP7)
            </h2>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={evolutionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis domain={[0, 15]} stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", border: "none", color: "#fff", fontSize: "12px" }} />
                <Line type="monotone" dataKey="gorduraPct" name="% Gordura" stroke="#f59e0b" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              Circunferência da Cintura (cm)
            </h2>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={evolutionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis domain={[85, 100]} stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: "#0f172a", borderRadius: "12px", border: "none", color: "#fff", fontSize: "12px" }} />
                <Line type="monotone" dataKey="cintura" name="Cintura (cm)" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
