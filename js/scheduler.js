// DersTakvim — Akıllı Otomatik Programlama Motoru
// 1. Günlük kapasiteleri yükler (availability)
// 2. Sabit günlü rutinleri yerleştirir (fixed_days)
// 3. Haftalık kotalı rutinleri en boş günlere dağıtır (weekly_quota)
// 4. Ödevleri teslim tarihi ve önceliğe göre dengeli bloklara bölerek dağıtır
// 5. Sığmayan veya geciken ödevler için uyarı üretir

import {
  addDays,
  getTodayStr,
  getWeekStart,
  isoDayOfWeek,
  uid,
} from './store.js';

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
const MAX_CHUNK = 60; // Tek seferde ideal en uzun çalışma bloğu (dk)
const MIN_CHUNK = 15; // Bundan küçük parçalar oluşturma (dk)

export function generateSchedule(state, horizonDays = 28) {
  const today = getTodayStr();
  const warnings = [];

  // Geçmiş günlerin bloklarını ve bugünün tamamlanan/atlanan bloklarını koru
  const preservedBlocks = (state.blocks || []).filter((b) => {
    if (b.date < today) return true;
    if (b.date === today && (b.status === 'done' || b.status === 'skipped')) return true;
    return false;
  });

  // Hızlı arama için korunan blokları anahtarla
  const preservedRoutineDates = new Set();
  const preservedMinutesByDate = {};
  const preservedRoutineWeekCount = {}; // `${routineId}__${weekStart}` -> count

  for (const b of preservedBlocks) {
    if (b.status === 'done') {
      preservedMinutesByDate[b.date] = (preservedMinutesByDate[b.date] || 0) + b.durationMinutes;
    }
    if (b.sourceType === 'routine') {
      preservedRoutineDates.add(`${b.sourceId}__${b.date}`);
      const wk = getWeekStart(b.date);
      const key = `${b.sourceId}__${wk}`;
      preservedRoutineWeekCount[key] = (preservedRoutineWeekCount[key] || 0) + 1;
    }
  }

  // Önümüzdeki horizonDays gününü hazırla
  const dates = [];
  const remainingCap = {};
  const baseCap = {};

  for (let i = 0; i < horizonDays; i++) {
    const dateStr = addDays(today, i);
    const dow = isoDayOfWeek(dateStr);
    const cap = Number(state.availability?.[dow] ?? 120);
    dates.push(dateStr);
    baseCap[dateStr] = cap;
    remainingCap[dateStr] = Math.max(0, cap - (preservedMinutesByDate[dateStr] || 0));
  }

  const newBlocks = [];
  const routineOnDate = new Set(preservedRoutineDates);

  // --- ADIM 1: Sabit Günlü Rutinler ---
  const fixedRoutines = (state.routines || []).filter(
    (r) => r.active && r.routineType === 'fixed_days' && r.daysOfWeek?.length
  );

  for (const dateStr of dates) {
    const dow = isoDayOfWeek(dateStr);
    for (const r of fixedRoutines) {
      if (!r.daysOfWeek.includes(dow)) continue;
      if (routineOnDate.has(`${r.id}__${dateStr}`)) continue;

      const dur = Math.max(MIN_CHUNK, Number(r.durationMinutes) || 30);
      newBlocks.push({
        id: uid('blk'),
        date: dateStr,
        durationMinutes: dur,
        sourceType: 'routine',
        sourceId: r.id,
        routineType: 'fixed_days',
        courseId: r.courseId || null,
        title: r.title,
        priority: 'medium',
        status: 'planned',
      });
      routineOnDate.add(`${r.id}__${dateStr}`);
      remainingCap[dateStr] -= dur;
    }
  }

  // --- ADIM 2: Haftalık Kotalı Rutinler (ör. Haftada 2 gün dinleme) ---
  const quotaRoutines = (state.routines || []).filter(
    (r) => r.active && r.routineType === 'weekly_quota' && r.targetPerWeek > 0
  );

  // Günleri haftalara (Pzt-Paz) böl
  const weeksMap = new Map();
  for (const dateStr of dates) {
    const wk = getWeekStart(dateStr);
    if (!weeksMap.has(wk)) weeksMap.set(wk, []);
    weeksMap.get(wk).push(dateStr);
  }

  for (const [wk, weekDates] of weeksMap.entries()) {
    for (const r of quotaRoutines) {
      const target = Math.min(7, Math.max(1, Number(r.targetPerWeek) || 1));
      const alreadyCount = preservedRoutineWeekCount[`${r.id}__${wk}`] || 0;
      const needed = Math.max(0, target - alreadyCount);
      const dur = Math.max(MIN_CHUNK, Number(r.durationMinutes) || 30);

      for (let k = 0; k < needed; k++) {
        // Henüz bu rutinin atanmadığı günlerden en boş olanını seç
        const candidates = weekDates
          .filter((d) => !routineOnDate.has(`${r.id}__${d}`) && baseCap[d] > 0)
          .sort((a, b) => {
            if (remainingCap[b] !== remainingCap[a]) return remainingCap[b] - remainingCap[a];
            return a.localeCompare(b);
          });

        if (candidates.length === 0) break;

        // Mümkünse sürenin sığdığı günü tercih et
        const bestFit = candidates.find((d) => remainingCap[d] >= dur) || candidates[0];
        newBlocks.push({
          id: uid('blk'),
          date: bestFit,
          durationMinutes: dur,
          sourceType: 'routine',
          sourceId: r.id,
          routineType: 'weekly_quota',
          courseId: r.courseId || null,
          title: r.title,
          priority: 'medium',
          status: 'planned',
        });
        routineOnDate.add(`${r.id}__${bestFit}`);
        remainingCap[bestFit] -= dur;
      }
    }
  }

  // --- ADIM 3: Ödev ve Sınavlar (Teslim tarihi + Öncelik sıralaması) ---
  const activeTasks = (state.tasks || [])
    .filter((t) => t.status !== 'done' && Number(t.remainingMinutes) > 0)
    .sort((a, b) => {
      if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      const pa = PRIORITY_WEIGHT[a.priority] || 2;
      const pb = PRIORITY_WEIGHT[b.priority] || 2;
      if (pb !== pa) return pb - pa;
      return b.remainingMinutes - a.remainingMinutes;
    });

  // Aynı gün aynı ödev için zaten oluşan blokları birleştirebilmek adına takip et
  const taskBlockMap = new Map(); // `${taskId}__${date}` -> block

  const assignChunk = (task, dateStr, mins) => {
    const key = `${task.id}__${dateStr}`;
    const existing = taskBlockMap.get(key);
    if (existing) {
      existing.durationMinutes += mins;
    } else {
      const blk = {
        id: uid('blk'),
        date: dateStr,
        durationMinutes: mins,
        sourceType: 'task',
        sourceId: task.id,
        courseId: task.courseId || null,
        title: task.title,
        priority: task.priority,
        dueDate: task.dueDate,
        status: 'planned',
      };
      newBlocks.push(blk);
      taskBlockMap.set(key, blk);
    }
    remainingCap[dateStr] -= mins;
  };

  for (const task of activeTasks) {
    let rem = Math.max(0, Math.round(Number(task.remainingMinutes) || 0));
    const isOverdue = task.dueDate < today;

    if (isOverdue) {
      warnings.push({
        type: 'overdue',
        taskId: task.id,
        title: task.title,
        dueDate: task.dueDate,
        minutes: rem,
      });
    }

    // Uygun günler: bugünden teslim tarihine kadar (gecikmişse ilk 3 gün)
    const eligibleDates = isOverdue
      ? dates.slice(0, Math.min(3, dates.length))
      : dates.filter((d) => d <= task.dueDate);

    // Eğer teslim tarihi 28 günden uzaksa en azından ufuktaki son günlere bak
    const pool = eligibleDates.length > 0 ? eligibleDates : dates.slice(-7);

    // Dengeli dağıtım: her iterasyonda en çok boş vakti olan günü seç
    let safety = 0;
    while (rem > 0 && safety < 200) {
      safety++;
      const availDays = pool
        .filter((d) => remainingCap[d] >= Math.min(MIN_CHUNK, rem))
        .sort((a, b) => {
          // Boş kapasitesi fazla olan güne öncelik ver (daha dengeli program)
          if (remainingCap[b] !== remainingCap[a]) return remainingCap[b] - remainingCap[a];
          return a.localeCompare(b);
        });

      if (availDays.length === 0) break;

      const pick = availDays[0];
      const existingOnPick = taskBlockMap.get(`${task.id}__${pick}`)?.durationMinutes || 0;
      const roomForTask = Math.max(0, MAX_CHUNK - existingOnPick);

      let chunk;
      if (roomForTask > 0) {
        chunk = Math.min(rem, remainingCap[pick], roomForTask);
      } else {
        // Zaten 60 dk atanmış ama başka gün yoksa üzerine ekleyebiliriz
        const otherDay = availDays.find(
          (d) => (taskBlockMap.get(`${task.id}__${d}`)?.durationMinutes || 0) < MAX_CHUNK
        );
        if (otherDay) {
          const otherRoom = MAX_CHUNK - (taskBlockMap.get(`${task.id}__${otherDay}`)?.durationMinutes || 0);
          chunk = Math.min(rem, remainingCap[otherDay], otherRoom);
          assignChunk(task, otherDay, chunk);
          rem -= chunk;
          continue;
        }
        chunk = Math.min(rem, remainingCap[pick], MAX_CHUNK);
      }

      if (chunk <= 0) break;
      // Küçük artık bırakmamaya çalış (ör. 10 dk kalacaksa bu bloğa ekle)
      if (rem - chunk > 0 && rem - chunk < MIN_CHUNK && remainingCap[pick] >= rem) {
        chunk = rem;
      }

      assignChunk(task, pick, chunk);
      rem -= chunk;
    }

    if (rem > 0) {
      warnings.push({
        type: 'overrun',
        taskId: task.id,
        title: task.title,
        dueDate: task.dueDate,
        minutes: rem,
      });
    }
  }

  // Sırala: Tarih -> Öncelik/Tür
  const typeOrder = (b) => {
    if (b.status === 'done') return 4;
    if (b.status === 'skipped') return 5;
    if (b.sourceType === 'task' && b.priority === 'high') return 0;
    if (b.sourceType === 'task') return 1;
    if (b.routineType === 'fixed_days') return 2;
    return 3;
  };

  const allBlocks = [...preservedBlocks, ...newBlocks].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return typeOrder(a) - typeOrder(b);
  });

  return {
    blocks: allBlocks,
    warnings,
    lastGeneratedAt: new Date().toISOString(),
  };
}
