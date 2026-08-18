"use client";

import React, { useState, useMemo } from "react";
import {
  UtensilsCrossed,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowRightLeft,
  Flame,
  Search,
  Sparkles,
  Info,
} from "lucide-react";
import { calculateMacroPortion, BaseFoodItem } from "@/utils/nutritionMath";

interface MealItem {
  id: string;
  mealName: string;
  mealTime: string;
  foodName: string;
  quantity: number;
  calories: number;
  protein: number;
  carbohydrate: number;
  lipid: number;
  fiber: number;
  sodium: number;
}

const foodDatabase: BaseFoodItem[] = [
  { id: "1", name: "Whey Protein Isolado", category: "Suplementos", baseQuantity: 100, calories: 366.7, protein: 90.0, carbohydrate: 2.0, lipid: 1.0, fiber: 0.0, sodium: 200.0 },
  { id: "2", name: "Albumina Naturovos", category: "Suplementos", baseQuantity: 100, calories: 362.0, protein: 84.0, carbohydrate: 4.0, lipid: 0.0, fiber: 0.0, sodium: 1000.0 },
  { id: "3", name: "Peito de Frango (Grelhado)", category: "Carnes e Aves", baseQuantity: 100, calories: 165.0, protein: 32.0, carbohydrate: 0.0, lipid: 2.67, fiber: 0.0, sodium: 52.0 },
  { id: "4", name: "Arroz Branco (Cozido)", category: "Cereais", baseQuantity: 100, calories: 138.0, protein: 2.33, carbohydrate: 29.0, lipid: 1.67, fiber: 0.33, sodium: 189.0 },
  { id: "5", name: "Feijão Carioca (Cozido)", category: "Leguminosas", baseQuantity: 100, calories: 79.0, protein: 4.67, carbohydrate: 14.67, lipid: 1.67, fiber: 7.0, sodium: 190.0 },
  { id: "6", name: "Banana Nanica", category: "Frutas", baseQuantity: 100, calories: 91.0, protein: 1.33, carbohydrate: 21.67, lipid: 0.33, fiber: 1.67, sodium: 0.0 },
  { id: "7", name: "Aveia (Flocos)", category: "Cereais", baseQuantity: 100, calories: 379.0, protein: 15.67, carbohydrate: 64.67, lipid: 8.67, fiber: 9.67, sodium: 4.67 },
  { id: "8", name: "Iogurte Natural Desnatado", category: "Laticínios", baseQuantity: 100, calories: 48.0, protein: 4.0, carbohydrate: 7.0, lipid: 0.33, fiber: 0.0, sodium: 69.0 },
  { id: "9", name: "Leite em Pó Integral", category: "Laticínios", baseQuantity: 100, calories: 496.7, protein: 26.0, carbohydrate: 38.0, lipid: 27.0, fiber: 0.0, sodium: 370.0 },
  { id: "10", name: "Ovo de Galinha (Cozido)", category: "Ovos", baseQuantity: 100, calories: 155.0, protein: 13.0, carbohydrate: 0.65, lipid: 10.0, fiber: 0.0, sodium: 124.0 },
  { id: "11", name: "Tomate Cru", category: "Vegetais", baseQuantity: 100, calories: 18.0, protein: 1.0, carbohydrate: 4.0, lipid: 0.34, fiber: 1.2, sodium: 5.0 },
  { id: "12", name: "Azeite de Oliva", category: "Óleos", baseQuantity: 100, calories: 884.0, protein: 0.0, carbohydrate: 0.0, lipid: 100.0, fiber: 0.0, sodium: 0.0 },
];

const defaultMeals: MealItem[] = [
  { id: "m1", mealName: "Café da manhã", mealTime: "07:00", foodName: "Café (sem açúcar)", quantity: 100, calories: 2, protein: 0.33, carbohydrate: 0, lipid: 0, fiber: 0, sodium: 3.3 },
  { id: "m2", mealName: "Café da manhã", mealTime: "07:00", foodName: "Leite em Pó Integral", quantity: 30, calories: 149, protein: 7.8, carbohydrate: 11.4, lipid: 8.1, fiber: 0, sodium: 111 },
  { id: "m3", mealName: "Lanche manhã", mealTime: "10:00", foodName: "Albumina Naturovos", quantity: 30, calories: 108.6, protein: 25.2, carbohydrate: 1.2, lipid: 0, fiber: 0, sodium: 300 },
  { id: "m4", mealName: "Almoço", mealTime: "12:30", foodName: "Feijão Carioca (Cozido)", quantity: 80, calories: 63.2, protein: 3.73, carbohydrate: 11.73, lipid: 1.33, fiber: 5.6, sodium: 152 },
  { id: "m5", mealName: "Almoço", mealTime: "12:30", foodName: "Peito de Frango (Grelhado)", quantity: 200, calories: 330, protein: 64.0, carbohydrate: 0, lipid: 5.33, fiber: 0, sodium: 104 },
  { id: "m6", mealName: "Almoço", mealTime: "12:30", foodName: "Arroz Branco (Cozido)", quantity: 200, calories: 276, protein: 4.67, carbohydrate: 58.0, lipid: 3.33, fiber: 0.67, sodium: 378 },
  { id: "m7", mealName: "Pré-treino", mealTime: "16:30", foodName: "Banana Nanica", quantity: 100, calories: 91, protein: 1.33, carbohydrate: 21.67, lipid: 0.33, fiber: 1.67, sodium: 0 },
  { id: "m8", mealName: "Pré-treino", mealTime: "16:30", foodName: "Aveia (Flocos)", quantity: 30, calories: 113.7, protein: 4.7, carbohydrate: 19.4, lipid: 2.6, fiber: 2.9, sodium: 1.4 },
  { id: "m9", mealName: "Pré-treino", mealTime: "16:30", foodName: "Iogurte Natural Desnatado", quantity: 180, calories: 86.4, protein: 7.2, carbohydrate: 12.6, lipid: 0.6, fiber: 0, sodium: 124.2 },
  { id: "m10", mealName: "Pré-treino", mealTime: "16:30", foodName: "Leite em Pó Integral", quantity: 30, calories: 149, protein: 7.8, carbohydrate: 11.4, lipid: 8.1, fiber: 0, sodium: 111 },
  { id: "m11", mealName: "Pós-treino", mealTime: "18:30", foodName: "Albumina Naturovos", quantity: 30, calories: 108.6, protein: 25.2, carbohydrate: 1.2, lipid: 0, fiber: 0, sodium: 300 },
  { id: "m12", mealName: "Jantar", mealTime: "20:00", foodName: "Peito de Frango (Grelhado)", quantity: 100, calories: 165, protein: 32.0, carbohydrate: 0, lipid: 2.67, fiber: 0, sodium: 52 },
  { id: "m13", mealName: "Jantar", mealTime: "20:00", foodName: "Tomate Cru", quantity: 50, calories: 9, protein: 0.5, carbohydrate: 2.0, lipid: 0.17, fiber: 0.6, sodium: 2.5 },
  { id: "m14", mealName: "Jantar", mealTime: "20:00", foodName: "Arroz Branco (Cozido)", quantity: 150, calories: 207, protein: 3.5, carbohydrate: 43.5, lipid: 2.5, fiber: 0.5, sodium: 283.5 },
  { id: "m15", mealName: "Jantar", mealTime: "20:00", foodName: "Ovo de Galinha (Cozido)", quantity: 20, calories: 31, protein: 2.6, carbohydrate: 0.13, lipid: 2.0, fiber: 0, sodium: 24.8 },
];

export default function PrescriptionPage() {
  const [items, setItems] = useState<MealItem[]>(defaultMeals);
  const [selectedMeal, setSelectedMeal] = useState("Café da manhã");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFood, setSelectedFood] = useState<BaseFoodItem | null>(null);
  const [quantityInput, setQuantityInput] = useState(100);
  const [showSubstitutions, setShowSubstitutions] = useState(false);

  // Targets
  const targets = { kcal: 3739, protein: 186, carb: 302, lipid: 104, fiber: 52 };

  // Totals
  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => ({
        kcal: acc.kcal + item.calories,
        protein: acc.protein + item.protein,
        carb: acc.carb + item.carbohydrate,
        lipid: acc.lipid + item.lipid,
        fiber: acc.fiber + item.fiber,
      }),
      { kcal: 0, protein: 0, carb: 0, lipid: 0, fiber: 0 }
    );
  }, [items]);

  const filteredDatabase = foodDatabase.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddItem = () => {
    if (!selectedFood || quantityInput <= 0) return;

    const scaled = calculateMacroPortion(selectedFood, quantityInput);
    const newItem: MealItem = {
      id: Date.now().toString(),
      mealName: selectedMeal,
      mealTime: "12:00",
      foodName: selectedFood.name,
      quantity: quantityInput,
      calories: scaled.calories,
      protein: scaled.protein,
      carbohydrate: scaled.carbohydrate,
      lipid: scaled.lipid,
      fiber: scaled.fiber,
      sodium: scaled.sodium,
    };

    setItems([...items, newItem]);
    setSelectedFood(null);
    setSearchTerm("");
    setQuantityInput(100);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter((i) => i.id !== id));
  };

  const mealGroups = ["Café da manhã", "Lanche manhã", "Almoço", "Pré-treino", "Pós-treino", "Jantar"];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
            <UtensilsCrossed className="w-4 h-4" /> Prescrição Nutricional Modular
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-1">
            Plano Alimentar & Cálculo ao Vivo de Macros
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Construção de dieta com busca direta na base TACO/Rótulos e mapeamento de substituições.
          </p>
        </div>

        <button
          onClick={() => setShowSubstitutions(!showSubstitutions)}
          className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md flex items-center gap-2"
        >
          <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
          {showSubstitutions ? "Ocultar Substituições" : "Ver Banco de Substituições"}
        </button>
      </div>

      {/* Target Macros vs Prescribed Totals */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <h2 className="font-bold text-sm text-emerald-400 flex items-center gap-2">
            <Flame className="w-4 h-4" /> Balanço de Macronutrientes (Prescrito vs Meta)
          </h2>
          <span className="text-xs text-slate-400 font-medium">Meta: {targets.kcal} kcal/dia</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 font-medium block">Energia Total</span>
            <p className="text-xl font-black text-emerald-400 mt-0.5">
              {Math.round(totals.kcal)} <span className="text-xs font-normal text-slate-300">/ {targets.kcal} kcal</span>
            </p>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-emerald-400 h-full" style={{ width: `${Math.min(100, (totals.kcal / targets.kcal) * 100)}%` }} />
            </div>
          </div>

          <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 font-medium block">Proteína</span>
            <p className="text-xl font-black text-white mt-0.5">
              {Math.round(totals.protein)}g <span className="text-xs font-normal text-slate-300">/ {targets.protein}g</span>
            </p>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-blue-400 h-full" style={{ width: `${Math.min(100, (totals.protein / targets.protein) * 100)}%` }} />
            </div>
          </div>

          <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 font-medium block">Carboidrato</span>
            <p className="text-xl font-black text-white mt-0.5">
              {Math.round(totals.carb)}g <span className="text-xs font-normal text-slate-300">/ {targets.carb}g</span>
            </p>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-amber-400 h-full" style={{ width: `${Math.min(100, (totals.carb / targets.carb) * 100)}%` }} />
            </div>
          </div>

          <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 font-medium block">Lipídios</span>
            <p className="text-xl font-black text-white mt-0.5">
              {Math.round(totals.lipid)}g <span className="text-xs font-normal text-slate-300">/ {targets.lipid}g</span>
            </p>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-rose-400 h-full" style={{ width: `${Math.min(100, (totals.lipid / targets.lipid) * 100)}%` }} />
            </div>
          </div>

          <div className="bg-slate-800 p-3.5 rounded-xl border border-slate-700 col-span-2 md:col-span-1">
            <span className="text-xs text-slate-400 font-medium block">Fibra</span>
            <p className="text-xl font-black text-emerald-400 mt-0.5">
              {Math.round(totals.fiber)}g <span className="text-xs font-normal text-slate-300">/ {targets.fiber}g</span>
            </p>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-emerald-500 h-full" style={{ width: `${Math.min(100, (totals.fiber / targets.fiber) * 100)}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Food Search & Autocomplete Builder */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <Plus className="w-4 h-4 text-emerald-600" /> Adicionar Alimento à Prescrição (Autocomplete)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-600 font-bold mb-1">Refeição</label>
            <select
              value={selectedMeal}
              onChange={(e) => setSelectedMeal(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500"
            >
              {mealGroups.map((m, i) => (
                <option key={i} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 relative">
            <label className="block text-slate-600 font-bold mb-1">Buscar Alimento da Base</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Digite o nome do alimento (ex: Peito de Frango, Arroz, Whey)..."
                value={selectedFood ? selectedFood.name : searchTerm}
                onChange={(e) => {
                  setSelectedFood(null);
                  setSearchTerm(e.target.value);
                }}
                className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 font-medium text-slate-900"
              />
            </div>

            {/* Dropdown Results */}
            {searchTerm && !selectedFood && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-48 overflow-y-auto z-20">
                {filteredDatabase.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => {
                      setSelectedFood(food);
                      setSearchTerm(food.name);
                    }}
                    className="w-full text-left p-2.5 hover:bg-emerald-50 border-b border-slate-100 flex justify-between items-center"
                  >
                    <span className="font-bold text-slate-800">{food.name}</span>
                    <span className="text-[10px] text-slate-500">
                      {food.calories} kcal | P:{food.protein}g C:{food.carbohydrate}g
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-slate-600 font-bold mb-1">Quantidade (g ou ml)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={quantityInput}
                onChange={(e) => setQuantityInput(Number(e.target.value))}
                className="w-full p-2.5 border border-slate-200 rounded-lg font-bold"
              />
              <button
                type="button"
                onClick={handleAddItem}
                disabled={!selectedFood}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-4 rounded-lg shadow"
              >
                Adicionar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Meals Table Breakdown */}
      <div className="space-y-4">
        {mealGroups.map((mealGroup) => {
          const mealItems = items.filter((i) => i.mealName === mealGroup);
          if (mealItems.length === 0) return null;

          const mealKcal = mealItems.reduce((acc, i) => acc + i.calories, 0);

          return (
            <div key={mealGroup} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-100 p-4 flex justify-between items-center border-b border-slate-200">
                <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  {mealGroup} ({mealItems[0]?.mealTime || "08:00"})
                </h3>
                <span className="text-xs font-bold text-slate-700 bg-white px-3 py-1 rounded-full border border-slate-200">
                  {Math.round(mealKcal)} kcal
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {mealItems.map((item) => (
                  <div key={item.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50 text-xs">
                    <div>
                      <span className="font-bold text-slate-900 text-sm block">{item.foodName}</span>
                      <span className="text-slate-500">
                        {item.quantity}g/ml • {Math.round(item.calories)} kcal • P: {item.protein}g | C: {item.carbohydrate}g | G: {item.lipid}g
                      </span>
                    </div>

                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Food Substitutions Modal / Drawer */}
      {showSubstitutions && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-emerald-600" />
              Banco de Substituições Equivalentes em Macros
            </h2>
            <span className="text-xs text-slate-500 font-medium">Trocas Flexíveis</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <span className="font-bold text-emerald-800 text-sm block">Proteína Magra (20g Proteína)</span>
              <ul className="space-y-1 text-slate-700">
                <li>• Peito de Frango Grelhado: <strong>100g</strong></li>
                <li>• Patinho Bovino Grelhado: <strong>100g</strong></li>
                <li>• Filé de Tilápia Cozido: <strong>110g</strong></li>
                <li>• Albumina Naturovos: <strong>25g</strong></li>
                <li>• Whey Protein Isolado: <strong>22g</strong></li>
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <span className="font-bold text-amber-800 text-sm block">Carboidrato Limpo (30g Carbo)</span>
              <ul className="space-y-1 text-slate-700">
                <li>• Arroz Branco Cozido: <strong>105g</strong></li>
                <li>• Arroz Integral Cozido: <strong>120g</strong></li>
                <li>• Batata Doce Assada: <strong>125g</strong></li>
                <li>• Aveia em Flocos: <strong>45g</strong></li>
                <li>• Banana Nanica: <strong>140g</strong></li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
