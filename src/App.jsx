import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Home,
  Utensils,
  ScanLine,
  BarChart3,
  User,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Camera,
  Keyboard,
  Trash2,
  Check,
  X,
  Sun,
  Moon,
  LogOut,
  Mail,
  Phone,
  BookMarked,
  Sparkles,
  Calendar as CalendarIcon,
  RotateCcw,
  Target,
  Dumbbell,
  Sliders,
  Loader2,
  ArrowUp,
  ArrowDown,
  Settings,
  Pencil,
  PieChart,
} from 'lucide-react';

// ============================================================================
// CONFIGURATION SUPABASE (Injectée automatiquement par Vite / Vercel)
// ============================================================================
const SUPABASE_URL =
  (typeof __VITE_SUPABASE_URL__ !== 'undefined' && __VITE_SUPABASE_URL__) ||
  (typeof window !== 'undefined' && window.__SUPABASE_URL__) ||
  '';

const SUPABASE_ANON_KEY =
  (typeof __VITE_SUPABASE_ANON_KEY__ !== 'undefined' && __VITE_SUPABASE_ANON_KEY__) ||
  (typeof window !== 'undefined' && window.__SUPABASE_ANON_KEY__) ||
  '';

const HAS_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const SESSION_STORAGE_KEY = 'mon_suivi_sb_session_v1';

const BRAND_GREEN = '#1bb566';
const OCEAN_BLUE = '#0ea5e9';

// ============================================================================
// CLIENT SUPABASE NATIF (Auth + Base PostgreSQL + Edge Functions via fetch)
// ============================================================================
function loadStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStoredSession(session) {
  try {
    if (session) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function sbAuthRequest(path, body, accessToken = null) {
  const headers = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
  };
  if (accessToken) {
    headers.Authorization = 'Bearer ' + accessToken;
  }
  const res = await fetch(SUPABASE_URL + '/auth/v1' + path, {
    method: 'POST',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.msg || data.error_description || data.message || 'Erreur d’authentification');
  }
  return data;
}

async function sbRestRequest(path, { method = 'GET', body, token, prefer } = {}) {
  const headers = {
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
    Authorization: 'Bearer ' + (token || SUPABASE_ANON_KEY),
  };
  if (prefer) {
    headers.Prefer = prefer;
  }
  const res = await fetch(SUPABASE_URL + '/rest/v1' + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return { data: null, error: null };
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      data: null,
      error: new Error(data?.message || data?.hint || 'Erreur base de données'),
    };
  }
  return { data, error: null };
}

async function sbInvokeFunction(fnName, body, token) {
  const res = await fetch(SUPABASE_URL + '/functions/v1/' + fnName, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + (token || SUPABASE_ANON_KEY),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || 'Erreur lors de l’appel serveur');
  }
  return data;
}

// ============================================================================
// RÉFÉRENCES NUTRITIONNELLES (13 Vitamines + 7 Minéraux = 20 Micronutriments)
// ============================================================================
const NUTRIENT_REFERENCES = [
  { key: 'vit_a_mcg', label: 'Vitamine A', unit: 'µg', dailyRef: 800, group: 'vitamin' },
  { key: 'vit_c_mg', label: 'Vitamine C', unit: 'mg', dailyRef: 80, group: 'vitamin' },
  { key: 'vit_d_mcg', label: 'Vitamine D', unit: 'µg', dailyRef: 5, group: 'vitamin' },
  { key: 'vit_e_mg', label: 'Vitamine E', unit: 'mg', dailyRef: 12, group: 'vitamin' },
  { key: 'vit_k_mcg', label: 'Vitamine K', unit: 'µg', dailyRef: 75, group: 'vitamin' },
  { key: 'vit_b1_mg', label: 'Vitamine B1', unit: 'mg', dailyRef: 1.1, group: 'vitamin' },
  { key: 'vit_b2_mg', label: 'Vitamine B2', unit: 'mg', dailyRef: 1.4, group: 'vitamin' },
  { key: 'vit_b3_mg', label: 'Vitamine B3', unit: 'mg', dailyRef: 16, group: 'vitamin' },
  { key: 'vit_b5_mg', label: 'Vitamine B5', unit: 'mg', dailyRef: 6, group: 'vitamin' },
  { key: 'vit_b6_mg', label: 'Vitamine B6', unit: 'mg', dailyRef: 1.4, group: 'vitamin' },
  { key: 'vit_b8_mcg', label: 'Vitamine B8', unit: 'µg', dailyRef: 40, group: 'vitamin' },
  { key: 'vit_b9_mcg', label: 'Vitamine B9', unit: 'µg', dailyRef: 250, group: 'vitamin' },
  { key: 'vit_b12_mcg', label: 'Vitamine B12', unit: 'µg', dailyRef: 2.5, group: 'vitamin' },
  { key: 'calcium_mg', label: 'Calcium', unit: 'mg', dailyRef: 800, group: 'mineral' },
  { key: 'magnesium_mg', label: 'Magnésium', unit: 'mg', dailyRef: 375, group: 'mineral' },
  { key: 'potassium_mg', label: 'Potassium', unit: 'mg', dailyRef: 2000, group: 'mineral' },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg', dailyRef: 2000, group: 'mineral' },
  { key: 'iron_mg', label: 'Fer', unit: 'mg', dailyRef: 14, group: 'mineral' },
  { key: 'zinc_mg', label: 'Zinc', unit: 'mg', dailyRef: 10, group: 'mineral' },
  { key: 'phosphorus_mg', label: 'Phosphore', unit: 'mg', dailyRef: 700, group: 'mineral' },
];

const DEFAULT_MEALS = [
  { meal_key: 'petit_dejeuner', label: 'Petit-déjeuner', is_default: true, position: 0 },
  { meal_key: 'dejeuner', label: 'Déjeuner', is_default: true, position: 1 },
  { meal_key: 'diner', label: 'Dîner', is_default: true, position: 2 },
  { meal_key: 'colation', label: 'Collation', is_default: true, position: 3 },
];

const ACTIVITY_LEVELS = {
  sedentaire: { label: 'Sédentaire (peu ou pas de sport)', factor: 1.2 },
  leger: { label: 'Légèrement actif (1–3 j/sem)', factor: 1.35 },
  modere: { label: 'Modérément actif (3–5 j/sem)', factor: 1.5 },
  actif: { label: 'Actif (6–7 j/sem)', factor: 1.68 },
  intense: { label: 'Très actif (sport intense / 2×/jour)', factor: 1.85 },
};

const GOAL_TYPES = {
  prise_de_masse: { label: 'Prise de masse', calFactor: 1.1, proteinPerKg: 1.95, fatShare: 0.28 },
  recomposition: { label: 'Recomposition', calFactor: 1.0, proteinPerKg: 1.85, fatShare: 0.27 },
  perte_de_graisse: { label: 'Perte de graisse', calFactor: 0.85, proteinPerKg: 2.1, fatShare: 0.25 },
  maintien: { label: 'Maintien', calFactor: 1.0, proteinPerKg: 1.6, fatShare: 0.28 },
};

const DIETARY_OPTIONS = [
  {
    key: 'vegetarien',
    label: 'Végétarien',
    impact: 'Fer +35 %, Zinc +25 % (biodisponibilité)',
  },
  {
    key: 'vegan',
    label: 'Végan',
    impact: 'Protéines +0,1 g/kg, Fer +35 %, Zinc +25 %',
  },
];

// ============================================================================
// FONCTIONS UTILITAIRES & CALCUL MÉTABOLIQUE ANSES / EFSA
// ============================================================================
function localDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function formatFrenchDate(dateStr) {
  const today = localDateStr(0);
  const yesterday = localDateStr(-1);
  const tomorrow = localDateStr(1);
  if (dateStr === today) return "Aujourd'hui";
  if (dateStr === yesterday) return 'Hier';
  if (dateStr === tomorrow) return 'Demain';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

function scaleValue(per100g, grams) {
  return ((Number(per100g) || 0) * (Number(grams) || 0)) / 100;
}

function fmt(val, decimals = 0) {
  const n = Number(val) || 0;
  return n.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function analyzeProfileRequirements(profile) {
  const weight = Math.max(35, Number(profile?.weight_kg) || 75);
  const targetWeight = Number(profile?.target_weight_kg) || weight;
  const height = Math.max(120, Number(profile?.height_cm) || 175);
  const age = Math.max(15, Number(profile?.age) || 30);
  const isFemale = profile?.sex === 'femme';
  const workouts = Math.max(0, Number(profile?.workouts_per_week) || 0);
  const prefs = Array.isArray(profile?.dietary_preferences) ? profile.dietary_preferences : [];
  const isPlantBased = prefs.includes('vegan') || prefs.includes('vegetarien');
  const isVegan = prefs.includes('vegan');

  // 1. Métabolisme de base (Mifflin-St Jeor) & TDEE
  const sexOffset = isFemale ? -161 : 5;
  const bmr = Math.round(10 * weight + 6.25 * height - 5 * age + sexOffset);
  const actFactor = ACTIVITY_LEVELS[profile?.activity_level]?.factor ?? 1.5;
  const workoutBonus = workouts * 40;
  const tdee = Math.round(bmr * actFactor + workoutBonus);

  // 2. Ajustement calorique selon l'objectif et le poids visé
  const goalKey = profile?.goal_type || 'recomposition';
  const goalMeta = GOAL_TYPES[goalKey] ?? GOAL_TYPES.recomposition;
  let calFactor = goalMeta.calFactor;
  const weightDiff = targetWeight - weight;

  if (goalKey === 'perte_de_graisse' && weightDiff < -5) {
    calFactor = 0.82;
  } else if (goalKey === 'prise_de_masse' && weightDiff > 4) {
    calFactor = 1.12;
  } else if (goalKey === 'recomposition') {
    if (weightDiff < -2) calFactor = 0.95;
    else if (weightDiff > 2) calFactor = 1.03;
  }

  const autoCalories = Math.max(Math.round(bmr * 0.95), Math.round(tdee * calFactor));
  const calories =
    profile?.daily_calorie_target && Number(profile.daily_calorie_target) > 0
      ? Math.round(Number(profile.daily_calorie_target))
      : autoCalories;

  // 3. Macronutriments
  const refWeight = weightDiff < -4 ? weight * 0.65 + targetWeight * 0.35 : weight;
  const workoutProtBonus = Math.min(0.2, Math.max(0, workouts - 2) * 0.05);
  const veganProtBonus = isVegan ? 0.1 : 0;
  const effectiveProteinPerKg = Number(
    (goalMeta.proteinPerKg + workoutProtBonus + veganProtBonus).toFixed(2),
  );
  const protein_g = Math.round(refWeight * effectiveProteinPerKg);

  const minFat = Math.round(weight * 0.85);
  const maxFat = Math.round(weight * 1.3);
  const rawFat = Math.round((calories * goalMeta.fatShare) / 9);
  const fat_g = Math.min(maxFat, Math.max(minFat, rawFat));

  const carbs_g = Math.max(60, Math.round((calories - protein_g * 4 - fat_g * 9) / 4));
  const fiber_g = Math.max(28, Math.round((calories / 1000) * 14));

  // 4. 20 Micronutriments personnalisés (Références ANSES / EFSA)
  const baseIron = isFemale && age < 50 ? 16 : 11;
  const iron_mg = Number((isPlantBased ? baseIron * 1.35 : baseIron).toFixed(1));

  const baseZinc = isFemale ? 9.5 : 12;
  const zinc_mg = Number((isPlantBased ? baseZinc * 1.25 : baseZinc).toFixed(1));

  const baseMagnesium = isFemale ? 300 : 380;
  const highActivity =
    workouts >= 3 || profile?.activity_level === 'actif' || profile?.activity_level === 'intense';
  const magnesium_mg = Math.round(highActivity ? baseMagnesium * 1.1 : baseMagnesium);

  const calcium_mg = age < 25 || age >= 65 ? 1000 : 950;
  const vit_a_mcg = isFemale ? 650 : 750;
  const vit_e_mg = isFemale ? 11 : 13;
  const vit_k_mcg = Math.max(75, Math.round(weight * 1.0));

  const vit_b1_mg = Math.max(1.1, Number(((calories / 1000) * 0.42).toFixed(2)));
  const vit_b2_mg = workouts >= 3 ? 1.8 : 1.6;
  const vit_b3_mg = Math.max(14, Math.round((calories / 1000) * 6.7));
  const vit_b5_mg = calories > 2600 ? 7 : 6;
  const vit_b6_mg = Math.max(isFemale ? 1.6 : 1.7, Number((protein_g * 0.015).toFixed(2)));

  const potassium_mg = 3500 + (workouts >= 3 ? 300 : 0);
  const sodium_mg = 2000 + (workouts >= 4 ? 250 : 0);

  const goals = {
    calories,
    protein_g,
    carbs_g,
    fat_g,
    fiber_g,
    vit_a_mcg,
    vit_c_mg: 110,
    vit_d_mcg: 15,
    vit_e_mg,
    vit_k_mcg,
    vit_b1_mg,
    vit_b2_mg,
    vit_b3_mg,
    vit_b5_mg,
    vit_b6_mg,
    vit_b8_mcg: 40,
    vit_b9_mcg: 330,
    vit_b12_mcg: 4,
    calcium_mg,
    magnesium_mg,
    potassium_mg,
    sodium_mg,
    iron_mg,
    zinc_mg,
    phosphorus_mg: 550,
  };

  const microNotes = [];
  if (isFemale && age < 50) {
    microNotes.push('Fer fixé à ' + fmt(iron_mg, 1) + ' mg/j (besoins féminins < 50 ans selon ANSES).');
  } else {
    microNotes.push(
      'Fer fixé à ' +
        fmt(iron_mg, 1) +
        ' mg/j (référence adulte ' +
        (isFemale ? '≥ 50 ans' : 'homme') +
        ').',
    );
  }
  if (isPlantBased) {
    microNotes.push('Fer (+35 %) et Zinc (+25 %) majorés pour compenser les phytates de l’alimentation végétale.');
  }
  if (highActivity) {
    microNotes.push(
      'Magnésium (' +
        magnesium_mg +
        ' mg) et Potassium (' +
        potassium_mg +
        ' mg) majorés pour votre activité sportive.',
    );
  }
  microNotes.push(
    'Vitamines B1 (' +
      fmt(vit_b1_mg, 2) +
      ' mg), B3 (' +
      vit_b3_mg +
      ' mg) et B6 (' +
      fmt(vit_b6_mg, 2) +
      ' mg) indexées sur vos calories et protéines.',
  );

  return {
    goals,
    bmr,
    tdee,
    autoCalories,
    calDelta: calories - tdee,
    proteinPerKg: Number((protein_g / weight).toFixed(2)),
    fatPerKg: Number((fat_g / weight).toFixed(2)),
    carbsPerKg: Number((carbs_g / weight).toFixed(2)),
    microNotes,
  };
}

function calculateProfileGoals(profile) {
  return analyzeProfileRequirements(profile).goals;
}

// ============================================================================
// COMPOSANT PRINCIPAL DE L'APPLICATION
// ============================================================================
export default function App() {
  const [isDark, setIsDark] = useState(false);
  const [session, setSession] = useState(() => loadStoredSession());
  const [dataLoading, setDataLoading] = useState(false);

  const [profile, setProfile] = useState({
    display_name: 'Alex',
    sex: 'homme',
    age: 30,
    height_cm: 175,
    weight_kg: 75,
    target_weight_kg: 75,
    activity_level: 'modere',
    workouts_per_week: 3,
    goal_type: 'recomposition',
    daily_calorie_target: null,
    dietary_preferences: [],
  });
  const [goals, setGoals] = useState(() => calculateProfileGoals(null));
  const [foods, setFoods] = useState([]);
  const [meals, setMeals] = useState(() =>
    DEFAULT_MEALS.map((m) => ({
      id: m.meal_key,
      label: m.label,
      isDefault: m.is_default,
      position: m.position,
    })),
  );
  const [entries, setEntries] = useState([]);
  const [templates, setTemplates] = useState([]);

  const [tab, setTab] = useState('home');
  const [selectedDate, setSelectedDate] = useState(() => localDateStr(0));
  const [nutritionSubTab, setNutritionSubTab] = useState('journal');

  // Modales
  const [addFoodMeal, setAddFoodMeal] = useState(null);
  const [editEntry, setEditEntry] = useState(null);
  const [goalsSheetOpen, setGoalsSheetOpen] = useState(false);
  const [manageMealsOpen, setManageMealsOpen] = useState(false);
  const [saveTplMeal, setSaveTplMeal] = useState(null);
  const [applyTplMeal, setApplyTplMeal] = useState(null);
  const [newFoodOpen, setNewFoodOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  function updateSession(newSession) {
    setSession(newSession);
    saveStoredSession(newSession);
  }

  // Chargement des données depuis Supabase dès que la session est active
  useEffect(() => {
    if (!HAS_SUPABASE || !session?.user || !session?.access_token) return;
    loadUserData(session);
  }, [session?.user?.id, session?.access_token]);

  async function loadUserData(activeSession) {
    const user = activeSession.user;
    const token = activeSession.access_token;
    setDataLoading(true);

    try {
      // A. Profil
      const { data: profRows } = await sbRestRequest(
        '/profiles?id=eq.' + user.id + '&select=*',
        { token },
      );
      const profData = Array.isArray(profRows) ? profRows[0] : null;

      let activeProfile = profile;
      if (profData) {
        activeProfile = {
          ...profile,
          ...profData,
          dietary_preferences: profData.dietary_preferences || [],
        };
        setProfile(activeProfile);
      } else {
        const defaultName = user.email ? user.email.split('@')[0] : 'Utilisateur';
        activeProfile = { ...profile, id: user.id, display_name: defaultName };
        await sbRestRequest('/profiles?on_conflict=id', {
          method: 'POST',
          token,
          prefer: 'resolution=merge-duplicates',
          body: { id: user.id, display_name: defaultName },
        });
        setProfile(activeProfile);
      }

      // B. Objectifs
      const { data: goalRows } = await sbRestRequest(
        '/goals?user_id=eq.' + user.id + '&select=*',
        { token },
      );
      const goalsData = Array.isArray(goalRows) ? goalRows[0] : null;

      if (goalsData) {
        setGoals(goalsData);
      } else {
        const initialGoals = calculateProfileGoals(activeProfile);
        await sbRestRequest('/goals?on_conflict=user_id', {
          method: 'POST',
          token,
          prefer: 'resolution=merge-duplicates',
          body: { user_id: user.id, ...initialGoals },
        });
        setGoals(initialGoals);
      }

      // C. Repas personnalisés et ordre
      const { data: userMealsData } = await sbRestRequest(
        '/user_meals?user_id=eq.' + user.id + '&select=*&order=position.asc',
        { token },
      );

      if (Array.isArray(userMealsData) && userMealsData.length > 0) {
        setMeals(
          userMealsData.map((m) => ({
            id: m.meal_key,
            dbId: m.id,
            label: m.label,
            isDefault: m.is_default,
            position: m.position,
          })),
        );
      } else {
        const rows = DEFAULT_MEALS.map((m) => ({
          user_id: user.id,
          meal_key: m.meal_key,
          label: m.label,
          is_default: m.is_default,
          position: m.position,
        }));
        const { data: insertedMeals } = await sbRestRequest('/user_meals', {
          method: 'POST',
          token,
          prefer: 'return=representation',
          body: rows,
        });
        if (Array.isArray(insertedMeals)) {
          setMeals(
            insertedMeals
              .sort((a, b) => a.position - b.position)
              .map((m) => ({
                id: m.meal_key,
                dbId: m.id,
                label: m.label,
                isDefault: m.is_default,
                position: m.position,
              })),
          );
        }
      }

      // D. Base d'aliments (CIQUAL partagés + aliments personnels)
      const { data: foodsData } = await sbRestRequest('/foods?select=*&order=name.asc', { token });
      if (Array.isArray(foodsData)) setFoods(foodsData);

      // E. Journal alimentaire (30 derniers jours)
      const minDate = localDateStr(-30);
      const { data: entriesData } = await sbRestRequest(
        '/food_entries?user_id=eq.' + user.id + '&date=gte.' + minDate + '&select=*&order=created_at.asc',
        { token },
      );
      if (Array.isArray(entriesData)) setEntries(entriesData);

      // F. Modèles de repas
      await reloadTemplates(user.id, token);
    } finally {
      setDataLoading(false);
    }
  }

  async function reloadTemplates(userId, token) {
    const { data: tplRows } = await sbRestRequest(
      '/meal_templates?user_id=eq.' +
        userId +
        '&select=id,name,meal,meal_template_items(id,food_id,quantity_g)&order=created_at.desc',
      { token },
    );

    if (Array.isArray(tplRows)) {
      setTemplates(
        tplRows.map((t) => ({
          id: t.id,
          name: t.name,
          meal: t.meal,
          items: t.meal_template_items || [],
        })),
      );
    }
  }

  const foodsMap = useMemo(() => {
    const map = {};
    foods.forEach((f) => {
      map[f.id] = f;
    });
    return map;
  }, [foods]);

  const mealsMap = useMemo(() => {
    const map = {};
    meals.forEach((m) => {
      map[m.id] = m.label;
    });
    return map;
  }, [meals]);

  const dayEntries = useMemo(
    () => entries.filter((e) => e.date === selectedDate),
    [entries, selectedDate],
  );

  const dayTotals = useMemo(() => {
    const totals = {
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fat_g: 0,
      fiber_g: 0,
    };
    NUTRIENT_REFERENCES.forEach((n) => {
      totals[n.key] = 0;
    });

    dayEntries.forEach((entry) => {
      const food = foodsMap[entry.food_id];
      if (!food) return;
      totals.calories += scaleValue(food.calories, entry.quantity_g);
      totals.protein_g += scaleValue(food.protein_g, entry.quantity_g);
      totals.carbs_g += scaleValue(food.carbs_g, entry.quantity_g);
      totals.fat_g += scaleValue(food.fat_g, entry.quantity_g);
      totals.fiber_g += scaleValue(food.fiber_g, entry.quantity_g);
      NUTRIENT_REFERENCES.forEach((n) => {
        totals[n.key] += scaleValue(food[n.key], entry.quantity_g);
      });
    });
    return totals;
  }, [dayEntries, foodsMap]);

  function shiftDate(delta) {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    const ny = dt.getFullYear();
    const nm = String(dt.getMonth() + 1).padStart(2, '0');
    const nd = String(dt.getDate()).padStart(2, '0');
    setSelectedDate(ny + '-' + nm + '-' + nd);
  }

  // ==========================================================================
  // OPÉRATIONS CRUD SUPABASE
  // ==========================================================================
  async function handleAddEntry(foodId, mealId, quantityG) {
    if (!HAS_SUPABASE || !session?.user) {
      const localEntry = {
        id: 'e_' + Date.now(),
        date: selectedDate,
        meal: mealId,
        food_id: foodId,
        quantity_g: Number(quantityG),
      };
      setEntries((prev) => [...prev, localEntry]);
      showToast('Aliment ajouté au journal');
      return;
    }

    const { data, error } = await sbRestRequest('/food_entries', {
      method: 'POST',
      token: session.access_token,
      prefer: 'return=representation',
      body: {
        user_id: session.user.id,
        date: selectedDate,
        meal: mealId,
        food_id: foodId,
        quantity_g: Number(quantityG),
      },
    });

    const created = Array.isArray(data) ? data[0] : data;
    if (!error && created) {
      setEntries((prev) => [...prev, created]);
      showToast('Aliment ajouté au journal');
    }
  }

  async function handleUpdateEntry(entryId, newGrams) {
    if (HAS_SUPABASE && session?.access_token) {
      const { error } = await sbRestRequest('/food_entries?id=eq.' + entryId, {
        method: 'PATCH',
        token: session.access_token,
        body: { quantity_g: newGrams },
      });
      if (error) return;
    }

    setEntries((prev) =>
      prev.map((e) => (e.id === entryId ? { ...e, quantity_g: newGrams } : e)),
    );
    setEditEntry(null);
    showToast('Quantité mise à jour');
  }

  async function handleDeleteEntry(entryId) {
    if (HAS_SUPABASE && session?.access_token) {
      const { error } = await sbRestRequest('/food_entries?id=eq.' + entryId, {
        method: 'DELETE',
        token: session.access_token,
      });
      if (error) return;
    }

    setEntries((prev) => prev.filter((e) => e.id !== entryId));
    setEditEntry(null);
    showToast('Entrée supprimée');
  }

  async function handleAddCustomMeal(label) {
    const clean = label.trim();
    if (!clean) return;
    const mealKey = 'meal_' + Date.now();
    const nextPos = meals.length;

    if (!HAS_SUPABASE || !session?.user) {
      setMeals((prev) => [...prev, { id: mealKey, label: clean, isDefault: false, position: nextPos }]);
      showToast('Repas « ' + clean + ' » ajouté');
      return;
    }

    const { data, error } = await sbRestRequest('/user_meals', {
      method: 'POST',
      token: session.access_token,
      prefer: 'return=representation',
      body: {
        user_id: session.user.id,
        meal_key: mealKey,
        label: clean,
        is_default: false,
        position: nextPos,
      },
    });

    const created = Array.isArray(data) ? data[0] : data;
    if (!error && created) {
      setMeals((prev) => [
        ...prev,
        { id: created.meal_key, dbId: created.id, label: created.label, isDefault: false, position: nextPos },
      ]);
      showToast('Repas « ' + clean + ' » ajouté');
    }
  }

  async function handleRenameMeal(mealKey, newLabel) {
    const clean = newLabel.trim();
    if (!clean) return;

    if (HAS_SUPABASE && session?.user) {
      const { error } = await sbRestRequest(
        '/user_meals?user_id=eq.' + session.user.id + '&meal_key=eq.' + mealKey,
        {
          method: 'PATCH',
          token: session.access_token,
          body: { label: clean, updated_at: new Date().toISOString() },
        },
      );
      if (error) return;
    }

    setMeals((prev) => prev.map((m) => (m.id === mealKey ? { ...m, label: clean } : m)));
    showToast('Repas renommé en « ' + clean + ' »');
  }

  async function handleDeleteCustomMeal(mealKey) {
    if (HAS_SUPABASE && session?.user) {
      await sbRestRequest(
        '/user_meals?user_id=eq.' + session.user.id + '&meal_key=eq.' + mealKey,
        { method: 'DELETE', token: session.access_token },
      );
      await sbRestRequest(
        '/food_entries?user_id=eq.' + session.user.id + '&meal=eq.' + mealKey,
        { method: 'DELETE', token: session.access_token },
      );
    }

    setMeals((prev) => prev.filter((m) => m.id !== mealKey));
    setEntries((prev) => prev.filter((e) => e.meal !== mealKey));
    showToast('Repas personnalisé supprimé');
  }

  async function handleMoveMeal(mealKey, direction) {
    const idx = meals.findIndex((m) => m.id === mealKey);
    const targetIdx = idx + direction;
    if (idx === -1 || targetIdx < 0 || targetIdx >= meals.length) return;

    const nextMeals = [...meals];
    const [moved] = nextMeals.splice(idx, 1);
    nextMeals.splice(targetIdx, 0, moved);
    const reindexed = nextMeals.map((m, i) => ({ ...m, position: i }));
    setMeals(reindexed);

    if (HAS_SUPABASE && session?.user) {
      await Promise.all(
        reindexed.map((m) =>
          sbRestRequest('/user_meals?user_id=eq.' + session.user.id + '&meal_key=eq.' + m.id, {
            method: 'PATCH',
            token: session.access_token,
            body: { position: m.position, updated_at: new Date().toISOString() },
          }),
        ),
      );
    }
  }

  async function handleSaveTemplate(name, mealId) {
    const items = dayEntries.filter((e) => e.meal === mealId);
    if (items.length === 0) return;

    if (!HAS_SUPABASE || !session?.user) {
      const tpl = {
        id: 'tpl_' + Date.now(),
        name,
        meal: mealId,
        items: items.map((it, idx) => ({
          id: 'ti_' + Date.now() + idx,
          food_id: it.food_id,
          quantity_g: it.quantity_g,
        })),
      };
      setTemplates((prev) => [tpl, ...prev]);
      showToast('Modèle enregistré');
      return;
    }

    const { data, error } = await sbRestRequest('/meal_templates', {
      method: 'POST',
      token: session.access_token,
      prefer: 'return=representation',
      body: { user_id: session.user.id, name, meal: mealId },
    });

    const tpl = Array.isArray(data) ? data[0] : data;
    if (!error && tpl) {
      await sbRestRequest('/meal_template_items', {
        method: 'POST',
        token: session.access_token,
        body: items.map((item) => ({
          template_id: tpl.id,
          food_id: item.food_id,
          quantity_g: item.quantity_g,
        })),
      });
      await reloadTemplates(session.user.id, session.access_token);
      showToast('Modèle enregistré');
    }
  }

  async function handleApplyTemplate(tpl) {
    const targetMeal = mealsMap[tpl.meal] ? tpl.meal : meals[0]?.id || 'dejeuner';

    if (!HAS_SUPABASE || !session?.user) {
      const created = tpl.items.map((item, idx) => ({
        id: 'e_' + Date.now() + idx,
        date: selectedDate,
        meal: targetMeal,
        food_id: item.food_id,
        quantity_g: item.quantity_g,
      }));
      setEntries((prev) => [...prev, ...created]);
      showToast('Modèle « ' + tpl.name + ' » ajouté');
      return;
    }

    const rows = tpl.items.map((item) => ({
      user_id: session.user.id,
      date: selectedDate,
      meal: targetMeal,
      food_id: item.food_id,
      quantity_g: item.quantity_g,
    }));
    const { data, error } = await sbRestRequest('/food_entries', {
      method: 'POST',
      token: session.access_token,
      prefer: 'return=representation',
      body: rows,
    });
    if (!error && Array.isArray(data)) {
      setEntries((prev) => [...prev, ...data]);
      showToast('Modèle « ' + tpl.name + ' » ajouté');
    }
  }

  async function handleDeleteTemplate(tplId) {
    if (HAS_SUPABASE && session?.access_token) {
      const { error } = await sbRestRequest('/meal_templates?id=eq.' + tplId, {
        method: 'DELETE',
        token: session.access_token,
      });
      if (error) return;
    }
    setTemplates((prev) => prev.filter((t) => t.id !== tplId));
    showToast('Modèle supprimé');
  }

  async function handleCreateFood(foodObj) {
    if (!HAS_SUPABASE || !session?.user) {
      const created = {
        ...foodObj,
        id: 'f_' + Date.now(),
        source: foodObj.source || 'Personnel',
      };
      setFoods((prev) => [created, ...prev]);
      showToast('Aliment enregistré dans votre base');
      return created.id;
    }

    const { data, error } = await sbRestRequest('/foods', {
      method: 'POST',
      token: session.access_token,
      prefer: 'return=representation',
      body: {
        ...foodObj,
        user_id: session.user.id,
        source: foodObj.source || 'Personnel',
      },
    });

    const created = Array.isArray(data) ? data[0] : data;
    if (!error && created) {
      setFoods((prev) => [created, ...prev]);
      showToast('Aliment enregistré dans votre base');
      return created.id;
    }
    return null;
  }

  async function handleSignOut() {
    if (HAS_SUPABASE && session?.access_token) {
      await sbAuthRequest('/logout', null, session.access_token).catch(() => {});
    }
    updateSession(null);
  }

  const cardClass = isDark
    ? 'rounded-3xl border border-slate-800 bg-slate-900/90 p-4 shadow-sm'
    : 'rounded-3xl border border-slate-100 bg-white p-4 shadow-sm';

  const inputClass = isDark
    ? 'w-full rounded-2xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-[#1bb566] focus:outline-none'
    : 'w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[#1bb566] focus:bg-white focus:outline-none';

  if (HAS_SUPABASE && !session?.user) {
    return (
      <AuthScreen
        isDark={isDark}
        onToggleDark={() => setIsDark((v) => !v)}
        onAuthenticated={(newSession) => updateSession(newSession)}
      />
    );
  }

  const userIdentifier = session?.user?.email || session?.user?.phone || 'Aperçu local';
  const authMethod = session?.user?.phone ? 'phone' : 'email';

  return (
    <div
      className={
        'min-h-screen transition-colors ' +
        (isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900')
      }
    >
      <div
        className={
          'mx-auto flex min-h-screen max-w-md flex-col shadow-xl ' +
          (isDark ? 'bg-slate-950 sm:border-x sm:border-slate-800' : 'bg-[#f8fafc] sm:border-x sm:border-slate-200')
        }
      >
        {/* En-tête */}
        <header
          className={
            'sticky top-0 z-20 flex items-center justify-between border-b px-4 py-3 backdrop-blur-md ' +
            (isDark ? 'border-slate-800/80 bg-slate-950/85' : 'border-slate-200/70 bg-white/85')
          }
        >
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-2xl font-bold text-white shadow-sm"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              N
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">Mon Suivi Nutritionnel</h1>
              <p className="text-[11px] text-slate-400">
                Bonjour {profile.display_name || 'Utilisateur'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {dataLoading && <Loader2 size={15} className="animate-spin text-[#1bb566]" />}
            <button
              onClick={() => setIsDark((v) => !v)}
              aria-label="Changer le thème"
              className={
                'rounded-xl p-2 transition ' +
                (isDark ? 'text-amber-400 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100')
              }
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            {HAS_SUPABASE && (
              <button
                onClick={handleSignOut}
                title="Se déconnecter"
                className={
                  'rounded-xl p-2 transition ' +
                  (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-100')
                }
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </header>

        {toast && (
          <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-lg dark:bg-white dark:text-slate-900">
            {toast}
          </div>
        )}

        {/* Contenu principal */}
        <main className="flex-1 px-4 pb-24 pt-4">
          {tab === 'home' && (
            <DashboardView
              selectedDate={selectedDate}
              onShiftDate={shiftDate}
              onToday={() => setSelectedDate(localDateStr(0))}
              dayTotals={dayTotals}
              goals={goals}
              onOpenGoals={() => setGoalsSheetOpen(true)}
              isDark={isDark}
              cardClass={cardClass}
            />
          )}

          {tab === 'nutrition' && (
            <NutritionView
              subTab={nutritionSubTab}
              setSubTab={setNutritionSubTab}
              selectedDate={selectedDate}
              onShiftDate={shiftDate}
              meals={meals}
              dayEntries={dayEntries}
              dayTotals={dayTotals}
              goals={goals}
              foods={foods}
              foodsMap={foodsMap}
              onQuickAdd={(mealId) => setAddFoodMeal(mealId)}
              onEditEntry={(entry) => setEditEntry(entry)}
              onOpenManageMeals={() => setManageMealsOpen(true)}
              onDeleteMeal={handleDeleteCustomMeal}
              onOpenSaveTemplate={(mealId) => setSaveTplMeal(mealId)}
              onOpenApplyTemplate={(mealId) => setApplyTplMeal(mealId)}
              onOpenNewFood={() => setNewFoodOpen(true)}
              isDark={isDark}
              cardClass={cardClass}
              inputClass={inputClass}
            />
          )}

          {tab === 'scanner' && (
            <ScannerView
              meals={meals}
              sessionToken={session?.access_token}
              onAddScannedProduct={async (offProduct, mealId, grams) => {
                const existing = foods.find((f) => f.barcode === offProduct.barcode);
                let foodId = existing?.id;
                if (!foodId) {
                  foodId = await handleCreateFood({
                    name: offProduct.name + (offProduct.brand ? ' (' + offProduct.brand + ')' : ''),
                    category: 'Produits scannés',
                    state: 'autre',
                    source: 'Open Food Facts',
                    barcode: offProduct.barcode,
                    ...offProduct.nutrition_per_100g,
                  });
                }
                if (foodId) {
                  await handleAddEntry(foodId, mealId, grams);
                  setTab('nutrition');
                }
              }}
              isDark={isDark}
              cardClass={cardClass}
              inputClass={inputClass}
            />
          )}

          {tab === 'stats' && (
            <StatsView
              entries={entries}
              foodsMap={foodsMap}
              goals={goals}
              isDark={isDark}
              cardClass={cardClass}
            />
          )}

          {tab === 'profile' && (
            <ProfileView
              profile={profile}
              goals={goals}
              authUser={{ method: authMethod, identifier: userIdentifier }}
              onSaveProfile={async (updatedProfile, updatedGoals) => {
                if (HAS_SUPABASE && session?.user) {
                  await sbRestRequest('/profiles?on_conflict=id', {
                    method: 'POST',
                    token: session.access_token,
                    prefer: 'resolution=merge-duplicates',
                    body: {
                      id: session.user.id,
                      display_name: updatedProfile.display_name,
                      sex: updatedProfile.sex,
                      age: updatedProfile.age,
                      height_cm: updatedProfile.height_cm,
                      weight_kg: updatedProfile.weight_kg,
                      target_weight_kg: updatedProfile.target_weight_kg,
                      activity_level: updatedProfile.activity_level,
                      workouts_per_week: updatedProfile.workouts_per_week,
                      goal_type: updatedProfile.goal_type,
                      daily_calorie_target: updatedProfile.daily_calorie_target,
                      dietary_preferences: updatedProfile.dietary_preferences,
                      updated_at: new Date().toISOString(),
                    },
                  });
                  await sbRestRequest('/goals?on_conflict=user_id', {
                    method: 'POST',
                    token: session.access_token,
                    prefer: 'resolution=merge-duplicates',
                    body: {
                      user_id: session.user.id,
                      ...updatedGoals,
                      updated_at: new Date().toISOString(),
                    },
                  });
                }
                setProfile(updatedProfile);
                setGoals(updatedGoals);
                showToast('Profil et objectifs enregistrés');
              }}
              onOpenGoals={() => setGoalsSheetOpen(true)}
              onLogout={HAS_SUPABASE ? handleSignOut : null}
              isDark={isDark}
              cardClass={cardClass}
              inputClass={inputClass}
            />
          )}
        </main>

        {/* Barre de navigation inférieure */}
        <nav
          className={
            'fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 items-center justify-around border-t px-2 py-2 backdrop-blur-md ' +
            (isDark ? 'border-slate-800 bg-slate-950/90' : 'border-slate-200 bg-white/95')
          }
        >
          {[
            { id: 'home', label: 'Accueil', icon: Home },
            { id: 'nutrition', label: 'Journal', icon: Utensils },
            { id: 'scanner', label: 'Scanner', icon: ScanLine },
            { id: 'stats', label: 'Stats', icon: BarChart3 },
            { id: 'profile', label: 'Profil', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={
                  'flex flex-1 flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-semibold transition ' +
                  (active
                    ? 'text-[#1bb566]'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-800')
                }
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tiroirs modaux */}
        <AddFoodSheet
          open={Boolean(addFoodMeal)}
          onClose={() => setAddFoodMeal(null)}
          defaultMeal={addFoodMeal || meals[0]?.id || 'dejeuner'}
          meals={meals}
          foods={foods}
          onAdd={async (foodId, mealId, grams) => {
            await handleAddEntry(foodId, mealId, grams);
            setAddFoodMeal(null);
          }}
          isDark={isDark}
          inputClass={inputClass}
        />

        <EditEntrySheet
          entry={editEntry}
          food={editEntry ? foodsMap[editEntry.food_id] : null}
          onClose={() => setEditEntry(null)}
          onSave={handleUpdateEntry}
          onDelete={handleDeleteEntry}
          isDark={isDark}
          inputClass={inputClass}
        />

        <ManageMealsSheet
          open={manageMealsOpen}
          onClose={() => setManageMealsOpen(false)}
          meals={meals}
          onMoveMeal={handleMoveMeal}
          onRenameMeal={handleRenameMeal}
          onAddMeal={handleAddCustomMeal}
          onDeleteMeal={handleDeleteCustomMeal}
          isDark={isDark}
          inputClass={inputClass}
        />

        <GoalsSheet
          open={goalsSheetOpen}
          onClose={() => setGoalsSheetOpen(false)}
          goals={goals}
          profile={profile}
          onSaved={async (newGoals) => {
            if (HAS_SUPABASE && session?.user) {
              await sbRestRequest('/goals?on_conflict=user_id', {
                method: 'POST',
                token: session.access_token,
                prefer: 'resolution=merge-duplicates',
                body: {
                  user_id: session.user.id,
                  ...newGoals,
                  updated_at: new Date().toISOString(),
                },
              });
            }
            setGoals(newGoals);
            setGoalsSheetOpen(false);
            showToast('Objectifs enregistrés');
          }}
          isDark={isDark}
        />

        <SaveTemplateSheet
          open={Boolean(saveTplMeal)}
          onClose={() => setSaveTplMeal(null)}
          entries={dayEntries}
          foodsMap={foodsMap}
          meals={meals}
          defaultMeal={saveTplMeal || meals[0]?.id || 'dejeuner'}
          onSaved={handleSaveTemplate}
          isDark={isDark}
          inputClass={inputClass}
        />

        <ApplyTemplateSheet
          open={Boolean(applyTplMeal)}
          onClose={() => setApplyTplMeal(null)}
          templates={templates}
          foodsMap={foodsMap}
          mealsMap={mealsMap}
          defaultMeal={applyTplMeal || meals[0]?.id || 'dejeuner'}
          onApply={handleApplyTemplate}
          onDelete={handleDeleteTemplate}
          isDark={isDark}
        />

        <NewFoodSheet
          open={newFoodOpen}
          onClose={() => setNewFoodOpen(false)}
          onCreated={async (foodObj) => {
            await handleCreateFood(foodObj);
            setNewFoodOpen(false);
          }}
          isDark={isDark}
          inputClass={inputClass}
        />
      </div>
    </div>
  );
}

/* ============================================================================
   1. ÉCRAN DE CONNEXION SUPABASE (E-mail ou Numéro de téléphone + OTP SMS)
   ============================================================================ */
function AuthScreen({ isDark, onToggleDark, onAuthenticated }) {
  const [authMode, setAuthMode] = useState('email');
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [countryCode, setCountryCode] = useState('+33');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [infoMsg, setInfoMsg] = useState(null);

  function formatE164Phone() {
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) digits = digits.slice(1);
    return countryCode + digits;
  }

  async function handleEmailSubmit(e) {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (isSignUp) {
        const data = await sbAuthRequest('/signup', {
          email: email.trim(),
          password,
        });
        const newSession = data.session || (data.access_token ? data : null);
        if (newSession?.user) {
          onAuthenticated(newSession);
        } else {
          setInfoMsg('Compte créé ! Vérifiez votre boîte e-mail pour confirmer votre inscription.');
        }
      } else {
        const data = await sbAuthRequest('/token?grant_type=password', {
          email: email.trim(),
          password,
        });
        if (data?.user && data?.access_token) {
          onAuthenticated(data);
        }
      }
    } catch (err) {
      setError(err.message || 'Erreur lors de la connexion.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const fullPhone = formatE164Phone();
      await sbAuthRequest('/otp', { phone: fullPhone });
      setOtpSent(true);
    } catch (err) {
      setError(err.message || "Impossible d'envoyer le SMS. Vérifiez que le fournisseur SMS est activé sur Supabase.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const fullPhone = formatE164Phone();
      const data = await sbAuthRequest('/verify', {
        phone: fullPhone,
        token: otpCode.trim(),
        type: 'sms',
      });
      if (data?.user && data?.access_token) {
        onAuthenticated(data);
      }
    } catch (err) {
      setError(err.message || 'Code SMS invalide ou expiré.');
    } finally {
      setLoading(false);
    }
  }

  const inputClass = isDark
    ? 'w-full rounded-2xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-100 focus:border-[#1bb566] focus:outline-none'
    : 'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#1bb566] focus:bg-white focus:outline-none';

  return (
    <div
      className={
        'flex min-h-screen items-center justify-center px-4 ' +
        (isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900')
      }
    >
      <div
        className={
          'w-full max-w-md rounded-3xl border p-6 shadow-xl ' +
          (isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white')
        }
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-lg font-bold text-white"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              N
            </div>
            <div>
              <h1 className="text-lg font-bold">Mon Suivi Nutritionnel</h1>
              <p className="text-xs text-slate-400">Connexion sécurisée</p>
            </div>
          </div>
          <button
            onClick={onToggleDark}
            className={'rounded-xl p-2 ' + (isDark ? 'bg-slate-800 text-amber-400' : 'bg-slate-100 text-slate-600')}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className={'mb-5 grid grid-cols-2 gap-1.5 rounded-2xl p-1 ' + (isDark ? 'bg-slate-800' : 'bg-slate-100')}>
          <button
            type="button"
            onClick={() => {
              setAuthMode('email');
              setOtpSent(false);
              setError(null);
            }}
            className={
              'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ' +
              (authMode === 'email'
                ? isDark
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-400')
            }
          >
            <Mail size={15} /> Adresse e-mail
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('phone');
              setError(null);
            }}
            className={
              'flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ' +
              (authMode === 'phone'
                ? isDark
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-400')
            }
          >
            <Phone size={15} /> Téléphone
          </button>
        </div>

        {authMode === 'email' ? (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Adresse e-mail</label>
              <input
                type="email"
                required
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.fr"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Mot de passe</label>
              <input
                type="password"
                required
                minLength={6}
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
              />
            </div>

            {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-500">{error}</p>}
            {infoMsg && <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">{infoMsg}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl py-3 text-sm font-semibold text-white transition disabled:opacity-50"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              {loading ? 'Chargement...' : isSignUp ? 'Créer mon compte' : 'Se connecter'}
            </button>

            <button
              type="button"
              onClick={() => setIsSignUp((v) => !v)}
              className="w-full text-center text-xs text-slate-400 underline"
            >
              {isSignUp ? 'Déjà inscrit ? Se connecter' : 'Pas encore de compte ? S’inscrire'}
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Numéro de mobile</label>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className={
                    'w-24 rounded-2xl border px-2.5 py-3 text-sm font-medium ' +
                    (isDark ? 'border-slate-700 bg-slate-800 text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-900')
                  }
                >
                  <option value="+33">🇫🇷 +33</option>
                  <option value="+32">🇧🇪 +32</option>
                  <option value="+41">🇨🇭 +41</option>
                  <option value="+1">🇨🇦 +1</option>
                </select>
                <input
                  type="tel"
                  required
                  className={inputClass}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06 12 34 56 78"
                />
              </div>
            </div>

            {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-500">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl py-3 text-sm font-semibold text-white transition disabled:opacity-50"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              {loading ? 'Envoi...' : 'Recevoir le code SMS'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">Code reçu par SMS</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                className={inputClass + ' text-center text-lg font-bold tracking-[0.35em]'}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="000000"
              />
            </div>

            {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-500">{error}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOtpSent(false)}
                className={
                  'flex-1 rounded-2xl border py-3 text-xs font-semibold ' +
                  (isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600')
                }
              >
                Modifier
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-2xl py-3 text-sm font-semibold text-white"
                style={{ backgroundColor: BRAND_GREEN }}
              >
                {loading ? 'Vérification...' : 'Valider'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   2. ACCUEIL (Calories, Macros, 20 Micronutriments à la demande)
   ============================================================================ */
function DashboardView({
  selectedDate,
  onShiftDate,
  onToday,
  dayTotals,
  goals,
  onOpenGoals,
  isDark,
  cardClass,
}) {
  const [microFilter, setMicroFilter] = useState(null);

  const calGoal = Number(goals.calories) || 2200;
  const calConsumed = Math.round(dayTotals.calories);
  const calRemaining = calGoal - calConsumed;
  const calPct = Math.min(100, Math.round((calConsumed / calGoal) * 100));

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (calPct / 100) * circumference;

  const macroCards = [
    { label: 'Protéines', val: dayTotals.protein_g, goal: goals.protein_g, unit: 'g', color: '#1bb566' },
    { label: 'Glucides', val: dayTotals.carbs_g, goal: goals.carbs_g, unit: 'g', color: '#0ea5e9' },
    { label: 'Lipides', val: dayTotals.fat_g, goal: goals.fat_g, unit: 'g', color: '#f59e0b' },
    { label: 'Fibres', val: dayTotals.fiber_g, goal: goals.fiber_g, unit: 'g', color: '#8b5cf6' },
  ];

  const filteredMicros = useMemo(() => {
    if (!microFilter) return [];
    if (microFilter === 'all') return NUTRIENT_REFERENCES;
    return NUTRIENT_REFERENCES.filter((n) => n.group === microFilter);
  }, [microFilter]);

  return (
    <div className="space-y-4">
      <div className={cardClass + ' flex items-center justify-between py-2.5'}>
        <button
          onClick={() => onShiftDate(-1)}
          className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-500/10"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="text-center">
          <button onClick={onToday} className="text-sm font-bold">
            {formatFrenchDate(selectedDate)}
          </button>
          <p className="text-[11px] text-slate-400">{selectedDate}</p>
        </div>
        <button
          onClick={() => onShiftDate(1)}
          className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-500/10"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Jauge circulaire des calories */}
      <div className={cardClass}>
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Énergie quotidienne
          </span>
          <button
            onClick={onOpenGoals}
            className="flex items-center gap-1 rounded-xl bg-[#1bb566]/10 px-2.5 py-1 text-xs font-semibold text-[#1bb566]"
          >
            <Sliders size={13} /> Objectifs
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={isDark ? '#1e293b' : '#f1f5f9'}
                strokeWidth="11"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={calRemaining < 0 ? '#ef4444' : BRAND_GREEN}
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute text-center">
              <p className="text-xl font-extrabold leading-none">{fmt(calConsumed)}</p>
              <p className="mt-1 text-[10px] font-medium text-slate-400">/ {fmt(calGoal)} kcal</p>
            </div>
          </div>

          <div className="flex-1 space-y-2.5">
            <div className={'rounded-2xl p-3 ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
              <p className="text-[11px] text-slate-400">
                {calRemaining >= 0 ? 'Calories restantes' : 'Dépassement'}
              </p>
              <p
                className={
                  'text-lg font-bold ' +
                  (calRemaining >= 0 ? 'text-[#1bb566]' : 'text-red-500')
                }
              >
                {fmt(Math.abs(calRemaining))} kcal
              </p>
            </div>
            <div className="flex items-center justify-between px-1 text-xs text-slate-400">
              <span>Progression</span>
              <span className="font-semibold text-slate-600 dark:text-slate-300">{calPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Macronutriments */}
      <div>
        <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Macronutriments
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {macroCards.map((m) => {
            const pct = m.goal > 0 ? Math.min(100, Math.round((m.val / m.goal) * 100)) : 0;
            return (
              <div key={m.label} className={cardClass}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">{m.label}</span>
                  <span className="text-[11px] font-semibold" style={{ color: m.color }}>
                    {pct}%
                  </span>
                </div>
                <p className="mb-2 text-base font-bold">
                  {fmt(m.val, 1)}
                  <span className="text-xs font-normal text-slate-400">
                    {' '}
                    / {fmt(m.goal)} {m.unit}
                  </span>
                </p>
                <div className={'h-2 w-full overflow-hidden rounded-full ' + (isDark ? 'bg-slate-800' : 'bg-slate-100')}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: pct + '%', backgroundColor: m.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Micronutriments à la demande */}
      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Micronutriments
          </h2>
          <div className="flex gap-1">
            {[
              { id: 'all', label: 'Tous (20)' },
              { id: 'vitamin', label: 'Vitamines (13)' },
              { id: 'mineral', label: 'Minéraux (7)' },
            ].map((f) => {
              const active = microFilter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setMicroFilter((prev) => (prev === f.id ? null : f.id))}
                  aria-pressed={active}
                  className={
                    'rounded-lg px-2 py-0.5 text-[10px] font-semibold transition ' +
                    (active
                      ? 'bg-[#0ea5e9] text-white'
                      : isDark
                      ? 'bg-slate-800 text-slate-400 hover:text-slate-200'
                      : 'bg-slate-200/70 text-slate-600 hover:text-slate-900')
                  }
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredMicros.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {filteredMicros.map((micro) => {
              const consumed = dayTotals[micro.key] || 0;
              const target = Number(goals[micro.key]) || micro.dailyRef;
              const pct = target > 0 ? Math.min(100, Math.round((consumed / target) * 100)) : 0;
              const barColor = micro.group === 'vitamin' ? '#0ea5e9' : '#10b981';

              return (
                <div key={micro.key} className={cardClass + ' p-3.5'}>
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-medium text-slate-400">{micro.label}</span>
                    <span className="shrink-0 text-[11px] font-semibold" style={{ color: barColor }}>
                      {pct}%
                    </span>
                  </div>
                  <p className="mb-2 text-sm font-bold">
                    {fmt(consumed, consumed < 10 ? 1 : 0)}
                    <span className="text-[11px] font-normal text-slate-400">
                      {' '}
                      / {fmt(target, target < 10 ? 1 : 0)} {micro.unit}
                    </span>
                  </p>
                  <div className={'h-1.5 w-full overflow-hidden rounded-full ' + (isDark ? 'bg-slate-800' : 'bg-slate-100')}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: pct + '%', backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   3. JOURNAL (Repas, écrou d'organisation, Base CIQUAL, 20 Micronutriments)
   ============================================================================ */
function NutritionView({
  subTab,
  setSubTab,
  selectedDate,
  onShiftDate,
  meals,
  dayEntries,
  dayTotals,
  goals,
  foods,
  foodsMap,
  onQuickAdd,
  onEditEntry,
  onOpenManageMeals,
  onDeleteMeal,
  onOpenSaveTemplate,
  onOpenApplyTemplate,
  onOpenNewFood,
  isDark,
  cardClass,
  inputClass,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Toutes');

  const categories = useMemo(() => {
    const set = new Set(foods.map((f) => f.category).filter(Boolean));
    return ['Toutes', ...Array.from(set)];
  }, [foods]);

  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      const matchCat = category === 'Toutes' || f.category === category;
      const matchSearch =
        !search.trim() || f.name.toLowerCase().includes(search.trim().toLowerCase());
      return matchCat && matchSearch;
    });
  }, [foods, category, search]);

  return (
    <div className="space-y-4">
      <div className={'grid grid-cols-3 gap-1 rounded-2xl p-1 ' + (isDark ? 'bg-slate-900' : 'bg-slate-200/70')}>
        {[
          { id: 'journal', label: 'Journal' },
          { id: 'database', label: 'Base (' + foods.length + ')' },
          { id: 'micros', label: 'Micros (20)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={
              'rounded-xl py-2 text-xs font-semibold transition ' +
              (subTab === t.id
                ? isDark
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-400')
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'journal' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className={cardClass + ' flex flex-1 items-center justify-between py-2.5'}>
              <button onClick={() => onShiftDate(-1)} className="rounded-xl p-1.5 text-slate-400">
                <ChevronLeft size={18} />
              </button>
              <span className="text-xs font-bold">
                {formatFrenchDate(selectedDate)} ({selectedDate})
              </span>
              <button onClick={() => onShiftDate(1)} className="rounded-xl p-1.5 text-slate-400">
                <ChevronRight size={18} />
              </button>
            </div>
            <button
              onClick={onOpenManageMeals}
              title="Organiser et renommer les repas"
              aria-label="Organiser et renommer les repas"
              className={
                cardClass +
                ' flex h-[50px] w-[50px] shrink-0 items-center justify-center text-slate-500 transition hover:border-[#1bb566]/40 hover:text-[#1bb566]'
              }
            >
              <Settings size={19} />
            </button>
          </div>

          {meals.map((meal) => {
            const items = dayEntries.filter((e) => e.meal === meal.id);
            const totalCal = items.reduce((acc, e) => {
              const f = foodsMap[e.food_id];
              return acc + (f ? scaleValue(f.calories, e.quantity_g) : 0);
            }, 0);

            return (
              <div key={meal.id} className={cardClass}>
                <div className="mb-2.5 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">{meal.label}</h3>
                    <p className="text-[11px] text-slate-400">{fmt(totalCal)} kcal</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onOpenApplyTemplate(meal.id)}
                      title="Appliquer un modèle de repas"
                      className="rounded-xl bg-slate-500/10 p-1.5 text-slate-400 transition hover:text-[#0ea5e9]"
                    >
                      <Sparkles size={14} />
                    </button>
                    {items.length > 0 && (
                      <button
                        onClick={() => onOpenSaveTemplate(meal.id)}
                        title="Enregistrer ce repas comme modèle"
                        className="rounded-xl bg-slate-500/10 p-1.5 text-slate-400 transition hover:text-[#1bb566]"
                      >
                        <BookMarked size={14} />
                      </button>
                    )}
                    {!meal.isDefault && (
                      <button
                        onClick={() => onDeleteMeal(meal.id)}
                        title="Supprimer ce repas"
                        className="rounded-xl bg-slate-500/10 p-1.5 text-slate-400 transition hover:text-red-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    <button
                      onClick={() => onQuickAdd(meal.id)}
                      className="ml-0.5 flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: BRAND_GREEN }}
                    >
                      <Plus size={14} /> Ajouter
                    </button>
                  </div>
                </div>

                {items.length === 0 ? (
                  <p className="py-2 text-xs text-slate-400">Aucun aliment enregistré.</p>
                ) : (
                  <div className="space-y-1.5">
                    {items.map((entry) => {
                      const f = foodsMap[entry.food_id];
                      if (!f) return null;
                      return (
                        <button
                          key={entry.id}
                          onClick={() => onEditEntry(entry)}
                          className={
                            'flex w-full items-center justify-between rounded-2xl p-2.5 text-left text-xs transition ' +
                            (isDark ? 'bg-slate-800/50 hover:bg-slate-800' : 'bg-slate-50 hover:bg-slate-100')
                          }
                        >
                          <div className="min-w-0 pr-2">
                            <p className="truncate font-semibold">{f.name}</p>
                            <p className="text-[11px] text-slate-400">
                              {fmt(entry.quantity_g)} g · P {fmt(scaleValue(f.protein_g, entry.quantity_g), 1)}g · G{' '}
                              {fmt(scaleValue(f.carbs_g, entry.quantity_g), 1)}g · L{' '}
                              {fmt(scaleValue(f.fat_g, entry.quantity_g), 1)}g
                            </p>
                          </div>
                          <span className="shrink-0 font-bold" style={{ color: BRAND_GREEN }}>
                            {fmt(scaleValue(f.calories, entry.quantity_g))} kcal
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'database' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className={inputClass + ' pl-9'}
                placeholder="Rechercher un aliment CIQUAL..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              onClick={onOpenNewFood}
              className="flex shrink-0 items-center gap-1 rounded-2xl px-3.5 text-xs font-semibold text-white"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              <Plus size={16} /> Créer
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={
                  'shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ' +
                  (category === cat
                    ? 'bg-[#1bb566] text-white'
                    : isDark
                    ? 'bg-slate-800 text-slate-300'
                    : 'bg-white text-slate-600')
                }
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredFoods.map((food) => (
              <div key={food.id} className={cardClass + ' flex items-center justify-between gap-2'}>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{food.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {food.category || 'Aliment'} · {fmt(food.calories)} kcal · P {fmt(food.protein_g, 1)}g · B5{' '}
                    {fmt(food.vit_b5_mg, 2)}mg
                  </p>
                </div>
                <button
                  onClick={() => onQuickAdd(meals[0]?.id || 'dejeuner')}
                  className="rounded-xl bg-[#1bb566]/10 p-2 text-[#1bb566] transition hover:bg-[#1bb566] hover:text-white"
                >
                  <Plus size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'micros' && (
        <div className="space-y-2.5">
          {NUTRIENT_REFERENCES.map((micro) => {
            const consumed = dayTotals[micro.key] || 0;
            const target = Number(goals[micro.key]) || micro.dailyRef;
            const pct = target > 0 ? Math.round((consumed / target) * 100) : 0;
            const clamped = Math.min(100, pct);

            let badgeLabel = 'Optimal';
            let badgeClass = 'bg-emerald-500/15 text-emerald-500';
            if (pct < 50) {
              badgeLabel = 'Faible';
              badgeClass = 'bg-amber-500/15 text-amber-500';
            } else if (pct > 150) {
              badgeLabel = 'Élevé';
              badgeClass = 'bg-sky-500/15 text-sky-500';
            }

            return (
              <div key={micro.key} className={cardClass}>
                <div className="mb-1.5 flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold">{micro.label}</span>
                    <span className="ml-2 text-[11px] text-slate-400">
                      ({micro.group === 'vitamin' ? 'Vitamine' : 'Minéral'})
                    </span>
                  </div>
                  <span className={'rounded-full px-2 py-0.5 text-[10px] font-semibold ' + badgeClass}>
                    {badgeLabel} · {pct}%
                  </span>
                </div>
                <p className="mb-2 text-xs text-slate-400">
                  Consommé :{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {fmt(consumed, consumed < 10 ? 2 : 1)} {micro.unit}
                  </strong>{' '}
                  / Objectif : {fmt(target, target < 10 ? 1 : 0)} {micro.unit}
                </p>
                <div className={'h-2 w-full overflow-hidden rounded-full ' + (isDark ? 'bg-slate-800' : 'bg-slate-100')}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: clamped + '%',
                      backgroundColor: micro.group === 'vitamin' ? OCEAN_BLUE : BRAND_GREEN,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   4. SCANNER CAMÉRA EN DIRECT + OPEN FOOD FACTS (Edge Function Supabase)
   ============================================================================ */
function ScannerView({ meals, sessionToken, onAddScannedProduct, isDark, cardClass, inputClass }) {
  const [mode, setMode] = useState('idle');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedMeal, setSelectedMeal] = useState(meals[0]?.id || 'dejeuner');
  const [grams, setGrams] = useState('100');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cameraHint, setCameraHint] = useState(null);

  const videoRef = useRef(null);

  useEffect(() => {
    if (mode !== 'camera') return;

    let cancelled = false;
    let stream = null;
    let timerId = null;

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Caméra non disponible sur cet appareil');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'],
          });
          setCameraHint('Placez le code-barres dans le cadre vert...');
          timerId = setInterval(async () => {
            if (cancelled || !videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                const code = barcodes[0].rawValue;
                clearInterval(timerId);
                stream.getTracks().forEach((t) => t.stop());
                setMode('idle');
                lookupBarcode(code);
              }
            } catch {
              // ignore single-frame decode errors
            }
          }, 350);
        } else {
          setCameraHint('Détection automatique non supportée par ce navigateur : utilisez la saisie manuelle.');
        }
      } catch {
        if (!cancelled) {
          setError("Impossible d'accéder à la caméra. Utilisez la saisie manuelle ou la recherche par nom.");
          setMode('idle');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (timerId) clearInterval(timerId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [mode]);

  async function lookupBarcode(code) {
    const clean = code.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      if (HAS_SUPABASE) {
        const data = await sbInvokeFunction('open-food-facts', { barcode: clean }, sessionToken);
        if (data?.found && data.product) {
          setSelectedProduct(data.product);
        } else {
          setError('Produit introuvable sur Open Food Facts pour le code ' + clean + '.');
        }
      } else {
        const res = await fetch(
          'https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(clean) + '.json',
        );
        const json = await res.json();
        if (json.status === 1 && json.product) {
          const n = json.product.nutriments || {};
          setSelectedProduct({
            barcode: clean,
            name: json.product.product_name || 'Produit scanné',
            brand: json.product.brands || null,
            nutrition_per_100g: {
              calories: Number(n['energy-kcal_100g']) || 0,
              protein_g: Number(n.proteins_100g) || 0,
              carbs_g: Number(n.carbohydrates_100g) || 0,
              fat_g: Number(n.fat_100g) || 0,
              fiber_g: Number(n.fiber_100g) || 0,
              vit_b5_mg: Number((n['pantothenic-acid_100g'] || 0) * 1000) || 0,
              vit_b8_mcg: Number((n.biotin_100g || 0) * 1000000) || 0,
            },
          });
        } else {
          setError('Produit introuvable pour le code ' + clean + '.');
        }
      }
    } catch (err) {
      setError(err.message || 'Erreur lors de la recherche du code-barres.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSearchProducts(e) {
    e.preventDefault();
    if (!searchInput.trim()) return;
    setLoading(true);
    setError(null);
    try {
      if (HAS_SUPABASE) {
        const data = await sbInvokeFunction('open-food-facts', { search: searchInput.trim() }, sessionToken);
        setSearchResults(data?.products || []);
        if (!data?.products?.length) {
          setError('Aucun produit trouvé pour cette recherche.');
        }
      } else {
        setError('Connectez Supabase sur Vercel pour activer la recherche complète Open Food Facts.');
      }
    } catch (err) {
      setError(err.message || 'Erreur lors de la recherche produit.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold">Scanner un produit (Open Food Facts)</h2>

      {loading && (
        <div className={cardClass + ' flex items-center justify-center gap-2 py-6 text-xs font-semibold text-[#1bb566]'}>
          <Loader2 className="animate-spin" size={18} /> Recherche sur Open Food Facts...
        </div>
      )}

      {!selectedProduct && !loading && mode === 'idle' && (
        <div className={cardClass + ' space-y-3 text-center'}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#0ea5e9]/10 text-[#0ea5e9]">
            <ScanLine size={32} />
          </div>
          <p className="text-xs text-slate-400">
            Scannez le code-barres d'un produit avec l'appareil photo de votre téléphone pour importer automatiquement ses macros et ses 20 micronutriments.
          </p>
          {error && <p className="rounded-xl bg-amber-500/10 p-2.5 text-xs text-amber-500">{error}</p>}
          <div className="space-y-2 pt-2">
            <button
              onClick={() => {
                setError(null);
                setMode('camera');
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              <Camera size={17} /> Ouvrir la caméra
            </button>
            <button
              onClick={() => {
                setError(null);
                setMode('manual');
              }}
              className={
                'flex w-full items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-semibold ' +
                (isDark ? 'border-slate-700 text-slate-200' : 'border-slate-200 text-slate-700')
              }
            >
              <Keyboard size={16} /> Saisir un code-barres
            </button>
            <button
              onClick={() => {
                setError(null);
                setMode('search');
              }}
              className={
                'flex w-full items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-semibold ' +
                (isDark ? 'border-slate-700 text-slate-200' : 'border-slate-200 text-slate-700')
              }
            >
              <Search size={16} /> Rechercher par nom
            </button>
          </div>
        </div>
      )}

      {!selectedProduct && mode === 'camera' && (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-3xl bg-black">
            <video ref={videoRef} className="h-72 w-full object-cover" playsInline muted />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-4">
              <div className="h-36 w-64 rounded-2xl border-2 border-[#1bb566] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
              {cameraHint && (
                <p className="mt-3 rounded-full bg-black/70 px-3 py-1 text-center text-[11px] text-white">
                  {cameraHint}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => setMode('idle')}
            className={
              'w-full rounded-2xl border py-2.5 text-xs font-semibold ' +
              (isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600')
            }
          >
            Annuler le scan
          </button>
        </div>
      )}

      {!selectedProduct && !loading && mode === 'manual' && (
        <div className={cardClass + ' space-y-3'}>
          <label className="block text-xs font-medium text-slate-400">Code-barres EAN-13</label>
          <input
            className={inputClass}
            inputMode="numeric"
            placeholder="Ex. 3033490004743"
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
          />
          {error && <p className="text-xs text-amber-500">{error}</p>}
          <div className="flex gap-2">
            <button
              onClick={() => setMode('idle')}
              className={
                'flex-1 rounded-2xl border py-2.5 text-xs font-semibold ' +
                (isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600')
              }
            >
              Retour
            </button>
            <button
              onClick={() => lookupBarcode(barcodeInput)}
              className="flex-1 rounded-2xl py-2.5 text-xs font-semibold text-white"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              Rechercher
            </button>
          </div>
        </div>
      )}

      {!selectedProduct && !loading && mode === 'search' && (
        <div className="space-y-3">
          <form onSubmit={handleSearchProducts} className={cardClass + ' flex gap-2'}>
            <input
              className={inputClass}
              placeholder="Ex. Skyr Danone, Flocons avoine..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button
              type="submit"
              className="shrink-0 rounded-2xl px-4 text-xs font-semibold text-white"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              OK
            </button>
          </form>
          {error && <p className="text-xs text-amber-500">{error}</p>}
          <div className="space-y-2">
            {searchResults.map((p, i) => (
              <button
                key={p.barcode + '-' + i}
                onClick={() => setSelectedProduct(p)}
                className={cardClass + ' flex w-full items-center justify-between text-left'}
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-sm font-bold">{p.name}</p>
                  <p className="text-xs text-slate-400">
                    {p.brand || 'Marque inconnue'} · {Math.round(p.nutrition_per_100g.calories)} kcal/100g
                  </p>
                </div>
                <ChevronRight size={16} className="shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
          <button
            onClick={() => setMode('idle')}
            className={
              'w-full rounded-2xl border py-2.5 text-xs font-semibold ' +
              (isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600')
            }
          >
            Retour
          </button>
        </div>
      )}

      {selectedProduct && (
        <div className={cardClass + ' space-y-4'}>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-base font-bold">{selectedProduct.name}</h3>
              <p className="text-xs text-slate-400">
                {selectedProduct.brand || 'Open Food Facts'} · Code {selectedProduct.barcode}
              </p>
            </div>
            <button
              onClick={() => setSelectedProduct(null)}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-500/10"
            >
              <X size={18} />
            </button>
          </div>

          <div className={'rounded-2xl p-3 text-xs ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
            <p className="mb-2 font-semibold uppercase tracking-wider text-slate-400">
              Valeurs pour 100 g
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Calories</span>
                <strong>{fmt(selectedProduct.nutrition_per_100g.calories)} kcal</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Protéines</span>
                <strong>{fmt(selectedProduct.nutrition_per_100g.protein_g, 1)} g</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Glucides</span>
                <strong>{fmt(selectedProduct.nutrition_per_100g.carbs_g, 1)} g</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Lipides</span>
                <strong>{fmt(selectedProduct.nutrition_per_100g.fat_g, 1)} g</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Vitamine B5</span>
                <strong>{fmt(selectedProduct.nutrition_per_100g.vit_b5_mg, 2)} mg</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Vitamine B8</span>
                <strong>{fmt(selectedProduct.nutrition_per_100g.vit_b8_mcg, 1)} µg</strong>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">Quantité (g)</label>
            <input
              type="number"
              className={inputClass}
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">Repas cible</label>
            <div className="grid grid-cols-2 gap-2">
              {meals.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMeal(m.id)}
                  className={
                    'rounded-2xl border py-2 text-xs font-semibold ' +
                    (selectedMeal === m.id
                      ? 'border-[#1bb566] bg-[#1bb566]/10 text-[#1bb566]'
                      : isDark
                      ? 'border-slate-700 text-slate-300'
                      : 'border-slate-200 text-slate-600')
                  }
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={async () => {
              const g = Number(grams) || 100;
              await onAddScannedProduct(selectedProduct, selectedMeal, g);
              setSelectedProduct(null);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: BRAND_GREEN }}
          >
            <Check size={18} /> Ajouter au journal
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   5. STATISTIQUES (Graphiques en rond pour les 25 nutriments + Évolution + Calendrier)
   ============================================================================ */
function StatsView({ entries, foodsMap, goals, isDark, cardClass }) {
  const [view, setView] = useState('charts');
  const [chartStyle, setChartStyle] = useState('rings');
  const [ringPeriod, setRingPeriod] = useState('today');
  const [nutrientGroup, setNutrientGroup] = useState('all');
  const [daysCount, setDaysCount] = useState(7);
  const [calDate, setCalDate] = useState(() => localDateStr(0));

  const ALL_NUTRIENTS = useMemo(
    () => [
      { key: 'calories', label: 'Calories', unit: 'kcal', dailyRef: 2200, group: 'macro', color: BRAND_GREEN },
      { key: 'protein_g', label: 'Protéines', unit: 'g', dailyRef: 140, group: 'macro', color: BRAND_GREEN },
      { key: 'carbs_g', label: 'Glucides', unit: 'g', dailyRef: 250, group: 'macro', color: OCEAN_BLUE },
      { key: 'fat_g', label: 'Lipides', unit: 'g', dailyRef: 70, group: 'macro', color: '#f59e0b' },
      { key: 'fiber_g', label: 'Fibres', unit: 'g', dailyRef: 30, group: 'macro', color: '#8b5cf6' },
      ...NUTRIENT_REFERENCES.map((n) => ({
        ...n,
        color: n.group === 'vitamin' ? OCEAN_BLUE : '#10b981',
      })),
    ],
    [],
  );

  const dailySummary = useMemo(() => {
    const map = {};
    entries.forEach((e) => {
      const f = foodsMap[e.food_id];
      if (!f) return;
      if (!map[e.date]) {
        const emptyDay = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 };
        NUTRIENT_REFERENCES.forEach((n) => {
          emptyDay[n.key] = 0;
        });
        map[e.date] = emptyDay;
      }
      map[e.date].calories += scaleValue(f.calories, e.quantity_g);
      map[e.date].protein_g += scaleValue(f.protein_g, e.quantity_g);
      map[e.date].carbs_g += scaleValue(f.carbs_g, e.quantity_g);
      map[e.date].fat_g += scaleValue(f.fat_g, e.quantity_g);
      map[e.date].fiber_g += scaleValue(f.fiber_g, e.quantity_g);
      NUTRIENT_REFERENCES.forEach((n) => {
        map[e.date][n.key] += scaleValue(f[n.key], e.quantity_g);
      });
    });
    return map;
  }, [entries, foodsMap]);

  const series = useMemo(() => {
    const list = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const dStr = localDateStr(-i);
      const data = dailySummary[dStr] || { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
      list.push({ date: dStr, label: dStr.slice(5), ...data });
    }
    return list;
  }, [daysCount, dailySummary]);

  const ringTotals = useMemo(() => {
    const totals = {};
    ALL_NUTRIENTS.forEach((n) => {
      totals[n.key] = 0;
    });

    if (ringPeriod === 'today') {
      const todayData = dailySummary[localDateStr(0)];
      if (todayData) {
        ALL_NUTRIENTS.forEach((n) => {
          totals[n.key] = todayData[n.key] || 0;
        });
      }
      return totals;
    }

    const span = Number(ringPeriod) || 7;
    const activeDays = [];
    for (let i = 0; i < span; i++) {
      const dStr = localDateStr(-i);
      if (dailySummary[dStr] && dailySummary[dStr].calories > 0) {
        activeDays.push(dailySummary[dStr]);
      }
    }
    if (activeDays.length === 0) return totals;

    ALL_NUTRIENTS.forEach((n) => {
      const sum = activeDays.reduce((acc, day) => acc + (day[n.key] || 0), 0);
      totals[n.key] = sum / activeDays.length;
    });
    return totals;
  }, [ringPeriod, dailySummary, ALL_NUTRIENTS]);

  const visibleRingNutrients = useMemo(() => {
    if (nutrientGroup === 'all') return ALL_NUTRIENTS;
    return ALL_NUTRIENTS.filter((n) => n.group === nutrientGroup);
  }, [ALL_NUTRIENTS, nutrientGroup]);

  const loggedDays = series.filter((s) => s.calories > 0);
  const avgCalories =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, s) => acc + s.calories, 0) / loggedDays.length)
      : 0;
  const avgProtein =
    loggedDays.length > 0
      ? Math.round(loggedDays.reduce((acc, s) => acc + s.protein_g, 0) / loggedDays.length)
      : 0;

  const maxBar = Math.max(Number(goals.calories) || 2200, ...series.map((s) => s.calories), 1);

  return (
    <div className="space-y-4">
      <div className={'grid grid-cols-2 gap-1 rounded-2xl p-1 ' + (isDark ? 'bg-slate-900' : 'bg-slate-200/70')}>
        <button
          onClick={() => setView('charts')}
          className={
            'rounded-xl py-2 text-xs font-semibold ' +
            (view === 'charts'
              ? isDark
                ? 'bg-slate-800 text-white'
                : 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-400')
          }
        >
          Graphiques
        </button>
        <button
          onClick={() => setView('calendar')}
          className={
            'rounded-xl py-2 text-xs font-semibold ' +
            (view === 'calendar'
              ? isDark
                ? 'bg-slate-800 text-white'
                : 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-400')
          }
        >
          Calendrier
        </button>
      </div>

      {view === 'charts' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className={'inline-flex rounded-xl p-1 ' + (isDark ? 'bg-slate-900' : 'bg-slate-200/70')}>
              <button
                onClick={() => setChartStyle('rings')}
                className={
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ' +
                  (chartStyle === 'rings'
                    ? 'bg-[#1bb566] text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200')
                }
              >
                <PieChart size={13} /> En rond
              </button>
              <button
                onClick={() => setChartStyle('bars')}
                className={
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ' +
                  (chartStyle === 'bars'
                    ? 'bg-[#1bb566] text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200')
                }
              >
                <BarChart3 size={13} /> Évolution
              </button>
            </div>

            {chartStyle === 'rings' ? (
              <div className="flex gap-1">
                {[
                  { id: 'today', label: "Aujourd'hui" },
                  { id: '7', label: 'Moy. 7j' },
                  { id: '14', label: 'Moy. 14j' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setRingPeriod(p.id)}
                    className={
                      'rounded-xl px-2.5 py-1 text-[11px] font-semibold transition ' +
                      (ringPeriod === p.id
                        ? 'bg-[#0ea5e9] text-white'
                        : isDark
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-white text-slate-600')
                    }
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex gap-1.5">
                {[7, 14].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDaysCount(d)}
                    className={
                      'rounded-xl px-3 py-1 text-xs font-semibold ' +
                      (daysCount === d
                        ? 'bg-[#1bb566] text-white'
                        : isDark
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-white text-slate-600')
                    }
                  >
                    {d} jours
                  </button>
                ))}
              </div>
            )}
          </div>

          {chartStyle === 'rings' ? (
            <div className="space-y-3">
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {[
                  { id: 'all', label: 'Tous (' + ALL_NUTRIENTS.length + ')' },
                  { id: 'macro', label: 'Macros (5)' },
                  { id: 'vitamin', label: 'Vitamines (13)' },
                  { id: 'mineral', label: 'Minéraux (7)' },
                ].map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setNutrientGroup(g.id)}
                    className={
                      'shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ' +
                      (nutrientGroup === g.id
                        ? 'bg-[#1bb566] text-white'
                        : isDark
                        ? 'bg-slate-800 text-slate-300'
                        : 'bg-white text-slate-600')
                    }
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <p className="px-1 text-[11px] text-slate-400">
                {ringPeriod === 'today'
                  ? "Cercle complet = besoin journalier · Partie colorée = ce que vous avez déjà pris aujourd'hui."
                  : 'Cercle complet = besoin journalier · Partie colorée = moyenne quotidienne prise sur ' +
                    ringPeriod +
                    ' jours.'}
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                {visibleRingNutrients.map((nut) => {
                  const taken = ringTotals[nut.key] || 0;
                  const need = Number(goals[nut.key]) || nut.dailyRef;
                  const rawPct = need > 0 ? Math.round((taken / need) * 100) : 0;
                  const clampedPct = Math.min(100, rawPct);
                  const remaining = Math.max(0, need - taken);

                  const r = 30;
                  const circ = 2 * Math.PI * r;
                  const offset = circ - (clampedPct / 100) * circ;
                  const isOverLimit = (nut.key === 'calories' || nut.key === 'sodium_mg') && rawPct > 110;
                  const ringColor = isOverLimit ? '#ef4444' : nut.color;
                  const decimals = need < 10 ? 1 : 0;

                  return (
                    <div key={nut.key} className={cardClass + ' flex flex-col items-center p-3.5 text-center'}>
                      <span className="mb-2 line-clamp-1 text-xs font-bold">{nut.label}</span>

                      <div className="relative mb-2 flex h-20 w-20 items-center justify-center">
                        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 76 76">
                          <circle
                            cx="38"
                            cy="38"
                            r={r}
                            fill="none"
                            stroke={isDark ? '#1e293b' : '#f1f5f9'}
                            strokeWidth="7.5"
                          />
                          <circle
                            cx="38"
                            cy="38"
                            r={r}
                            fill="none"
                            stroke={ringColor}
                            strokeWidth="7.5"
                            strokeLinecap="round"
                            strokeDasharray={circ}
                            strokeDashoffset={offset}
                            className="transition-all duration-500"
                          />
                        </svg>
                        <div className="absolute flex flex-col items-center">
                          <span className="text-sm font-extrabold leading-none" style={{ color: ringColor }}>
                            {rawPct}%
                          </span>
                        </div>
                      </div>

                      <p className="text-xs font-bold">
                        {fmt(taken, taken < 10 ? 1 : 0)}
                        <span className="font-normal text-slate-400">
                          {' '}
                          / {fmt(need, decimals)} {nut.unit}
                        </span>
                      </p>

                      <p className="mt-1 text-[10px] text-slate-400">
                        {remaining > 0
                          ? 'Reste ' + fmt(remaining, decimals) + ' ' + nut.unit
                          : 'Besoin couvert ✓'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div className={cardClass}>
                  <p className="text-[11px] text-slate-400">Moyenne calories</p>
                  <p className="mt-1 text-lg font-extrabold" style={{ color: BRAND_GREEN }}>
                    {fmt(avgCalories)} kcal
                  </p>
                </div>
                <div className={cardClass}>
                  <p className="text-[11px] text-slate-400">Moyenne protéines</p>
                  <p className="mt-1 text-lg font-extrabold" style={{ color: OCEAN_BLUE }}>
                    {fmt(avgProtein)} g/j
                  </p>
                </div>
              </div>

              <div className={cardClass}>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Évolution calorique
                  </h3>
                  <span className="text-[11px] text-slate-400">Cible : {fmt(goals.calories)} kcal</span>
                </div>

                <div className="flex h-40 items-end gap-1.5 pt-4">
                  {series.map((item) => {
                    const heightPct = Math.round((item.calories / maxBar) * 100);
                    return (
                      <div key={item.date} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-32 w-full items-end justify-center">
                          <div
                            className="w-full max-w-[22px] rounded-t-lg transition-all"
                            style={{
                              height: Math.max(4, heightPct) + '%',
                              backgroundColor: item.calories > 0 ? BRAND_GREEN : isDark ? '#1e293b' : '#e2e8f0',
                            }}
                            title={item.date + ' : ' + Math.round(item.calories) + ' kcal'}
                          />
                        </div>
                        <span className="text-[9px] text-slate-400">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className={cardClass}>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold">
              <CalendarIcon size={15} style={{ color: BRAND_GREEN }} /> Historique récent (14 jours)
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 14 }).map((_, idx) => {
                const dStr = localDateStr(-(13 - idx));
                const hasData = Boolean(dailySummary[dStr]?.calories);
                const selected = calDate === dStr;
                return (
                  <button
                    key={dStr}
                    onClick={() => setCalDate(dStr)}
                    className={
                      'flex flex-col items-center rounded-2xl border py-2 text-xs transition ' +
                      (selected
                        ? 'border-[#1bb566] bg-[#1bb566]/15 font-bold text-[#1bb566]'
                        : isDark
                        ? 'border-slate-800 text-slate-300'
                        : 'border-slate-100 text-slate-700')
                    }
                  >
                    <span>{dStr.slice(8)}</span>
                    <span
                      className={
                        'mt-1 h-1.5 w-1.5 rounded-full ' +
                        (hasData ? 'bg-[#1bb566]' : 'bg-transparent')
                      }
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className={cardClass}>
            <h4 className="mb-2 text-sm font-bold">
              Détail du {formatFrenchDate(calDate)} ({calDate})
            </h4>
            {dailySummary[calDate] ? (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className={'rounded-xl p-2.5 ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
                  <span className="text-slate-400">Calories</span>
                  <p className="text-sm font-bold">{fmt(dailySummary[calDate].calories)} kcal</p>
                </div>
                <div className={'rounded-xl p-2.5 ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
                  <span className="text-slate-400">Protéines</span>
                  <p className="text-sm font-bold">{fmt(dailySummary[calDate].protein_g, 1)} g</p>
                </div>
                <div className={'rounded-xl p-2.5 ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
                  <span className="text-slate-400">Glucides</span>
                  <p className="text-sm font-bold">{fmt(dailySummary[calDate].carbs_g, 1)} g</p>
                </div>
                <div className={'rounded-xl p-2.5 ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
                  <span className="text-slate-400">Lipides</span>
                  <p className="text-sm font-bold">{fmt(dailySummary[calDate].fat_g, 1)} g</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Aucun repas enregistré pour cette journée.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   6. PROFIL (Protéines/kg + Calcul ANSES/EFSA + Régimes + Objectifs)
   ============================================================================ */
function ProfileView({
  profile,
  goals,
  authUser,
  onSaveProfile,
  onOpenGoals,
  onLogout,
  isDark,
  cardClass,
  inputClass,
}) {
  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const weight = Number(draft.weight_kg) || 75;
  const analysis = useMemo(() => analyzeProfileRequirements(draft), [draft]);
  const estimated = analysis.goals;
  const currentProteinPerKg = weight > 0 ? (Number(goals.protein_g) || estimated.protein_g) / weight : 0;

  function togglePref(key) {
    const current = draft.dietary_preferences || [];
    const next = current.includes(key) ? [] : [key];
    setDraft({ ...draft, dietary_preferences: next });
  }

  async function handleSave(e) {
    e.preventDefault();
    await onSaveProfile(draft, { ...goals, ...estimated });
  }

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold">Mon profil</h2>
          <p className="text-xs text-slate-400">
            Connecté via {authUser.method === 'phone' ? 'Téléphone' : 'E-mail'} : {authUser.identifier}
          </p>
        </div>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="rounded-xl bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-500"
          >
            Déconnexion
          </button>
        )}
      </div>

      {/* Ratio Protéines / kg */}
      <div className={cardClass + ' border-[#1bb566]/30 bg-[#1bb566]/5'}>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dumbbell size={17} style={{ color: BRAND_GREEN }} />
            <h3 className="text-sm font-bold">Ratio Protéines / kg</h3>
          </div>
          <span className="rounded-full bg-[#1bb566]/15 px-2.5 py-0.5 text-xs font-bold text-[#1bb566]">
            {fmt(currentProteinPerKg, 2)} g/kg
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Pour votre poids de <strong>{fmt(weight)} kg</strong>, votre objectif{' '}
          <strong>{GOAL_TYPES[draft.goal_type]?.label}</strong> et vos{' '}
          <strong>{draft.workouts_per_week ?? 0} séance(s)/sem</strong>, l'apport recommandé est de{' '}
          <strong>{fmt(analysis.proteinPerKg, 2)} g/kg</strong> (soit{' '}
          <strong>{fmt(estimated.protein_g)} g</strong> de protéines/jour).
        </p>
      </div>

      {/* Informations physiques */}
      <div className={cardClass + ' space-y-3'}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Informations personnelles
        </h3>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Nom affiché</label>
          <input
            className={inputClass}
            value={draft.display_name || ''}
            onChange={(e) => setDraft({ ...draft, display_name: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {['homme', 'femme'].map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => setDraft({ ...draft, sex: s })}
              className={
                'rounded-2xl border py-2.5 text-xs font-semibold capitalize ' +
                (draft.sex === s
                  ? 'border-[#1bb566] bg-[#1bb566]/10 text-[#1bb566]'
                  : isDark
                  ? 'border-slate-700 text-slate-300'
                  : 'border-slate-200 text-slate-600')
              }
            >
              {s}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Âge</label>
            <input
              type="number"
              className={inputClass}
              value={draft.age || ''}
              onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Taille (cm)</label>
            <input
              type="number"
              className={inputClass}
              value={draft.height_cm || ''}
              onChange={(e) => setDraft({ ...draft, height_cm: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Poids actuel (kg)</label>
            <input
              type="number"
              step="0.1"
              className={inputClass}
              value={draft.weight_kg || ''}
              onChange={(e) => setDraft({ ...draft, weight_kg: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Poids visé (kg)</label>
            <input
              type="number"
              step="0.1"
              placeholder={String(weight)}
              className={inputClass}
              value={draft.target_weight_kg ?? ''}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  target_weight_kg: e.target.value === '' ? null : Number(e.target.value),
                })
              }
            />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Séances de musculation / semaine</label>
            <input
              type="number"
              min="0"
              max="14"
              className={inputClass}
              value={draft.workouts_per_week ?? 0}
              onChange={(e) => setDraft({ ...draft, workouts_per_week: Number(e.target.value) })}
            />
          </div>
        </div>
      </div>

      {/* Activité & objectif */}
      <div className={cardClass + ' space-y-3'}>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Activité & Objectif
        </h3>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Niveau d'activité quotidienne</label>
          <select
            className={inputClass}
            value={draft.activity_level || 'modere'}
            onChange={(e) => setDraft({ ...draft, activity_level: e.target.value })}
          >
            {Object.entries(ACTIVITY_LEVELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label} (×{v.factor})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Objectif nutritionnel</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(GOAL_TYPES).map(([k, v]) => (
              <button
                type="button"
                key={k}
                onClick={() => setDraft({ ...draft, goal_type: k })}
                className={
                  'rounded-2xl border p-2.5 text-left text-xs font-semibold ' +
                  (draft.goal_type === k
                    ? 'border-[#1bb566] bg-[#1bb566]/10 text-[#1bb566]'
                    : isDark
                    ? 'border-slate-700 text-slate-300'
                    : 'border-slate-200 text-slate-600')
                }
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs text-slate-400">Cible calorique personnalisée (optionnel)</label>
            {draft.daily_calorie_target && (
              <button
                type="button"
                onClick={() => setDraft({ ...draft, daily_calorie_target: null })}
                className="text-[11px] font-semibold text-[#0ea5e9] underline"
              >
                Revenir à l'auto ({fmt(analysis.autoCalories)} kcal)
              </button>
            )}
          </div>
          <input
            type="number"
            placeholder={'Automatique : ' + fmt(analysis.autoCalories) + ' kcal'}
            className={inputClass}
            value={draft.daily_calorie_target ?? ''}
            onChange={(e) =>
              setDraft({
                ...draft,
                daily_calorie_target: e.target.value === '' ? null : Number(e.target.value),
              })
            }
          />
        </div>

        <div className={'space-y-3 rounded-2xl p-3.5 text-xs ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
          <div className="flex items-center justify-between">
            <p className="font-semibold text-slate-400">Calcul personnalisé (ANSES / EFSA)</p>
            <span className="rounded-lg bg-[#1bb566]/15 px-2 py-0.5 text-[10px] font-bold text-[#1bb566]">
              {analysis.calDelta === 0
                ? 'Équilibre TDEE'
                : (analysis.calDelta > 0 ? '+' : '') + fmt(analysis.calDelta) + ' kcal/j'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 border-b border-slate-200/50 pb-2.5 text-center dark:border-slate-700/60">
            <div>
              <p className="text-[10px] text-slate-400">Métabolisme (BMR)</p>
              <p className="font-bold">{fmt(analysis.bmr)} kcal</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Dépense (TDEE)</p>
              <p className="font-bold">{fmt(analysis.tdee)} kcal</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Cible retenue</p>
              <p className="font-bold text-[#1bb566]">{fmt(estimated.calories)} kcal</p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div>
              <p className="text-[10px] text-slate-400">Protéines</p>
              <p className="font-bold">{estimated.protein_g} g</p>
              <p className="text-[10px] text-slate-400">{fmt(analysis.proteinPerKg, 1)} g/kg</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Glucides</p>
              <p className="font-bold">{estimated.carbs_g} g</p>
              <p className="text-[10px] text-slate-400">{fmt(analysis.carbsPerKg, 1)} g/kg</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Lipides</p>
              <p className="font-bold">{estimated.fat_g} g</p>
              <p className="text-[10px] text-slate-400">{fmt(analysis.fatPerKg, 1)} g/kg</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400">Fibres</p>
              <p className="font-bold">{estimated.fiber_g} g</p>
              <p className="text-[10px] text-slate-400">ANSES</p>
            </div>
          </div>

          <div className="space-y-1 border-t border-slate-200/50 pt-2.5 text-[11px] text-slate-400 dark:border-slate-700/60">
            <p className="font-semibold text-slate-500 dark:text-slate-300">
              Adaptations micronutriments appliquées :
            </p>
            {analysis.microNotes.map((note, idx) => (
              <p key={idx}>• {note}</p>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGoals}
          className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#0ea5e9]/40 bg-[#0ea5e9]/10 py-2.5 text-xs font-semibold text-[#0ea5e9]"
        >
          <Target size={15} /> Personnaliser manuellement les objectifs & 20 micros
        </button>
      </div>

      {/* Régimes alimentaires influant sur les besoins */}
      <div className={cardClass + ' space-y-2.5'}>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Régime alimentaire (impact sur les besoins)
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Seuls les régimes modifiant le calcul des besoins nutritionnels sont affichés.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {DIETARY_OPTIONS.map((opt) => {
            const active = (draft.dietary_preferences || []).includes(opt.key);
            return (
              <button
                type="button"
                key={opt.key}
                onClick={() => togglePref(opt.key)}
                className={
                  'flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ' +
                  (active
                    ? 'border-[#1bb566] bg-[#1bb566]/10 text-[#1bb566]'
                    : isDark
                    ? 'border-slate-700 text-slate-300'
                    : 'border-slate-200 text-slate-600')
                }
              >
                <div>
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="text-[11px] text-slate-400">{opt.impact}</p>
                </div>
                {active && <Check size={16} className="shrink-0 text-[#1bb566]" />}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        className="w-full rounded-2xl py-3 text-sm font-semibold text-white shadow-sm"
        style={{ backgroundColor: BRAND_GREEN }}
      >
        Enregistrer le profil et les besoins calculés
      </button>
    </form>
  );
}

/* ============================================================================
   7. TIROIRS MODAUX
   ============================================================================ */
function Sheet({ open, onClose, title, children, isDark }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center">
      <div
        className={
          'max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl ' +
          (isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-900')
        }
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-500/10"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ManageMealsSheet({
  open,
  onClose,
  meals,
  onMoveMeal,
  onRenameMeal,
  onAddMeal,
  onDeleteMeal,
  isDark,
  inputClass,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [newMealLabel, setNewMealLabel] = useState('');

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      setEditLabel('');
      setNewMealLabel('');
    }
  }, [open]);

  function startEdit(meal) {
    setEditingId(meal.id);
    setEditLabel(meal.label);
  }

  async function commitEdit(mealId) {
    if (editLabel.trim()) {
      await onRenameMeal(mealId, editLabel);
    }
    setEditingId(null);
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    if (!newMealLabel.trim()) return;
    await onAddMeal(newMealLabel.trim());
    setNewMealLabel('');
  }

  return (
    <Sheet open={open} onClose={onClose} title="Organiser et renommer les repas" isDark={isDark}>
      <div className="space-y-4">
        <p className="text-xs text-slate-400">
          Modifiez l'ordre d'affichage ou renommez n'importe quel repas existant.
        </p>

        <div className="space-y-2">
          {meals.map((meal, idx) => {
            const isEditing = editingId === meal.id;
            return (
              <div
                key={meal.id}
                className={
                  'flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 ' +
                  (isDark ? 'border-slate-800 bg-slate-800/50' : 'border-slate-100 bg-slate-50')
                }
              >
                {isEditing ? (
                  <div className="flex flex-1 items-center gap-1.5">
                    <input
                      className={
                        'w-full rounded-xl border px-2.5 py-1.5 text-xs font-semibold focus:border-[#1bb566] focus:outline-none ' +
                        (isDark ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-900')
                      }
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(meal.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => commitEdit(meal.id)}
                      className="rounded-xl bg-[#1bb566] p-1.5 text-white"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-500/10"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="truncate text-xs font-bold">{meal.label}</span>
                      {!meal.isDefault && (
                        <span className="shrink-0 rounded-md bg-[#0ea5e9]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#0ea5e9]">
                          Perso
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(meal)}
                        title="Renommer ce repas"
                        className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-500/10 hover:text-[#1bb566]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveMeal(meal.id, -1)}
                        disabled={idx === 0}
                        className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-500/10 disabled:opacity-25"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveMeal(meal.id, 1)}
                        disabled={idx === meals.length - 1}
                        className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-500/10 disabled:opacity-25"
                      >
                        <ArrowDown size={14} />
                      </button>
                      {!meal.isDefault && (
                        <button
                          type="button"
                          onClick={() => onDeleteMeal(meal.id)}
                          className="rounded-xl p-1.5 text-slate-400 transition hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddSubmit} className="border-t border-slate-200/50 pt-3 dark:border-slate-800">
          <label className="mb-1.5 block text-xs font-medium text-slate-400">
            Ajouter un nouveau repas
          </label>
          <div className="flex gap-2">
            <input
              className={inputClass}
              placeholder="Ex. Pré-entraînement, Goûter..."
              value={newMealLabel}
              onChange={(e) => setNewMealLabel(e.target.value)}
            />
            <button
              type="submit"
              disabled={!newMealLabel.trim()}
              className="flex shrink-0 items-center gap-1 rounded-2xl px-4 text-xs font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: BRAND_GREEN }}
            >
              <Plus size={15} /> Ajouter
            </button>
          </div>
        </form>
      </div>
    </Sheet>
  );
}

function AddFoodSheet({ open, onClose, defaultMeal, meals, foods, onAdd, isDark, inputClass }) {
  const [search, setSearch] = useState('');
  const [selectedFoodId, setSelectedFoodId] = useState('');
  const [mealId, setMealId] = useState(defaultMeal);
  const [grams, setGrams] = useState('150');

  useEffect(() => {
    if (open) {
      setMealId(defaultMeal);
      setSearch('');
      if (foods.length > 0 && !selectedFoodId) setSelectedFoodId(foods[0].id);
    }
  }, [open, defaultMeal, foods, selectedFoodId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter((f) => f.name.toLowerCase().includes(q));
  }, [foods, search]);

  const activeFood = foods.find((f) => f.id === selectedFoodId) || filtered[0];
  const gNum = Number(grams) || 0;

  return (
    <Sheet open={open} onClose={onClose} title="Ajouter un aliment" isDark={isDark}>
      <div className="space-y-3.5">
        <input
          className={inputClass}
          placeholder="Rechercher un aliment..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">
              Aucun aliment trouvé. Créez un aliment ou scannez un code-barres.
            </p>
          ) : (
            filtered.map((f) => (
              <button
                type="button"
                key={f.id}
                onClick={() => setSelectedFoodId(f.id)}
                className={
                  'flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs ' +
                  (activeFood?.id === f.id
                    ? 'bg-[#1bb566]/15 font-bold text-[#1bb566]'
                    : isDark
                    ? 'hover:bg-slate-800'
                    : 'hover:bg-slate-100')
                }
              >
                <span className="truncate pr-2">{f.name}</span>
                <span className="shrink-0 text-slate-400">{fmt(f.calories)} kcal/100g</span>
              </button>
            ))
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Quantité (g)</label>
            <input
              type="number"
              className={inputClass}
              value={grams}
              onChange={(e) => setGrams(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Repas</label>
            <select
              className={inputClass}
              value={mealId}
              onChange={(e) => setMealId(e.target.value)}
            >
              {meals.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {activeFood && (
          <div className={'rounded-2xl p-3 text-xs ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
            <div className="grid grid-cols-2 gap-1.5">
              <span>
                Calories : <strong className="text-[#1bb566]">{fmt(scaleValue(activeFood.calories, gNum))} kcal</strong>
              </span>
              <span>
                Protéines : <strong>{fmt(scaleValue(activeFood.protein_g, gNum), 1)} g</strong>
              </span>
              <span>
                Glucides : <strong>{fmt(scaleValue(activeFood.carbs_g, gNum), 1)} g</strong>
              </span>
              <span>
                Vitamine B5 : <strong>{fmt(scaleValue(activeFood.vit_b5_mg, gNum), 2)} mg</strong>
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={!activeFood || gNum <= 0}
          onClick={() => onAdd(activeFood.id, mealId, gNum)}
          className="w-full rounded-2xl py-3 text-sm font-semibold text-white disabled:opacity-50"
          style={{ backgroundColor: BRAND_GREEN }}
        >
          Ajouter au journal
        </button>
      </div>
    </Sheet>
  );
}

function EditEntrySheet({ entry, food, onClose, onSave, onDelete, isDark, inputClass }) {
  const [gramsStr, setGramsStr] = useState('100');
  const [showMicros, setShowMicros] = useState(false);

  useEffect(() => {
    if (entry) {
      setGramsStr(String(entry.quantity_g));
      setShowMicros(false);
    }
  }, [entry]);

  if (!entry) return null;
  const grams = Number(gramsStr) || 0;

  return (
    <Sheet open={Boolean(entry)} onClose={onClose} title={food?.name || 'Modifier la portion'} isDark={isDark}>
      <div className="mb-3">
        <label className="mb-1 block text-xs font-medium text-slate-400">Quantité (grammes)</label>
        <input
          type="number"
          inputMode="decimal"
          className={inputClass}
          value={gramsStr}
          onChange={(e) => setGramsStr(e.target.value)}
        />
      </div>

      {food && (
        <div className={'mb-4 rounded-2xl p-3.5 ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Calories</span>
              <span className="font-bold" style={{ color: BRAND_GREEN }}>
                {fmt(scaleValue(food.calories, grams))} kcal
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Protéines</span>
              <span className="font-semibold">{fmt(scaleValue(food.protein_g, grams), 1)} g</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Glucides</span>
              <span className="font-semibold">{fmt(scaleValue(food.carbs_g, grams), 1)} g</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Lipides</span>
              <span className="font-semibold">{fmt(scaleValue(food.fat_g, grams), 1)} g</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMicros((s) => !s)}
            className="mt-3 text-[11px] font-semibold underline"
            style={{ color: OCEAN_BLUE }}
          >
            {showMicros ? 'Masquer les micronutriments' : 'Voir les 20 micronutriments de cette portion'}
          </button>

          {showMicros && (
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-slate-200/50 pt-2.5 text-[11px] dark:border-slate-700/60">
              {NUTRIENT_REFERENCES.map((ref) => (
                <div key={ref.key} className="flex justify-between">
                  <span className="text-slate-400">{ref.label}</span>
                  <span className="font-medium">
                    {fmt(scaleValue(food[ref.key], grams), 2)} {ref.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={() => onDelete(entry.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-red-500/10 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-500/20"
        >
          <Trash2 size={16} /> Supprimer
        </button>
        <button
          onClick={() => {
            if (grams <= 0) return;
            onSave(entry.id, grams);
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: BRAND_GREEN }}
        >
          <Check size={16} /> Enregistrer
        </button>
      </div>
    </Sheet>
  );
}

function GoalsSheet({ open, onClose, goals, profile, onSaved, isDark }) {
  const [draft, setDraft] = useState(goals);
  const [showMicros, setShowMicros] = useState(false);

  useEffect(() => {
    if (open) setDraft(goals);
  }, [open, goals]);

  const macroFields = [
    { key: 'calories', label: 'Calories', unit: 'kcal' },
    { key: 'protein_g', label: 'Protéines', unit: 'g' },
    { key: 'carbs_g', label: 'Glucides', unit: 'g' },
    { key: 'fat_g', label: 'Lipides', unit: 'g' },
    { key: 'fiber_g', label: 'Fibres', unit: 'g' },
  ];

  return (
    <Sheet open={open} onClose={onClose} title="Objectifs nutritionnels" isDark={isDark}>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-slate-400">Macros & 20 micronutriments</p>
        <button
          type="button"
          onClick={() => setDraft((prev) => ({ ...prev, ...calculateProfileGoals(profile) }))}
          className="flex items-center gap-1 text-xs font-semibold text-[#1bb566]"
        >
          <RotateCcw size={13} /> Recalculer
        </button>
      </div>

      <div className="space-y-2.5">
        {macroFields.map((f) => (
          <div key={f.key} className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium">{f.label}</span>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                className={
                  'w-24 rounded-xl border px-2.5 py-1.5 text-right text-xs font-semibold ' +
                  (isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50')
                }
                value={draft[f.key] ?? 0}
                onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) || 0 })}
              />
              <span className="w-8 text-[11px] text-slate-400">{f.unit}</span>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={() => setShowMicros((s) => !s)}
          className={
            'w-full rounded-2xl border py-2 text-xs font-semibold ' +
            (isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-700')
          }
        >
          {showMicros ? 'Masquer les 20 micronutriments' : 'Afficher les 20 micronutriments'}
        </button>

        {showMicros && (
          <div className="space-y-2 pt-1">
            {NUTRIENT_REFERENCES.map((n) => (
              <div key={n.key} className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-400">{n.label}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.1"
                    className={
                      'w-24 rounded-xl border px-2.5 py-1.5 text-right text-xs ' +
                      (isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50')
                    }
                    value={draft[n.key] ?? n.dailyRef}
                    onChange={(e) => setDraft({ ...draft, [n.key]: Number(e.target.value) || 0 })}
                  />
                  <span className="w-8 text-[11px] text-slate-400">{n.unit}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          const clean = {
            calories: draft.calories,
            protein_g: draft.protein_g,
            carbs_g: draft.carbs_g,
            fat_g: draft.fat_g,
            fiber_g: draft.fiber_g,
          };
          NUTRIENT_REFERENCES.forEach((n) => {
            clean[n.key] = draft[n.key] ?? n.dailyRef;
          });
          onSaved(clean);
        }}
        className="mt-5 w-full rounded-2xl py-3 text-sm font-semibold text-white"
        style={{ backgroundColor: BRAND_GREEN }}
      >
        Enregistrer les objectifs
      </button>
    </Sheet>
  );
}

function NewFoodSheet({ open, onClose, onCreated, isDark, inputClass }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Féculents');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [vitB5, setVitB5] = useState('');
  const [vitB8, setVitB8] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    const baseMicros = {};
    NUTRIENT_REFERENCES.forEach((n) => {
      baseMicros[n.key] = 0;
    });
    baseMicros.vit_b5_mg = Number(vitB5) || 0;
    baseMicros.vit_b8_mcg = Number(vitB8) || 0;

    await onCreated({
      name: name.trim(),
      category,
      state: 'autre',
      calories: Number(calories) || 0,
      protein_g: Number(protein) || 0,
      carbs_g: Number(carbs) || 0,
      fat_g: Number(fat) || 0,
      fiber_g: Number(fiber) || 0,
      ...baseMicros,
    });
    setName('');
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setFiber('');
    setVitB5('');
    setVitB8('');
  }

  return (
    <Sheet open={open} onClose={onClose} title="Créer un aliment (pour 100 g)" isDark={isDark}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="mb-1 block text-xs text-slate-400">Nom de l'aliment *</label>
          <input
            className={inputClass}
            placeholder="Ex. Fromage blanc 3%"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-400">Catégorie</label>
          <input className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Calories (kcal)</label>
            <input type="number" className={inputClass} value={calories} onChange={(e) => setCalories(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Protéines (g)</label>
            <input type="number" step="0.1" className={inputClass} value={protein} onChange={(e) => setProtein(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Glucides (g)</label>
            <input type="number" step="0.1" className={inputClass} value={carbs} onChange={(e) => setCarbs(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Lipides (g)</label>
            <input type="number" step="0.1" className={inputClass} value={fat} onChange={(e) => setFat(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Fibres (g)</label>
            <input type="number" step="0.1" className={inputClass} value={fiber} onChange={(e) => setFiber(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Vitamine B5 (mg)</label>
            <input type="number" step="0.01" className={inputClass} value={vitB5} onChange={(e) => setVitB5(e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="mb-1 block text-xs text-slate-400">Vitamine B8 / Biotine (µg)</label>
            <input type="number" step="0.1" className={inputClass} value={vitB8} onChange={(e) => setVitB8(e.target.value)} />
          </div>
        </div>
        <button
          type="submit"
          disabled={!name.trim()}
          className="w-full rounded-2xl py-3 text-sm font-semibold text-white disabled:opacity-50"
          style={{ backgroundColor: BRAND_GREEN }}
        >
          Ajouter à la base
        </button>
      </form>
    </Sheet>
  );
}

function SaveTemplateSheet({ open, onClose, entries, foodsMap, meals, defaultMeal, onSaved, isDark, inputClass }) {
  const [name, setName] = useState('');
  const [meal, setMeal] = useState(defaultMeal);

  useEffect(() => {
    if (open) {
      setMeal(defaultMeal);
      setName('');
    }
  }, [open, defaultMeal]);

  const mealEntries = useMemo(() => entries.filter((e) => e.meal === meal), [entries, meal]);

  const totalCals = useMemo(
    () =>
      mealEntries.reduce((acc, e) => {
        const f = foodsMap[e.food_id];
        return acc + (f ? scaleValue(f.calories, e.quantity_g) : 0);
      }, 0),
    [mealEntries, foodsMap],
  );

  async function handleSave(e) {
    e.preventDefault();
    if (!name.trim() || mealEntries.length === 0) return;
    await onSaved(name.trim(), meal);
    onClose();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Enregistrer comme modèle" isDark={isDark}>
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-400">Nom du modèle *</label>
          <input
            className={inputClass}
            placeholder="Ex. Petit-déjeuner énergisant"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-400">Repas source</label>
          <div className="grid grid-cols-2 gap-2">
            {meals.map((m) => (
              <button
                type="button"
                key={m.id}
                onClick={() => setMeal(m.id)}
                className={
                  'rounded-2xl border py-2 text-xs font-semibold transition ' +
                  (meal === m.id
                    ? 'border-[#1bb566] bg-[#1bb566]/10 text-[#1bb566]'
                    : isDark
                    ? 'border-slate-700 text-slate-300'
                    : 'border-slate-200 text-slate-600')
                }
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className={'rounded-2xl p-3.5 ' + (isDark ? 'bg-slate-800/60' : 'bg-slate-50')}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Aliments inclus ({mealEntries.length})
            </span>
            <span className="text-xs font-bold" style={{ color: BRAND_GREEN }}>
              {fmt(totalCals)} kcal
            </span>
          </div>
          {mealEntries.length === 0 ? (
            <p className="text-xs text-slate-400">Aucun aliment dans ce repas aujourd'hui.</p>
          ) : (
            <ul className="space-y-1 text-xs">
              {mealEntries.map((e) => {
                const f = foodsMap[e.food_id];
                return (
                  <li key={e.id} className="flex justify-between">
                    <span className="truncate pr-2">{f?.name ?? 'Aliment'}</span>
                    <span className="shrink-0 text-slate-400">{fmt(e.quantity_g)} g</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <button
          type="submit"
          disabled={!name.trim() || mealEntries.length === 0}
          className="w-full rounded-2xl py-3 text-sm font-semibold text-white transition disabled:opacity-50"
          style={{ backgroundColor: BRAND_GREEN }}
        >
          Enregistrer le modèle
        </button>
      </form>
    </Sheet>
  );
}

function ApplyTemplateSheet({
  open,
  onClose,
  templates,
  foodsMap,
  mealsMap,
  defaultMeal,
  onApply,
  onDelete,
  isDark,
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Appliquer un modèle de repas" isDark={isDark}>
      {templates.length === 0 ? (
        <div className="py-8 text-center">
          <BookMarked size={32} className="mx-auto mb-2 text-slate-400" />
          <p className="text-sm text-slate-400">Aucun modèle enregistré pour le moment.</p>
          <p className="mt-1 text-xs text-slate-500">
            Ajoutez des aliments à un repas puis cliquez sur l'icône signet pour créer un modèle réutilisable.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map((tpl) => {
            const tplCals = tpl.items.reduce((acc, item) => {
              const f = foodsMap[item.food_id];
              return acc + (f ? scaleValue(f.calories, item.quantity_g) : 0);
            }, 0);
            const targetMealLabel = mealsMap[tpl.meal] || mealsMap[defaultMeal] || 'Repas';

            return (
              <div
                key={tpl.id}
                className={
                  'rounded-2xl border p-3.5 ' +
                  (isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-100 bg-slate-50/70')
                }
              >
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold">{tpl.name}</h4>
                    <p className="text-[11px] text-slate-400">
                      {targetMealLabel} · {tpl.items.length} aliment(s) · {fmt(tplCals)} kcal
                    </p>
                  </div>
                  <button
                    onClick={() => onDelete(tpl.id)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:text-red-500"
                    aria-label="Supprimer le modèle"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <ul className="mb-3 space-y-0.5 text-xs text-slate-400">
                  {tpl.items.map((item) => {
                    const f = foodsMap[item.food_id];
                    return (
                      <li key={item.id}>
                        • {f?.name ?? 'Aliment'} ({fmt(item.quantity_g)} g)
                      </li>
                    );
                  })}
                </ul>

                <button
                  onClick={async () => {
                    await onApply({ ...tpl, meal: tpl.meal || defaultMeal });
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-white transition active:scale-[0.99]"
                  style={{ backgroundColor: BRAND_GREEN }}
                >
                  <Sparkles size={14} /> Ajouter ce modèle au journal
                </button>
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}
