"use client";

import React, { useState, useMemo } from "react";
import {
  Activity,
  Calculator,
  Flame,
  Scale,
  ShieldCheck,
  Zap,
  CheckCircle2,
} from "lucide-react";
import {
  calculateIMC,
  calculateTMB,
  calculateGET,
  calculateBodyComposition,
  calculateAnthropometricIndices,
  calculateNutriAxIndex,
} from "@/utils/nutritionMath";

export default function EvaluationPage() {
  // Patient Inputs
  const [gender, setGender] = useState<"Masculino" | "Feminino">("Masculino");
  const [age, setAge] = useState(38);
  const [heightM, setHeightM] = useState(1.96);
  const [weightKg, setWeightKg] = useState(116.0);
  const [activityFactor, setActivityFactor] = useState(1.42);

  // Circumferences
  const [waistCm, setWaistCm] = useState(90);
  const [hipCm, setHipCm] = useState(100);
  const [armCircCm, setArmCircCm] = useState(35);
  const [calfCircCm, setCalfCircCm] = useState(39);

  // 7 Skinfolds (mm)
  const [skinfolds, setSkinfolds] = useState({
    chest: 5,
    axillary: 9,
    triceps: 8,
    subscapular: 10,
    abdominal: 25,
    suprailiac: 22,
    thigh: 10,
  });

  // Real-time calculated metrics using nutritionMath.ts
  const bodyComp = useMemo(() => {
    return calculateBodyComposition(gender, age, weightKg, heightM, skinfolds);
  }, [gender, age, weightKg, heightM, skinfolds]);

  const imcData = useMemo(() => {
    return calculateIMC(weightKg, heightM);
  }, [weightKg, heightM]);

  const tmbData = useMemo(() => {
    return calculateTMB(gender, age, weightKg, heightM, bodyComp.leanMassKg);
  }, [gender, age, weightKg, heightM, bodyComp.leanMassKg]);

  const getKcal = useMemo(() => {
    return calculateGET(tmbData.tmb, activityFactor);
  }, [tmbData.tmb, activityFactor]);

  const indices = useMemo(() => {
    return calculateAnthropometricIndices(
      waistCm,
      hipCm,
      heightM,
      weightKg,
      bodyComp.leanMassKg,
      gender,
      age,
      armCircCm,
      skinfolds.triceps,
      calfCircCm
    );
  }, [waistCm, hipCm, heightM, weightKg, bodyComp.leanMassKg, gender, age, armCircCm, skinfolds.triceps, calfCircCm]);

  const nutriAxData = useMemo(() => {
    return calculateNutriAxIndex(
      bodyComp.bodyFatPercent,
      bodyComp.ffmi,
      1.0,
      indices.rcEst,
      imcData.imc,
      indices.muscleScore,
      age
    );
  }, [bodyComp.bodyFatPercent, bodyComp.ffmi, indices.rcEst, imcData.imc, indices.muscleScore, age]);

  // Target Kcal & Macros based on Perda de Peso objective
  const targetKcal = 3739;
  const targetProteinG = 186;
  const targetCarbG = 302;
  const targetLipidG = 104;
  const targetFiberG = 52;
  const targetWaterMl = Math.round(weightKg * 35 + 1250);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
            <Calculator className="w-4 h-4" /> Calculadora Antropométrica & Energética
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Avaliação Nutricional & Composição Corporal
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Cálculo em tempo real de dobras cutâneas, TMB Katch-McArdle, GET, FFMI, RCEst e alvos macro.
          </p>
        </div>

        <div className="bg-emerald-950 text-emerald-300 border border-emerald-800 px-4 py-2.5 rounded-xl text-right">
          <span className="text-[11px] block font-bold text-emerald-400">ÍNDICE NUTRIAX</span>
          <span className="text-xl font-black text-white">{nutriAxData.nutriAxIndex} / 100</span>
          <span className="text-[10px] block text-emerald-400">Idade Metabólica: {nutriAxData.estimatedMetabolicAge} anos</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Inputs Column */}
        <div className="lg:col-span-1 space-y-6">
          {/* Patient Demographics */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
              Dados do Paciente
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Sexo</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                >
                  <option value="Masculino">Masculino</option>
                  <option value="Feminino">Feminino</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Idade (anos)</label>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Altura (m)</label>
                <input
                  type="number"
                  step="0.01"
                  value={heightM}
                  onChange={(e) => setHeightM(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Peso (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full p-2 border border-slate-200 rounded-lg font-bold"
                />
              </div>
            </div>
          </div>

          {/* Skinfolds Input */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h2 className="font-bold text-slate-900 text-sm">
                Dobras Cutâneas (mm) - JP7
              </h2>
              <span className="text-xs font-bold text-emerald-600">Soma: {bodyComp.sumSkinfolds} mm</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Peitoral</label>
                <input
                  type="number"
                  value={skinfolds.chest}
                  onChange={(e) => setSkinfolds({ ...skinfolds, chest: Number(e.target.value) })}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Axilar Média</label>
                <input
                  type="number"
                  value={skinfolds.axillary}
                  onChange={(e) => setSkinfolds({ ...skinfolds, axillary: Number(e.target.value) })}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Tricipital</label>
                <input
                  type="number"
                  value={skinfolds.triceps}
                  onChange={(e) => setSkinfolds({ ...skinfolds, triceps: Number(e.target.value) })}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Subescapular</label>
                <input
                  type="number"
                  value={skinfolds.subscapular}
                  onChange={(e) => setSkinfolds({ ...skinfolds, subscapular: Number(e.target.value) })}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Abdominal</label>
                <input
                  type="number"
                  value={skinfolds.abdominal}
                  onChange={(e) => setSkinfolds({ ...skinfolds, abdominal: Number(e.target.value) })}
                  className="w-full p-1.5 border border-slate-200 rounded-lg font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Supra-ilíaca</label>
                <input
                  type="number"
                  value={skinfolds.suprailiac}
                  onChange={(e) => setSkinfolds({ ...skinfolds, suprailiac: Number(e.target.value) })}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-slate-600 font-medium mb-1">Coxa</label>
                <input
                  type="number"
                  value={skinfolds.thigh}
                  onChange={(e) => setSkinfolds({ ...skinfolds, thigh: Number(e.target.value) })}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Circumferences Input */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h2 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
              Circunferências (cm)
            </h2>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-1">Cintura</label>
                <input
                  type="number"
                  value={waistCm}
                  onChange={(e) => setWaistCm(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg font-bold text-emerald-700"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Quadril</label>
                <input
                  type="number"
                  value={hipCm}
                  onChange={(e) => setHipCm(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Braço Relaxado</label>
                <input
                  type="number"
                  value={armCircCm}
                  onChange={(e) => setArmCircCm(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">Panturrilha</label>
                <input
                  type="number"
                  value={calfCircCm}
                  onChange={(e) => setCalfCircCm(Number(e.target.value))}
                  className="w-full p-1.5 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Results & Calculations Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Energy & Metabolism Card */}
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h2 className="font-bold text-base text-emerald-400 flex items-center gap-2">
                <Flame className="w-5 h-5" /> Gasto Energético & Alvo Calórico
              </h2>
              <span className="text-xs bg-emerald-500/20 text-emerald-300 font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
                {tmbData.method}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <span className="text-xs text-slate-400 block font-medium">TMB Estimada</span>
                <span className="text-2xl font-black text-white">{tmbData.tmb}</span>
                <span className="text-[11px] text-slate-400 block mt-1">kcal / dia</span>
              </div>

              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                <span className="text-xs text-slate-400 block font-medium">GET (TMB × 1.42)</span>
                <span className="text-2xl font-black text-white">{getKcal}</span>
                <span className="text-[11px] text-slate-400 block mt-1">kcal / dia</span>
              </div>

              <div className="bg-emerald-950 border border-emerald-700 p-4 rounded-xl">
                <span className="text-xs text-emerald-300 block font-medium">Alvo Calórico Meta</span>
                <span className="text-2xl font-black text-emerald-400">{targetKcal}</span>
                <span className="text-[11px] text-emerald-300 block mt-1">kcal / dia</span>
              </div>
            </div>

            {/* Target Macros Breakdown */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2">
              <div className="bg-slate-800/80 p-3 rounded-lg text-center border border-slate-700">
                <span className="text-[10px] text-slate-400 block">Proteína</span>
                <span className="text-sm font-bold text-white">{targetProteinG}g</span>
                <span className="text-[10px] text-emerald-400 block">1.8 g/kg MLG</span>
              </div>
              <div className="bg-slate-800/80 p-3 rounded-lg text-center border border-slate-700">
                <span className="text-[10px] text-slate-400 block">Carboidrato</span>
                <span className="text-sm font-bold text-white">{targetCarbG}g</span>
                <span className="text-[10px] text-slate-400 block">Teto 2.6 g/kg</span>
              </div>
              <div className="bg-slate-800/80 p-3 rounded-lg text-center border border-slate-700">
                <span className="text-[10px] text-slate-400 block">Lipídios</span>
                <span className="text-sm font-bold text-white">{targetLipidG}g</span>
                <span className="text-[10px] text-slate-400 block">25% kcal</span>
              </div>
              <div className="bg-slate-800/80 p-3 rounded-lg text-center border border-slate-700">
                <span className="text-[10px] text-slate-400 block">Fibra Mínima</span>
                <span className="text-sm font-bold text-white">{targetFiberG}g</span>
                <span className="text-[10px] text-slate-400 block">14g/1000 kcal</span>
              </div>
              <div className="bg-slate-800/80 p-3 rounded-lg text-center border border-slate-700 col-span-2 md:col-span-1">
                <span className="text-[10px] text-slate-400 block">Hidratação</span>
                <span className="text-sm font-bold text-emerald-400">{targetWaterMl}ml</span>
                <span className="text-[10px] text-slate-400 block">35ml/kg + treino</span>
              </div>
            </div>
          </div>

          {/* Body Composition Results Grid */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2 border-b border-slate-100 pb-3">
              <Scale className="w-5 h-5 text-emerald-600" />
              Resultados da Composição Corporal (Siri & Antropometria)
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold block">% Gordura (JP7)</span>
                <span className="text-2xl font-black text-amber-600">{bodyComp.bodyFatPercent}%</span>
                <span className="text-[10px] text-slate-500 block mt-1">Muito Baixo</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold block">Massa Magra</span>
                <span className="text-2xl font-black text-emerald-600">{bodyComp.leanMassKg} kg</span>
                <span className="text-[10px] text-slate-500 block mt-1">FFMI: {bodyComp.ffmi}</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold block">Massa Gorda</span>
                <span className="text-2xl font-black text-slate-800">{bodyComp.fatMassKg} kg</span>
                <span className="text-[10px] text-slate-500 block mt-1">FMI: {bodyComp.fmi}</span>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold block">IMC</span>
                <span className="text-2xl font-black text-slate-900">{imcData.imc}</span>
                <span className="text-[10px] text-amber-700 font-bold block mt-1">{imcData.classification}</span>
              </div>
            </div>

            {/* Anthropometric Risk Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-600 block">RCQ (Cintura/Quadril)</span>
                  <span className="text-lg font-bold text-slate-900">{indices.rcq}</span>
                </div>
                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-1 rounded">
                  {indices.rcqClassification}
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-600 block">RCEst (Cintura/Altura)</span>
                  <span className="text-lg font-bold text-slate-900">{indices.rcEst}</span>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-1 rounded">
                  {indices.rcEstClassification}
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-600 block">Score Muscular</span>
                  <span className="text-lg font-bold text-emerald-600">{indices.muscleScore}/100</span>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-1 rounded">
                  Preservado
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
