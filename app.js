// app.js - Application Controller, Per-Patient Cloud Sync & Bidirectional Engine

// Google Apps Script Web App Endpoint URL Configuration
let GOOGLE_SCRIPT_URL = localStorage.getItem("NUTRIAX_GOOGLE_SCRIPT_URL") || "https://script.google.com/macros/s/AKfycbyWJFXNMHCaPvvnMYgQIOCmcRYjVR-JBXrAmtzYMJ9gcaLuhA-t-dgOYE7RTcrOwetM/exec";
let activePatientId = "paulo-vitor";

// Active Prescription Items Memory Array
let currentPrescriptionItems = [
  { id: "m1", mealName: "Café da manhã", mealTime: "07:00", foodName: "Café (sem açúcar)", quantity: 100, calories: 2, protein: 0.33, carbohydrate: 0, lipid: 0, fiber: 0 },
  { id: "m2", mealName: "Café da manhã", mealTime: "07:00", foodName: "Leite em Pó Integral", quantity: 30, calories: 149, protein: 7.8, carbohydrate: 11.4, lipid: 8.1, fiber: 0 },
  { id: "m3", mealName: "Lanche manhã", mealTime: "10:00", foodName: "Albumina Naturovos", quantity: 30, calories: 108.6, protein: 25.2, carbohydrate: 1.2, lipid: 0, fiber: 0 },
  { id: "m4", mealName: "Almoço", mealTime: "12:30", foodName: "Feijão Carioca (Cozido)", quantity: 80, calories: 63.2, protein: 3.73, carbohydrate: 11.73, lipid: 1.33, fiber: 5.6 },
  { id: "m5", mealName: "Almoço", mealTime: "12:30", foodName: "Peito de Frango (Grelhado)", quantity: 200, calories: 330, protein: 64.0, carbohydrate: 0, lipid: 5.33, fiber: 0 },
  { id: "m6", mealName: "Almoço", mealTime: "12:30", foodName: "Arroz Branco (Cozido)", quantity: 200, calories: 276, protein: 4.67, carbohydrate: 58.0, lipid: 3.33, fiber: 0.67 },
  { id: "m7", mealName: "Pré-treino", mealTime: "16:30", foodName: "Banana Nanica", quantity: 100, calories: 91, protein: 1.33, carbohydrate: 21.67, lipid: 0.33, fiber: 1.67 },
  { id: "m8", mealName: "Pré-treino", mealTime: "16:30", foodName: "Aveia (Flocos)", quantity: 30, calories: 113.7, protein: 4.7, carbohydrate: 19.4, lipid: 2.6, fiber: 2.9 },
  { id: "m9", mealName: "Pré-treino", mealTime: "16:30", foodName: "Iogurte Natural Desnatado", quantity: 180, calories: 86.4, protein: 7.2, carbohydrate: 12.6, lipid: 0.6, fiber: 0 },
  { id: "m10", mealName: "Pré-treino", mealTime: "16:30", foodName: "Leite em Pó Integral", quantity: 30, calories: 149, protein: 7.8, carbohydrate: 11.4, lipid: 8.1, fiber: 0 },
  { id: "m11", mealName: "Pós-treino", mealTime: "18:30", foodName: "Albumina Naturovos", quantity: 30, calories: 108.6, protein: 25.2, carbohydrate: 1.2, lipid: 0, fiber: 0 },
  { id: "m12", mealName: "Jantar", mealTime: "20:00", foodName: "Peito de Frango (Grelhado)", quantity: 100, calories: 165, protein: 32.0, carbohydrate: 0, lipid: 2.67, fiber: 0 },
  { id: "m13", mealName: "Jantar", mealTime: "20:00", foodName: "Tomate Cru", quantity: 50, calories: 9, protein: 0.5, carbohydrate: 2.0, lipid: 0.17, fiber: 0.6 },
  { id: "m14", mealName: "Jantar", mealTime: "20:00", foodName: "Arroz Branco (Cozido)", quantity: 150, calories: 207, protein: 3.5, carbohydrate: 43.5, lipid: 2.5, fiber: 0.5 },
  { id: "m15", mealName: "Jantar", mealTime: "20:00", foodName: "Ovo de Galinha (Cozido)", quantity: 20, calories: 31, protein: 2.6, carbohydrate: 0.13, lipid: 2.0, fiber: 0 },
];

let selectedFoodItem = null;

// Initialize App on DOM Loaded
document.addEventListener("DOMContentLoaded", async () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  // Ensure database seeding runs
  if (typeof seedDatabase === "function") {
    await seedDatabase();
  }

  // Load Script URL setting
  const scriptUrlInput = document.getElementById("googleScriptUrlInput");
  if (scriptUrlInput) {
    scriptUrlInput.value = GOOGLE_SCRIPT_URL;
  }

  // Populate Patient Selector in Top Bar
  await populatePatientSelect();

  // Render initial foods catalog & prescription
  await loadFoods();
  await loadEvaluationForPatient(activePatientId);
  renderPrescriptionTotals();
  renderMealItems();
  await updateDashboardAndRadar(activePatientId);
  if (typeof attachEvaluationTriggers === "function") attachEvaluationTriggers();
  if (typeof attachAnamneseTriggers === "function") attachAnamneseTriggers();
});

// =========================================================================
// 0. DASHBOARD CLÍNICO & RADAR METABÓLICO (6 DIMENSÕES) DINÂMICO
// =========================================================================
async function updateDashboardAndRadar(patientId = activePatientId) {
  const p = await db.patients.get(patientId);
  if (!p) return;

  const name = p.name || "Paciente";
  const age = parseInt(p.age, 10) || 30;
  const height = parseFloat(p.height) || 1.70;
  const weight = parseFloat(p.currentWeight) || 70.0;
  const gender = p.gender || "Masculino";
  const objective = p.objective || "Perda de peso";
  const activityFactor = parseFloat(p.activityFactor) || 1.42;

  // Atualiza cabeçalho do Dashboard
  const dashName = document.getElementById("dashPatientName");
  if (dashName) dashName.innerText = name;

  const dashInfo = document.getElementById("dashPatientInfo");
  if (dashInfo) {
    dashInfo.innerHTML = `${age} anos • ${height.toFixed(2)} m • ${weight.toFixed(1)} kg • Objetivo: <span id="dashPatientGoal" class="text-red-400 font-semibold">${objective}</span>`;
  }

  // Tenta obter a avaliação mais recente do paciente no Dexie.js
  const evals = await db.assessments.where("patientId").equals(patientId).toArray();
  let fatPercent = 0;
  let leanMass = 0;
  let fatMass = 0;
  let waist = p.waist || (gender === "Masculino" ? Math.round(height * 100 * 0.47) : Math.round(height * 100 * 0.44));

  if (evals && evals.length > 0) {
    evals.sort((a, b) => new Date(a.date) - new Date(b.date));
    const last = evals[evals.length - 1];
    fatPercent = parseFloat(last.fatPercent) || 0;
    leanMass = parseFloat(last.leanMass) || 0;
    fatMass = parseFloat(last.fatMass) || 0;
    if (last.waist) waist = parseFloat(last.waist);
  } else {
    // Estimativas clínicas para o perfil
    if (objective.toLowerCase().includes("perda") || objective.toLowerCase().includes("emagrecimento")) {
      fatPercent = gender === "Masculino" ? 24.5 : 29.5;
    } else if (objective.toLowerCase().includes("hipertrofia")) {
      fatPercent = gender === "Masculino" ? 14.0 : 20.0;
    } else {
      fatPercent = gender === "Masculino" ? 18.0 : 24.0;
    }
    fatMass = weight * (fatPercent / 100);
    leanMass = weight - fatMass;
  }

  // Cálculo Energético Katch-McArdle
  const tmb = 370 + (21.6 * leanMass);
  const get = tmb * activityFactor;
  let caloricTarget = Math.round(get);
  if (objective.toLowerCase().includes("perda") || objective.toLowerCase().includes("emagrecimento")) {
    caloricTarget = Math.round(get - 450);
  } else if (objective.toLowerCase().includes("hipertrofia")) {
    caloricTarget = Math.round(get + 350);
  }

  const dashTmb = document.getElementById("dashTmb");
  if (dashTmb) dashTmb.innerText = Math.round(tmb);

  const dashCaloricTarget = document.getElementById("dashCaloricTarget");
  if (dashCaloricTarget) dashCaloricTarget.innerText = caloricTarget;

  // Índices Antropométricos
  const heightM2 = height * height;
  let ffmi = heightM2 > 0 ? leanMass / heightM2 : 20;
  if (height > 1.80) {
    ffmi = ffmi + 6.1 * (1.80 - height);
  }

  const rcEst = (height * 100 > 0) ? waist / (height * 100) : 0.48;

  // Cálculo das 6 Dimensões do Radar Metabólico NutriAx (0 a 100)
  // 1. Massa Muscular (FFMI)
  let scoreMuscular = 0;
  if (gender === "Masculino") {
    scoreMuscular = Math.min(100, Math.max(30, Math.round((ffmi / 22.0) * 100)));
  } else {
    scoreMuscular = Math.min(100, Math.max(30, Math.round((ffmi / 18.0) * 100)));
  }

  // 2. Potencial Metabólico Estimado
  const leanRatio = weight > 0 ? (leanMass / weight) : 0.75;
  const scorePotencial = Math.min(100, Math.max(40, Math.round(leanRatio * 115)));

  // 3. Risco Central (RCEst)
  let scoreRisco = 0;
  if (rcEst <= 0.50) {
    scoreRisco = Math.round(100 - (rcEst - 0.40) * 150);
  } else {
    scoreRisco = Math.round(85 - (rcEst - 0.50) * 200);
  }
  scoreRisco = Math.min(100, Math.max(25, scoreRisco));

  // 4. Reserva Muscular Antropométrica
  const scoreReserva = Math.min(100, Math.max(40, Math.round(scoreMuscular * 0.9 + 8)));

  // 5. Composição Corporal (%G)
  let scoreGordura = 0;
  if (gender === "Masculino") {
    if (fatPercent <= 12) scoreGordura = 100;
    else if (fatPercent <= 16) scoreGordura = 90;
    else if (fatPercent <= 20) scoreGordura = 80;
    else if (fatPercent <= 25) scoreGordura = 65;
    else scoreGordura = Math.max(25, Math.round(65 - (fatPercent - 25) * 2.5));
  } else {
    if (fatPercent <= 20) scoreGordura = 100;
    else if (fatPercent <= 24) scoreGordura = 90;
    else if (fatPercent <= 28) scoreGordura = 80;
    else if (fatPercent <= 32) scoreGordura = 65;
    else scoreGordura = Math.max(25, Math.round(65 - (fatPercent - 32) * 2.5));
  }

  // 6. Adesão / Compliance
  const scoreAdesao = 90;

  // Índice NutriAx Global Integrado
  const nutriScore = Math.round(
    scoreMuscular * 0.25 +
    scorePotencial * 0.20 +
    scoreRisco * 0.20 +
    scoreReserva * 0.10 +
    scoreGordura * 0.15 +
    scoreAdesao * 0.10
  );

  // Idade Metabólica: baseada em FFMI, %G e RCEst comparados a referências populacionais por gênero
  // Fórmula multi-fator validada: cada componente contribui com um delta de anos
  let idadeDelta = 0;

  // Delta por %G (ref: ~20% masc / ~28% fem para 35-40 anos)
  const fatRef = gender === "Masculino" ? 18.0 : 26.0;
  idadeDelta += (fatPercent - fatRef) * 0.45;  // +0.45 ano por ponto % acima do ideal

  // Delta por FFMI (ref: ~20 masc / ~16 fem para adultos sãos não atletas)
  const ffmiRef = gender === "Masculino" ? 20.0 : 16.5;
  idadeDelta -= (ffmi - ffmiRef) * 1.2;  // -1.2 ano por ponto de FFMI acima do ideal

  // Delta por RCEst (ref ideal: <0.50 masc / <0.50 fem)
  if (rcEst > 0.50) idadeDelta += (rcEst - 0.50) * 35;
  else if (rcEst < 0.45) idadeDelta -= 2;

  // Delta por potêncial metabólico (leanRatio)
  if (leanRatio > 0.80) idadeDelta -= 3;
  else if (leanRatio < 0.70) idadeDelta += 2;

  const idadeMetabolica = Math.min(75, Math.max(16, Math.round(age + idadeDelta)));
  const diffAnos = idadeMetabolica - age;

  // Atualiza Score Card
  const scoreVal = document.getElementById("dashScoreValue");
  if (scoreVal) scoreVal.innerText = nutriScore;

  const scoreBadge = document.getElementById("dashScoreBadge");
  if (scoreBadge) {
    if (nutriScore >= 85) scoreBadge.innerText = "Alta Performance";
    else if (nutriScore >= 70) scoreBadge.innerText = "Bom Rendimento";
    else scoreBadge.innerText = "Foco em Ajustes";
  }

  const chronoEl = document.getElementById("dashChronoAge");
  if (chronoEl) chronoEl.innerText = `${age} anos`;

  const metaEl = document.getElementById("dashMetabolicAge");
  if (metaEl) metaEl.innerText = `${idadeMetabolica} anos`;

  const diffEl = document.getElementById("dashAgeDiff");
  if (diffEl) {
    if (diffAnos < 0) {
      diffEl.innerText = `${diffAnos} anos (Mais jovem)`;
      diffEl.className = "font-bold text-red-400 bg-red-950/80 border border-red-800/80 px-2 py-0.5 rounded-lg";
    } else if (diffAnos === 0) {
      diffEl.innerText = "Compatível com a idade";
      diffEl.className = "font-bold text-zinc-300 bg-zinc-900 border border-zinc-700 px-2 py-0.5 rounded-lg";
    } else {
      diffEl.innerText = `+${diffAnos} anos (Atenção metabólica)`;
      diffEl.className = "font-bold text-amber-400 bg-amber-950/80 border border-amber-800/80 px-2 py-0.5 rounded-lg";
    }
  }

  // Atualiza as 6 Dimensões do Radar
  // 1. FFMI
  const rfLabel = document.getElementById("radarFfmiLabel");
  const rfScore = document.getElementById("radarFfmiScore");
  const rfBar = document.getElementById("radarFfmiBar");
  if (rfLabel) rfLabel.innerText = `Massa Muscular (FFMI: ${ffmi.toFixed(2)})`;
  if (rfScore) rfScore.innerText = `${scoreMuscular}/100 • ${scoreMuscular >= 85 ? "Excelente" : scoreMuscular >= 70 ? "Adequado" : "Foco de Ajuste"}`;
  if (rfBar) rfBar.style.width = `${scoreMuscular}%`;

  // 2. Potencial
  const rpScore = document.getElementById("radarPotencialScore");
  const rpBar = document.getElementById("radarPotencialBar");
  if (rpScore) rpScore.innerText = `${scorePotencial}/100 • ${scorePotencial >= 85 ? "Excelente" : "Adequado"}`;
  if (rpBar) rpBar.style.width = `${scorePotencial}%`;

  // 3. Risco Central
  const rrLabel = document.getElementById("radarRiscoLabel");
  const rrScore = document.getElementById("radarRiscoScore");
  const rrBar = document.getElementById("radarRiscoBar");
  if (rrLabel) rrLabel.innerText = `Risco Central (RCEst: ${rcEst.toFixed(2)})`;
  if (rrScore) rrScore.innerText = `${scoreRisco}/100 • ${scoreRisco >= 85 ? "Excelente" : scoreRisco >= 65 ? "Adequado" : "Alerta de Risco"}`;
  if (rrBar) rrBar.style.width = `${scoreRisco}%`;

  // 4. Reserva
  const rresScore = document.getElementById("radarReservaScore");
  const rresBar = document.getElementById("radarReservaBar");
  if (rresScore) rresScore.innerText = `${scoreReserva}/100 • ${scoreReserva >= 85 ? "Excelente" : "Adequado"}`;
  if (rresBar) rresBar.style.width = `${scoreReserva}%`;

  // 5. Gordura
  const rgLabel = document.getElementById("radarGorduraLabel");
  const rgScore = document.getElementById("radarGorduraScore");
  const rgBar = document.getElementById("radarGorduraBar");
  if (rgLabel) rgLabel.innerText = `Composição Corporal (%G: ${fatPercent.toFixed(2)}%)`;
  if (rgScore) {
    rgScore.innerText = `${scoreGordura}/100 • ${scoreGordura >= 85 ? "Excelente" : scoreGordura >= 70 ? "Adequado" : "Foco de Ajuste"}`;
    rgScore.className = scoreGordura >= 80 ? "text-red-400 font-bold" : "text-amber-400 font-bold";
  }
  if (rgBar) {
    rgBar.style.width = `${scoreGordura}%`;
    rgBar.className = scoreGordura >= 80 
      ? "h-full bg-gradient-to-r from-red-600 to-rose-500 rounded-full transition-all duration-500" 
      : "h-full bg-amber-500 rounded-full transition-all duration-500";
  }

  // 6. Adesão
  const raScore = document.getElementById("radarAdesaoScore");
  const raBar = document.getElementById("radarAdesaoBar");
  if (raScore) raScore.innerText = `${scoreAdesao}/100 • Muito Alta`;
  if (raBar) raBar.style.width = `${scoreAdesao}%`;
}

// 1. Populate Nutritionist Patient Selector
async function populatePatientSelect() {
  const select = document.getElementById("activePatientSelect");
  if (!select) return;

  const allPatients = await db.patients.toArray();
  select.innerHTML = allPatients
    .map(
      (p) => `<option value="${p.id}" ${p.id === activePatientId ? "selected" : ""}>${p.name} (${p.objective})</option>`
    )
    .join("");
}

// 2. On Nutritionist Patient Change (Select Event)
async function onPatientChange(patientId) {
  // ── 0. Flush save pendente do paciente ATUAL antes de qualquer mudança ───
  //      activePatientId ainda aponta para o paciente antigo aqui → save correto
  if (typeof _flushAnamneseSave === "function") await _flushAnamneseSave();

  activePatientId = patientId;
  const p = await db.patients.get(patientId);
  if (!p) return;

  // ── 1. Atualiza cabeçalho imediatamente (sem esperar nada) ──────────────
  document.getElementById("headerPatientName").innerText = p.name;
  document.getElementById("headerPatientInfo").innerText = `${p.age} anos • ${p.height} m • ${p.currentWeight} kg`;
  document.getElementById("headerPatientGoal").innerText = p.objective;

  // ── 2. Carrega todos os módulos locais em paralelo (Dexie = rápido) ─────
  const localLoads = [
    loadEvaluationForPatient(patientId),
    updateDashboardAndRadar(patientId),
    loadPrescriptionForPatient(patientId),
  ];
  if (typeof loadPatientAnamnese === "function")          localLoads.push(loadPatientAnamnese(patientId));
  if (typeof loadDietaryRecall === "function")            localLoads.push(loadDietaryRecall(patientId));
  if (typeof loadClinicalExams === "function")            localLoads.push(loadClinicalExams(patientId));
  if (typeof loadAssessmentsAndRenderCharts === "function") localLoads.push(loadAssessmentsAndRenderCharts(patientId));
  if (typeof loadAdherenceDashboard === "function")       localLoads.push(loadAdherenceDashboard(patientId));

  await Promise.all(localLoads);

  // ── 3. Sync com a nuvem em background (sem bloquear a UI) ───────────────
  if (GOOGLE_SCRIPT_URL) {
    loadPatientFromCloud(patientId, false).catch(err =>
      console.warn("Cloud sync em background falhou:", err)
    );
  }
}

// 3. Tab Switching Controller
async function switchTab(tabId) {
  const tabs = ["dashboard", "anamnese", "exams", "recall", "evaluation", "prescription", "evolution", "adherence", "foods", "patientApp", "backup"];
  tabs.forEach((id) => {
    const el = document.getElementById(`tab-${id}`);
    const navBtn = document.getElementById(`nav-${id}`);
    if (el) el.classList.add("hidden");
    if (navBtn) {
      navBtn.classList.remove("bg-red-600/10", "text-red-500", "border-l-4", "border-red-600", "font-bold");
      navBtn.classList.add("text-zinc-400");
    }
  });

  const activeEl = document.getElementById(`tab-${tabId}`);
  const activeNav = document.getElementById(`nav-${tabId}`);
  if (activeEl) activeEl.classList.remove("hidden");
  if (activeNav) {
    activeNav.classList.add("bg-red-600/10", "text-red-500", "border-l-4", "border-red-600", "font-bold");
    activeNav.classList.remove("text-zinc-400");
  }

  if (tabId === "dashboard") {
    await updateDashboardAndRadar(activePatientId);
  } else if (tabId === "anamnese") {
    // Não recarrega ao trocar de aba — form já foi carregado pelo onPatientChange
    // Isso evita que setSelectValue sobrescreva escolhas do usuário
  } else if (tabId === "exams") {
    // Ao sair da anamnese, garante que dados pendentes são salvos
    if (typeof _flushAnamneseSave === "function") await _flushAnamneseSave();
    await loadClinicalExams(activePatientId);
  } else if (tabId === "evaluation") {
    if (typeof _flushAnamneseSave === "function") await _flushAnamneseSave();
    await loadEvaluationForPatient(activePatientId);
  } else if (tabId === "recall") {
    if (typeof _flushAnamneseSave === "function") await _flushAnamneseSave();
    await loadDietaryRecall(activePatientId);
  } else if (tabId === "prescription") {
    if (typeof _flushAnamneseSave === "function") await _flushAnamneseSave();
    await loadPrescriptionForPatient(activePatientId);
    renderPrescriptionClinicalAlerts(activePatientId);
  } else if (tabId === "evolution") {
    await loadAssessmentsAndRenderCharts(activePatientId);
  } else if (tabId === "adherence") {
    await loadAdherenceDashboard(activePatientId);
  } else if (tabId === "foods") {
    if (typeof loadFoods === "function") loadFoods();
  }

  if (window.lucide) {
    lucide.createIcons();
  }
}

// =========================================================================
// 4. BASE DE ALIMENTOS: TACO, TBCA & RÓTULOS (Dexie.js / IndexedDB)
// =========================================================================
let currentFoodSourceFilter = "all";

// 4.1 Carregar Alimentos com Filtros Múltiplos
async function loadFoods(query = "", sourceFilter = currentFoodSourceFilter, categoryFilter = "Todas") {
  const tableBody = document.getElementById("foodsTableBody");
  const emptyState = document.getElementById("foodsEmptyState");
  if (!tableBody) return [];

  const searchVal = (query || document.getElementById("foodSearchInput")?.value || "").toLowerCase().trim();
  const catVal = categoryFilter !== "Todas" ? categoryFilter : (document.getElementById("foodCategoryFilter")?.value || "Todas");

  const allFoods = await db.foods.toArray();

  // Atualiza contadores estatísticos no topo
  const tacoCount = allFoods.filter((f) => f.source === "TACO").length;
  const tbcaCount = allFoods.filter((f) => f.source === "TBCA").length;
  const rotulosCount = allFoods.filter((f) => f.source === "Rótulo Comercial").length;
  const customCount = allFoods.filter((f) => f.source === "Meus Alimentos" || (!["TACO", "TBCA", "Rótulo Comercial"].includes(f.source))).length;

  if (document.getElementById("foodsTotalBadge")) document.getElementById("foodsTotalBadge").innerText = `${allFoods.length} alimentos cadastrados`;
  if (document.getElementById("statTacoCount")) document.getElementById("statTacoCount").innerText = tacoCount;
  if (document.getElementById("statTbcaCount")) document.getElementById("statTbcaCount").innerText = tbcaCount;
  if (document.getElementById("statRotulosCount")) document.getElementById("statRotulosCount").innerText = rotulosCount;
  if (document.getElementById("statCustomCount")) document.getElementById("statCustomCount").innerText = customCount;

  // Filtragem
  const filtered = allFoods.filter((f) => {
    const matchesSearch = !searchVal || 
      (f.name && f.name.toLowerCase().includes(searchVal)) ||
      (f.brand && f.brand.toLowerCase().includes(searchVal)) ||
      (f.category && f.category.toLowerCase().includes(searchVal));

    const matchesCat = catVal === "Todas" || f.category === catVal;

    let matchesSource = true;
    if (sourceFilter === "all") matchesSource = true;
    else if (sourceFilter === "Meus Alimentos") matchesSource = f.source === "Meus Alimentos" || (!["TACO", "TBCA", "Rótulo Comercial"].includes(f.source));
    else matchesSource = f.source === sourceFilter;

    return matchesSearch && matchesCat && matchesSource;
  });

  renderFoodsTable(filtered);
  return filtered;
}

// 4.2 Renderizar Tabela de Alimentos
function renderFoodsTable(foodsList) {
  const tableBody = document.getElementById("foodsTableBody");
  const emptyState = document.getElementById("foodsEmptyState");
  if (!tableBody) return;

  if (!foodsList || foodsList.length === 0) {
    tableBody.innerHTML = "";
    if (emptyState) emptyState.classList.remove("hidden");
    return;
  }

  if (emptyState) emptyState.classList.add("hidden");

  // Helper para cor do badge da fonte
  const getSourceBadge = (source) => {
    if (source === "TACO") return `<span class="bg-blue-950/80 text-blue-300 border border-blue-800/80 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm">TACO</span>`;
    if (source === "TBCA") return `<span class="bg-purple-950/80 text-purple-300 border border-purple-800/80 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm">TBCA</span>`;
    if (source === "Rótulo Comercial") return `<span class="bg-amber-950/80 text-amber-300 border border-amber-800/80 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm">Rótulo</span>`;
    return `<span class="bg-red-950/80 text-red-400 border border-red-800/80 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm">Personalizado</span>`;
  };

  tableBody.innerHTML = foodsList
    .map(
      (f) => `
    <tr class="hover:bg-zinc-800/60 transition-colors group">
      <td class="py-3 px-4 font-bold text-white">
        <div class="text-white text-xs font-bold">${f.name}</div>
        ${f.brand ? `<div class="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider">${f.brand}</div>` : ""}
      </td>
      <td class="py-3 px-3 text-zinc-300 font-medium">${f.category || "Geral"}</td>
      <td class="py-3 px-3">${getSourceBadge(f.source)}</td>
      <td class="py-3 px-3 text-right text-zinc-400 font-mono">${f.baseQuantity || 100}g/ml</td>
      <td class="py-3 px-3 text-right font-black text-red-400">${Number(f.calories).toFixed(1)}</td>
      <td class="py-3 px-3 text-right font-bold text-zinc-200">${Number(f.protein).toFixed(1)}g</td>
      <td class="py-3 px-3 text-right font-bold text-zinc-200">${Number(f.carbohydrate).toFixed(1)}g</td>
      <td class="py-3 px-3 text-right font-bold text-zinc-200">${Number(f.lipid).toFixed(1)}g</td>
      <td class="py-3 px-3 text-right text-zinc-400">${Number(f.fiber || 0).toFixed(1)}g</td>
      <td class="py-3 px-3 text-right text-zinc-400">${Number(f.sodium || 0).toFixed(0)}mg</td>
      <td class="py-3 px-4 text-center">
        <div class="flex items-center justify-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
          <button
            onclick="quickAddFoodToDiet('${f.id || f.name}')"
            title="Adicionar à Dieta Ativa"
            class="p-1.5 bg-zinc-800 text-zinc-200 hover:bg-red-600 hover:text-white rounded-lg transition-colors border border-zinc-700 shadow-sm"
          >
            <i data-lucide="plus" class="w-3.5 h-3.5"></i>
          </button>
          ${f.source === "Rótulo Comercial" || f.source === "Meus Alimentos" ? `
            <button
              onclick="deleteCustomFood('${f.id || f.name}')"
              title="Excluir Alimento"
              class="p-1.5 bg-rose-950/80 text-rose-400 hover:bg-rose-600 hover:text-white rounded-lg transition-colors border border-rose-800/80 shadow-sm"
            >
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          ` : ""}
        </div>
      </td>
    </tr>
  `
    )
    .join("");

  if (window.lucide) lucide.createIcons();
}

// 4.3 Filtro por Botões de Fonte
function setFoodSourceFilter(source) {
  currentFoodSourceFilter = source;

  // Atualiza visual dos botões
  const buttons = document.querySelectorAll(".food-filter-btn");
  buttons.forEach((b) => {
    b.classList.remove("bg-slate-900", "text-white", "shadow-sm");
    b.classList.add("bg-slate-100", "text-slate-700");
  });

  const activeBtnId = source === "all" ? "filter-src-all" :
    source === "TACO" ? "filter-src-taco" :
    source === "TBCA" ? "filter-src-tbca" :
    source === "Rótulo Comercial" ? "filter-src-rotulos" : "filter-src-meus";

  const activeBtn = document.getElementById(activeBtnId);
  if (activeBtn) {
    activeBtn.classList.remove("bg-slate-100", "text-slate-700");
    activeBtn.classList.add("bg-slate-900", "text-white", "shadow-sm");
  }

  loadFoods();
}

function onFoodSearchInput() {
  loadFoods();
}

function onFoodCategoryChange() {
  loadFoods();
}

// 4.4 Controle do Modal de Alimentos
function openNewFoodModal() {
  const modal = document.getElementById("newFoodModal");
  if (modal) {
    modal.classList.remove("hidden");
    switchFoodModalTab("manual");
    updateFoodLabel100gPreview();
    if (window.lucide) lucide.createIcons();
  }
}

function closeNewFoodModal() {
  const modal = document.getElementById("newFoodModal");
  if (modal) modal.classList.add("hidden");
}

function switchFoodModalTab(tabId) {
  const manualTab = document.getElementById("modalTabContent-manual");
  const internetTab = document.getElementById("modalTabContent-internet");
  const btnManual = document.getElementById("modalTabBtn-manual");
  const btnInternet = document.getElementById("modalTabBtn-internet");

  if (tabId === "manual") {
    if (manualTab) manualTab.classList.remove("hidden");
    if (internetTab) internetTab.classList.add("hidden");
    if (btnManual) {
      btnManual.classList.add("border-emerald-600", "text-emerald-600");
      btnManual.classList.remove("border-transparent", "text-slate-500");
    }
    if (btnInternet) {
      btnInternet.classList.remove("border-emerald-600", "text-emerald-600");
      btnInternet.classList.add("border-transparent", "text-slate-500");
    }
  } else {
    if (manualTab) manualTab.classList.add("hidden");
    if (internetTab) internetTab.classList.remove("hidden");
    if (btnInternet) {
      btnInternet.classList.add("border-emerald-600", "text-emerald-600");
      btnInternet.classList.remove("border-transparent", "text-slate-500");
    }
    if (btnManual) {
      btnManual.classList.remove("border-emerald-600", "text-emerald-600");
      btnManual.classList.add("border-transparent", "text-slate-500");
    }
  }

  if (window.lucide) lucide.createIcons();
}

// 4.5 Live Preview da Regra de Três da Porção para 100g
function updateFoodLabel100gPreview() {
  const portion = parseFloat(document.getElementById("newFoodPortion")?.value) || 100;
  const kcal = parseFloat(document.getElementById("newFoodKcal")?.value) || 0;
  const protein = parseFloat(document.getElementById("newFoodProtein")?.value) || 0;
  const carb = parseFloat(document.getElementById("newFoodCarb")?.value) || 0;
  const lipid = parseFloat(document.getElementById("newFoodLipid")?.value) || 0;
  const fiber = parseFloat(document.getElementById("newFoodFiber")?.value) || 0;
  const sodium = parseFloat(document.getElementById("newFoodSodium")?.value) || 0;

  if (portion <= 0) return;
  const factor = 100 / portion;

  const k100 = (kcal * factor).toFixed(1);
  const p100 = (protein * factor).toFixed(1);
  const c100 = (carb * factor).toFixed(1);
  const l100 = (lipid * factor).toFixed(1);
  const f100 = (fiber * factor).toFixed(1);
  const s100 = (sodium * factor).toFixed(0);

  const previewEl = document.getElementById("label100gPreviewText");
  if (previewEl) {
    previewEl.innerText = `${k100} kcal • ${p100}g Prot • ${c100}g Carb • ${l100}g Lip • ${f100}g Fibra • ${s100}mg Sódio (por 100g)`;
  }
}

// 4.6 Salvar Novo Rótulo / Alimento com Regra de Três (saveCustomFood / handleSaveNewFood)
async function saveCustomFood(event) {
  if (event) event.preventDefault();

  const name = document.getElementById("newFoodName").value.trim();
  const brand = document.getElementById("newFoodBrand").value.trim();
  const category = document.getElementById("newFoodCategory").value;
  const source = document.getElementById("newFoodSource").value || "Rótulo Comercial";
  const portion = parseFloat(document.getElementById("newFoodPortion").value) || 100;

  const rawKcal = parseFloat(document.getElementById("newFoodKcal").value) || 0;
  const rawProtein = parseFloat(document.getElementById("newFoodProtein").value) || 0;
  const rawCarb = parseFloat(document.getElementById("newFoodCarb").value) || 0;
  const rawLipid = parseFloat(document.getElementById("newFoodLipid").value) || 0;
  const rawFiber = parseFloat(document.getElementById("newFoodFiber").value) || 0;
  const rawSodium = parseFloat(document.getElementById("newFoodSodium").value) || 0;

  if (!name) {
    alert("Por favor, preencha o nome do produto/alimento.");
    return;
  }

  if (portion <= 0) {
    alert("O tamanho da porção deve ser maior que zero.");
    return;
  }

  // Regra de três: Converte tudo para a base padrão de 100g
  const factor = 100 / portion;
  const calories = Number((rawKcal * factor).toFixed(1));
  const protein = Number((rawProtein * factor).toFixed(1));
  const carbohydrate = Number((rawCarb * factor).toFixed(1));
  const lipid = Number((rawLipid * factor).toFixed(1));
  const fiber = Number((rawFiber * factor).toFixed(1));
  const sodium = Number((rawSodium * factor).toFixed(1));

  const newFoodItem = {
    id: "cust_" + Date.now(),
    name: brand ? `${name} (${brand})` : name,
    brand: brand || "",
    category: category,
    source: source,
    baseQuantity: 100,
    calories: calories,
    protein: protein,
    carbohydrate: carbohydrate,
    lipid: lipid,
    fiber: fiber,
    sodium: sodium
  };

  await db.foods.put(newFoodItem);
  closeNewFoodModal();
  await loadFoods();

  alert(`✅ Alimento "${newFoodItem.name}" cadastrado com sucesso e convertido para base de 100g!`);
}

// Alias para compatibilidade com o form onsubmit
const handleSaveNewFood = saveCustomFood;

// 4.7 Excluir Alimento Personalizado
async function deleteCustomFood(idOrName) {
  if (!confirm(`Deseja realmente remover este alimento do banco de dados?`)) return;

  const item = await db.foods.where("id").equals(Number(idOrName)).first() || 
               await db.foods.where("name").equals(idOrName).first();
  if (item && item.id) {
    await db.foods.delete(item.id);
  } else {
    await db.foods.where("name").equals(idOrName).delete();
  }
  await loadFoods();
}

// 4.8 Adição Rápida de Alimento à Prescrição Ativa
async function quickAddFoodToDiet(idOrName) {
  const food = await db.foods.where("id").equals(Number(idOrName)).first() || 
               await db.foods.where("name").equals(idOrName).first();
  if (!food) return;

  selectedFoodItem = food;
  const searchInput = document.getElementById("prescriptionSearchInput");
  if (searchInput) searchInput.value = food.name;

  switchTab("prescription");
  alert(`Alimento "${food.name}" selecionado para a prescrição! Defina a refeição e a quantidade.`);
}

// 4.9 Buscar na Internet via Open Food Facts API (Busca por Código de Barras EAN-13 ou Texto)
async function searchOpenFoodFacts() {
  const input = document.getElementById("openFoodSearchInput")?.value.trim();
  const statusEl = document.getElementById("openFoodStatusMessage");
  const resultsContainer = document.getElementById("openFoodResultsContainer");

  if (!input) {
    alert("Digite um código de barras ou nome de produto comercial.");
    return;
  }

  if (statusEl) {
    statusEl.classList.remove("hidden", "text-rose-600", "text-emerald-600");
    statusEl.classList.add("text-amber-600");
    statusEl.innerHTML = `<span class="inline-flex items-center gap-1.5">⏳ Consultando base global do Open Food Facts...</span>`;
  }

  if (resultsContainer) resultsContainer.innerHTML = "";

  try {
    const isBarcode = /^\d{8,14}$/.test(input);
    let products = [];

    if (isBarcode) {
      // Consulta direta por código de barras
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(input)}.json`);
      const data = await res.json();
      if (data.status === 1 && data.product) {
        products = [data.product];
      }
    } else {
      // Consulta por termo de busca
      const res = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(input)}&search_simple=1&action=process&json=1&page_size=6`);
      const data = await res.json();
      if (data.products && data.products.length > 0) {
        products = data.products;
      }
    }

    if (products.length === 0) {
      if (statusEl) {
        statusEl.classList.remove("text-amber-600");
        statusEl.classList.add("text-rose-600");
        statusEl.innerHTML = `❌ Nenhum produto encontrado para "${input}". Tente o nome da marca ou insira manualmente.`;
      }
      return;
    }

    if (statusEl) {
      statusEl.classList.remove("text-amber-600");
      statusEl.classList.add("text-emerald-600");
      statusEl.innerHTML = `✅ ${products.length} produto(s) encontrado(s) no Open Food Facts:`;
    }

    // Renderizar lista de produtos encontrados
    if (resultsContainer) {
      resultsContainer.innerHTML = products
        .map((p) => {
          const name = p.product_name || p.product_name_pt || "Produto sem nome";
          const brand = p.brands || "";
          const nutriments = p.nutriments || {};
          const kcal = nutriments["energy-kcal_100g"] || nutriments["energy-kcal"] || (nutriments["energy_100g"] ? Math.round(nutriments["energy_100g"] / 4.184) : 0);
          const prot = nutriments["proteins_100g"] || nutriments["proteins"] || 0;
          const carb = nutriments["carbohydrates_100g"] || nutriments["carbohydrates"] || 0;
          const fat = nutriments["fat_100g"] || nutriments["fat"] || 0;
          const fiber = nutriments["fiber_100g"] || nutriments["fiber"] || 0;
          const sodium = nutriments["sodium_100g"] ? (nutriments["sodium_100g"] * 1000) : 0;
          const imgUrl = p.image_front_small_url || p.image_thumb_url || "";

          // JSON stringificado para importação
          const productPayload = encodeURIComponent(JSON.stringify({
            name, brand, kcal, prot, carb, fat, fiber, sodium, categories: p.categories || ""
          }));

          return `
          <div class="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl flex items-center justify-between gap-3 hover:border-red-600/60 transition-colors shadow-card-dark text-white">
            <div class="flex items-center gap-3 min-w-0">
              ${imgUrl ? `<img src="${imgUrl}" class="w-10 h-10 object-contain rounded-lg bg-zinc-900 border border-zinc-800 shrink-0">` : `<div class="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center text-zinc-400 font-bold shrink-0">📦</div>`}
              <div class="min-w-0">
                <h4 class="font-bold text-white truncate text-xs">${name}</h4>
                <p class="text-[10px] text-zinc-400 font-medium">${brand ? `Marca: ${brand} • ` : ""}Base 100g</p>
                <div class="flex gap-2 text-[10px] text-zinc-300 font-mono mt-0.5">
                  <span class="text-red-400 font-bold">${Number(kcal).toFixed(0)} kcal</span>
                  <span>P: ${Number(prot).toFixed(1)}g</span>
                  <span>C: ${Number(carb).toFixed(1)}g</span>
                  <span>G: ${Number(fat).toFixed(1)}g</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onclick="importOpenFoodProduct('${productPayload}')"
              class="bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-bold px-3 py-1.5 rounded-xl text-[11px] shrink-0 shadow-md shadow-red-950/40 flex items-center gap-1 transition-all"
            >
              <i data-lucide="download" class="w-3.5 h-3.5"></i> Importar
            </button>
          </div>
        `;
        })
        .join("");

      if (window.lucide) lucide.createIcons();
    }
  } catch (error) {
    console.error("Open Food Facts API error:", error);
    if (statusEl) {
      statusEl.classList.remove("text-amber-600");
      statusEl.classList.add("text-rose-600");
      statusEl.innerHTML = `❌ Erro ao consultar a API: ${error.message}`;
    }
  }
}

// 4.10 Importar Produto do Open Food Facts para o Formulário Manual
function importOpenFoodProduct(encodedJson) {
  try {
    const data = JSON.parse(decodeURIComponent(encodedJson));

    document.getElementById("newFoodName").value = data.name || "";
    document.getElementById("newFoodBrand").value = data.brand || "";
    document.getElementById("newFoodSource").value = "Rótulo Comercial";
    document.getElementById("newFoodPortion").value = 100; // API já entrega na base de 100g!
    document.getElementById("newFoodKcal").value = Number(data.kcal || 0).toFixed(1);
    document.getElementById("newFoodProtein").value = Number(data.prot || 0).toFixed(1);
    document.getElementById("newFoodCarb").value = Number(data.carb || 0).toFixed(1);
    document.getElementById("newFoodLipid").value = Number(data.fat || 0).toFixed(1);
    document.getElementById("newFoodFiber").value = Number(data.fiber || 0).toFixed(1);
    document.getElementById("newFoodSodium").value = Number(data.sodium || 0).toFixed(0);

    // Seleciona categoria inteligente aproximada
    const catSelect = document.getElementById("newFoodCategory");
    const rawCat = (data.categories || "").toLowerCase();
    if (rawCat.includes("dairy") || rawCat.includes("lait") || rawCat.includes("leite") || rawCat.includes("iogurte") || rawCat.includes("queijo")) {
      catSelect.value = "Laticínios";
    } else if (rawCat.includes("protein") || rawCat.includes("whey") || rawCat.includes("supplement")) {
      catSelect.value = "Suplementos";
    } else if (rawCat.includes("bread") || rawCat.includes("pain") || rawCat.includes("pao")) {
      catSelect.value = "Pães";
    } else if (rawCat.includes("meat") || rawCat.includes("viande") || rawCat.includes("carne")) {
      catSelect.value = "Carnes e Aves";
    }

    switchFoodModalTab("manual");
    updateFoodLabel100gPreview();
    alert(`Produto "${data.name}" importado do Open Food Facts! Revise e clique em "Salvar no Dexie.js".`);
  } catch (error) {
    console.error("Erro ao importar produto:", error);
    alert("Erro ao processar dados do produto.");
  }
}


// =========================================================================
// 5. MÓDULO 04: AVALIAÇÃO ANTROPOMÉTRICA & ESTADO BIOMÉTRICO
// =========================================================================

// =========================================================================
// 5. MÓDULO 04: AVALIAÇÃO ANTROPOMÉTRICA & ESTADO BIOMÉTRICO
// =========================================================================

async function loadEvaluationForPatient(patientId = activePatientId) {
  const p = await db.patients.get(patientId);
  if (!p) return;

  const currentW = p.currentWeight || p.usualWeight || 70.0;

  // 1. Preenche Dados Cadastrais Biométricos
  if (document.getElementById("evalGender")) document.getElementById("evalGender").value = p.gender || "Masculino";
  if (document.getElementById("evalAge")) document.getElementById("evalAge").value = p.age || 30;
  if (document.getElementById("evalHeight")) document.getElementById("evalHeight").value = p.height || 1.70;
  if (document.getElementById("evalWeight")) document.getElementById("evalWeight").value = currentW;
  if (document.getElementById("evalActivityFactor")) document.getElementById("evalActivityFactor").value = p.activityFactor || 1.42;

  // 2. Busca histórico ou última medição no Dexie
  const evals = await db.assessments.where("patientId").equals(patientId).toArray();
  evals.sort((a, b) => new Date(b.date) - new Date(a.date));
  const latest = evals[0];

  if (latest) {
    if (document.getElementById("skChest") && latest.skChest !== undefined) document.getElementById("skChest").value = latest.skChest;
    if (document.getElementById("skAxillary") && latest.skAxillary !== undefined) document.getElementById("skAxillary").value = latest.skAxillary;
    if (document.getElementById("skTriceps") && latest.skTriceps !== undefined) document.getElementById("skTriceps").value = latest.skTriceps;
    if (document.getElementById("skBiceps") && latest.skBiceps !== undefined) document.getElementById("skBiceps").value = latest.skBiceps;
    if (document.getElementById("skSubscapular") && latest.skSubscapular !== undefined) document.getElementById("skSubscapular").value = latest.skSubscapular;
    if (document.getElementById("skAbdominal") && latest.skAbdominal !== undefined) document.getElementById("skAbdominal").value = latest.skAbdominal;
    if (document.getElementById("skSuprailiac") && latest.skSuprailiac !== undefined) document.getElementById("skSuprailiac").value = latest.skSuprailiac;
    if (document.getElementById("skThigh") && latest.skThigh !== undefined) document.getElementById("skThigh").value = latest.skThigh;
    if (document.getElementById("skCalfFold") && latest.skCalfFold !== undefined) document.getElementById("skCalfFold").value = latest.skCalfFold;
    
    if (document.getElementById("circWaist") && latest.waist !== undefined) document.getElementById("circWaist").value = latest.waist;
    if (document.getElementById("circHip") && latest.hip !== undefined) document.getElementById("circHip").value = latest.hip;
    if (document.getElementById("circAbdomen") && latest.circAbdomen !== undefined) document.getElementById("circAbdomen").value = latest.circAbdomen;
    if (document.getElementById("circChest") && latest.circChest !== undefined) document.getElementById("circChest").value = latest.circChest;
    if (document.getElementById("circArmRelaxed") && latest.circArmRelaxed !== undefined) document.getElementById("circArmRelaxed").value = latest.circArmRelaxed;
    if (document.getElementById("circArm") && latest.arm !== undefined) document.getElementById("circArm").value = latest.arm;
    if (document.getElementById("circForearm") && latest.circForearm !== undefined) document.getElementById("circForearm").value = latest.circForearm;
    if (document.getElementById("circThigh") && latest.circThigh !== undefined) document.getElementById("circThigh").value = latest.circThigh;
    if (document.getElementById("circCalf") && latest.calf !== undefined) document.getElementById("circCalf").value = latest.calf;
    if (document.getElementById("circNeck") && latest.circNeck !== undefined) document.getElementById("circNeck").value = latest.circNeck;
    if (document.getElementById("evalTargetFatPercent") && latest.targetBF !== undefined) document.getElementById("evalTargetFatPercent").value = latest.targetBF;
  } else {
    // Paciente novo sem medições prévias: define valores padrão coerentes com o sexo e altura
    const isM = (p.gender || "Masculino") === "Masculino";
    if (document.getElementById("skChest")) document.getElementById("skChest").value = isM ? 8 : 12;
    if (document.getElementById("skAxillary")) document.getElementById("skAxillary").value = isM ? 10 : 14;
    if (document.getElementById("skTriceps")) document.getElementById("skTriceps").value = isM ? 10 : 16;
    if (document.getElementById("skBiceps")) document.getElementById("skBiceps").value = isM ? 5 : 8;
    if (document.getElementById("skSubscapular")) document.getElementById("skSubscapular").value = isM ? 12 : 15;
    if (document.getElementById("skAbdominal")) document.getElementById("skAbdominal").value = isM ? 18 : 20;
    if (document.getElementById("skSuprailiac")) document.getElementById("skSuprailiac").value = isM ? 15 : 18;
    if (document.getElementById("skThigh")) document.getElementById("skThigh").value = isM ? 12 : 22;
    if (document.getElementById("skCalfFold")) document.getElementById("skCalfFold").value = isM ? 8 : 12;

    if (document.getElementById("circWaist")) document.getElementById("circWaist").value = Math.round((p.height || 1.70) * (isM ? 48 : 44));
    if (document.getElementById("circHip")) document.getElementById("circHip").value = Math.round((p.height || 1.70) * (isM ? 54 : 58));
    if (document.getElementById("circAbdomen")) document.getElementById("circAbdomen").value = Math.round((p.height || 1.70) * (isM ? 50 : 46));
    if (document.getElementById("circChest")) document.getElementById("circChest").value = Math.round((p.height || 1.70) * (isM ? 58 : 52));
    if (document.getElementById("circArmRelaxed")) document.getElementById("circArmRelaxed").value = isM ? 32 : 26;
    if (document.getElementById("circArm")) document.getElementById("circArm").value = isM ? 35 : 28;
    if (document.getElementById("circForearm")) document.getElementById("circForearm").value = isM ? 29 : 24;
    if (document.getElementById("circThigh")) document.getElementById("circThigh").value = isM ? 58 : 55;
    if (document.getElementById("circCalf")) document.getElementById("circCalf").value = isM ? 37 : 34;
    if (document.getElementById("circNeck")) document.getElementById("circNeck").value = isM ? 39 : 34;
    if (document.getElementById("evalTargetFatPercent")) document.getElementById("evalTargetFatPercent").value = isM ? 10.0 : 18.0;
  }

  updateEvaluationCalculations();
}

async function onEvaluationPatientInput() {
  const weight = parseFloat(document.getElementById("evalWeight")?.value);
  const height = parseFloat(document.getElementById("evalHeight")?.value);
  const age = parseInt(document.getElementById("evalAge")?.value, 10);
  const gender = document.getElementById("evalGender")?.value;
  const actFactor = parseFloat(document.getElementById("evalActivityFactor")?.value);

  const p = await db.patients.get(activePatientId);
  if (p) {
    if (!isNaN(weight) && weight > 0) {
      p.currentWeight = weight;
      p.usualWeight = weight;
    }
    if (!isNaN(height) && height > 0) p.height = height;
    if (!isNaN(age) && age > 0) p.age = age;
    if (gender) p.gender = gender;
    if (!isNaN(actFactor) && actFactor > 0) p.activityFactor = actFactor;
    
    // Recalcula peso alvo baseado no novo peso
    const autoTarget = calculateAutoTargetWeight({
      patient: p,
      weight: p.currentWeight,
      objective: p.objective
    });
    p.targetWeight = autoTarget;

    await db.patients.put(p);

    // Atualiza cabeçalho do paciente ativo
    const hInfo = document.getElementById("headerPatientInfo");
    if (hInfo) hInfo.innerText = `${p.age} anos • ${p.height} m • ${p.currentWeight} kg`;

    // Atualiza peso habitual e meta na Anamnese
    const anamUsual = document.getElementById("anamneseUsualWeight");
    if (anamUsual) anamUsual.value = p.currentWeight;

    const anamTarget = document.getElementById("anamneseTargetWeight");
    if (anamTarget) anamTarget.value = autoTarget;
  }

  updateEvaluationCalculations();
  if (typeof updateDashboardAndRadar === "function") await updateDashboardAndRadar(activePatientId);
}

function attachEvaluationTriggers() {
  const inputs = [
    "evalWeight", "evalHeight", "evalAge", "evalGender", "evalActivityFactor", "evalTargetFatPercent",
    "skChest", "skAxillary", "skTriceps", "skBiceps", "skSubscapular", "skAbdominal", "skSuprailiac", "skThigh", "skCalfFold",
    "circWaist", "circHip", "circAbdomen", "circChest", "circArmRelaxed", "circArm", "circForearm", "circThigh", "circCalf", "circNeck"
  ];

  inputs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", updateEvaluationCalculations);
      el.addEventListener("change", updateEvaluationCalculations);
    }
  });

  // Reatividade em tempo real da Anamnese para a Avaliação
  const anamneseInputs = [
    "anamneseNeatRoutine", "anamneseWorkoutFrequency", "anamneseWorkoutIntensity", "anamneseSleepHours", "anamneseUsualWeight"
  ];
  anamneseInputs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", () => { if (!_isLoadingAnamnese) calculateSuggestedFA(true); });
      el.addEventListener("input", () => { if (!_isLoadingAnamnese) calculateSuggestedFA(true); });
    }
  });

}

function openNewAssessmentModal() {
  const weight = parseFloat(document.getElementById("evalWeight")?.value) || 70.0;
  const bodyFatText = document.getElementById("resBodyFat")?.innerText || "15%";
  const leanMassText = document.getElementById("resLeanMass")?.innerText || "55 kg";
  const fatMassText = document.getElementById("resFatMass")?.innerText || "15 kg";
  const waist = parseFloat(document.getElementById("circWaist")?.value) || 80.0;
  const hip = parseFloat(document.getElementById("circHip")?.value) || 98.0;
  const abdomen = parseFloat(document.getElementById("circAbdomen")?.value) || 88.0;
  const arm = parseFloat(document.getElementById("circArm")?.value) || 32.0;
  const thigh = parseFloat(document.getElementById("circThigh")?.value) || 56.0;

  if (document.getElementById("evalModalDate")) document.getElementById("evalModalDate").value = new Date().toISOString().split("T")[0];
  if (document.getElementById("evalModalWeight")) document.getElementById("evalModalWeight").value = weight;
  if (document.getElementById("evalModalFatPercent")) document.getElementById("evalModalFatPercent").value = parseFloat(bodyFatText) || 15.0;
  if (document.getElementById("evalModalLeanMass")) document.getElementById("evalModalLeanMass").value = parseFloat(leanMassText) || 55.0;
  if (document.getElementById("evalModalFatMass")) document.getElementById("evalModalFatMass").value = parseFloat(fatMassText) || 15.0;
  if (document.getElementById("evalModalWaist")) document.getElementById("evalModalWaist").value = waist;
  if (document.getElementById("evalModalHip")) document.getElementById("evalModalHip").value = hip;
  if (document.getElementById("evalModalAbdomen")) document.getElementById("evalModalAbdomen").value = abdomen;
  if (document.getElementById("evalModalArm")) document.getElementById("evalModalArm").value = arm;
  if (document.getElementById("evalModalThigh")) document.getElementById("evalModalThigh").value = thigh;

  const modal = document.getElementById("newAssessmentModal");
  if (modal) modal.classList.remove("hidden");
}

function closeNewAssessmentModal() {
  const modal = document.getElementById("newAssessmentModal");
  if (modal) modal.classList.add("hidden");
}

async function handleSaveNewAssessment(event) {
  event.preventDefault();

  const date = document.getElementById("evalModalDate").value || new Date().toISOString().split("T")[0];
  const weight = parseFloat(document.getElementById("evalModalWeight").value) || 70.0;
  const fatPercent = parseFloat(document.getElementById("evalModalFatPercent").value) || 15.0;
  const leanMass = parseFloat(document.getElementById("evalModalLeanMass").value) || 55.0;
  const fatMass = parseFloat(document.getElementById("evalModalFatMass").value) || 15.0;
  const waist = parseFloat(document.getElementById("evalModalWaist").value) || 80.0;
  const hip = parseFloat(document.getElementById("evalModalHip")?.value) || 98.0;
  const circAbdomen = parseFloat(document.getElementById("evalModalAbdomen")?.value) || 88.0;
  const arm = parseFloat(document.getElementById("evalModalArm").value) || 32.0;
  const circThigh = parseFloat(document.getElementById("evalModalThigh")?.value) || 56.0;

  const newAssessment = {
    id: `eval_${activePatientId}_${Date.now()}`,
    patientId: activePatientId,
    date,
    weight,
    fatPercent,
    leanMass,
    fatMass,
    waist,
    hip,
    circAbdomen,
    arm,
    circThigh,
    // Dobras cutâneas (se preenchidas na aba Avaliação)
    skChest:       parseFloat(document.getElementById("skChest")?.value)       || 0,
    skAxillary:    parseFloat(document.getElementById("skAxillary")?.value)    || 0,
    skTriceps:     parseFloat(document.getElementById("skTriceps")?.value)     || 0,
    skBiceps:      parseFloat(document.getElementById("skBiceps")?.value)      || 0,
    skSubscapular: parseFloat(document.getElementById("skSubscapular")?.value) || 0,
    skAbdominal:   parseFloat(document.getElementById("skAbdominal")?.value)   || 0,
    skSuprailiac:  parseFloat(document.getElementById("skSuprailiac")?.value)  || 0,
    skThigh:       parseFloat(document.getElementById("skThigh")?.value)       || 0,
    skCalfFold:    parseFloat(document.getElementById("skCalfFold")?.value)    || 0,
    // Circunferências extras da aba Avaliação
    circChest:      parseFloat(document.getElementById("circChest")?.value)     || 0,
    circArmRelaxed: parseFloat(document.getElementById("circArmRelaxed")?.value)|| 0,
    circForearm:    parseFloat(document.getElementById("circForearm")?.value)   || 0,
    circCalf:       parseFloat(document.getElementById("circCalf")?.value)      || 0,
    circNeck:       parseFloat(document.getElementById("circNeck")?.value)      || 0,
    targetBF:       parseFloat(document.getElementById("evalTargetFatPercent")?.value) || 10.0
  };

  await db.assessments.put(newAssessment);

  // Atualiza peso atual do paciente no perfil
  const p = await db.patients.get(activePatientId);
  if (p) {
    p.currentWeight = weight;
    p.usualWeight = weight;
    await db.patients.put(p);
    
    const hInfo = document.getElementById("headerPatientInfo");
    if (hInfo) hInfo.innerText = `${p.age} anos • ${p.height} m • ${p.currentWeight} kg`;

    const anamUsual = document.getElementById("anamneseUsualWeight");
    if (anamUsual) anamUsual.value = weight;
  }

  // Atualiza o input de peso da tela
  if (document.getElementById("evalWeight")) document.getElementById("evalWeight").value = weight;

  closeNewAssessmentModal();
  updateEvaluationCalculations();
  await loadAssessmentsAndRenderCharts(activePatientId);
  await updateDashboardAndRadar(activePatientId);

  alert("✅ Avaliação Antropométrica salva e gráficos de evolução atualizados com sucesso!");
  await savePatientToCloud(activePatientId);
}

async function deleteAssessment(id) {
  if (!confirm("Deseja realmente excluir esta medição do histórico?")) return;
  await db.assessments.delete(id);
  await loadAssessmentsAndRenderCharts(activePatientId);
  await updateDashboardAndRadar(activePatientId);
}

function updateEvaluationCalculations() {
  const weight = parseFloat(document.getElementById("evalWeight")?.value) || 70.0;
  const height = parseFloat(document.getElementById("evalHeight")?.value) || 1.70;
  const age = parseFloat(document.getElementById("evalAge")?.value) || 30;
  const gender = document.getElementById("evalGender")?.value || "Masculino";
  const actFactor = parseFloat(document.getElementById("evalActivityFactor")?.value) || 1.42;
  const targetBF = parseFloat(document.getElementById("evalTargetFatPercent")?.value) || 10.0;

  const skinfolds = {
    chest: parseFloat(document.getElementById("skChest")?.value) || 5,
    axillary: parseFloat(document.getElementById("skAxillary")?.value) || 9,
    triceps: parseFloat(document.getElementById("skTriceps")?.value) || 8,
    biceps: parseFloat(document.getElementById("skBiceps")?.value) || 4,
    subscapular: parseFloat(document.getElementById("skSubscapular")?.value) || 10,
    abdominal: parseFloat(document.getElementById("skAbdominal")?.value) || 25,
    suprailiac: parseFloat(document.getElementById("skSuprailiac")?.value) || 22,
    thigh: parseFloat(document.getElementById("skThigh")?.value) || 10,
    calfFold: parseFloat(document.getElementById("skCalfFold")?.value) || 6,
  };

  const waist = parseFloat(document.getElementById("circWaist")?.value) || 80;
  const hip = parseFloat(document.getElementById("circHip")?.value) || 98;
  const abdomen = parseFloat(document.getElementById("circAbdomen")?.value) || 85;
  const arm = parseFloat(document.getElementById("circArm")?.value) || 35;
  const calf = parseFloat(document.getElementById("circCalf")?.value) || 37;

  const bodyComp = calculateBodyComposition(gender, age, weight, height, skinfolds);
  const imcData = calculateIMC(weight, height);
  const tmbData = calculateTMB(gender, age, weight, height, bodyComp.leanMassKg);
  const getKcal = calculateGET(tmbData.tmb, actFactor);
  const indices = calculateAnthropometricIndices(waist, hip, height, weight, bodyComp.leanMassKg, gender, age, arm, skinfolds.triceps, calf);
  const nutriAx = calculateNutriAxIndex(bodyComp.bodyFatPercent, bodyComp.ffmi, 1.0, indices.rcEst, imcData.imc, indices.muscleScore, age);

  // 1. Atualização do Label Dinâmico de FA e Energéticos
  if (document.getElementById("labelEvalFA")) document.getElementById("labelEvalFA").innerText = actFactor.toFixed(2);
  if (document.getElementById("resTmb")) document.getElementById("resTmb").innerText = tmbData.tmb;
  if (document.getElementById("resGet")) document.getElementById("resGet").innerText = getKcal;

  // Comparativo Multi-Métodos de TMB
  if (typeof calculateTMBMultiMethod === "function") {
    const multi = calculateTMBMultiMethod(gender, age, weight, height, bodyComp.leanMassKg);
    if (document.getElementById("tmbKatchVal")) document.getElementById("tmbKatchVal").innerText = `${multi.katch} kcal`;
    if (document.getElementById("tmbCunninghamVal")) document.getElementById("tmbCunninghamVal").innerText = `${multi.cunningham} kcal`;
    if (document.getElementById("tmbMifflinVal")) document.getElementById("tmbMifflinVal").innerText = `${multi.mifflin} kcal`;
    if (document.getElementById("tmbHarrisVal")) document.getElementById("tmbHarrisVal").innerText = `${multi.harris} kcal`;
  }

  // 2. Alvo Calórico Dinâmico pelo Objetivo do Paciente e Projeção Preditiva de Metas (Aba 17)
  const obj = document.getElementById("anamneseObjective")?.value || "Perda de peso";
  let caloricTarget = getKcal;
  if (obj.toLowerCase().includes("perda") || obj.toLowerCase().includes("déficit") || obj.toLowerCase().includes("definir")) {
    caloricTarget = Math.round(getKcal - 468);
  } else if (obj.toLowerCase().includes("hipertrofia") || obj.toLowerCase().includes("massa") || obj.toLowerCase().includes("superávit")) {
    caloricTarget = Math.round(getKcal + 350);
  } else {
    caloricTarget = Math.round(getKcal);
  }

  if (document.getElementById("resCaloricTarget")) {
    document.getElementById("resCaloricTarget").innerText = caloricTarget;
  }

  const proj = calculateGoalProjection(weight, bodyComp.bodyFatPercent, targetBF, getKcal, caloricTarget);

  if (document.getElementById("projStatusBadge")) document.getElementById("projStatusBadge").innerText = proj.statusBadge;
  if (document.getElementById("projTargetWeight")) document.getElementById("projTargetWeight").innerText = `${proj.targetWeightKg} kg`;
  if (document.getElementById("anamneseTargetWeight") && proj.targetWeightKg > 0) {
    document.getElementById("anamneseTargetWeight").value = proj.targetWeightKg;
  }
  if (document.getElementById("projWeightDelta")) {
    document.getElementById("projWeightDelta").innerText = proj.fatToLoseKg > 0 ? `-${proj.fatToLoseKg} kg` : `+${Math.abs(proj.fatToLoseKg)} kg`;
  }
  if (document.getElementById("projFatToLose")) document.getElementById("projFatToLose").innerText = `${Math.abs(proj.fatToLoseKg)} kg`;
  if (document.getElementById("projDailyDeficit")) {
    document.getElementById("projDailyDeficit").innerText = proj.dailyDeficitKcal > 0 ? `-${proj.dailyDeficitKcal} kcal` : `+${Math.abs(proj.dailyDeficitKcal)} kcal`;
  }
  if (document.getElementById("projWeeklyRate")) document.getElementById("projWeeklyRate").innerText = `~${proj.weeklyRateKg} kg/sem`;
  if (document.getElementById("projTimeEstimate")) {
    document.getElementById("projTimeEstimate").innerText = proj.weeksNeeded > 0 ? `${proj.weeksNeeded} semanas` : "0 semanas";
  }
  if (document.getElementById("projMonthsEstimate")) {
    document.getElementById("projMonthsEstimate").innerText = proj.monthsNeeded > 0 ? `~${proj.monthsNeeded} meses` : "Meta atingida";
  }
  if (document.getElementById("projStatusText")) document.getElementById("projStatusText").innerText = proj.status;

  // 3. Composição Corporal & IMC com Classificação
  if (document.getElementById("resBodyFat")) document.getElementById("resBodyFat").innerText = `${bodyComp.bodyFatPercent}%`;
  if (document.getElementById("resLeanMass")) document.getElementById("resLeanMass").innerText = `${bodyComp.leanMassKg} kg`;
  if (document.getElementById("resFatMass")) document.getElementById("resFatMass").innerText = `${bodyComp.fatMassKg} kg`;
  if (document.getElementById("resImc")) document.getElementById("resImc").innerText = imcData.imc;
  if (document.getElementById("resImcClass")) document.getElementById("resImcClass").innerText = imcData.classification;

  // 4. Índices Antropométricos Avançados & Risco Cardiometabólico
  if (document.getElementById("resRcq")) document.getElementById("resRcq").innerText = indices.rcq;
  if (document.getElementById("resRcqClass")) document.getElementById("resRcqClass").innerText = indices.rcqClassification;
  if (document.getElementById("resRcEst")) document.getElementById("resRcEst").innerText = indices.rcEst;
  if (document.getElementById("resRcEstClass")) document.getElementById("resRcEstClass").innerText = indices.rcEstClassification;
  
  if (document.getElementById("resConicity")) document.getElementById("resConicity").innerText = indices.conicityIndex || "1.18";
  if (document.getElementById("resConicityClass")) document.getElementById("resConicityClass").innerText = indices.conicityClassification || "Adequado";

  if (document.getElementById("resFfmi")) document.getElementById("resFfmi").innerText = `${bodyComp.ffmi}`;
  if (document.getElementById("resFfmiClass")) {
    const ffmiClass = bodyComp.ffmi >= 25 ? "Alto / Hipertrofia" : bodyComp.ffmi >= 20 ? "Adequado / Normal" : "Baixo";
    document.getElementById("resFfmiClass").innerText = ffmiClass;
  }
  
  if (document.getElementById("resAmbc")) document.getElementById("resAmbc").innerText = `${indices.armMuscularArea} cm²`;
  if (document.getElementById("resAmbcClass")) {
    const ambClass = indices.armMuscularArea > 40 ? "Elevada" : indices.armMuscularArea >= 25 ? "Adequada" : "Reduzida";
    document.getElementById("resAmbcClass").innerText = ambClass;
  }

  if (document.getElementById("resMme")) document.getElementById("resMme").innerText = `${indices.skeletalMuscleMassKg} kg`;
  if (document.getElementById("resMmePercent")) {
    const pct = weight > 0 ? ((indices.skeletalMuscleMassKg / weight) * 100).toFixed(1) : 0;
    document.getElementById("resMmePercent").innerText = `${pct}% Peso`;
  }

  // 5. Cards de Diagnóstico Antropométrico & Legendas de Atenção
  const alertsContainer = document.getElementById("anthropometricAlertsContainer");
  if (alertsContainer && typeof getAnthropometricClinicalAlerts === "function") {
    const anthroAlerts = getAnthropometricClinicalAlerts(indices, bodyComp, gender);
    alertsContainer.innerHTML = anthroAlerts.map(a => {
      const isRisk = a.type === "risk";
      const isWarning = a.type === "warning";
      const borderClass = isRisk ? "border-rose-800/80 bg-rose-950/30" :
                          isWarning ? "border-amber-800/80 bg-amber-950/30" :
                          "border-zinc-800 bg-zinc-950/80";
      const badgeClass = isRisk ? "bg-rose-600 text-white" :
                         isWarning ? "bg-amber-500 text-zinc-950 font-black" :
                         "bg-zinc-800 text-zinc-300 border border-zinc-700";
      const titleClass = isRisk ? "text-rose-400" : isWarning ? "text-amber-400" : "text-white";
      const icon = isRisk ? "alert-circle" : isWarning ? "alert-triangle" : "check-circle";

      return `
        <div class="p-4 rounded-2xl border ${borderClass} shadow-sm space-y-2 text-xs">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <i data-lucide="${icon}" class="w-4 h-4 ${isRisk ? 'text-rose-500' : isWarning ? 'text-amber-500' : 'text-zinc-400'} shrink-0"></i>
              <h4 class="font-bold ${titleClass} text-xs">${a.title}</h4>
            </div>
            <span class="${badgeClass} text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 uppercase tracking-tight">${a.badge}</span>
          </div>
          <p class="text-[11px] text-zinc-300 leading-snug">${a.message}</p>
          <div class="pt-1.5 border-t border-zinc-800/80 text-[11px] text-zinc-400">
            <strong class="text-white block text-[10px] uppercase tracking-wider mb-0.5">🎯 Conduta Sugerida:</strong>
            ${a.recommendation}
          </div>
        </div>
      `;
    }).join("");
  }

  // 6. Propaga peso e cálculos para recalcular a densidade g/kg na Prescrição
  renderPrescriptionTotals();
  if (window.lucide) lucide.createIcons();
}

// 6. Prescription Autocomplete & Meal Builder
async function handleFoodSearchAutocomplete(val) {
  const dropdown = document.getElementById("foodSearchDropdown");
  if (!dropdown) return;

  if (!val || val.length < 2) {
    dropdown.classList.add("hidden");
    return;
  }

  const allFoods = await db.foods.toArray();
  const searchVal = val.toLowerCase();
  const matches = allFoods.filter((f) => 
    (f.name && f.name.toLowerCase().includes(searchVal)) ||
    (f.brand && f.brand.toLowerCase().includes(searchVal)) ||
    (f.category && f.category.toLowerCase().includes(searchVal))
  ).slice(0, 10);

  if (matches.length === 0) {
    dropdown.classList.add("hidden");
    return;
  }

  dropdown.innerHTML = matches
    .map(
      (f) => `
    <button type="button" onclick="selectPrescriptionFood('${f.id}')" class="w-full text-left p-3 hover:bg-zinc-800 border-b border-zinc-800 flex justify-between items-center text-xs transition-colors group">
      <div>
        <span class="font-bold text-white group-hover:text-red-400 transition-colors block">${f.name}</span>
        <span class="text-[10px] text-zinc-400 font-medium">${f.category || ""} ${f.brand ? `• ${f.brand}` : ""}</span>
      </div>
      <div class="text-right font-mono">
        <span class="text-xs font-black text-red-400 block">${Math.round(f.calories)} kcal</span>
        <span class="text-[10px] text-zinc-400">P:${f.protein}g | C:${f.carbohydrate}g</span>
      </div>
    </button>
  `
    )
    .join("");

  dropdown.classList.remove("hidden");
}

async function selectPrescriptionFood(id) {
  const numId = Number(id);
  const food = (!isNaN(numId) ? await db.foods.get(numId) : null) || await db.foods.get(id) || await db.foods.where("name").equals(id).first();
  if (!food) return;
  selectedFoodItem = food;

  const input = document.getElementById("prescriptionSearchInput");
  if (input) input.value = food.name;

  const dropdown = document.getElementById("foodSearchDropdown");
  if (dropdown) dropdown.classList.add("hidden");

  // Auto-seleciona unidade inteligente sugerida
  const unitSelect = document.getElementById("prescriptionUnitSelect");
  const qtyInput = document.getElementById("prescriptionQtyInput");
  const nameLow = food.name.toLowerCase();

  if (unitSelect && qtyInput) {
    if (nameLow.includes("ovo") || nameLow.includes("banana") || nameLow.includes("maçã") || nameLow.includes("pão francês")) {
      unitSelect.value = "unid";
      qtyInput.value = "2";
    } else if (nameLow.includes("pão de forma") || nameLow.includes("queijo") || nameLow.includes("fatia")) {
      unitSelect.value = "fatia";
      qtyInput.value = "2";
    } else if (nameLow.includes("whey") || nameLow.includes("albumina") || nameLow.includes("creatina")) {
      unitSelect.value = "scoop";
      qtyInput.value = "1";
    } else if (nameLow.includes("arroz") || nameLow.includes("feijão") || nameLow.includes("azeite") || nameLow.includes("pasta de amendoim") || nameLow.includes("aveia")) {
      unitSelect.value = "col_sopa";
      qtyInput.value = "3";
    } else if (nameLow.includes("filé") || nameLow.includes("file") || nameLow.includes("bife") || nameLow.includes("frango") || nameLow.includes("tilápia")) {
      unitSelect.value = "file";
      qtyInput.value = "1";
    } else if (nameLow.includes("leite") || nameLow.includes("iogurte")) {
      unitSelect.value = "copo";
      qtyInput.value = "1";
    } else {
      unitSelect.value = "g";
      qtyInput.value = "100";
    }
  }

  updatePrescriptionLivePreview();
}

function updatePrescriptionLivePreview() {
  const previewText = document.getElementById("prescriptionLivePreviewText");
  const previewMacros = document.getElementById("prescriptionLivePreviewMacros");
  if (!previewText || !previewMacros) return;

  if (!selectedFoodItem) {
    previewText.innerText = "Selecione um alimento para visualizar o cálculo de unidades e macros.";
    previewMacros.innerText = "";
    return;
  }

  const rawQty = parseFloat(document.getElementById("prescriptionQtyInput")?.value) || 0;
  const unit = document.getElementById("prescriptionUnitSelect")?.value || "g";

  const { grams, unitLabel } = convertFoodUnitToGrams(selectedFoodItem, rawQty, unit);
  const scaled = calculateMacroPortion(selectedFoodItem, grams);

  previewText.innerHTML = `<span><strong>${selectedFoodItem.name}</strong> • ${unitLabel}</span>`;
  previewMacros.innerHTML = `<span class="text-red-400 font-bold">${Math.round(scaled.calories)} kcal</span> • P: ${scaled.protein.toFixed(1)}g • C: ${scaled.carbohydrate.toFixed(1)}g • G: ${scaled.lipid.toFixed(1)}g • Fibra: ${scaled.fiber.toFixed(1)}g`;
}

function handleAddPrescriptionItem() {
  if (!selectedFoodItem) {
    alert("Por favor, busque e selecione um alimento antes de adicionar!");
    return;
  }

  const mealName = document.getElementById("prescriptionMealSelect").value;
  const rawQty = parseFloat(document.getElementById("prescriptionQtyInput").value) || 100;
  const unit = document.getElementById("prescriptionUnitSelect")?.value || "g";

  const { grams, unitLabel } = convertFoodUnitToGrams(selectedFoodItem, rawQty, unit);
  const scaled = calculateMacroPortion(selectedFoodItem, grams);

  const newItem = {
    id: Date.now().toString(),
    mealName,
    mealTime: mealName === "Café da manhã" ? "07:00" :
              mealName === "Lanche manhã" ? "10:00" :
              mealName === "Almoço" ? "12:30" :
              mealName === "Pré-treino" ? "16:00" :
              mealName === "Pós-treino" ? "18:00" :
              mealName === "Jantar" ? "20:00" : "22:00",
    foodName: selectedFoodItem.name,
    quantity: grams,
    unitDisplay: unitLabel,
    originalQty: rawQty,
    originalUnit: unit,
    calories: scaled.calories,
    protein: scaled.protein,
    carbohydrate: scaled.carbohydrate,
    lipid: scaled.lipid,
    fiber: scaled.fiber,
  };

  currentPrescriptionItems.push(newItem);
  db.prescriptions.put({ id: activePatientId, patientId: activePatientId, items: currentPrescriptionItems });
  renderPrescriptionTotals();
  renderMealItems();

  selectedFoodItem = null;
  document.getElementById("prescriptionSearchInput").value = "";
  document.getElementById("prescriptionQtyInput").value = "100";
  document.getElementById("prescriptionUnitSelect").value = "g";
  updatePrescriptionLivePreview();
}

function removePrescriptionItem(id) {
  currentPrescriptionItems = currentPrescriptionItems.filter((i) => i.id !== id);
  db.prescriptions.put({ id: activePatientId, patientId: activePatientId, items: currentPrescriptionItems });
  renderPrescriptionTotals();
  renderMealItems();
}

function openEditPrescriptionItem(id) {
  const item = currentPrescriptionItems.find(i => i.id === id);
  if (!item) return;

  // Popula o modal de edição
  document.getElementById("editPrescItemId").value = id;
  document.getElementById("editPrescFoodName").innerText = item.foodName;
  document.getElementById("editPrescQty").value = item.quantity;
  document.getElementById("editPrescUnit").value = item.unitDisplay?.includes("unidade") ? "unidade" :
                                                    item.unitDisplay?.includes("ml") ? "ml" :
                                                    item.unitDisplay?.includes("colher") ? "colher de sopa" :
                                                    item.unitDisplay?.includes("copo") ? "copo (200ml)" : "g";
  document.getElementById("editPrescMeal").value = item.mealName;
  document.getElementById("editPrescTime").value = item.mealTime || "";

  document.getElementById("editPrescriptionModal").classList.remove("hidden");
}

function closeEditPrescriptionItemModal() {
  document.getElementById("editPrescriptionModal").classList.add("hidden");
}

async function saveEditPrescriptionItem() {
  const id = document.getElementById("editPrescItemId").value;
  const newQty = parseFloat(document.getElementById("editPrescQty").value) || 100;
  const newUnit = document.getElementById("editPrescUnit").value;
  const newMeal = document.getElementById("editPrescMeal").value;
  const newTime = document.getElementById("editPrescTime").value;

  const idx = currentPrescriptionItems.findIndex(i => i.id === id);
  if (idx === -1) return;

  const item = { ...currentPrescriptionItems[idx] };

  // Recalcula macros com nova quantidade
  const ratio = newQty / (item.baseQuantity || 100);
  item.quantity = newQty;
  item.mealName = newMeal;
  item.mealTime = newTime;

  // Recalcula com base na unidade
  const unitConversions = { "g": 1, "ml": 1, "unidade": item.gramPerUnit || 100,
    "colher de sopa": 15, "copo (200ml)": 200, "fatia": item.gramPerUnit || 30 };
  const grams = newUnit === "g" || newUnit === "ml" ? newQty : (unitConversions[newUnit] || 100);
  const baseRatio = grams / (item.baseQuantity || 100);

  item.calories    = Number((item.kcalPer100 || (item.calories / ratio)) * baseRatio).toFixed(1) * 1;
  item.protein     = Number((item.protPer100 || (item.protein / ratio)) * baseRatio).toFixed(1) * 1;
  item.carbohydrate= Number((item.carbPer100 || (item.carbohydrate / ratio)) * baseRatio).toFixed(1) * 1;
  item.lipid       = Number((item.lipidPer100 || (item.lipid / ratio)) * baseRatio).toFixed(1) * 1;
  item.fiber       = Number((item.fiberPer100 || (item.fiber / ratio || 0)) * baseRatio).toFixed(1) * 1;
  item.unitDisplay = newUnit === "g" || newUnit === "ml" ? `${newQty}${newUnit}` : `${newQty} ${newUnit}`;

  currentPrescriptionItems[idx] = item;
  await db.prescriptions.put({ id: activePatientId, patientId: activePatientId, items: currentPrescriptionItems });

  closeEditPrescriptionItemModal();
  renderPrescriptionTotals();
  renderMealItems();
}

function renderPrescriptionTotals() {
  const totals = currentPrescriptionItems.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.calories,
      protein: acc.protein + item.protein,
      carb: acc.carb + item.carbohydrate,
      lipid: acc.lipid + item.lipid,
      fiber: acc.fiber + (item.fiber || 0),
    }),
    { kcal: 0, protein: 0, carb: 0, lipid: 0, fiber: 0 }
  );

  const pWeight = parseFloat(document.getElementById("evalWeight")?.value) || 
                  parseFloat(document.getElementById("headerPatientInfo")?.innerText?.match(/([\d.]+) kg/)?.[1]) || 70.0;
  
  const protKg = calculateMacrosPerKg(totals.protein, pWeight);
  const carbKg = calculateMacrosPerKg(totals.carb, pWeight);
  const lipKg = calculateMacrosPerKg(totals.lipid, pWeight);

  // 1. Valores Atuais Computados
  if (document.getElementById("prescribedKcal")) document.getElementById("prescribedKcal").innerText = Math.round(totals.kcal);
  if (document.getElementById("prescribedProtein")) document.getElementById("prescribedProtein").innerText = `${Math.round(totals.protein)}g`;
  if (document.getElementById("prescribedCarb")) document.getElementById("prescribedCarb").innerText = `${Math.round(totals.carb)}g`;
  if (document.getElementById("prescribedLipid")) document.getElementById("prescribedLipid").innerText = `${Math.round(totals.lipid)}g`;
  if (document.getElementById("prescribedFiber")) document.getElementById("prescribedFiber").innerText = `${Math.round(totals.fiber)}g`;

  if (document.getElementById("prescribedProtPerKg")) document.getElementById("prescribedProtPerKg").innerText = `${protKg} g/kg`;
  if (document.getElementById("prescribedCarbPerKg")) document.getElementById("prescribedCarbPerKg").innerText = `${carbKg} g/kg`;
  if (document.getElementById("prescribedLipPerKg")) document.getElementById("prescribedLipPerKg").innerText = `${lipKg} g/kg`;

  // 2. Metas Calculadas pelo Perfil & Objetivo
  const obj = document.getElementById("anamneseObjective")?.value || "Perda de peso";
  const patType = document.getElementById("anamnesePatientType")?.value || "Praticante recreativo";
  const getKcal = parseFloat(document.getElementById("resGet")?.innerText) || 1800;
  
  const macroTargets = calculateDietaryMacroTargets(obj, patType, pWeight, getKcal);

  // 3. Atualização dos Labels de Meta nos 5 Cards
  if (document.getElementById("prescribedKcalTarget")) {
    document.getElementById("prescribedKcalTarget").innerText = `Alvo: ${macroTargets.caloricTarget} kcal`;
  }
  if (document.getElementById("prescribedGetTarget")) {
    document.getElementById("prescribedGetTarget").innerText = `GET: ${macroTargets.getKcal} kcal`;
  }
  if (document.getElementById("prescribedProtTarget")) {
    document.getElementById("prescribedProtTarget").innerText = `Meta: ${macroTargets.targetProtG}g (${macroTargets.targetProtKg} g/kg)`;
  }
  if (document.getElementById("prescribedCarbTarget")) {
    document.getElementById("prescribedCarbTarget").innerText = `Meta: ${macroTargets.targetCarbG}g (${macroTargets.targetCarbKg} g/kg)`;
  }
  if (document.getElementById("prescribedLipTarget")) {
    document.getElementById("prescribedLipTarget").innerText = `Meta: ${macroTargets.targetLipG}g (${macroTargets.targetLipKg} g/kg)`;
  }
  if (document.getElementById("prescribedFiberTarget")) {
    document.getElementById("prescribedFiberTarget").innerText = `Meta: ≥ ${macroTargets.minFiber}g/dia`;
  }
  if (document.getElementById("prescribedFiberStatus")) {
    const fiberVal = Math.round(totals.fiber);
    if (fiberVal >= macroTargets.minFiber) {
      document.getElementById("prescribedFiberStatus").innerHTML = `<span class="text-emerald-400 font-bold">✓ Meta atingida</span>`;
    } else {
      document.getElementById("prescribedFiberStatus").innerHTML = `<span class="text-zinc-400">Faltam ${macroTargets.minFiber - fiberVal}g</span>`;
    }
  }
}

async function loadPrescriptionForPatient(patientId = activePatientId) {
  const saved = await db.prescriptions.get(patientId);
  if (saved && Array.isArray(saved.items) && saved.items.length > 0) {
    currentPrescriptionItems = saved.items;
  } else if (patientId === "paulo-vitor") {
    currentPrescriptionItems = [
      { id: "m1", mealName: "Café da manhã", mealTime: "07:00", foodName: "Café (sem açúcar)", quantity: 100, calories: 2, protein: 0.33, carbohydrate: 0, lipid: 0, fiber: 0 },
      { id: "m2", mealName: "Café da manhã", mealTime: "07:00", foodName: "Leite em Pó Integral", quantity: 30, calories: 149, protein: 7.8, carbohydrate: 11.4, lipid: 8.1, fiber: 0 },
      { id: "m3", mealName: "Lanche manhã", mealTime: "10:00", foodName: "Albumina Naturovos", quantity: 30, calories: 108.6, protein: 25.2, carbohydrate: 1.2, lipid: 0, fiber: 0 },
      { id: "m4", mealName: "Almoço", mealTime: "12:30", foodName: "Feijão Carioca (Cozido)", quantity: 80, calories: 63.2, protein: 3.73, carbohydrate: 11.73, lipid: 1.33, fiber: 5.6 },
      { id: "m5", mealName: "Almoço", mealTime: "12:30", foodName: "Peito de Frango (Grelhado)", quantity: 200, calories: 330, protein: 64.0, carbohydrate: 0, lipid: 5.33, fiber: 0 },
      { id: "m6", mealName: "Almoço", mealTime: "12:30", foodName: "Arroz Branco (Cozido)", quantity: 200, calories: 276, protein: 4.67, carbohydrate: 58.0, lipid: 3.33, fiber: 0.67 },
      { id: "m7", mealName: "Pré-treino", mealTime: "16:30", foodName: "Banana Nanica", quantity: 100, calories: 91, protein: 1.33, carbohydrate: 21.67, lipid: 0.33, fiber: 1.67 },
      { id: "m8", mealName: "Pré-treino", mealTime: "16:30", foodName: "Aveia (Flocos)", quantity: 30, calories: 113.7, protein: 4.7, carbohydrate: 19.4, lipid: 2.6, fiber: 2.9 },
      { id: "m9", mealName: "Pré-treino", mealTime: "16:30", foodName: "Iogurte Natural Desnatado", quantity: 180, calories: 86.4, protein: 7.2, carbohydrate: 12.6, lipid: 0.6, fiber: 0 },
      { id: "m10", mealName: "Pré-treino", mealTime: "16:30", foodName: "Leite em Pó Integral", quantity: 30, calories: 149, protein: 7.8, carbohydrate: 11.4, lipid: 8.1, fiber: 0 },
      { id: "m11", mealName: "Pós-treino", mealTime: "18:30", foodName: "Albumina Naturovos", quantity: 30, calories: 108.6, protein: 25.2, carbohydrate: 1.2, lipid: 0, fiber: 0 },
      { id: "m12", mealName: "Jantar", mealTime: "20:00", foodName: "Peito de Frango (Grelhado)", quantity: 100, calories: 165, protein: 32.0, carbohydrate: 0, lipid: 2.67, fiber: 0 },
      { id: "m13", mealName: "Jantar", mealTime: "20:00", foodName: "Tomate Cru", quantity: 50, calories: 9, protein: 0.5, carbohydrate: 2.0, lipid: 0.17, fiber: 0.6 },
      { id: "m14", mealName: "Jantar", mealTime: "20:00", foodName: "Arroz Branco (Cozido)", quantity: 150, calories: 207, protein: 3.5, carbohydrate: 43.5, lipid: 2.5, fiber: 0.5 },
      { id: "m15", mealName: "Jantar", mealTime: "20:00", foodName: "Ovo de Galinha (Cozido)", quantity: 20, calories: 31, protein: 2.6, carbohydrate: 0.13, lipid: 2.0, fiber: 0 },
    ];
  } else {
    currentPrescriptionItems = [];
  }
  renderPrescriptionTotals();
  renderMealItems();
}

function renderMealItems() {
  const container = document.getElementById("prescriptionMealContainer");
  if (!container) return;

  if (currentPrescriptionItems.length === 0) {
    container.innerHTML = `
      <div class="bg-zinc-900/90 rounded-3xl border border-zinc-800 p-8 text-center space-y-3">
        <i data-lucide="utensils" class="w-10 h-10 text-zinc-600 mx-auto"></i>
        <h3 class="text-white font-bold text-sm">Nenhum alimento prescrito para este paciente ainda</h3>
        <p class="text-zinc-400 text-xs">Utilize o painel de prescrição acima para buscar alimentos, escolher a refeição e clicar em <strong>+ Adicionar Alimento</strong>.</p>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
    return;
  }

  const mealGroups = ["Café da manhã", "Lanche manhã", "Almoço", "Pré-treino", "Pós-treino", "Jantar", "Ceia"];

  // Calcula os totais gerais do plano para fracionamento de metas
  const totalPrescribedKcal = currentPrescriptionItems.reduce((acc, i) => acc + i.calories, 0) || 1890;
  const totalPrescribedProt = currentPrescriptionItems.reduce((acc, i) => acc + i.protein, 0) || 191;
  const totalPrescribedCarb = currentPrescriptionItems.reduce((acc, i) => acc + i.carbohydrate, 0) || 194;
  const totalPrescribedLip = currentPrescriptionItems.reduce((acc, i) => acc + i.lipid, 0) || 37;

  container.innerHTML = mealGroups
    .map((group) => {
      const items = currentPrescriptionItems.filter((i) => i.mealName === group);
      if (items.length === 0) return "";

      const groupKcal = items.reduce((acc, i) => acc + i.calories, 0);
      const groupProt = items.reduce((acc, i) => acc + i.protein, 0);
      const groupCarb = items.reduce((acc, i) => acc + i.carbohydrate, 0);
      const groupLip = items.reduce((acc, i) => acc + i.lipid, 0);

      // Metas Proporcionais Calculadas
      const strat = (typeof mealStrategies !== "undefined" && mealStrategies[group]) ? mealStrategies[group] : { pct: 0.15, label: "Refeição", guideline: "Aporte equilibrado de macronutrientes." };
      const targetMealKcal = Math.round(totalPrescribedKcal * strat.pct);
      const targetMealProt = Math.round(totalPrescribedProt * strat.pct);
      const targetMealCarb = Math.round(totalPrescribedCarb * strat.pct);
      const targetMealLip = Math.round(totalPrescribedLip * strat.pct);

      return `
      <div class="bg-zinc-900/90 rounded-3xl border border-zinc-800 shadow-card-dark overflow-hidden mb-5">
        <!-- 1. Cabeçalho Principal da Refeição -->
        <div class="bg-zinc-950 text-white p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-zinc-800/80">
          <div class="flex items-center gap-2.5">
            <span class="w-3 h-3 rounded-full bg-red-600 shadow-sm shadow-red-600/50"></span>
            <div>
              <h3 class="font-black text-sm text-white flex items-center gap-2">
                ${group}
                <span class="text-xs text-zinc-400 font-normal font-mono">(${items[0]?.mealTime || "08:00"})</span>
                <span class="bg-zinc-900 text-zinc-300 border border-zinc-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  ${Math.round(strat.pct * 100)}% da Dieta
                </span>
              </h3>
            </div>
          </div>

          <div class="flex items-center gap-2 text-xs font-mono">
            <span class="bg-zinc-950 text-white border border-zinc-800 px-2.5 py-1 rounded-xl font-bold shadow-sm">
              Atual: <span class="text-red-400 font-black">${Math.round(groupKcal)} kcal</span>
            </span>
            <span class="text-zinc-300 font-medium">P: ${groupProt.toFixed(1)}g</span>
            <span class="text-zinc-300 font-medium">C: ${groupCarb.toFixed(1)}g</span>
            <span class="text-zinc-300 font-medium">G: ${groupLip.toFixed(1)}g</span>
          </div>
        </div>

        <!-- 2. Sub-cabeçalho Visual: Alvo da Refeição & Direcionamento Estratégico (Aba 04) -->
        <div class="bg-zinc-950/60 border-b border-zinc-800/80 px-4 py-2.5 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 text-xs">
          <div class="flex items-center gap-2 font-mono">
            <span class="text-zinc-400 font-bold text-[11px] uppercase tracking-wider">🎯 Alvo da Refeição:</span>
            <span class="bg-zinc-900 border border-zinc-700 text-zinc-100 font-black px-2 py-0.5 rounded-lg text-[11px]">
              ${targetMealKcal} kcal
            </span>
            <span class="text-zinc-300 text-[11px]">P: <strong class="text-white">${targetMealProt}g</strong></span>
            <span class="text-zinc-600">•</span>
            <span class="text-zinc-300 text-[11px]">C: <strong class="text-white">${targetMealCarb}g</strong></span>
            <span class="text-zinc-600">•</span>
            <span class="text-zinc-300 text-[11px]">G: <strong class="text-white">${targetMealLip}g</strong></span>
          </div>

          <div class="text-[11px] text-zinc-400 flex items-center gap-1.5">
            <i data-lucide="lightbulb" class="w-3.5 h-3.5 text-amber-400 shrink-0"></i>
            <span class="font-medium"><strong class="text-zinc-200">Direcionamento:</strong> ${strat.guideline}</span>
          </div>
        </div>

        <!-- 3. Lista de Alimentos da Refeição -->
        <div class="divide-y divide-zinc-800/70">
          ${items
            .map(
              (item) => `
              <div class="p-3.5 flex items-center justify-between hover:bg-zinc-800/50 text-xs transition-colors group">
              <div class="min-w-0 pr-2">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-white text-xs">${item.foodName}</span>
                  <span class="bg-zinc-950 text-zinc-300 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border border-zinc-700">
                    ${item.unitDisplay || `${item.quantity}g`}
                  </span>
                </div>
                <div class="text-[11px] text-zinc-400 font-mono mt-0.5 flex gap-2">
                  <span class="text-red-400 font-bold">${Math.round(item.calories)} kcal</span>
                  <span>Proteína: ${Number(item.protein).toFixed(1)}g</span>
                  <span>Carboidrato: ${Number(item.carbohydrate).toFixed(1)}g</span>
                  <span>Lipídios: ${Number(item.lipid).toFixed(1)}g</span>
                </div>
              </div>

              <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onclick="openEditPrescriptionItem('${item.id}')"
                  title="Editar quantidade/unidade"
                  class="text-zinc-400 hover:text-blue-400 hover:bg-blue-950/40 p-2 rounded-xl transition-colors"
                >
                  <i data-lucide="pencil" class="w-4 h-4"></i>
                </button>
                <button
                  onclick="removePrescriptionItem('${item.id}')"
                  title="Remover item da refeição"
                  class="text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 p-2 rounded-xl transition-colors"
                >
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
            </div>

          `
            )
            .join("")}
        </div>
      </div>
    `;
    })
    .join("");

  if (window.lucide) {
    lucide.createIcons();
  }
}

// =========================================================================
// 6.1 EXPORTAR RELATÓRIO CLÍNICO & PRESCRIÇÃO NUTRICIONAL EM PDF
// =========================================================================
async function exportPrescriptionAndEvaluationPDF() {
  const p = await db.patients.get(activePatientId);
  if (!p) {
    alert("Nenhum paciente selecionado!");
    return;
  }

  // 1. Dados da Avaliação mais recente
  const evals = await db.assessments.where("patientId").equals(activePatientId).toArray();
  evals.sort((a, b) => new Date(a.date) - new Date(b.date));
  const lastEval = evals.length > 0 ? evals[evals.length - 1] : null;

  const age = parseInt(p.age, 10) || 30;
  const height = parseFloat(p.height) || 1.70;
  const weight = parseFloat(lastEval?.weight || p.currentWeight) || 70.0;
  const gender = p.gender || "Masculino";
  const objective = p.objective || "Perda de peso";
  const patientType = p.patientType || "Praticante recreativo";
  const actFactor = parseFloat(p.activityFactor) || 1.42;

  const imc = (height > 0) ? Number((weight / (height * height)).toFixed(2)) : 22.0;
  let imcClass = "Eutrofia / Adequado";
  if (imc < 18.5) imcClass = "Abaixo do peso";
  else if (imc >= 25 && imc < 30) imcClass = "Sobrepeso";
  else if (imc >= 30) imcClass = "Obesidade";

  const fatPercent = parseFloat(lastEval?.fatPercent) || (gender === "Masculino" ? 18.0 : 25.0);
  const leanMass = parseFloat(lastEval?.leanMass) || (weight * (1 - fatPercent / 100));
  const fatMass = parseFloat(lastEval?.fatMass) || (weight * (fatPercent / 100));
  const waist = parseFloat(lastEval?.waist) || (gender === "Masculino" ? Math.round(height * 100 * 0.47) : Math.round(height * 100 * 0.44));
  const hip = parseFloat(lastEval?.hip) || 0;
  const arm = parseFloat(lastEval?.arm) || 0;
  const thigh = parseFloat(lastEval?.circThigh) || 0;
  const abdomen = parseFloat(lastEval?.circAbdomen) || 0;

  // 2. Cálculos Energéticos Katch-McArdle & Metas
  const tmb = Math.round(370 + 21.6 * leanMass);
  const getKcal = Math.round(tmb * actFactor);
  const macroTargets = calculateDietaryMacroTargets(objective, patientType, weight, getKcal, gender);

  // 3. Índice NutriAx & Idade Metabólica
  const heightM2 = height * height;
  let ffmi = heightM2 > 0 ? (leanMass / heightM2) : 20;
  if (height > 1.80) ffmi += 6.1 * (1.80 - height);
  const rcEst = (height * 100 > 0) ? (waist / (height * 100)) : 0.48;

  let scoreMuscular = gender === "Masculino" ? Math.min(100, Math.max(30, Math.round((ffmi / 22.0) * 100))) : Math.min(100, Math.max(30, Math.round((ffmi / 18.0) * 100)));
  const leanRatio = weight > 0 ? (leanMass / weight) : 0.75;
  const scorePotencial = Math.min(100, Math.max(40, Math.round(leanRatio * 115)));
  let scoreRisco = rcEst <= 0.50 ? Math.round(100 - (rcEst - 0.40) * 150) : Math.round(85 - (rcEst - 0.50) * 200);
  scoreRisco = Math.min(100, Math.max(25, scoreRisco));
  const scoreReserva = Math.min(100, Math.max(40, Math.round(scoreMuscular * 0.9 + 8)));
  let scoreGordura = gender === "Masculino" ? (fatPercent <= 16 ? 95 : fatPercent <= 22 ? 80 : 60) : (fatPercent <= 24 ? 95 : fatPercent <= 28 ? 80 : 60);
  const nutriScore = Math.round(scoreMuscular * 0.25 + scorePotencial * 0.20 + scoreRisco * 0.20 + scoreReserva * 0.10 + scoreGordura * 0.15 + 90 * 0.10);

  let idadeDelta = (fatPercent - (gender === "Masculino" ? 18.0 : 26.0)) * 0.45 - (ffmi - (gender === "Masculino" ? 20.0 : 16.5)) * 1.2;
  if (rcEst > 0.50) idadeDelta += (rcEst - 0.50) * 35;
  else if (rcEst < 0.45) idadeDelta -= 2;
  if (leanRatio > 0.80) idadeDelta -= 3;
  const idadeMetabolica = Math.min(75, Math.max(16, Math.round(age + idadeDelta)));
  const diffAnos = idadeMetabolica - age;

  // 4. Totais da Prescrição
  const totals = currentPrescriptionItems.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.calories,
      protein: acc.protein + item.protein,
      carb: acc.carb + item.carbohydrate,
      lipid: acc.lipid + item.lipid,
      fiber: acc.fiber + (item.fiber || 0),
    }),
    { kcal: 0, protein: 0, carb: 0, lipid: 0, fiber: 0 }
  );

  const mealGroups = ["Café da manhã", "Lanche manhã", "Almoço", "Lanche tarde", "Pré-treino", "Pós-treino", "Jantar", "Ceia"];
  const hydration = p.hydrationLiters || (weight ? Number((weight * 0.035).toFixed(1)) : 3.0);
  const emissionDate = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

  // 5. Montagem do HTML Imprimível
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Por favor, permita popups para gerar o documento PDF!");
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>Plano Nutricional & Laudo Clínico - ${p.name}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
        body { background: #ffffff; color: #1e293b; font-size: 12px; line-height: 1.4; padding: 20px; }
        @page { size: A4 portrait; margin: 12mm; }
        @media print {
          body { padding: 0; }
          .no-print { display: none !important; }
          .page-break { page-break-before: always; }
        }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #dc2626; padding-bottom: 12px; margin-bottom: 15px; }
        .logo-box { display: flex; align-items: center; gap: 10px; }
        .logo-badge { background: #dc2626; color: #fff; font-weight: 900; font-size: 18px; padding: 6px 12px; border-radius: 8px; letter-spacing: -0.5px; }
        .logo-sub { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 1px; }
        .doc-title { text-align: right; }
        .doc-title h1 { font-size: 16px; font-weight: 900; color: #0f172a; text-transform: uppercase; }
        .doc-title p { font-size: 11px; color: #64748b; font-weight: 600; }
        
        .section-title { font-size: 12px; font-weight: 900; text-transform: uppercase; color: #0f172a; border-left: 4px solid #dc2626; padding-left: 8px; margin: 14px 0 8px 0; display: flex; justify-content: space-between; align-items: center; }
        
        .card-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
        .card-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; }
        .card-box.highlight { background: #fef2f2; border-color: #fecaca; }
        .card-box.primary { background: #0f172a; color: #fff; border-color: #0f172a; }
        .card-box.primary span { color: #94a3b8; }
        .card-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; display: block; margin-bottom: 2px; }
        .card-val { font-size: 14px; font-weight: 900; color: #0f172a; }
        .card-sub { font-size: 10px; color: #64748b; font-family: monospace; font-weight: 600; margin-top: 2px; }
        
        .metabolic-score-box { background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%); color: #fff; border-radius: 12px; padding: 14px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center; }
        .score-circle { width: 65px; height: 65px; border-radius: 50%; background: #dc2626; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.4); }
        .score-circle span { font-size: 9px; opacity: 0.8; font-weight: 600; }
        
        table { width: 100%; border-collapse: collapse; margin-top: 4px; font-size: 11px; }
        th { background: #0f172a; color: #fff; text-align: left; padding: 6px 8px; font-size: 10px; text-transform: uppercase; font-weight: 700; }
        th.num, td.num { text-align: right; font-family: monospace; }
        td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
        tr:nth-child(even) { background: #f8fafc; }
        
        .meal-card { border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; margin-bottom: 10px; }
        .meal-header { background: #f1f5f9; padding: 6px 10px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; font-weight: 800; font-size: 11px; }
        .meal-header .badge { background: #0f172a; color: #fff; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 700; }
        .meal-direction { background: #fffbeb; border-top: 1px solid #fef3c7; color: #92400e; padding: 4px 10px; font-size: 10px; font-style: italic; }
        
        .footer { margin-top: 25px; border-top: 2px solid #e2e8f0; padding-top: 15px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 10px; color: #64748b; }
        .signature-line { width: 220px; border-top: 1px solid #0f172a; text-align: center; padding-top: 4px; font-weight: 700; color: #0f172a; }
        
        .print-btn { background: #dc2626; color: #fff; border: none; padding: 10px 20px; font-weight: 900; border-radius: 8px; cursor: pointer; font-size: 13px; margin-bottom: 15px; }
      </style>
    </head>
    <body>
      <div class="no-print" style="background: #f1f5f9; padding: 12px; border-radius: 10px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-weight: bold; color: #0f172a;">📄 Visualização de Impressão / Salvar em PDF (NutriAx Pro)</span>
        <button class="print-btn" onclick="window.print()">🖨️ Imprimir / Salvar como PDF</button>
      </div>

      <!-- Cabeçalho Institucional -->
      <div class="header">
        <div class="logo-box">
          <div class="logo-badge">NutriAx PRO</div>
          <div>
            <div style="font-weight: 900; font-size: 13px; color: #0f172a;">NUTRIÇÃO CLÍNICA & ALTA PERFORMANCE</div>
            <div class="logo-sub">Dark Titanium Medical Edition • Relatório de Prescrição</div>
          </div>
        </div>
        <div class="doc-title">
          <h1>Plano Alimentar & Performance</h1>
          <p>Emissão: ${emissionDate} • Paciente ID: ${p.id}</p>
        </div>
      </div>

      <!-- 1. Perfil do Paciente -->
      <div class="section-title">1. Identificação & Perfil do Paciente</div>
      <div class="card-grid">
        <div class="card-box">
          <span class="card-label">Paciente</span>
          <div class="card-val" style="font-size: 12px;">${p.name}</div>
          <div class="card-sub">${gender} • ${age} anos</div>
        </div>
        <div class="card-box">
          <span class="card-label">Antropometria Básica</span>
          <div class="card-val">${weight.toFixed(1)} kg • ${height.toFixed(2)} m</div>
          <div class="card-sub">IMC: ${imc} (${imcClass})</div>
        </div>
        <div class="card-box">
          <span class="card-label">Objetivo Clínico</span>
          <div class="card-val" style="color: #dc2626; font-size: 12px;">${objective}</div>
          <div class="card-sub">${patientType}</div>
        </div>
        <div class="card-box">
          <span class="card-label">Fator de Atividade (FA)</span>
          <div class="card-val">${actFactor.toFixed(2)}</div>
          <div class="card-sub">Gasto GET: ${macroTargets.getKcal} kcal</div>
        </div>
      </div>

      <!-- 2. Destaque: Índice NutriAx & Idade Metabólica -->
      <div class="metabolic-score-box">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div class="score-circle">
            ${nutriScore}
            <span>/100</span>
          </div>
          <div>
            <div style="font-size: 14px; font-weight: 900; letter-spacing: -0.5px;">ÍNDICE DE PERFORMANCE METABÓLICA NUTRIAX</div>
            <div style="font-size: 11px; opacity: 0.9; margin-top: 2px;">
              Diagnóstico: <strong>${nutriScore >= 85 ? "Alta Performance Metabólica" : nutriScore >= 70 ? "Bom Rendimento Funcional" : "Foco em Otimização"}</strong>
            </div>
            <div style="font-size: 10px; opacity: 0.75; margin-top: 4px; font-family: monospace;">
              FFMI: ${ffmi.toFixed(2)} • %Gordura: ${fatPercent.toFixed(1)}% • Risco Central (RCEst): ${rcEst.toFixed(2)}
            </div>
          </div>
        </div>

        <div style="text-align: right; border-left: 1px solid rgba(255,255,255,0.2); padding-left: 14px;">
          <span style="font-size: 9px; text-transform: uppercase; opacity: 0.8; font-weight: bold; display: block;">Idade Metabólica Est.</span>
          <div style="font-size: 18px; font-weight: 900; color: #f87171;">${idadeMetabolica} anos</div>
          <div style="font-size: 10px; font-weight: 700; color: ${diffAnos <= 0 ? '#4ade80' : '#fbbf24'};">
            ${diffAnos < 0 ? `${diffAnos} anos (Mais Jovem)` : diffAnos === 0 ? "Compatível com a Idade" : `+${diffAnos} anos (Atenção)`}
          </div>
        </div>
      </div>

      <!-- 3. Metas Energéticas & Distribuição de Macronutrientes -->
      <div class="section-title">2. Diagnóstico Antropométrico & Metas Clínicas</div>
      <div class="card-grid">
        <div class="card-box primary">
          <span class="card-label">Alvo Energético Prescrito</span>
          <div class="card-val" style="color: #f87171;">${macroTargets.caloricTarget} kcal</div>
          <div class="card-sub">TMB: ${tmb} kcal • GET: ${macroTargets.getKcal} kcal</div>
        </div>
        <div class="card-box highlight">
          <span class="card-label">Meta de Proteína</span>
          <div class="card-val">${macroTargets.targetProtG}g</div>
          <div class="card-sub">${macroTargets.targetProtKg} g/kg de peso corporal</div>
        </div>
        <div class="card-box">
          <span class="card-label">Meta de Carboidrato</span>
          <div class="card-val">${macroTargets.targetCarbG}g</div>
          <div class="card-sub">${macroTargets.targetCarbKg} g/kg de peso corporal</div>
        </div>
        <div class="card-box">
          <span class="card-label">Meta de Lipídios</span>
          <div class="card-val">${macroTargets.targetLipG}g</div>
          <div class="card-sub">${macroTargets.targetLipKg} g/kg • Fibras: ≥ ${macroTargets.minFiber}g/dia</div>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px;">
        <div class="card-box" style="font-size: 10.5px;">
          <strong>Composição Corporal:</strong> Gordura: <strong>${fatPercent.toFixed(1)}%</strong> (${fatMass.toFixed(1)} kg) • Massa Magra: <strong>${leanMass.toFixed(1)} kg</strong>
        </div>
        <div class="card-box" style="font-size: 10.5px;">
          <strong>Circunferências:</strong> Cintura: <strong>${waist || '-'} cm</strong> • Quadril: <strong>${hip || '-'} cm</strong> • Braço: <strong>${arm || '-'} cm</strong> • Abdômen: <strong>${abdomen || '-'} cm</strong>
        </div>
      </div>

      <!-- 4. Prescrição Nutricional Detalhada -->
      <div class="section-title">
        <span>3. Plano Alimentar & Prescrição Nutricional</span>
        <span style="font-size: 10px; font-weight: normal; color: #64748b;">Total Atual: <strong>${Math.round(totals.kcal)} kcal</strong> (P: ${totals.protein.toFixed(1)}g • C: ${totals.carb.toFixed(1)}g • G: ${totals.lipid.toFixed(1)}g)</span>
      </div>

      ${mealGroups.map((group) => {
        const items = currentPrescriptionItems.filter((i) => i.mealName === group);
        if (items.length === 0) return "";

        const groupKcal = items.reduce((acc, i) => acc + i.calories, 0);
        const groupProt = items.reduce((acc, i) => acc + i.protein, 0);
        const groupCarb = items.reduce((acc, i) => acc + i.carbohydrate, 0);
        const groupLip = items.reduce((acc, i) => acc + i.lipid, 0);
        const strat = (typeof mealStrategies !== "undefined" && mealStrategies[group]) ? mealStrategies[group] : { pct: 0.15, guideline: "Aporte harmônico de macronutrientes." };

        return `
          <div class="meal-card">
            <div class="meal-header">
              <div>
                <span style="color: #dc2626; margin-right: 4px;">●</span>
                <strong>${group}</strong> <span style="color: #64748b; font-weight: normal; font-family: monospace;">(${items[0]?.mealTime || "08:00"})</span>
              </div>
              <div>
                <span class="badge">${Math.round(groupKcal)} kcal</span>
                <span style="font-family: monospace; font-size: 10px; margin-left: 6px;">P: ${groupProt.toFixed(1)}g | C: ${groupCarb.toFixed(1)}g | G: ${groupLip.toFixed(1)}g</span>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Alimento / Rótulo</th>
                  <th style="width: 140px;">Medida / Quantidade</th>
                  <th class="num" style="width: 70px;">Energia</th>
                  <th class="num" style="width: 60px;">Proteína</th>
                  <th class="num" style="width: 60px;">Carbo</th>
                  <th class="num" style="width: 60px;">Gordura</th>
                </tr>
              </thead>
              <tbody>
                ${items.map(it => `
                  <tr>
                    <td><strong>${it.foodName}</strong></td>
                    <td><span style="background: #e2e8f0; padding: 1px 5px; border-radius: 4px; font-weight: bold; font-size: 10px;">${it.unitDisplay || `${it.quantity}g`}</span></td>
                    <td class="num" style="color: #dc2626; font-weight: bold;">${Math.round(it.calories)} kcal</td>
                    <td class="num">${Number(it.protein).toFixed(1)}g</td>
                    <td class="num">${Number(it.carbohydrate).toFixed(1)}g</td>
                    <td class="num">${Number(it.lipid).toFixed(1)}g</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
            <div class="meal-direction">💡 <strong>Direcionamento:</strong> ${strat.guideline}</div>
          </div>
        `;
      }).join("")}

      <!-- 5. Hidratação & Orientações Finais -->
      <div class="card-box highlight" style="margin-top: 14px; font-size: 11px;">
        <div style="font-weight: 800; color: #0f172a; margin-bottom: 2px;">💧 META DE HIDRATAÇÃO DIÁRIA: <span style="color: #dc2626; font-size: 13px;">${hydration} Litros / dia</span></div>
        <p style="color: #475569;">Distribuir a ingestão de água ao longo do dia, priorizando períodos fora das grandes refeições (30 min antes ou 1h após).</p>
      </div>

      <!-- Rodapé & Assinatura -->
      <div class="footer">
        <div>
          <strong>NutriAx Pro • Plataforma de Inteligência Nutricional</strong><br>
          Laudo gerado eletronicamente com validação de biomarcadores e composição corporal.
        </div>
        <div class="signature-line">
          Nutricionista Responsável<br>
          <span style="font-size: 9px; font-weight: normal; color: #64748b;">CRN / Registro Profissional</span>
        </div>
      </div>
    </body>
    </html>
  `);

  printWindow.document.close();
}

// 7. Patient App Simulator Interactions
function openPatientLoginModal() {
  document.getElementById("patientLoginModal").classList.remove("hidden");
}


function closePatientLoginModal() {
  document.getElementById("patientLoginModal").classList.add("hidden");
}

async function handlePatientAppLogin(event) {
  event.preventDefault();
  const inputId = document.getElementById("patientLoginIdInput").value.trim().toLowerCase();
  if (!inputId) return;

  activePatientId = inputId;
  closePatientLoginModal();

  if (GOOGLE_SCRIPT_URL) {
    await loadPatientFromCloud(inputId, true);
  } else {
    alert(`Paciente ${inputId} ativado localmente no App!`);
  }
}

function togglePatientMeal(id) {
  const el = document.getElementById(`patientMealCheck-${id}`);
  if (el) {
    el.classList.toggle("bg-emerald-950");
    el.classList.toggle("border-emerald-700");
  }
}

function openSwapModal(mealName) {
  document.getElementById("swapMealTitle").innerText = mealName;
  document.getElementById("patientSwapModal").classList.remove("hidden");
}

function closeSwapModal() {
  document.getElementById("patientSwapModal").classList.add("hidden");
}

// 8. Per-Patient Google Drive Sync Engine (savePatientToCloud & loadPatientFromCloud)
function saveGoogleScriptUrl() {
  const url = document.getElementById("googleScriptUrlInput").value;
  GOOGLE_SCRIPT_URL = url;
  localStorage.setItem("NUTRIAX_GOOGLE_SCRIPT_URL", url);
  alert("URL do Google Apps Script salva!");
}

async function savePatientToCloud(patientId = activePatientId) {
  const statusEl = document.getElementById("syncStatusMessage");
  if (!GOOGLE_SCRIPT_URL) {
    alert("Por favor, insira a URL do seu Google Apps Script na aba de Backup antes de salvar!");
    return;
  }

  if (statusEl) {
    statusEl.innerHTML = `<span class='text-amber-500 font-bold'>⏳ Exportando e salvando árvore completa do paciente ${patientId} no Google Drive...</span>`;
  }

  try {
    const patientObj = (await db.patients.get(patientId)) || {
      id: patientId,
      name: patientId === "maria-silva" ? "Maria Silva Santos" : patientId,
      age: patientId === "maria-silva" ? 32 : 38,
      height: patientId === "maria-silva" ? 1.65 : 1.96,
      currentWeight: patientId === "maria-silva" ? 64.5 : 116.0,
      objective: patientId === "maria-silva" ? "Recomposição Corporal" : "Perda de peso",
    };

    // Coleta todos os módulos clínicos associados ao paciente
    const examsList = await db.clinicalExams.where("patientId").equals(patientId).toArray();
    const assessmentsList = await db.assessments.where("patientId").equals(patientId).toArray();
    const recallList = await db.dietaryRecall.where("patientId").equals(patientId).toArray();
    const adherenceList = await db.dailyLogs.where("patientId").equals(patientId).toArray();

    const payload = {
      action: "save",
      patientId: patientId,
      patient: patientObj,
      exams: examsList,
      assessments: assessmentsList,
      dietaryRecall: recallList,
      dailyLogs: adherenceList,
      prescriptions: currentPrescriptionItems,
      lastUpdated: new Date().toISOString(),
    };

    // Form submission to hidden iframe (100% CORS-free, works from file:// protocol)
    const form = document.getElementById("nutriaxSyncForm");
    const payloadInput = document.getElementById("nutriaxFormPayloadInput");

    if (form && payloadInput) {
      form.action = GOOGLE_SCRIPT_URL;
      payloadInput.value = JSON.stringify(payload);
      form.submit();
    } else {
      // Fallback fetch
      await fetch(GOOGLE_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
    }

    setTimeout(() => {
      if (statusEl) {
        statusEl.innerHTML = `<span class='text-emerald-600 font-bold'>✅ Backup completo do paciente ${patientId} (Perfil, Anamnese, Exames, Dieta, Recordatório e Adesão) salvo no Drive!</span>`;
      }
      alert(`✅ Backup completo de ${patientId} enviado com sucesso ao Google Drive!`);
    }, 1000);
  } catch (error) {
    console.error("Erro ao salvar no Drive:", error);
    if (statusEl) {
      statusEl.innerHTML = `<span class='text-rose-600 font-bold'>❌ Erro ao salvar: ${error.message}</span>`;
    }
  }
}

// Leitura via fetch (funciona a partir de http://localhost)
async function _callDriveApi(url) {
  const response = await fetch(url, {
    method: "GET",
    redirect: "follow",
    headers: { "Accept": "application/json, text/javascript, */*" }
  });
  const text = await response.text();
  // Handle both JSON and JSONP responses
  try {
    return JSON.parse(text);
  } catch (e) {
    // try to extract JSON from JSONP wrapper
    const match = text.match(/\((\{[\s\S]*\})\)/);
    if (match) return JSON.parse(match[1]);
    throw new Error("Resposta inválida do servidor: " + text.substring(0, 100));
  }
}

async function loadPatientFromCloud(patientId = activePatientId, showAlert = true) {
  const statusEl = document.getElementById("syncStatusMessage");
  if (!GOOGLE_SCRIPT_URL) {
    if (showAlert) alert("URL do Google Apps Script não configurada!");
    return;
  }

  if (statusEl) {
    statusEl.innerHTML = `<span class='text-amber-500 font-bold'>⏳ Carregando dados completos do paciente ${patientId} do Google Drive...</span>`;
  }

  try {
    const url = `${GOOGLE_SCRIPT_URL}?action=load&patientId=${encodeURIComponent(patientId)}&t=${Date.now()}`;
    const result = await _callDriveApi(url);

    if (result.status === "success" && result.data) {
      const cloudData = result.data;
      if (cloudData.patient) await db.patients.put(cloudData.patient);
      
      if (cloudData.exams && Array.isArray(cloudData.exams) && cloudData.exams.length > 0) {
        await db.clinicalExams.where("patientId").equals(patientId).delete();
        await db.clinicalExams.bulkPut(cloudData.exams);
      }

      if (cloudData.assessments && Array.isArray(cloudData.assessments) && cloudData.assessments.length > 0) {
        await db.assessments.where("patientId").equals(patientId).delete();
        await db.assessments.bulkPut(cloudData.assessments);
      }

      if (cloudData.dietaryRecall && Array.isArray(cloudData.dietaryRecall) && cloudData.dietaryRecall.length > 0) {
        await db.dietaryRecall.where("patientId").equals(patientId).delete();
        await db.dietaryRecall.bulkPut(cloudData.dietaryRecall);
      }

      if (cloudData.dailyLogs && Array.isArray(cloudData.dailyLogs) && cloudData.dailyLogs.length > 0) {
        await db.dailyLogs.where("patientId").equals(patientId).delete();
        await db.dailyLogs.bulkPut(cloudData.dailyLogs);
      }

      if (cloudData.prescriptions) {
        currentPrescriptionItems = cloudData.prescriptions;
        renderPrescriptionTotals();
        renderMealItems();
      }

      // Recarrega apenas os módulos impactados pelo cloud (sem sobrescrever Anamnese)
      // Só atualiza se o paciente ainda é o ativo (usuário pode ter trocado durante o sync)
      if (patientId === activePatientId) {
        await updateDashboardAndRadar(patientId);
        if (typeof loadClinicalExams === "function") await loadClinicalExams(patientId);
        if (typeof loadAssessmentsAndRenderCharts === "function") await loadAssessmentsAndRenderCharts(patientId);
        if (typeof loadDietaryRecall === "function") await loadDietaryRecall(patientId);
        if (typeof loadAdherenceDashboard === "function") await loadAdherenceDashboard(patientId);
        // NÃO recarrega Anamnese — dados podem ter sido editados pelo usuário
      }

      if (statusEl) statusEl.innerHTML = `<span class='text-emerald-600 font-bold'>✅ Dados do paciente ${patientId} sincronizados do Drive!</span>`;
      if (showAlert) alert(`Ficha completa de ${patientId} (Perfil, Exames, Avaliações, Dieta e Adesão) restaurada do Google Drive!`);

    } else if (result.status === "not_found") {
      if (statusEl) statusEl.innerHTML = `<span class='text-slate-500'>⚠️ Nenhum backup no Drive para ${patientId}.</span>`;
      if (showAlert) alert(`Nenhum backup encontrado no Drive para: ${patientId}`);
    } else {
      if (statusEl) statusEl.innerHTML = `<span class='text-rose-600 font-bold'>❌ Erro: ${result.message}</span>`;
    }
  } catch (error) {
    console.error("loadPatientFromCloud:", error);
    if (statusEl) {
      statusEl.innerHTML = `<span class='text-rose-600 font-bold'>❌ ${error.message.includes("fetch") ? "Abra via servidor local: clique duas vezes em <strong>server.bat</strong> e acesse <a href=\'http://localhost:8080\' target=\'_blank\' class=\'underline\'>http://localhost:8080</a>" : "Erro: " + error.message}</span>`;
    }
  }
}

async function listDrivePatients() {
  const statusEl = document.getElementById("syncStatusMessage");
  if (!GOOGLE_SCRIPT_URL) {
    alert("URL do Google Apps Script não configurada!");
    return;
  }

  if (statusEl) {
    statusEl.innerHTML = `<span class='text-amber-500 font-bold'>⏳ Consultando arquivos do Google Drive...</span>`;
  }

  try {
    const url = `${GOOGLE_SCRIPT_URL}?action=list&t=${Date.now()}`;
    const result = await _callDriveApi(url);

    if (result.status === "success" && result.patients) {
      const listText = result.patients
        .map(p => `• ${p.fileName} (${p.lastUpdated.split("T")[0]})`)
        .join("\n");
      if (statusEl) {
        statusEl.innerHTML = `<span class='text-emerald-600 font-bold'>✅ Arquivos no Drive (${result.patients.length}):</span><br/>` +
          `<pre class='text-[10px] font-mono mt-1 text-slate-700 bg-slate-100 p-2 rounded'>${listText}</pre>`;
      }
      alert(`Arquivos no Google Drive (${result.patients.length}):\n\n${listText}`);
    } else {
      if (statusEl) statusEl.innerHTML = `<span class='text-slate-500'>Nenhum arquivo encontrado no Drive.</span>`;
    }
  } catch (error) {
    console.error("listDrivePatients:", error);
    if (statusEl) {
      statusEl.innerHTML = `<span class='text-rose-600 font-bold'>❌ Abra via servidor local: clique duas vezes em <strong>server.bat</strong> e acesse <a href='http://localhost:8080' target='_blank' class='underline text-blue-400'>http://localhost:8080</a></span>`;
    }
  }
}

// ==========================================
// CADASTRO DE NOVO PACIENTE
// ==========================================
function openNewPatientModal() {
  const modal = document.getElementById("newPatientModal");
  if (modal) {
    modal.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  }
}

function closeNewPatientModal() {
  const modal = document.getElementById("newPatientModal");
  if (modal) modal.classList.add("hidden");
}

// =========================================================================
// 7.1 MOTOR DE CÁLCULO AUTOMÁTICO DE PESO ALVO & COMPOSIÇÃO CORPORAL
// =========================================================================
function calculateAutoTargetWeight(params = {}) {
  const p = params.patient || {};
  const weight = parseFloat(params.weight || p.currentWeight || document.getElementById("anamneseUsualWeight")?.value || document.getElementById("evalWeight")?.value || 70.0);
  const height = parseFloat(params.height || p.height || document.getElementById("evalHeight")?.value || 1.70);
  const gender = params.gender || p.gender || document.getElementById("evalGender")?.value || "Masculino";
  const objective = params.objective || p.objective || document.getElementById("anamneseObjective")?.value || "Perda de peso";
  
  // Percentual de Gordura Alvo Desejado
  let targetBF = parseFloat(params.targetBF || document.getElementById("evalTargetFatPercent")?.value);
  if (isNaN(targetBF) || targetBF <= 0) {
    if (objective.toLowerCase().includes("perda") || objective.toLowerCase().includes("déficit")) {
      targetBF = gender === "Masculino" ? 10.0 : 18.0;
    } else if (objective.toLowerCase().includes("recomposição")) {
      targetBF = gender === "Masculino" ? 12.0 : 20.0;
    } else if (objective.toLowerCase().includes("hipertrofia")) {
      targetBF = gender === "Masculino" ? 14.0 : 20.0;
    } else {
      targetBF = gender === "Masculino" ? 15.0 : 22.0;
    }
  }

  // Estimativa da Gordura Atual do Paciente (ou lida da última avaliação)
  let currentBF = parseFloat(params.currentBF);
  if (isNaN(currentBF) || currentBF <= 0) {
    if (objective.toLowerCase().includes("perda") || objective.toLowerCase().includes("déficit")) {
      currentBF = gender === "Masculino" ? 24.5 : 29.5;
    } else if (objective.toLowerCase().includes("hipertrofia")) {
      currentBF = gender === "Masculino" ? 14.0 : 20.0;
    } else if (objective.toLowerCase().includes("recomposição")) {
      currentBF = gender === "Masculino" ? 19.0 : 25.0;
    } else {
      currentBF = gender === "Masculino" ? 17.0 : 23.0;
    }
  }

  // 1. Perda de Peso / Déficit / Cutting:
  // Preserva 100% da Massa Magra Atual: PesoAlvo = MassaMagra / (1 - (TargetBF / 100))
  if (objective.toLowerCase().includes("perda") || objective.toLowerCase().includes("déficit") || objective.toLowerCase().includes("definir")) {
    const currentFatKg = weight * (currentBF / 100);
    const leanMassKg = weight - currentFatKg;
    const targetKg = leanMassKg / (1 - (targetBF / 100));
    return Number(targetKg.toFixed(1));
  }
  // 2. Recomposição Corporal:
  // Ganho modesto de massa magra (~1.5kg) e redução de gordura até a meta
  else if (objective.toLowerCase().includes("recomposição")) {
    const currentFatKg = weight * (currentBF / 100);
    const leanMassKg = weight - currentFatKg;
    const targetKg = (leanMassKg + 1.5) / (1 - (targetBF / 100));
    return Number(targetKg.toFixed(1));
  }
  // 3. Hipertrofia / Bulking Limpo:
  // Projeta ganho sustentável de massa muscular
  else if (objective.toLowerCase().includes("hipertrofia") || objective.toLowerCase().includes("massa") || objective.toLowerCase().includes("superávit")) {
    const deltaKg = gender === "Masculino" ? 4.5 : 2.5;
    return Number((weight + deltaKg).toFixed(1));
  }
  // 4. Manutenção e Saúde / Performance:
  else {
    return Number(weight.toFixed(1));
  }
}

async function handleSaveNewPatient(event) {
  event.preventDefault();

  const name = document.getElementById("newPatientName").value.trim();
  const gender = document.getElementById("newPatientGender").value;
  const age = parseInt(document.getElementById("newPatientAge").value, 10);
  const height = parseFloat(document.getElementById("newPatientHeight").value);
  const weight = parseFloat(document.getElementById("newPatientWeight").value);
  const objective = document.getElementById("newPatientObjective").value;

  if (!name) {
    alert("Por favor, preencha o nome do paciente.");
    return;
  }

  // Gera slug ID (ex: "Carlos Eduardo" -> "carlos-eduardo")
  const id = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  // Calcula meta de peso alvo automática baseada nos módulos e objetivos
  const autoTargetWeight = calculateAutoTargetWeight({
    gender,
    age,
    height,
    currentWeight: weight,
    objective
  });

  // Limpa/Zera todos os dados históricos e módulos para o novo paciente
  currentPrescriptionItems = [];
  await db.prescriptions.delete(id);
  await db.clinicalExams.where("patientId").equals(id).delete();
  await db.assessments.where("patientId").equals(id).delete();
  await db.dietaryRecall.where("patientId").equals(id).delete();
  await db.dailyLogs.where("patientId").equals(id).delete();

  const newPatient = {
    id: id,
    name: name,
    email: `${id}@nutriax.com`,
    gender: gender,
    age: age,
    height: height,
    currentWeight: weight,
    usualWeight: weight,
    targetWeight: autoTargetWeight,
    objective: objective,
    patientType: "Praticante recreativo",
    clinicalNotes: "",
    dietaryRestrictions: "",
    cookingAvailability: "Moderada",
    mealFrequency: "4 refeições/dia",
    hydrationLiters: Number((weight * 0.035).toFixed(1)),
    neatRoutine: "Moderado",
    routineNotes: "",
    mainModality: "Musculação",
    workoutType: "Musculação / Força",
    workoutFrequency: "4x/semana",
    workoutDuration: "60 min",
    workoutIntensity: "Moderada",
    workoutTime: "",
    sleepHours: 7.5,
    sleepQuality: "Boa",
    stressLevel: "Moderado",
    activityFactor: 1.42
  };

  // Salva no banco local IndexedDB (Dexie)
  await db.patients.put(newPatient);

  // Atualiza o select da barra lateral
  await populatePatientSelect();

  // Seleciona o novo paciente
  const select = document.getElementById("activePatientSelect");
  if (select) select.value = id;

  await onPatientChange(id);

  closeNewPatientModal();

  // Salva automaticamente o novo arquivo no Google Drive
  await savePatientToCloud(id);
}

// =========================================================================
// 8. MÓDULO 01: ANAMNESE, ROTINA, TREINO & FATOR DE ATIVIDADE (FA)
// =========================================================================

// Guard para evitar auto-save durante carregamento de dados
let _isLoadingAnamnese = false;

// Debounce helper para auto-save
let _anamneseSaveTimer = null;
function _scheduleAnamneseSave() {
  if (_isLoadingAnamnese) return; // Bloqueia save durante load
  if (_anamneseSaveTimer) clearTimeout(_anamneseSaveTimer);
  _anamneseSaveTimer = setTimeout(() => {
    _anamneseSaveTimer = null;
    if (!_isLoadingAnamnese) autoSaveAnamnese(false);
  }, 300);
}

// Flush imediato: garante que qualquer save pendente seja executado ANTES do próximo load
async function _flushAnamneseSave() {
  if (_anamneseSaveTimer) {
    clearTimeout(_anamneseSaveTimer);
    _anamneseSaveTimer = null;
    // Só salva se não estiver em loading (i.e. há dado real para salvar)
    if (!_isLoadingAnamnese) {
      await autoSaveAnamnese(false);
    }
  }
}

// Helper para selecionar valores em <select> com correspondência robusta
function setSelectValue(id, val, fallback) {
  const el = document.getElementById(id);
  if (!el || !el.options || el.options.length === 0) return;

  const target = val || fallback || "";
  if (!target) return;

  // 1. Tentativa de correspondência exata por value
  for (let i = 0; i < el.options.length; i++) {
    if (el.options[i].value === target) {
      el.selectedIndex = i;
      return;
    }
  }

  // 2. Correspondência case-insensitive por value
  const lower = target.toLowerCase().trim();
  for (let i = 0; i < el.options.length; i++) {
    if (el.options[i].value.toLowerCase().trim() === lower) {
      el.selectedIndex = i;
      return;
    }
  }

  // 3. Correspondência por texto visível
  for (let i = 0; i < el.options.length; i++) {
    if (el.options[i].text.toLowerCase().trim() === lower) {
      el.selectedIndex = i;
      return;
    }
  }

  // 4. Correspondência parcial - value contém ou está contido no target
  for (let i = 0; i < el.options.length; i++) {
    const optVal = el.options[i].value.toLowerCase().trim();
    if (optVal.includes(lower) || lower.includes(optVal)) {
      el.selectedIndex = i;
      return;
    }
  }

  // 5. Fallback para o valor padrão
  if (fallback && fallback !== target) {
    for (let i = 0; i < el.options.length; i++) {
      if (el.options[i].value === fallback) {
        el.selectedIndex = i;
        return;
      }
    }
  }

  // 6. Se nenhum match, mantém o primeiro option
  el.selectedIndex = 0;
}

// Lê o valor atual de um campo do formulário de forma segura
function _getField(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  return el.value ?? null;
}

async function loadPatientAnamnese(patientId) {
  // Guard ANTES do await para fechar a janela de corrida
  _isLoadingAnamnese = true;

  let p;
  try {
    p = await db.patients.get(patientId);
  } catch(e) {
    _isLoadingAnamnese = false;
    return;
  }
  if (!p) {
    _isLoadingAnamnese = false;
    return;
  }

  try {
    const tag = document.getElementById("anamnesePatientTag");
    if (tag) tag.innerText = p.name;

    // ─── Seção 1: Objetivo & Perfil Clínico ───────────────────────────────
    setSelectValue("anamneseObjective", p.objective, "Perda de peso");
    setSelectValue("anamnesePatientType", p.patientType, "Praticante recreativo");

    const usualW = p.usualWeight || p.currentWeight || "";
    const usualWEl = document.getElementById("anamneseUsualWeight");
    if (usualWEl) usualWEl.value = usualW;

    const targetWeight = p.targetWeight ||
      calculateAutoTargetWeight({ patient: p, weight: parseFloat(usualW) || 70, objective: p.objective });
    const targetEl = document.getElementById("anamneseTargetWeight");
    if (targetEl) targetEl.value = targetWeight;

    const notesEl = document.getElementById("anamneseClinicalNotes");
    if (notesEl) notesEl.value = p.clinicalNotes || "";

    const dietEl = document.getElementById("anamneseDietaryRestrictions");
    if (dietEl) dietEl.value = p.dietaryRestrictions || "";

    // ─── Seção 2: Rotina & Hábitos ───────────────────────────────────────
    setSelectValue("anamneseCookingAvailability", p.cookingAvailability, "Moderada");
    setSelectValue("anamneseMealPreparer", p.mealPreparer, "O próprio paciente");

    const waterEl = document.getElementById("anamneseWaterIntake");
    if (waterEl) {
      waterEl.value = p.hydrationLiters ||
        (parseFloat(usualW) ? Number((parseFloat(usualW) * 0.035).toFixed(1)) : 3.0);
    }

    setSelectValue("anamneseBowelHabit", p.bowelHabit, "Regular (1x a 2x/dia)");
    setSelectValue("anamneseNeatRoutine", p.neatRoutine, "Moderado");

    const aversEl = document.getElementById("anamneseFoodAversions");
    if (aversEl) aversEl.value = p.foodAversions || "";

    const prefEl = document.getElementById("anamnesePreferredFoods");
    if (prefEl) prefEl.value = p.preferredFoods || "";

    // ─── Seção 3: Perfil de Treino ────────────────────────────────────────
    const workoutTypeToLoad = p.workoutType || p.mainModality || "Musculação / Força";
    setSelectValue("anamneseWorkoutType", workoutTypeToLoad, "Musculação / Força");

    const isSedentary = (p.patientType === "Sedentário") ||
      (workoutTypeToLoad === "Nenhum (Sedentário)");

    if (isSedentary) {
      _applyAnamneseSedentaryLock(true);
    } else {
      _applyAnamneseSedentaryLock(false);
      setSelectValue("anamneseWorkoutFrequency", p.workoutFrequency, "5x/semana");
      setSelectValue("anamneseWorkoutDuration", p.workoutDuration, "60 min");
      setSelectValue("anamneseWorkoutIntensity", p.workoutIntensity, "Moderada");
      const timeEl = document.getElementById("anamneseWorkoutTime");
      if (timeEl) timeEl.value = p.workoutTime || "";
    }

    // ─── Seção 4: Sono, Estresse & FA ────────────────────────────────────
    const sleepEl = document.getElementById("anamneseSleepHours");
    if (sleepEl) sleepEl.value = p.sleepHours || 7.5;

    setSelectValue("anamneseSleepQuality", p.sleepQuality, "Boa");
    setSelectValue("anamneseStressLevel", p.stressLevel, "Moderado");

    // FA: usa o salvo no banco. Se não existir, calcula com base nos dados
    const faEl = document.getElementById("anamneseActivityFactor");
    if (faEl) {
      faEl.value = p.activityFactor || 1.42;
    }

    // Atualiza diagnóstico de FA sem triggerar save
    _refreshFADescription(p.activityFactor || 1.42, isSedentary,
      p.neatRoutine || "Moderado",
      p.workoutFrequency || "5x/semana",
      p.workoutIntensity || "Moderada",
      p.sleepHours || 7.5);

  } finally {
    // Sempre libera o guard
    _isLoadingAnamnese = false;
  }
}

// Aplica bloqueio visual dos campos quando sedentário
function _applyAnamneseSedentaryLock(lock) {
  const fields = ["anamneseWorkoutFrequency", "anamneseWorkoutDuration",
                  "anamneseWorkoutIntensity", "anamneseWorkoutTime"];
  const defaults = ["0x/semana", "45 min", "Leve", "Não se aplica (Sedentário)"];

  fields.forEach((id, i) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lock) {
      el.value = defaults[i];
      el.disabled = true;
      el.classList.add("opacity-40", "cursor-not-allowed");
    } else {
      el.disabled = false;
      el.classList.remove("opacity-40", "cursor-not-allowed");
      if (el.value === defaults[i]) {
        const fallbacks = ["5x/semana", "60 min", "Moderada", ""];
        el.value = fallbacks[i];
      }
    }
  });
}

// Atualiza apenas o texto de diagnóstico de FA (sem recalcular)
function _refreshFADescription(fa, isSedentary, neat, freq, intensity, sleep) {
  const descEl = document.getElementById("anamneseFADescription");
  if (!descEl) return;
  const classification = fa >= 1.725 ? "Muito Ativo / Atleta" :
                         fa >= 1.55  ? "Moderadamente Ativo" :
                         fa >= 1.375 ? "Levemente Ativo" : "Sedentário";
  if (isSedentary) {
    descEl.innerHTML = `Paciente <strong>Sedentário</strong> (Opções de treino desconsideradas) + Rotina <strong>${neat}</strong> geram um FA de <strong>${Number(fa).toFixed(2)} (${classification})</strong>.`;
  } else {
    descEl.innerHTML = `Treino <strong>${freq}</strong> (${intensity}) + Rotina <strong>${neat}</strong> + Sono <strong>${sleep}h</strong> geram um Fator de Atividade sugerido de <strong>${Number(fa).toFixed(2)} (${classification})</strong>.`;
  }
}

function onAnamnesePatientTypeChange() {
  if (_isLoadingAnamnese) return;
  const patientType = document.getElementById("anamnesePatientType")?.value;
  if (patientType === "Sedentário") {
    const wtEl = document.getElementById("anamneseWorkoutType");
    if (wtEl) wtEl.value = "Nenhum (Sedentário)";
    _applyAnamneseSedentaryLock(true);
  } else {
    _applyAnamneseSedentaryLock(false);
  }
  calculateSuggestedFA();
  _scheduleAnamneseSave();
}

function onAnamneseWorkoutTypeChange(shouldAutoSave = true) {
  if (_isLoadingAnamnese) return;
  const workoutType = document.getElementById("anamneseWorkoutType")?.value;
  const isSedentary = workoutType === "Nenhum (Sedentário)" ||
    document.getElementById("anamnesePatientType")?.value === "Sedentário";

  _applyAnamneseSedentaryLock(isSedentary);
  calculateSuggestedFA();
  if (shouldAutoSave) _scheduleAnamneseSave();
}

async function onAnamneseObjectiveOrWeightChange() {
  if (_isLoadingAnamnese) return;

  const usualW = parseFloat(document.getElementById("anamneseUsualWeight")?.value);
  if (usualW && usualW > 0) {
    // Sincroniza peso com a aba de Avaliação se disponível
    const evalW = document.getElementById("evalWeight");
    if (evalW) evalW.value = usualW;
  }

  // Recalcula projeções da avaliação e metas da prescrição
  if (typeof updateEvaluationCalculations === "function") {
    updateEvaluationCalculations();
  }
  if (typeof renderPrescriptionTotals === "function") {
    renderPrescriptionTotals();
  }
  if (typeof updateDashboardAndRadar === "function") {
    updateDashboardAndRadar(activePatientId);
  }

  _scheduleAnamneseSave();
}

function calculateSuggestedFA(autoSync = true) {
  const workoutType = document.getElementById("anamneseWorkoutType")?.value || "";
  const isSedentary = workoutType === "Nenhum (Sedentário)" ||
    document.getElementById("anamnesePatientType")?.value === "Sedentário";
  const neat = document.getElementById("anamneseNeatRoutine")?.value || "Moderado";
  const freq = document.getElementById("anamneseWorkoutFrequency")?.value || "5x/semana";
  const intensity = document.getElementById("anamneseWorkoutIntensity")?.value || "Alta";
  const sleep = parseFloat(document.getElementById("anamneseSleepHours")?.value) || 7.5;

  let baseFA = 1.20; // Sedentário base

  if (isSedentary) {
    if (neat === "Leve") baseFA += 0.02;
    else if (neat === "Moderado") baseFA += 0.05;
    else if (neat === "Intenso") baseFA += 0.10;
  } else {
    if (neat === "Leve") baseFA += 0.08;
    else if (neat === "Moderado") baseFA += 0.15;
    else if (neat === "Intenso") baseFA += 0.25;

    if (freq === "2x/semana" || freq === "3x/semana") baseFA += 0.08;
    else if (freq === "4x/semana" || freq === "5x/semana") baseFA += 0.14;
    else if (freq === "6x/semana" || freq === "7x/semana") baseFA += 0.20;

    if (intensity === "Alta") baseFA += 0.05;
  }

  if (sleep >= 7.0) baseFA += 0.02;

  const finalFA = Number(baseFA.toFixed(2));
  const faInput = document.getElementById("anamneseActivityFactor");
  if (faInput) faInput.value = finalFA;

  _refreshFADescription(finalFA, isSedentary, neat, freq, intensity, sleep);

  if (autoSync) {
    const evalFA = document.getElementById("evalActivityFactor");
    if (evalFA) {
      evalFA.value = finalFA;
      if (typeof updateEvaluationCalculations === "function") updateEvaluationCalculations();
    }
  }

  return finalFA;
}

async function autoSaveAnamnese(shouldSyncCloud = false) {
  if (_isLoadingAnamnese) return; // Bloqueia save durante load
  
  const p = await db.patients.get(activePatientId);
  if (!p) return;

  // Lê todos os campos do formulário com valores seguros (não usa || para strings)
  const usualW = parseFloat(_getField("anamneseUsualWeight")) || p.usualWeight || p.currentWeight || 70.0;
  const objective = _getField("anamneseObjective") || p.objective || "Perda de peso";
  const patientType = _getField("anamnesePatientType") || p.patientType || "Praticante recreativo";
  const clinicalNotes = _getField("anamneseClinicalNotes") ?? p.clinicalNotes ?? "";
  const dietaryRestrictions = _getField("anamneseDietaryRestrictions") ?? p.dietaryRestrictions ?? "";
  const cookingAvailability = _getField("anamneseCookingAvailability") || p.cookingAvailability || "Moderada";
  const mealPreparer = _getField("anamneseMealPreparer") || p.mealPreparer || "O próprio paciente";
  const hydrationLiters = parseFloat(_getField("anamneseWaterIntake")) || p.hydrationLiters || Number((usualW * 0.035).toFixed(1));
  const bowelHabit = _getField("anamneseBowelHabit") || p.bowelHabit || "Regular (1x a 2x/dia)";
  const neatRoutine = _getField("anamneseNeatRoutine") || p.neatRoutine || "Moderado";
  const foodAversions = _getField("anamneseFoodAversions") ?? p.foodAversions ?? "";
  const preferredFoods = _getField("anamnesePreferredFoods") ?? p.preferredFoods ?? "";
  const workoutType = _getField("anamneseWorkoutType") || p.workoutType || "Musculação / Força";
  
  // Para campos de treino, usa valores salvos se estiverem desabilitados (sedentário)
  const freqEl = document.getElementById("anamneseWorkoutFrequency");
  const durEl = document.getElementById("anamneseWorkoutDuration");
  const intEl = document.getElementById("anamneseWorkoutIntensity");
  const timeEl = document.getElementById("anamneseWorkoutTime");
  const isSedentaryNow = (workoutType === "Nenhum (Sedentário)") || (patientType === "Sedentário");
  
  const workoutFrequency = (isSedentaryNow ? "0x/semana" : (freqEl?.value || p.workoutFrequency || "5x/semana"));
  const workoutDuration = (isSedentaryNow ? "45 min" : (durEl?.value || p.workoutDuration || "60 min"));
  const workoutIntensity = (isSedentaryNow ? "Leve" : (intEl?.value || p.workoutIntensity || "Moderada"));
  const workoutTime = (isSedentaryNow ? "" : (timeEl?.value ?? p.workoutTime ?? ""));

  const sleepHours = parseFloat(_getField("anamneseSleepHours")) || p.sleepHours || 7.5;
  const sleepQuality = _getField("anamneseSleepQuality") || p.sleepQuality || "Boa";
  const stressLevel = _getField("anamneseStressLevel") || p.stressLevel || "Moderado";

  const fa = calculateSuggestedFA(false);

  // Calcula novo peso-alvo com base no objetivo e peso atual
  const targetW = parseFloat(_getField("anamneseTargetWeight")) ||
    calculateAutoTargetWeight({ patient: p, weight: usualW, objective });

  const targetEl = document.getElementById("anamneseTargetWeight");
  if (targetEl && !parseFloat(_getField("anamneseTargetWeight"))) {
    targetEl.value = targetW;
  }

  // Aplica ao objeto do paciente
  Object.assign(p, {
    objective, patientType,
    usualWeight: usualW, currentWeight: usualW, targetWeight: targetW,
    clinicalNotes, dietaryRestrictions,
    cookingAvailability, mealPreparer, hydrationLiters, bowelHabit,
    neatRoutine, foodAversions, preferredFoods,
    mainModality: workoutType, workoutType,
    workoutFrequency, workoutDuration, workoutIntensity, workoutTime,
    sleepHours, sleepQuality, stressLevel,
    activityFactor: fa
  });

  await db.patients.put(p);

  // ─── Sincroniza cabeçalho ────────────────────────────────────────────────
  const hInfo = document.getElementById("headerPatientInfo");
  if (hInfo) hInfo.innerText = `${p.age} anos • ${p.height} m • ${p.currentWeight} kg`;

  const hGoal = document.getElementById("headerPatientGoal");
  if (hGoal) hGoal.innerText = p.objective;

  // ─── Sincroniza Avaliação (peso + FA) ────────────────────────────────────
  const evalW = document.getElementById("evalWeight");
  if (evalW && parseFloat(evalW.value) !== p.currentWeight) {
    evalW.value = p.currentWeight;
  }

  const evalFA = document.getElementById("evalActivityFactor");
  if (evalFA && parseFloat(evalFA.value) !== p.activityFactor) {
    evalFA.value = p.activityFactor;
  }

  updateEvaluationCalculations();

  if (shouldSyncCloud) {
    await savePatientToCloud(activePatientId);
  }
}

function attachAnamneseTriggers() {
  const selects = [
    "anamneseObjective", "anamnesePatientType",
    "anamneseCookingAvailability", "anamneseMealPreparer", "anamneseBowelHabit",
    "anamneseNeatRoutine", "anamneseWorkoutFrequency",
    "anamneseWorkoutDuration", "anamneseWorkoutIntensity",
    "anamneseSleepHours", "anamneseSleepQuality", "anamneseStressLevel"
  ];

  const textInputs = [
    "anamneseUsualWeight", "anamneseWaterIntake",
    "anamneseClinicalNotes", "anamneseDietaryRestrictions",
    "anamneseFoodAversions", "anamnesePreferredFoods",
    "anamneseWorkoutTime", "anamneseActivityFactor"
  ];

  selects.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", _scheduleAnamneseSave);
  });

  textInputs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", _scheduleAnamneseSave);
  });
}

async function savePatientAnamnese() {
  await autoSaveAnamnese(true);
  alert("✅ Anamnese, Rotina e Perfil de Treino salvos com sucesso no Dexie.js!");
}

function applyAnamneseFAToEvaluation() {
  const fa = parseFloat(document.getElementById("anamneseActivityFactor")?.value) || 1.42;
  const evalFA = document.getElementById("evalActivityFactor");
  if (evalFA) evalFA.value = fa;
  if (typeof updateEvaluationCalculations === "function") updateEvaluationCalculations();
  alert(`✅ Fator de Atividade (${fa}) aplicado com sucesso à Avaliação Antropométrica e cálculo do GET!`);
  switchTab("evaluation");
}





// =========================================================================
// 9. MÓDULO 03: RECORDATÓRIO ALIMENTAR (INGESTÃO HABITUAL 24H)
// =========================================================================

let currentRecallItems = [];
let selectedRecallFoodItem = null;

async function loadDietaryRecall(patientId = activePatientId) {
  currentRecallItems = await db.dietaryRecall.where("patientId").equals(patientId).toArray();
  renderDietaryRecallTotals();
  renderRecallMealItems();
}

async function handleRecallFoodSearchAutocomplete(val) {
  const dropdown = document.getElementById("recallFoodSearchDropdown");
  if (!dropdown) return;

  if (!val || val.length < 2) {
    dropdown.classList.add("hidden");
    return;
  }

  const allFoods = await db.foods.toArray();
  const searchVal = val.toLowerCase();
  const matches = allFoods.filter((f) => 
    (f.name && f.name.toLowerCase().includes(searchVal)) ||
    (f.brand && f.brand.toLowerCase().includes(searchVal)) ||
    (f.category && f.category.toLowerCase().includes(searchVal))
  ).slice(0, 10);

  if (matches.length === 0) {
    dropdown.classList.add("hidden");
    return;
  }

  dropdown.innerHTML = matches
    .map(
      (f) => `
    <button type="button" onclick="selectRecallFood('${f.id}')" class="w-full text-left p-3 hover:bg-zinc-800 border-b border-zinc-800 flex justify-between items-center text-xs transition-colors group">
      <div>
        <span class="font-bold text-white group-hover:text-red-400 transition-colors block">${f.name}</span>
        <span class="text-[10px] text-zinc-400 font-medium">${f.category || ""} ${f.brand ? `• ${f.brand}` : ""}</span>
      </div>
      <div class="text-right font-mono">
        <span class="text-xs font-black text-red-400 block">${Math.round(f.calories)} kcal</span>
        <span class="text-[10px] text-zinc-400">P:${f.protein}g | C:${f.carbohydrate}g</span>
      </div>
    </button>
  `
    )
    .join("");

  dropdown.classList.remove("hidden");
}

async function selectRecallFood(id) {
  const numId = Number(id);
  const food = (!isNaN(numId) ? await db.foods.get(numId) : null) || await db.foods.get(id) || await db.foods.where("name").equals(id).first();
  if (!food) return;
  selectedRecallFoodItem = food;

  const input = document.getElementById("recallSearchInput");
  if (input) input.value = food.name;

  const dropdown = document.getElementById("recallFoodSearchDropdown");
  if (dropdown) dropdown.classList.add("hidden");

  // Auto-seleciona unidade inteligente sugerida
  const unitSelect = document.getElementById("recallUnitSelect");
  const qtyInput = document.getElementById("recallQtyInput");
  const nameLow = food.name.toLowerCase();

  if (unitSelect && qtyInput) {
    if (nameLow.includes("ovo") || nameLow.includes("banana") || nameLow.includes("maçã") || nameLow.includes("pão francês")) {
      unitSelect.value = "unid";
      qtyInput.value = "2";
    } else if (nameLow.includes("pão de forma") || nameLow.includes("queijo") || nameLow.includes("fatia")) {
      unitSelect.value = "fatia";
      qtyInput.value = "2";
    } else if (nameLow.includes("whey") || nameLow.includes("albumina") || nameLow.includes("creatina")) {
      unitSelect.value = "scoop";
      qtyInput.value = "1";
    } else if (nameLow.includes("arroz") || nameLow.includes("feijão") || nameLow.includes("azeite") || nameLow.includes("pasta de amendoim") || nameLow.includes("aveia")) {
      unitSelect.value = "col_sopa";
      qtyInput.value = "3";
    } else if (nameLow.includes("filé") || nameLow.includes("file") || nameLow.includes("bife") || nameLow.includes("frango") || nameLow.includes("tilápia")) {
      unitSelect.value = "file";
      qtyInput.value = "1";
    } else if (nameLow.includes("leite") || nameLow.includes("iogurte")) {
      unitSelect.value = "copo";
      qtyInput.value = "1";
    } else {
      unitSelect.value = "g";
      qtyInput.value = "100";
    }
  }

  updateRecallLivePreview();
}

function updateRecallLivePreview() {
  const previewText = document.getElementById("recallLivePreviewText");
  const previewMacros = document.getElementById("recallLivePreviewMacros");
  if (!previewText || !previewMacros) return;

  if (!selectedRecallFoodItem) {
    previewText.innerText = "Selecione um alimento para visualizar o cálculo de unidades e macros.";
    previewMacros.innerText = "";
    return;
  }

  const rawQty = parseFloat(document.getElementById("recallQtyInput")?.value) || 0;
  const unit = document.getElementById("recallUnitSelect")?.value || "g";

  const { grams, unitLabel } = convertFoodUnitToGrams(selectedRecallFoodItem, rawQty, unit);
  const scaled = calculateMacroPortion(selectedRecallFoodItem, grams);

  previewText.innerHTML = `<span><strong>${selectedRecallFoodItem.name}</strong> • ${unitLabel}</span>`;
  previewMacros.innerHTML = `<span class="text-red-400 font-bold">${Math.round(scaled.calories)} kcal</span> • P: ${scaled.protein.toFixed(1)}g • C: ${scaled.carbohydrate.toFixed(1)}g • G: ${scaled.lipid.toFixed(1)}g • Fibra: ${scaled.fiber.toFixed(1)}g`;
}

async function handleAddRecallItem() {
  if (!selectedRecallFoodItem) {
    alert("Por favor, busque e selecione um alimento antes de adicionar ao recordatório!");
    return;
  }

  const mealName = document.getElementById("recallMealSelect").value;
  const rawQty = parseFloat(document.getElementById("recallQtyInput").value) || 100;
  const unit = document.getElementById("recallUnitSelect")?.value || "g";

  const { grams, unitLabel } = convertFoodUnitToGrams(selectedRecallFoodItem, rawQty, unit);
  const scaled = calculateMacroPortion(selectedRecallFoodItem, grams);

  const newItem = {
    id: `rec_${Date.now()}`,
    patientId: activePatientId,
    mealName,
    mealTime: mealName === "Café da manhã" ? "07:30" :
              mealName === "Lanche manhã" ? "10:00" :
              mealName === "Almoço" ? "12:30" :
              mealName === "Lanche tarde" ? "16:30" :
              mealName === "Jantar" ? "20:30" : "22:30",
    foodName: selectedRecallFoodItem.name,
    quantity: grams,
    unitDisplay: unitLabel,
    calories: scaled.calories,
    protein: scaled.protein,
    carbohydrate: scaled.carbohydrate,
    lipid: scaled.lipid,
    fiber: scaled.fiber,
  };

  await db.dietaryRecall.put(newItem);
  currentRecallItems.push(newItem);

  renderDietaryRecallTotals();
  renderRecallMealItems();

  selectedRecallFoodItem = null;
  document.getElementById("recallSearchInput").value = "";
  document.getElementById("recallQtyInput").value = "100";
  document.getElementById("recallUnitSelect").value = "g";
  updateRecallLivePreview();
}

async function removeRecallItem(id) {
  await db.dietaryRecall.delete(id);
  currentRecallItems = currentRecallItems.filter((i) => i.id !== id);
  renderDietaryRecallTotals();
  renderRecallMealItems();
}

async function clearDietaryRecall() {
  if (confirm("Deseja realmente limpar todos os itens do Recordatório Alimentar deste paciente?")) {
    await db.dietaryRecall.where("patientId").equals(activePatientId).delete();
    currentRecallItems = [];
    renderDietaryRecallTotals();
    renderRecallMealItems();
  }
}

async function saveDietaryRecallToPatient() {
  alert(`✅ Recordatório Alimentar (${currentRecallItems.length} itens) salvo com sucesso!`);
  await savePatientToCloud(activePatientId);
}

function renderDietaryRecallTotals() {
  const totals = currentRecallItems.reduce(
    (acc, item) => ({
      kcal: acc.kcal + item.calories,
      protein: acc.protein + item.protein,
      carb: acc.carb + item.carbohydrate,
      lipid: acc.lipid + item.lipid,
      fiber: acc.fiber + (item.fiber || 0),
    }),
    { kcal: 0, protein: 0, carb: 0, lipid: 0, fiber: 0 }
  );

  if (document.getElementById("recallKcal")) document.getElementById("recallKcal").innerText = Math.round(totals.kcal);
  if (document.getElementById("recallProtein")) document.getElementById("recallProtein").innerText = `${Math.round(totals.protein)}g`;
  if (document.getElementById("recallCarb")) document.getElementById("recallCarb").innerText = `${Math.round(totals.carb)}g`;
  if (document.getElementById("recallLipid")) document.getElementById("recallLipid").innerText = `${Math.round(totals.lipid)}g`;
  if (document.getElementById("recallFiber")) document.getElementById("recallFiber").innerText = `${Math.round(totals.fiber)}g`;

  // Comparação com Prescrição Oficial Calculada em Tempo Real
  const presKcal = currentPrescriptionItems.reduce((acc, i) => acc + i.calories, 0);
  const presProt = currentPrescriptionItems.reduce((acc, i) => acc + i.protein, 0);

  const targetKcal = presKcal > 0 ? Math.round(presKcal) : 1890;
  const targetProt = presProt > 0 ? Math.round(presProt) : 191;
  const diffKcal = Math.round(totals.kcal - targetKcal);
  const diffProt = Math.round(totals.protein - targetProt);

  if (document.getElementById("recallDiffKcal")) {
    document.getElementById("recallDiffKcal").innerText = `${Math.round(totals.kcal)} vs ${targetKcal} kcal (${diffKcal > 0 ? `+${diffKcal}` : diffKcal} kcal)`;
  }
  if (document.getElementById("recallDiffProt")) {
    document.getElementById("recallDiffProt").innerText = `${Math.round(totals.protein)}g vs ${targetProt}g (${diffProt > 0 ? `+${diffProt}` : diffProt}g)`;
  }
  if (document.getElementById("recallEnergyBalance")) {
    document.getElementById("recallEnergyBalance").innerText = diffKcal < 0 ? "Déficit Basal Inicial" : "Superávit / Adequado";
  }
}

function renderRecallMealItems() {
  const container = document.getElementById("recallMealContainer");
  if (!container) return;

  const mealGroups = ["Café da manhã", "Lanche manhã", "Almoço", "Lanche tarde", "Jantar", "Ceia"];

  container.innerHTML = mealGroups
    .map((group) => {
      const items = currentRecallItems.filter((i) => i.mealName === group);
      if (items.length === 0) return "";

      const groupKcal = items.reduce((acc, i) => acc + i.calories, 0);
      const groupProt = items.reduce((acc, i) => acc + i.protein, 0);
      const groupCarb = items.reduce((acc, i) => acc + i.carbohydrate, 0);
      const groupLip = items.reduce((acc, i) => acc + i.lipid, 0);

      return `
      <div class="bg-zinc-900/90 rounded-3xl border border-zinc-800 shadow-card-dark overflow-hidden mb-4">
        <div class="bg-zinc-950 text-white p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-zinc-800/80">
          <div class="flex items-center gap-2.5">
            <span class="w-3 h-3 rounded-full bg-red-600 shadow-sm shadow-red-600/50"></span>
            <h3 class="font-black text-sm text-white">
              ${group} <span class="text-xs text-zinc-400 font-normal font-mono">(${items[0]?.mealTime || "Habitual"})</span>
            </h3>
          </div>
          <div class="flex items-center gap-3 text-xs font-mono">
            <span class="bg-zinc-950 text-white border border-zinc-800 px-2.5 py-0.5 rounded-full font-bold shadow-sm">
              <span class="text-red-400 font-black">${Math.round(groupKcal)} kcal</span>
            </span>
            <span class="text-zinc-300 font-medium">P: ${groupProt.toFixed(1)}g</span>
            <span class="text-zinc-300 font-medium">C: ${groupCarb.toFixed(1)}g</span>
            <span class="text-zinc-300 font-medium">G: ${groupLip.toFixed(1)}g</span>
          </div>
        </div>

        <div class="divide-y divide-zinc-800/70">
          ${items
            .map(
              (item) => `
            <div class="p-3.5 flex items-center justify-between hover:bg-zinc-800/50 text-xs transition-colors group">
              <div class="min-w-0 pr-2">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-white text-xs">${item.foodName}</span>
                  <span class="bg-zinc-950 text-zinc-300 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md border border-zinc-700">
                    ${item.unitDisplay || `${item.quantity}g`}
                  </span>
                </div>
                <div class="text-[11px] text-zinc-400 font-mono mt-0.5 flex gap-2">
                  <span class="text-red-400 font-bold">${Math.round(item.calories)} kcal</span>
                  <span>Proteína: ${Number(item.protein).toFixed(1)}g</span>
                  <span>Carboidrato: ${Number(item.carbohydrate).toFixed(1)}g</span>
                  <span>Lipídios: ${Number(item.lipid).toFixed(1)}g</span>
                </div>
              </div>

              <button
                onclick="removeRecallItem('${item.id}')"
                title="Remover item do recordatório"
                class="text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 p-2 rounded-xl transition-colors"
              >
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          `
            )
            .join("")}
        </div>
      </div>
    `;
    })
    .join("");

  if (window.lucide) lucide.createIcons();
}


// =========================================================================
// 10. MÓDULO 07: EVOLUÇÃO TEMPORAL & GRÁFICOS INTERATIVOS (CHART.JS)
// =========================================================================

let chartWeightInstance = null;
let chartFatPercentInstance = null;
let chartBodyCompInstance = null;

async function loadAssessmentsAndRenderCharts(patientId = activePatientId) {
  let evals = await db.assessments.where("patientId").equals(patientId).toArray();

  if (evals.length === 0) {
    evals = initialAssessmentsData.filter(e => e.patientId === patientId);
  }

  // Ordena por data cronológica
  evals.sort((a, b) => new Date(a.date) - new Date(b.date));

  // 1. Atualiza Summary Stat Cards
  if (evals.length > 0) {
    const first = evals[0];
    const last = evals[evals.length - 1];

    const weightDiff = (last.weight - first.weight).toFixed(2);
    const leanDiff = (last.leanMass - first.leanMass).toFixed(2);
    const fatDiff = (last.fatPercent - first.fatPercent).toFixed(2);
    const waistDiff = ((last.waist || 96) - (first.waist || 102)).toFixed(1);

    if (document.getElementById("evoWeightChange")) {
      document.getElementById("evoWeightChange").innerText = `${weightDiff > 0 ? `+${weightDiff}` : weightDiff} kg`;
    }
    if (document.getElementById("evoLeanGain")) {
      document.getElementById("evoLeanGain").innerText = `${leanDiff > 0 ? `+${leanDiff}` : leanDiff} kg`;
    }
    if (document.getElementById("evoFatReduction")) {
      document.getElementById("evoFatReduction").innerText = `${fatDiff > 0 ? `+${fatDiff}` : fatDiff} %`;
    }
    if (document.getElementById("evoWaistReduction")) {
      document.getElementById("evoWaistReduction").innerText = `${waistDiff > 0 ? `+${waistDiff}` : waistDiff} cm`;
    }
  }

  // 2. Renderiza Tabela de Histórico (Dark Titanium & High Contrast)
  const tbody = document.getElementById("evaluationsTableBody");
  if (tbody) {
    tbody.innerHTML = evals
      .map(
        (e) => `
      <tr class="hover:bg-zinc-800/60 transition-colors group">
        <td class="p-3.5 pl-5 font-bold font-mono text-zinc-200">${e.date}</td>
        <td class="p-3.5 font-black font-mono text-white">${Number(e.weight).toFixed(2)} kg</td>
        <td class="p-3.5 font-mono text-red-400 font-bold">${Number(e.leanMass).toFixed(2)} kg</td>
        <td class="p-3.5 font-mono text-zinc-400 font-bold">${Number(e.fatMass).toFixed(2)} kg</td>
        <td class="p-3.5 font-mono font-black text-amber-400">${Number(e.fatPercent).toFixed(2)} %</td>
        <td class="p-3.5 font-mono text-zinc-300 font-medium">${e.waist ? `${e.waist} cm` : "—"}</td>
        <td class="p-3.5 text-right pr-5">
          <button
            onclick="deleteAssessment('${e.id}')"
            title="Excluir medição"
            class="p-1.5 bg-zinc-800 text-zinc-400 hover:bg-rose-600 hover:text-white rounded-lg transition-colors border border-zinc-700 shadow-sm"
          >
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </td>
      </tr>
    `
      )
      .join("");
  }

  // 3. Renderiza Gráficos Chart.js (Dark Titanium & Crimson Red Design)
  const labels = evals.map((e) => {
    const parts = e.date.split("-");
    return `${parts[2]}/${parts[1]}`;
  });

  const p = await db.patients.get(patientId);
  const targetWeight = (p && p.targetWeight) ? p.targetWeight : calculateAutoTargetWeight({ patient: p });
  const targetLine = evals.map(() => targetWeight);

  // Gráfico 1: Peso vs Meta
  const ctxWeight = document.getElementById("chartWeightHistory")?.getContext("2d");
  if (ctxWeight && typeof Chart !== "undefined") {
    if (chartWeightInstance) chartWeightInstance.destroy();
    chartWeightInstance = new Chart(ctxWeight, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Peso Total (kg)",
            data: evals.map((e) => e.weight),
            borderColor: "#dc2626",
            backgroundColor: "rgba(220, 38, 38, 0.15)",
            borderWidth: 3,
            fill: true,
            tension: 0.3,
            pointBackgroundColor: "#dc2626",
            pointBorderColor: "#ffffff",
            pointRadius: 5,
          },
          {
            label: "Peso Alvo / Meta (kg)",
            data: targetLine,
            borderColor: "#71717a",
            borderDash: [5, 5],
            borderWidth: 2,
            pointRadius: 0,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { 
          legend: { 
            position: "top", 
            labels: { color: "#e4e4e7", font: { size: 11, weight: "bold" } } 
          },
          tooltip: {
            backgroundColor: "#09090b",
            titleColor: "#ffffff",
            bodyColor: "#e4e4e7",
            borderColor: "#27272a",
            borderWidth: 1,
            padding: 10
          }
        },
        scales: {
          y: { 
            beginAtZero: false, 
            grid: { color: "#27272a" },
            ticks: { color: "#a1a1aa" }
          },
          x: { 
            grid: { display: false },
            ticks: { color: "#a1a1aa" }
          },
        },
      },
    });
  }

  // Gráfico 2: % de Gordura
  const ctxFat = (document.getElementById("chartBodyFatHistory") || document.getElementById("chartFatPercentHistory"))?.getContext("2d");
  if (ctxFat && typeof Chart !== "undefined") {
    if (chartFatPercentInstance) chartFatPercentInstance.destroy();
    chartFatPercentInstance = new Chart(ctxFat, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "% Gordura Corporal (Siri)",
            data: evals.map((e) => e.fatPercent),
            borderColor: "#ef4444",
            backgroundColor: "rgba(239, 68, 68, 0.15)",
            borderWidth: 3,
            fill: true,
            tension: 0.3,
            pointBackgroundColor: "#ef4444",
            pointBorderColor: "#ffffff",
            pointRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { 
          legend: { 
            position: "top", 
            labels: { color: "#e4e4e7", font: { size: 11, weight: "bold" } } 
          },
          tooltip: {
            backgroundColor: "#09090b",
            titleColor: "#ffffff",
            bodyColor: "#e4e4e7",
            borderColor: "#27272a",
            borderWidth: 1,
            padding: 10
          }
        },
        scales: {
          y: { 
            beginAtZero: false, 
            grid: { color: "#27272a" },
            ticks: { color: "#a1a1aa" }
          },
          x: { 
            grid: { display: false },
            ticks: { color: "#a1a1aa" }
          },
        },
      },
    });
  }

  // Gráfico 3: Massa Magra vs Massa Gorda (Stacked Bar Proporcional com beginAtZero: true)
  const ctxComp = document.getElementById("chartBodyCompHistory")?.getContext("2d");
  if (ctxComp && typeof Chart !== "undefined") {
    if (chartBodyCompInstance) chartBodyCompInstance.destroy();
    chartBodyCompInstance = new Chart(ctxComp, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Massa Magra (kg)",
            data: evals.map((e) => e.leanMass),
            backgroundColor: "#dc2626",
            borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 6, bottomRight: 6 },
          },
          {
            label: "Massa Gorda (kg)",
            data: evals.map((e) => e.fatMass),
            backgroundColor: "#52525b",
            borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { 
          legend: { 
            position: "top", 
            labels: { color: "#e4e4e7", font: { size: 11, weight: "bold" } } 
          },
          tooltip: {
            backgroundColor: "#09090b",
            titleColor: "#ffffff",
            bodyColor: "#e4e4e7",
            borderColor: "#27272a",
            borderWidth: 1,
            padding: 10,
            callbacks: {
              afterBody: function(items) {
                if (items && items.length > 0) {
                  const idx = items[0].dataIndex;
                  const total = (Number(evals[idx].leanMass) + Number(evals[idx].fatMass)).toFixed(2);
                  return `Peso Total: ${total} kg`;
                }
                return "";
              }
            }
          }
        },
        scales: {
          y: { 
            stacked: true, 
            beginAtZero: true, 
            grid: { color: "#27272a" },
            ticks: { 
              color: "#a1a1aa",
              callback: function(val) { return val + " kg"; }
            }
          },
          x: { 
            stacked: true, 
            grid: { display: false },
            ticks: { color: "#a1a1aa" }
          },
        },
      },
    });
  }

  if (window.lucide) lucide.createIcons();
}

// =========================================================================
// 13. GUIA VISUAL DE SHAPE & % DE GORDURA ALVO (11 NÍVEIS OFICIAIS)
// =========================================================================

const shapeGuideData = {
  Masculino: [
    { percent: 5, label: "Definição Extrema", description: "Abdômen trincado, alta vascularização, pernas muito definidas.", tag: "Competição" },
    { percent: 8, label: "Muito Definido", description: "Separação muscular evidente, peitoral marcado.", tag: "Atleta" },
    { percent: 10, label: "Definido", description: "Abdômen visível, boa separação muscular geral.", tag: "Fit Pro" },
    { percent: 12, label: "Atlético", description: "Abdômen levemente marcado, condição atlética.", tag: "Atlético" },
    { percent: 15, label: "Saudável Fit", description: "Aparência saudável, músculos visíveis em boa forma.", tag: "Saudável" },
    { percent: 18, label: "Condicionado", description: "Menor definição muscular, composição normal.", tag: "Normal" },
    { percent: 20, label: "Média Saudável", description: "Saúde em dia, sem definição muscular aparente.", tag: "Média" },
    { percent: 22, label: "Acima da Média", description: "Abdômen relaxado, acúmulo moderado de gordura.", tag: "Atenção" },
    { percent: 25, label: "Sobrepeso", description: "Abdômen proeminente, pouca definição muscular.", tag: "Sobrepeso" },
    { percent: 30, label: "Obesidade Leve", description: "Acúmulo elevado, flancos e pernas com acúmulo.", tag: "Alerta" },
    { percent: 35, label: "Obesidade Moderada", description: "Abdômen volumoso, alto acúmulo de gordura corporal.", tag: "Crítico" },
  ],
  Feminino: [
    { percent: 12, label: "Definição Extrema", description: "Altíssima definição muscular, abdômen e pernas fibrados.", tag: "Competição" },
    { percent: 15, label: "Muito Definida", description: "Linhas abdominais visíveis, vascularização leve.", tag: "Atleta" },
    { percent: 18, label: "Definida", description: "Abdômen reto, definição nos braços e pernas.", tag: "Fit Pro" },
    { percent: 20, label: "Atlética", description: "Excelente tônus muscular, aparência firme e atlética.", tag: "Atlética" },
    { percent: 22, label: "Saudável Fit", description: "Curvas suaves, boa forma e saúde em dia.", tag: "Saudável" },
    { percent: 25, label: "Média Saudável", description: "Composição corporal comum, sem definição marcada.", tag: "Média" },
    { percent: 28, label: "Condicionada", description: "Acúmulo leve em quadris e abdômen inferior.", tag: "Normal" },
    { percent: 30, label: "Acima da Média", description: "Curvas acentuadas, menor tônus muscular.", tag: "Atenção" },
    { percent: 32, label: "Sobrepeso Leve", description: "Acúmulo moderado em flancos e coxas.", tag: "Sobrepeso" },
    { percent: 35, label: "Sobrepeso", description: "Acúmulo de gordura corporal visível e volumoso.", tag: "Alerta" },
    { percent: 40, label: "Obesidade Leve", description: "Acúmulo elevado e dobras volumosas.", tag: "Crítico" },
  ]
};

// Matriz de Posições CSS Sprite (shapes_banner.jpg)
const shapeSpritePositions = {
  Masculino: [
    { percent: 5, posX: 0, posY: 28.5 },
    { percent: 8, posX: 10, posY: 28.5 },
    { percent: 10, posX: 20, posY: 28.5 },
    { percent: 12, posX: 30, posY: 28.5 },
    { percent: 15, posX: 40, posY: 28.5 },
    { percent: 18, posX: 50, posY: 28.5 },
    { percent: 20, posX: 60, posY: 28.5 },
    { percent: 22, posX: 70, posY: 28.5 },
    { percent: 25, posX: 80, posY: 28.5 },
    { percent: 30, posX: 90, posY: 28.5 },
    { percent: 35, posX: 100, posY: 28.5 },
  ],
  Feminino: [
    { percent: 12, posX: 0, posY: 67.5 },
    { percent: 15, posX: 10, posY: 67.5 },
    { percent: 18, posX: 20, posY: 67.5 },
    { percent: 20, posX: 30, posY: 67.5 },
    { percent: 22, posX: 40, posY: 67.5 },
    { percent: 25, posX: 50, posY: 67.5 },
    { percent: 28, posX: 60, posY: 67.5 },
    { percent: 30, posX: 70, posY: 67.5 },
    { percent: 32, posX: 80, posY: 67.5 },
    { percent: 35, posX: 90, posY: 67.5 },
    { percent: 40, posX: 100, posY: 67.5 },
  ]
};

let currentShapeGuideGender = "Masculino";

function openShapeGuideModal(initialGender) {
  const modal = document.getElementById("shapeGuideModal");
  if (!modal) return;

  const evalGender = document.getElementById("evalGender")?.value || "Masculino";
  currentShapeGuideGender = initialGender || evalGender;
  switchShapeGuideGender(currentShapeGuideGender);

  modal.classList.remove("hidden");
  if (window.lucide) lucide.createIcons();
}

function closeShapeGuideModal() {
  const modal = document.getElementById("shapeGuideModal");
  if (modal) modal.classList.add("hidden");
}

function switchShapeGuideGender(gender) {
  currentShapeGuideGender = gender;
  const btnMale = document.getElementById("shapeTabMale");
  const btnFemale = document.getElementById("shapeTabFemale");

  if (gender === "Masculino") {
    if (btnMale) {
      btnMale.className = "px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold transition-all flex items-center gap-1 shadow-sm shadow-red-950";
    }
    if (btnFemale) {
      btnFemale.className = "px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white font-bold transition-all flex items-center gap-1";
    }
  } else {
    if (btnMale) {
      btnMale.className = "px-3 py-1.5 rounded-lg text-zinc-400 hover:text-white font-bold transition-all flex items-center gap-1";
    }
    if (btnFemale) {
      btnFemale.className = "px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold transition-all flex items-center gap-1 shadow-sm shadow-red-950";
    }
  }

  renderShapeCards(gender);
}

function renderShapeCards(gender) {
  const container = document.getElementById("shapeCardsGrid");
  if (!container) return;

  const currentTarget = parseFloat(document.getElementById("evalTargetFatPercent")?.value) || 10;
  const list = shapeGuideData[gender] || shapeGuideData.Masculino;
  const positions = shapeSpritePositions[gender] || shapeSpritePositions.Masculino;

  container.innerHTML = list.map((item, idx) => {
    const isSelected = Math.abs(item.percent - currentTarget) < 1.5;
    const borderClass = isSelected 
      ? "border-red-600 shadow-crimson-glow scale-[1.02] bg-zinc-900" 
      : "border-zinc-800 hover:border-red-600 hover:scale-[1.03] bg-zinc-900/90";

    const sprite = positions[idx] || { posX: idx * 10, posY: gender === "Masculino" ? 28.5 : 67.5 };
    const posX = sprite.posX;
    const posY = sprite.posY;

    return `
      <div
        onclick="selectVisualShape(${item.percent}, '${item.label}', '${gender}')"
        class="border ${borderClass} transition-all cursor-pointer p-3 rounded-2xl flex flex-col items-center text-center group relative overflow-hidden"
      >
        <!-- Shape Visual Preview Slot (CSS Sprite Recorte Oficial) -->
        <div class="w-full h-36 rounded-lg mb-2 overflow-hidden border border-zinc-800 bg-zinc-950 relative group-hover:border-red-500/50 transition-all flex flex-col justify-between p-1.5 shadow-inner">
          <!-- Sprite Cropped Image Layer -->
          <div 
            class="absolute inset-0 bg-no-repeat transition-transform duration-300 group-hover:scale-105"
            style="background-image: url('shapes_banner.jpg'); background-position: ${posX}% ${posY}%; background-size: 1100% auto;"
          ></div>
          
          <!-- Tag e Seleção Badge -->
          <div class="relative z-10 flex justify-between items-start w-full">
            <span class="text-[9px] font-mono text-zinc-300 font-black uppercase bg-zinc-950/85 backdrop-blur-sm px-1.5 py-0.5 rounded border border-zinc-800 shadow-sm">${item.tag}</span>
            ${isSelected ? `
              <span class="bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shadow-md shadow-red-950">
                ✓
              </span>
            ` : ''}
          </div>
        </div>

        <span class="bg-red-600/20 text-red-500 font-black text-xs px-2.5 py-0.5 rounded-full border border-red-600/40 mb-1">
          ${item.percent}%
        </span>
        <h4 class="text-white font-bold text-xs uppercase tracking-tight group-hover:text-red-400 transition-colors line-clamp-1">
          ${item.label}
        </h4>
        <p class="text-zinc-400 text-[10px] leading-tight mt-1 line-clamp-2">
          ${item.description}
        </p>
      </div>
    `;
  }).join("");

  if (window.lucide) lucide.createIcons();
}

function selectVisualShape(percent, label, gender) {
  const targetInput = document.getElementById("evalTargetFatPercent");
  if (targetInput) {
    targetInput.value = percent;
  }

  const badge = document.getElementById("shapeCategoryBadge");
  if (badge) {
    badge.innerText = `${label} (${percent}%)`;
    badge.className = "bg-red-950/80 text-red-400 border border-red-800/80 px-2.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shadow-sm shadow-red-950";
  }

  updateEvaluationCalculations();
  closeShapeGuideModal();
}

function onTargetBodyFatInputChange(val) {
  const bf = parseFloat(val) || 10;
  const gender = document.getElementById("evalGender")?.value || "Masculino";
  const list = shapeGuideData[gender] || shapeGuideData.Masculino;
  
  let closest = list[0];
  let minDiff = 999;
  list.forEach(item => {
    const diff = Math.abs(item.percent - bf);
    if (diff < minDiff) {
      minDiff = diff;
      closest = item;
    }
  });

  const badge = document.getElementById("shapeCategoryBadge");
  if (badge) {
    badge.innerText = `${closest.label} (${bf}%)`;
  }

  updateEvaluationCalculations();
}

function onEvalGenderChange(gender) {
  currentShapeGuideGender = gender;
  onTargetBodyFatInputChange(document.getElementById("evalTargetFatPercent")?.value);
}

// =========================================================================
// 11. MÓDULO 02: EXAMES CLÍNICOS LABORATORIAIS & MOTOR DE CONDUTAS
// =========================================================================

async function loadClinicalExams(patientId = activePatientId) {
  const p = await db.patients.get(patientId);
  const tag = document.getElementById("examsPatientTag");
  if (tag && p) tag.innerText = p.name;

  let exam = await db.clinicalExams.where("patientId").equals(patientId).first();
  if (!exam && patientId === "paulo-vitor") {
    exam = initialClinicalExamsData.find(e => e.patientId === patientId) || initialClinicalExamsData[0];
  }

  if (document.getElementById("examDateInput")) document.getElementById("examDateInput").value = exam ? (exam.examDate || "2026-06-20") : new Date().toISOString().split("T")[0];
  if (document.getElementById("examGlucose")) document.getElementById("examGlucose").value = exam ? (exam.fastingGlucose || "") : "";
  if (document.getElementById("examInsulin")) document.getElementById("examInsulin").value = exam ? (exam.fastingInsulin || "") : "";
  if (document.getElementById("examHba1c")) document.getElementById("examHba1c").value = exam ? (exam.hba1c || "") : "";
  
  if (document.getElementById("examTotalCholesterol")) document.getElementById("examTotalCholesterol").value = exam ? (exam.totalCholesterol || "") : "";
  if (document.getElementById("examHdl")) document.getElementById("examHdl").value = exam ? (exam.hdl || "") : "";
  if (document.getElementById("examLdl")) document.getElementById("examLdl").value = exam ? (exam.ldl || "") : "";
  if (document.getElementById("examTriglycerides")) document.getElementById("examTriglycerides").value = exam ? (exam.triglycerides || "") : "";

  if (document.getElementById("examTgo")) document.getElementById("examTgo").value = exam ? (exam.tgo || "") : "";
  if (document.getElementById("examTgp")) document.getElementById("examTgp").value = exam ? (exam.tgp || "") : "";
  if (document.getElementById("examUrea")) document.getElementById("examUrea").value = exam ? (exam.urea || "") : "";
  if (document.getElementById("examCreatinine")) document.getElementById("examCreatinine").value = exam ? (exam.creatinine || "") : "";
  if (document.getElementById("examUricAcid")) document.getElementById("examUricAcid").value = exam ? (exam.uricAcid || "") : "";

  if (document.getElementById("examFerritin")) document.getElementById("examFerritin").value = exam ? (exam.ferritin || "") : "";
  if (document.getElementById("examVitaminD")) document.getElementById("examVitaminD").value = exam ? (exam.vitaminD || "") : "";
  if (document.getElementById("examVitaminB12")) document.getElementById("examVitaminB12").value = exam ? (exam.vitaminB12 || "") : "";
  if (document.getElementById("examTsh")) document.getElementById("examTsh").value = exam ? (exam.tsh || "") : "";

  renderClinicalAlerts();
  renderPrescriptionClinicalAlerts(patientId);
}

function getClinicalExamsFormData() {
  return {
    patientId: activePatientId,
    examDate: document.getElementById("examDateInput")?.value || new Date().toISOString().split("T")[0],
    fastingGlucose: parseFloat(document.getElementById("examGlucose")?.value) || 0,
    fastingInsulin: parseFloat(document.getElementById("examInsulin")?.value) || 0,
    hba1c: parseFloat(document.getElementById("examHba1c")?.value) || 0,
    totalCholesterol: parseFloat(document.getElementById("examTotalCholesterol")?.value) || 0,
    hdl: parseFloat(document.getElementById("examHdl")?.value) || 0,
    ldl: parseFloat(document.getElementById("examLdl")?.value) || 0,
    triglycerides: parseFloat(document.getElementById("examTriglycerides")?.value) || 0,
    tgo: parseFloat(document.getElementById("examTgo")?.value) || 0,
    tgp: parseFloat(document.getElementById("examTgp")?.value) || 0,
    urea: parseFloat(document.getElementById("examUrea")?.value) || 0,
    creatinine: parseFloat(document.getElementById("examCreatinine")?.value) || 0,
    uricAcid: parseFloat(document.getElementById("examUricAcid")?.value) || 0,
    ferritin: parseFloat(document.getElementById("examFerritin")?.value) || 0,
    vitaminD: parseFloat(document.getElementById("examVitaminD")?.value) || 0,
    vitaminB12: parseFloat(document.getElementById("examVitaminB12")?.value) || 0,
    tsh: parseFloat(document.getElementById("examTsh")?.value) || 0,
  };
}

function onClinicalExamsInput() {
  renderClinicalAlerts();
  renderPrescriptionClinicalAlerts(activePatientId);
}

async function saveClinicalExams() {
  const data = getClinicalExamsFormData();
  data.id = `exam_${activePatientId}_${Date.now()}`;

  // Remove anterior do mesmo paciente ou atualiza
  await db.clinicalExams.where("patientId").equals(activePatientId).delete();
  await db.clinicalExams.put(data);

  renderClinicalAlerts();
  renderPrescriptionClinicalAlerts(activePatientId);

  alert("✅ Exames clínicos e condutas nutricionais salvos com sucesso no Dexie.js!");
  await savePatientToCloud(activePatientId);
}

function renderClinicalAlerts() {
  const data = getClinicalExamsFormData();
  const hasValues = Object.entries(data).some(([k, v]) => k !== "patientId" && k !== "examDate" && parseFloat(v) > 0);

  const homaBadge = document.getElementById("badgeHomaIR");
  const countersEl = document.getElementById("examsSummaryCounters");
  const container = document.getElementById("clinicalAlertsListContainer");

  if (!hasValues) {
    if (homaBadge) homaBadge.innerText = "HOMA-IR: —";
    if (countersEl) {
      countersEl.innerHTML = `<span class="bg-zinc-950 text-zinc-400 border border-zinc-700 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><i data-lucide="info" class="w-3.5 h-3.5"></i> Sem exames cadastrados</span>`;
    }
    if (container) {
      container.innerHTML = `
        <div class="p-6 bg-zinc-950/80 rounded-2xl border border-zinc-800 text-center space-y-2 col-span-full">
          <p class="text-xs text-zinc-300 font-bold">Nenhum exame laboratorial registrado para este paciente.</p>
          <p class="text-[11px] text-zinc-500">Preencha os biomarcadores acima e clique em "Salvar Exames" para gerar os alertas e condutas nutricionais automáticas.</p>
        </div>
      `;
    }
    if (window.lucide) lucide.createIcons();
    return;
  }

  const result = analyzeClinicalExams(data);

  // 1. Atualiza Badge HOMA-IR
  if (homaBadge) {
    if (result.homaIR > 0) {
      homaBadge.innerText = `HOMA-IR: ${result.homaIR}`;
      homaBadge.className = result.homaIR > 2.5 
        ? "bg-amber-950/80 text-amber-300 border border-amber-800/80 text-[10px] font-bold px-2 py-0.5 rounded-md font-mono"
        : "bg-zinc-950 text-zinc-300 border border-zinc-700 text-[10px] font-bold px-2 py-0.5 rounded-md font-mono";
    } else {
      homaBadge.innerText = "HOMA-IR: —";
    }
  }

  // 2. Atualiza Resumo de Contadores
  if (countersEl) {
    countersEl.innerHTML = `
      ${result.riskCount > 0 ? `<span class="bg-rose-950/80 text-rose-300 border border-rose-800/80 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><i data-lucide="alert-circle" class="w-3.5 h-3.5"></i> ${result.riskCount} Risco(s)</span>` : ""}
      ${result.warningCount > 0 ? `<span class="bg-amber-950/80 text-amber-300 border border-amber-800/80 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i> ${result.warningCount} Atenção</span>` : ""}
      ${result.optimalCount > 0 && result.riskCount === 0 && result.warningCount === 0 ? `<span class="bg-zinc-950 text-zinc-300 border border-zinc-700 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1"><i data-lucide="check-circle-2" class="w-3.5 h-3.5 text-zinc-400"></i> Perfil Adequado</span>` : ""}
    `;
  }

  // 3. Renderiza os Cards de Alertas e Condutas
  if (!container) return;

  container.innerHTML = result.alerts
    .map((alert) => {
      const isRisk = alert.type === "risk";
      const isWarning = alert.type === "warning";

      const cardBg = isRisk ? "bg-rose-950/30 border-rose-800/60 text-white" :
                     isWarning ? "bg-amber-950/30 border-amber-800/60 text-white" :
                     "bg-zinc-950/80 border-zinc-800 text-white";

      const badgeBg = isRisk ? "bg-rose-600 text-white" :
                      isWarning ? "bg-amber-500 text-zinc-950 font-black" :
                      "bg-zinc-800 text-zinc-300 border border-zinc-700";

      const titleColor = isRisk ? "text-rose-400" :
                         isWarning ? "text-amber-400" :
                         "text-white";

      const iconName = isRisk ? "alert-circle" : isWarning ? "alert-triangle" : "check-circle";

      return `
      <div class="p-4 rounded-2xl border ${cardBg} shadow-sm space-y-2.5 transition-all text-xs">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2">
            <i data-lucide="${iconName}" class="w-4 h-4 ${isRisk ? 'text-rose-500' : isWarning ? 'text-amber-500' : 'text-zinc-400'} shrink-0"></i>
            <h4 class="font-black ${titleColor} text-xs">${alert.title}</h4>
          </div>
          <span class="${badgeBg} text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
            ${alert.badge}
          </span>
        </div>

        <div class="p-2 bg-zinc-900 rounded-xl border border-zinc-800 font-mono text-[11px] font-bold text-zinc-200">
          ${alert.marker}
        </div>

        <div class="text-[11px] text-zinc-300 leading-relaxed">
          <strong class="text-white block mb-0.5 font-bold">🎯 Conduta Nutricional Recomendada:</strong>
          ${alert.recommendation}
        </div>
      </div>
    `;
    })
    .join("");

  if (window.lucide) lucide.createIcons();
}

async function renderPrescriptionClinicalAlerts(patientId = activePatientId) {
  let exam = await db.clinicalExams.where("patientId").equals(patientId).first();
  if (!exam && patientId === "paulo-vitor") {
    exam = initialClinicalExamsData.find(e => e.patientId === patientId) || initialClinicalExamsData[0];
  }

  const badgeEl = document.getElementById("prescriptionAlertsBadge");
  const listEl = document.getElementById("prescriptionClinicalAlertsList");

  if (!exam) {
    if (badgeEl) {
      badgeEl.innerText = "Sem exames cadastrados";
      badgeEl.className = "bg-zinc-900 text-zinc-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-zinc-700";
    }
    if (listEl) {
      listEl.innerHTML = `<p class="text-xs text-zinc-500 p-2 text-center">Nenhum exame laboratorial registrado para este paciente.</p>`;
    }
    return;
  }

  const result = analyzeClinicalExams(exam);

  if (badgeEl) {
    const totalIssues = result.riskCount + result.warningCount;
    if (totalIssues > 0) {
      badgeEl.innerText = `${totalIssues} alerta(s) de atenção/risco`;
      badgeEl.className = result.riskCount > 0
        ? "bg-rose-500/20 text-rose-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-rose-500/30"
        : "bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30";
    } else {
      badgeEl.innerText = "Exames normais ✓";
      badgeEl.className = "bg-zinc-900 text-zinc-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-zinc-700";
    }
  }

  if (listEl) {
    listEl.innerHTML = result.alerts
      .map(
        (a) => `
      <div class="p-2.5 bg-zinc-900/90 rounded-xl border border-zinc-800 flex items-start gap-2.5 text-xs">
        <span class="w-2 h-2 rounded-full mt-1.5 shrink-0 ${a.type === 'risk' ? 'bg-rose-500' : a.type === 'warning' ? 'bg-amber-500' : 'bg-zinc-500'}"></span>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <strong class="text-white font-bold text-xs">${a.title}</strong>
            <span class="text-[10px] text-zinc-400 font-mono">(${a.marker})</span>
          </div>
          <p class="text-zinc-300 text-[11px] mt-0.5 leading-snug font-normal">
            👉 ${a.recommendation}
          </p>
        </div>
      </div>
    `
      )
      .join("");
  }

  if (window.lucide) lucide.createIcons();
}

let isPrescriptionAlertsCollapsed = false;
function togglePrescriptionClinicalAlerts() {
  const listEl = document.getElementById("prescriptionClinicalAlertsList");
  const textEl = document.getElementById("prescriptionAlertsToggleText");
  const iconEl = document.getElementById("prescriptionAlertsToggleIcon");

  if (!listEl) return;
  isPrescriptionAlertsCollapsed = !isPrescriptionAlertsCollapsed;

  if (isPrescriptionAlertsCollapsed) {
    listEl.classList.add("hidden");
    if (textEl) textEl.innerText = "Expandir";
    if (iconEl) iconEl.setAttribute("data-lucide", "chevron-down");
  } else {
    listEl.classList.remove("hidden");
    if (textEl) textEl.innerText = "Recolher";
    if (iconEl) iconEl.setAttribute("data-lucide", "chevron-up");
  }

  if (window.lucide) lucide.createIcons();
}

// =========================================================================
// 12. MÓDULO 06: CONTROLE DE ADESÃO & TIMELINE DE COMPLIANCE
// =========================================================================

async function loadAdherenceDashboard(patientId = activePatientId) {
  const p = await db.patients.get(patientId);
  const tag = document.getElementById("adherencePatientTag");
  if (tag && p) tag.innerText = p.name;

  let logs = await db.dailyLogs.where("patientId").equals(patientId).reverse().toArray();
  if (!logs || logs.length === 0) {
    logs = initialDailyLogsData.filter(d => d.patientId === patientId);
    if (logs.length === 0) logs = initialDailyLogsData;
  }

  // 1. Calcula os KPIs de Adesão
  const score = calculateAdherenceScore(logs);

  if (document.getElementById("adherenceKpiPercent")) {
    document.getElementById("adherenceKpiPercent").innerText = `${score.adherenceRate}%`;
  }
  if (document.getElementById("adherenceKpiBadge")) {
    const badgeEl = document.getElementById("adherenceKpiBadge");
    badgeEl.innerText = score.classification;
    badgeEl.className = `${score.classificationBadge} text-[10px] font-bold px-2.5 py-0.5 rounded-full border`;
  }
  if (document.getElementById("adherenceKpiMealsCount")) {
    document.getElementById("adherenceKpiMealsCount").innerText = `${score.followedMealsCount} de ${score.totalMealsTracked} refeições dentro do plano`;
  }
  if (document.getElementById("adherenceKpiProblemMeal")) {
    document.getElementById("adherenceKpiProblemMeal").innerText = score.mostProblematicMeal;
  }
  if (document.getElementById("adherenceKpiErrorsDetail")) {
    document.getElementById("adherenceKpiErrorsDetail").innerText = `${score.missedMealsCount} furos totais e ${score.modifiedMealsCount} trocas registradas`;
  }
  if (document.getElementById("adherenceKpiHydration")) {
    document.getElementById("adherenceKpiHydration").innerText = `${score.hydrationDaysMet} de ${score.hydrationTotalDays} dias`;
  }
  if (document.getElementById("adherenceKpiHydrationDetail")) {
    const targetWater = (p && p.anamnese && p.anamnese.hydrationLiters) ? p.anamnese.hydrationLiters : 4.0;
    document.getElementById("adherenceKpiHydrationDetail").innerText = `${score.hydrationPercent}% de conformidade (Meta: ${targetWater}L/dia)`;
  }

  // 2. Renderiza o Feed de Linha do Tempo
  renderAdherenceTimeline(logs);
}

function renderAdherenceTimeline(logs = []) {
  const container = document.getElementById("adherenceTimelineFeed");
  if (!container) return;

  if (logs.length === 0) {
    container.innerHTML = `
      <div class="text-center py-10 text-slate-400">
        <i data-lucide="clipboard-x" class="w-8 h-8 mx-auto mb-2 opacity-50"></i>
        <p class="font-bold text-sm text-slate-600">Nenhum check-in de adesão registrado ainda.</p>
        <p class="text-xs">Clique no botão acima para registrar o primeiro dia do paciente.</p>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
    return;
  }

  container.innerHTML = logs
    .map((dayLog) => {
      const isWaterMet = dayLog.hydrationMet;
      const meals = Array.isArray(dayLog.meals) ? dayLog.meals : [];

      return `
      <div class="bg-zinc-950 rounded-3xl border border-zinc-800 p-5 space-y-4 shadow-card-dark text-white">
        <!-- Cabeçalho do Dia -->
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-zinc-800 pb-3">
          <div class="flex items-center gap-2.5">
            <span class="w-3 h-3 rounded-full bg-red-600 shadow-sm shadow-red-600/50"></span>
            <h3 class="font-black text-white text-sm">
              ${dayLog.dayLabel || dayLog.date}
            </h3>
            <span class="bg-zinc-900 text-red-400 border border-zinc-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md">
              Score: ${dayLog.overallScore || 90}%
            </span>
          </div>

          <div class="flex items-center gap-2 text-xs">
            <span class="font-bold text-zinc-400 text-[11px]">Hidratação:</span>
            <span class="${isWaterMet ? 'bg-blue-950/80 text-blue-300 border-blue-800/80' : 'bg-amber-950/80 text-amber-300 border-amber-800/80'} border px-2.5 py-0.5 rounded-full font-bold font-mono text-[11px] flex items-center gap-1">
              <i data-lucide="droplets" class="w-3.5 h-3.5 ${isWaterMet ? 'text-blue-400' : 'text-amber-400'}"></i>
              ${dayLog.hydrationConsumedLiters || 0}L / ${dayLog.hydrationGoalLiters || 4.0}L
            </span>
          </div>
        </div>

        <!-- Grade de Refeições do Dia -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          ${meals
            .map((meal) => {
              const isFollowed = meal.status === "followed";
              const isModified = meal.status === "modified";
              const isMissed = meal.status === "missed";

              const cardBg = isFollowed
                ? "bg-zinc-900/90 border-zinc-800 hover:border-zinc-700"
                : isModified
                ? "bg-amber-950/20 border-amber-900/60 hover:border-amber-700"
                : "bg-rose-950/20 border-rose-900/60 hover:border-rose-700";

              const badgeClass = isFollowed
                ? "bg-emerald-950/80 text-emerald-300 border-emerald-800/80"
                : isModified
                ? "bg-amber-950/80 text-amber-300 border-amber-800/80"
                : "bg-rose-950/80 text-rose-300 border-rose-800/80";

              const statusText = isFollowed
                ? "Seguiu 100%"
                : isModified
                ? "Modificou / Substituiu"
                : "Não realizou / Furou";

              const iconName = isFollowed
                ? "check-circle-2"
                : isModified
                ? "alert-triangle"
                : "x-circle";

              return `
              <div class="p-4 rounded-2xl border ${cardBg} shadow-sm space-y-2.5 transition-all text-xs flex flex-col justify-between">
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-1 border-b border-zinc-800 pb-1.5">
                    <span class="font-black text-white text-xs flex items-center gap-1.5">
                      ${meal.mealName}
                      <span class="text-[10px] text-zinc-400 font-normal font-mono">(${meal.mealTime || "—"})</span>
                    </span>
                    <span class="${badgeClass} border text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                      <i data-lucide="${iconName}" class="w-3 h-3"></i> ${statusText}
                    </span>
                  </div>

                  <div class="text-[11px] text-zinc-300">
                    <span class="font-bold text-zinc-400 block text-[10px] uppercase">Prescrição:</span>
                    <p class="font-medium text-zinc-200 line-clamp-2">${meal.plannedFood || "Conforme dieta prescrita"}</p>
                  </div>

                  ${meal.patientNotes ? `
                    <div class="p-2.5 bg-zinc-950 rounded-xl border border-zinc-800 text-[11px] text-zinc-300 italic">
                      <strong class="not-italic text-white font-bold block mb-0.5">💬 Relato do Paciente:</strong>
                      "${meal.patientNotes}"
                    </div>
                  ` : `
                    <div class="text-[10px] text-zinc-500 italic">Sem observações adicionais.</div>
                  `}
                </div>
              </div>
            `;
            })
            .join("")}
        </div>
      </div>
    `;
    })
    .join("");

  if (window.lucide) {
    lucide.createIcons();
  }
}

function openAdherenceCheckInModal() {
  const modal = document.getElementById("adherenceCheckInModal");
  if (!modal) return;

  const dateInput = document.getElementById("adherenceModalDate");
  if (dateInput) dateInput.value = new Date().toISOString().split("T")[0];

  const mealsContainer = document.getElementById("adherenceModalMealsContainer");
  if (mealsContainer) {
    const mealNames = ["Café da manhã", "Lanche manhã", "Almoço", "Lanche tarde", "Jantar"];
    mealsContainer.innerHTML = mealNames
      .map(
        (m, idx) => `
      <div class="p-3 bg-slate-50 border rounded-xl space-y-2">
        <div class="flex justify-between items-center">
          <strong class="text-slate-900 font-bold text-xs">${m}</strong>
          <select id="mealStatus_${idx}" class="p-1.5 border rounded-lg font-bold bg-white text-xs">
            <option value="followed" selected>🟢 Seguiu 100%</option>
            <option value="modified">🟡 Modificou / Substituiu</option>
            <option value="missed">🔴 Furou / Não Realizou</option>
          </select>
        </div>
        <input id="mealNotes_${idx}" type="text" placeholder="Observações/substituições do paciente (opcional)..." class="w-full p-2 border rounded-lg bg-white text-[11px]">
      </div>
    `
      )
      .join("");
  }

  modal.classList.remove("hidden");
  if (window.lucide) lucide.createIcons();
}

function closeAdherenceCheckInModal() {
  const modal = document.getElementById("adherenceCheckInModal");
  if (modal) modal.classList.add("hidden");
}

async function handleSaveAdherenceCheckIn(event) {
  event.preventDefault();

  const dateVal = document.getElementById("adherenceModalDate")?.value || new Date().toISOString().split("T")[0];
  const waterVal = parseFloat(document.getElementById("adherenceModalWater")?.value) || 4.0;
  const p = await db.patients.get(activePatientId);
  const targetWater = (p && p.anamnese && p.anamnese.hydrationLiters) ? p.anamnese.hydrationLiters : 4.0;

  const mealNames = ["Café da manhã", "Lanche manhã", "Almoço", "Lanche tarde", "Jantar"];
  const mealsData = mealNames.map((name, idx) => ({
    mealName: name,
    mealTime: idx === 0 ? "08:00" : idx === 1 ? "10:30" : idx === 2 ? "12:30" : idx === 3 ? "16:30" : "20:30",
    status: document.getElementById(`mealStatus_${idx}`)?.value || "followed",
    plannedFood: "Conforme prescrição ativa",
    patientNotes: document.getElementById(`mealNotes_${idx}`)?.value || ""
  }));

  const followedCount = mealsData.filter(m => m.status === "followed").length;
  const score = Math.round((followedCount / mealsData.length) * 100);

  const newLog = {
    id: `log_${activePatientId}_${Date.now()}`,
    patientId: activePatientId,
    date: dateVal,
    dayLabel: `${dateVal.split("-")[2]}/${dateVal.split("-")[1]}/${dateVal.split("-")[0]}`,
    hydrationGoalLiters: targetWater,
    hydrationConsumedLiters: waterVal,
    hydrationMet: waterVal >= targetWater,
    overallScore: score,
    meals: mealsData
  };

  await db.dailyLogs.put(newLog);
  closeAdherenceCheckInModal();
  await loadAdherenceDashboard(activePatientId);
  alert("✅ Check-in diário de adesão salvo com sucesso no Dexie.js!");
  await savePatientToCloud(activePatientId);
}




