// DersTakvim — Yerel Veri Deposu (localStorage)
// İleride Supabase eklendiğinde tüm CRUD işlemleri bu modülden yönlendirilebilir.

export const STORAGE_KEY = 'derstakvim_state_v1';

export const DAY_NAMES_SHORT = ['', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const DAY_NAMES_FULL = [
  '',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];

export const COURSE_COLORS = [
  '#4f46e5', // İndigo
  '#0ea5e9', // Gök Mavisi
  '#10b981', // Zümrüt
  '#f59e0b', // Amber
  '#ef4444', // Kırmızı
  '#8b5cf6', // Mor
  '#ec4899', // Pembe
  '#14b8a6', // Turkuaz
];

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Yerel saat dilimine göre YYYY-MM-DD (UTC kaymasını önler)
export function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr, delta) {
  const d = parseDate(dateStr);
  d.setDate(d.getDate() + delta);
  return formatDate(d);
}

export function diffDays(fromStr, toStr) {
  const a = parseDate(fromStr);
  const b = parseDate(toStr);
  return Math.round((b - a) / 86400000);
}

// 1 = Pazartesi ... 7 = Pazar
export function isoDayOfWeek(dateStr) {
  const jsDay = parseDate(dateStr).getDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function getWeekStart(dateStr) {
  const dow = isoDayOfWeek(dateStr);
  return addDays(dateStr, -(dow - 1));
}

export function formatReadableDate(dateStr) {
  const d = parseDate(dateStr);
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  });
}

export function formatShortDate(dateStr) {
  const d = parseDate(dateStr);
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export function formatMinutes(mins) {
  const m = Math.max(0, Math.round(mins));
  if (m < 60) return `${m} dk`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h} sa` : `${h} sa ${rem} dk`;
}

export function getTodayStr() {
  return formatDate(new Date());
}

export function createSampleState() {
  const today = getTodayStr();
  const cAlmanca = uid('crs');
  const cMat = uid('crs');
  const cTarih = uid('crs');
  const cFizik = uid('crs');

  return {
    theme: 'dark',
    courses: [
      { id: cAlmanca, name: 'Almanca', color: '#4f46e5' },
      { id: cMat, name: 'Matematik', color: '#0ea5e9' },
      { id: cTarih, name: 'Tarih', color: '#f59e0b' },
      { id: cFizik, name: 'Fizik', color: '#10b981' },
    ],
    tasks: [
      {
        id: uid('tsk'),
        courseId: cMat,
        title: 'Türev soru çözümü (Sayfa 42–48)',
        notes: 'Zorlanan soruları yıldızla, hocaya sor.',
        dueDate: addDays(today, 3),
        estimatedMinutes: 120,
        remainingMinutes: 120,
        priority: 'high',
        status: 'todo',
        createdAt: new Date().toISOString(),
      },
      {
        id: uid('tsk'),
        courseId: cAlmanca,
        title: 'Artikel ve Perfekt çalışma kağıdı',
        notes: 'der / die / das tekrarını unutma.',
        dueDate: addDays(today, 2),
        estimatedMinutes: 60,
        remainingMinutes: 60,
        priority: 'high',
        status: 'todo',
        createdAt: new Date().toISOString(),
      },
      {
        id: uid('tsk'),
        courseId: cTarih,
        title: 'Özet çıkar: 1. Dünya Savaşı',
        notes: 'Kısa maddeler halinde deftere yaz.',
        dueDate: addDays(today, 5),
        estimatedMinutes: 90,
        remainingMinutes: 90,
        priority: 'medium',
        status: 'todo',
        createdAt: new Date().toISOString(),
      },
      {
        id: uid('tsk'),
        courseId: cFizik,
        title: 'Hareket ve kuvvet testleri',
        notes: '',
        dueDate: addDays(today, 7),
        estimatedMinutes: 75,
        remainingMinutes: 75,
        priority: 'low',
        status: 'todo',
        createdAt: new Date().toISOString(),
      },
    ],
    routines: [
      {
        id: uid('rtn'),
        courseId: cAlmanca,
        title: 'Almanca kelime & artikel tekrarı',
        routineType: 'fixed_days',
        daysOfWeek: [1, 3, 5],
        targetPerWeek: 3,
        durationMinutes: 30,
        active: true,
      },
      {
        id: uid('rtn'),
        courseId: cAlmanca,
        title: 'Almanca dinleme (Hören) pratiği',
        routineType: 'weekly_quota',
        daysOfWeek: [],
        targetPerWeek: 2,
        durationMinutes: 30,
        active: true,
      },
    ],
    availability: {
      1: 120,
      2: 120,
      3: 120,
      4: 120,
      5: 120,
      6: 150,
      7: 90,
    },
    blocks: [],
    warnings: [],
    logs: [],
    lastGeneratedAt: null,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleState();
    const parsed = JSON.parse(raw);
    return {
      ...createSampleState(),
      ...parsed,
      availability: {
        1: 120,
        2: 120,
        3: 120,
        4: 120,
        5: 120,
        6: 150,
        7: 90,
        ...(parsed.availability || {}),
      },
    };
  } catch (err) {
    console.warn('Kayıtlı veri okunamadı, örnek veri yükleniyor:', err);
    return createSampleState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Veri kaydedilemedi:', err);
  }
}
