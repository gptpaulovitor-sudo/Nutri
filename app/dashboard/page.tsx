import React from "react";
import {
  Flame,
  Award,
  Activity,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  ArrowDownRight,
  ShieldCheck,
  HeartPulse,
  Scale,
  Brain,
  Zap,
} from "lucide-react";

export default function DashboardPage() {
  const patient = {
    name: "Paulo Vitor R de Sousa",
    age: 38,
    height: 1.96,
    weight: 116.0,
    usualWeight: 120.61,
    targetWeight: 103.72,
    objective: "Perda de peso",
    bodyFat: 6.42,
    leanMass: 108.55,
    fatMass: 7.45,
    waist: 90,
    hip: 100,
    rcq: 0.9,
    rcEst: 0.46,
    imc: 30.2,
    ffmi: 28.26,
    tmb: 2714.73,
    get: 3855.0,
    targetKcal: 3739.0,
    targetProtein: 186,
    targetCarb: 302,
    targetLipid: 104,
    targetFiber: 52,
    targetWater: 5310,
    nutriAxIndex: 87,
    metabolicAge: 30,
    ageDiff: -8,
  };

  const radarScores = [
    { name: "Massa Muscular (FFMI)", score: 100, status: "Excelente", color: "bg-emerald-500" },
    { name: "Potencial Metabólico", score: 100, status: "Excelente", color: "bg-emerald-500" },
    { name: "Risco Central (RCEst)", score: 94, status: "Excelente", color: "bg-emerald-500" },
    { name: "Reserva Muscular", score: 88, status: "Excelente", color: "bg-emerald-500" },
    { name: "Composição Corporal", score: 70, status: "Adequado (Ajuste)", color: "bg-amber-500" },
    { name: "IMC Complementar", score: 59, status: "Atenção (Triagem)", color: "bg-orange-500" },
  ];

  const clinicalAlerts = [
    {
      exam: "LDL Colesterol",
      value: "169 mg/dL",
      ref: "<130 mg/dL",
      status: "Alto",
      priority: "Alta",
      action: "Substituir gorduras saturadas por insaturadas (azeite, abacate) e elevar fibras solúveis (aveia, leguminosas).",
    },
    {
      exam: "Creatinina Séria",
      value: "1.47 mg/dL",
      ref: "0.7–1.3 mg/dL",
      status: "Alto",
      priority: "Alta",
      action: "Garantir hidratação de 5.3L/dia; correlacionar com alta massa magra (FFMI 28.26) e treino pesado.",
    },
    {
      exam: "Ferritina",
      value: "518 ng/mL",
      ref: "30–300 ng/mL",
      status: "Alto",
      priority: "Média",
      action: "Não suplementar ferro; monitorar enzimas hepáticas e treino recente de alta intensidade.",
    },
    {
      exam: "Triglicerídeos",
      value: "165 mg/dL",
      ref: "<150 mg/dL",
      status: "Alto",
      priority: "Média",
      action: "Reduzir açúcares simples e álcool; manter cardio Zona 2 de 3x/semana.",
    },
    {
      exam: "Vitamina D",
      value: "20 ng/mL",
      ref: "30–100 ng/mL",
      status: "Baixo",
      priority: "Média",
      action: "Ajustar exposição solar diária e considerar suplementação orientada.",
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Info */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/20 text-emerald-400 text-xs font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
              Dashboard Clínico & Metabólico
            </span>
            <span className="text-slate-400 text-xs">25/06/2026</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black mt-1">{patient.name}</h1>
          <p className="text-slate-300 text-sm mt-1">
            {patient.age} anos • {patient.height} m • {patient.weight} kg • Objetivo:{" "}
            <span className="text-emerald-400 font-semibold">{patient.objective}</span>
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center">
            <span className="text-xs text-slate-400 block font-medium">TMB Katch</span>
            <span className="text-lg font-bold text-white">{patient.tmb} <span className="text-xs text-slate-400">kcal</span></span>
          </div>
          <div className="bg-emerald-950/60 border border-emerald-700/50 p-4 rounded-xl text-center">
            <span className="text-xs text-emerald-300 block font-medium">Alvo Calórico</span>
            <span className="text-lg font-black text-emerald-400">{patient.targetKcal} <span className="text-xs text-emerald-300">kcal</span></span>
          </div>
        </div>
      </div>

      {/* Main NutriAx Performance Index Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-gradient-to-br from-slate-900 via-slate-850 to-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <Flame className="w-4 h-4" /> ÍNDICE NUTRIAX
              </span>
              <span className="bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-1 rounded-full font-bold">
                Muito Bom
              </span>
            </div>

            <div className="my-6 text-center">
              <div className="inline-flex items-baseline justify-center">
                <span className="text-6xl font-black text-emerald-400 tracking-tight">87</span>
                <span className="text-xl text-slate-400 font-bold ml-1">/100</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Performance Metabólica Integrada
              </p>
            </div>

            <div className="bg-slate-800/80 rounded-xl p-4 border border-slate-700/70 space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-300">Idade Cronológica</span>
                <span className="font-bold text-white">{patient.age} anos</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-300">Idade Metabólica Est.</span>
                <span className="font-bold text-emerald-400">{patient.metabolicAge} anos</span>
              </div>
              <div className="pt-2 border-t border-slate-700 flex justify-between items-center text-xs">
                <span className="text-slate-400">Diferença</span>
                <span className="font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded">
                  -8 anos (Mais jovem)
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 text-[11px] text-slate-400 leading-relaxed bg-slate-950/40 p-3 rounded-lg border border-slate-800">
            *Indicador proprietário de apoio educativo baseado na relação TMB, FFMI, gordura e risco central.
          </div>
        </div>

        {/* Metabolic Radar Grid */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-600" />
                Radar Metabólico NutriAx (6 Dimensões)
              </h2>
              <span className="text-xs text-slate-500 font-medium">Pontuação 0–100</span>
            </div>

            <div className="space-y-4">
              {radarScores.map((item, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{item.name}</span>
                    <span className="text-slate-900">
                      {item.score}/100 • <span className="text-emerald-700 font-bold">{item.status}</span>
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} transition-all duration-500`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 p-3.5 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-900 flex items-start gap-2.5">
            <Zap className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p>
              <strong>Foco Atual da Conduta:</strong> Composição Corporal (Score 70). O % de gordura está em <strong>6,42%</strong> (muito baixo). A meta não é acelerar déficit, mas <strong>preservar massa magra (108,55 kg)</strong> e ajustar perfil lipídico.
            </p>
          </div>
        </div>
      </div>

      {/* Body Composition Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Massa Magra</span>
            <Scale className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{patient.leanMass} <span className="text-xs font-normal">kg</span></p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">FFMI: 28,26 (Excelente)</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>% Gordura (JP7)</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-slate-900">{patient.bodyFat} <span className="text-xs font-normal">%</span></p>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Massa Gorda: {patient.fatMass} kg</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Cintura / RCEst</span>
            <ShieldCheck className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{patient.waist} <span className="text-xs font-normal">cm</span></p>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">RCEst: 0,46 (Baixo Risco)</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Metas Diárias</span>
            <HeartPulse className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-sm font-bold text-slate-900">{patient.targetProtein}g P | {patient.targetCarb}g C | {patient.targetLipid}g G</p>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Fibra: 52g • Água: 5,3 L</p>
        </div>
      </div>

      {/* Clinical Exam Alerts Section */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Alertas Clínicos dos Exames de Laboratório
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {clinicalAlerts.length} marcadores fora da faixa de referência
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clinicalAlerts.map((alert, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col justify-between space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{alert.exam}</span>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                    alert.priority === "Alta"
                      ? "bg-rose-100 text-rose-700 border border-rose-200"
                      : "bg-amber-100 text-amber-800 border border-amber-200"
                  }`}
                >
                  Prioridade {alert.priority}
                </span>
              </div>

              <div className="text-xs text-slate-600 flex items-center gap-3">
                <span>Resultado: <strong className="text-slate-900">{alert.value}</strong></span>
                <span>Ref: <span className="text-slate-500">{alert.ref}</span></span>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-200">
                <strong>Conduta:</strong> {alert.action}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* AI Interpretation Engine Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-lg flex items-start gap-4">
        <div className="bg-emerald-500/20 text-emerald-400 p-3 rounded-xl shrink-0">
          <Brain className="w-6 h-6" />
        </div>
        <div>
          <h3 className="font-bold text-base text-emerald-400 mb-1">
            Motor de Inteligência Clínica NutriAx Pro
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Interpretação técnica: Índice NutriAx 87/100 (Muito bom). O paciente é praticante ativo de musculação (6x/semana) com massa livre de gordura excepcionalmente alta (108,55 kg, FFMI 28,26). O limitador principal atual é o percentual de gordura estimado (6,42%), recomendando-se evitar déficits agressivos. A conduta nutricional deve focar na redução do LDL (169 mg/dL) com incremento de fibras (52g/dia) e lipídios de boa qualidade (104g/dia com azeite e abacate).
          </p>
        </div>
      </div>
    </div>
  );
}
