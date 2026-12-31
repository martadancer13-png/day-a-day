const STORAGE_KEY = 'daybyday_state_v2';

const CHALLENGES_CATALOG = [
  { id: 'lectura-7', title: '7 días de lectura', description: 'Dedica 15-20 minutos diarios a leer.', duration: 7, category: 'Estudios' },
  { id: 'cuidado-21', title: '21 días de cuidado personal', description: 'Hidratación, skincare y unos minutos de calma.', duration: 21, category: 'Cuidado personal' },
  { id: 'movimiento-30', title: '30 días de movimiento', description: 'Camina, estira o entrena cada día.', duration: 30, category: 'Salud' }
];

const DEFAULT_REVIEWS = [
  { id: 'r1', name: 'Sofía G.', rating: 5, comment: 'Me encanta lo limpia que es. Poder marcar el skincare por la mañana y por la noche por separado me ayuda un montón.', date: 'Hace 2 días' },
  { id: 'r2', name: 'Mateo R.', rating: 5, comment: 'Súper tranquila y sin mil notificaciones. El calendario visual motiva a no romper la racha.', date: 'Hace 1 semana' },
  { id: 'r3', name: 'Elena P.', rating: 4, comment: 'Muy estética y fácil de usar para organizar los estudios y el deporte.', date: 'Hace 2 semanas' }
];

function getDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getDefaultState() {
  return {
    habits: [
      { id: 'h-agua', name: 'Beber agua', category: 'Salud', frequency: 'daily', days: [0,1,2,3,4,5,6], reps: 4, repLabels: ['Vaso 1','Vaso 2','Vaso 3','Vaso 4'] },
      { id: 'h-skincare', name: 'Skincare', category: 'Cuidado personal', frequency: 'daily', days: [0,1,2,3,4,5,6], reps: 2, repLabels: ['Mañana','Noche'] },
      { id: 'h-leer', name: 'Leer', category: 'Estudios', frequency: 'daily', days: [0,1,2,3,4,5,6], reps: 1, repLabels: ['Completado'] }
    ],
    completions: {},
    challenges: {},
    reviews: [...DEFAULT_REVIEWS]
  };
}

let state = loadState();
const today = new Date();
let calYear = today.getFullYear();
let calMonth = today.getMonth();
let selectedDateKey = getDateKey(today);
let currentReviewRating = 5;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.reviews)) parsed.reviews = [...DEFAULT_REVIEWS];
    return parsed;
  } catch { return getDefaultState(); }
}

function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

function navigateTo(viewId) {
  const valid = ['inicio', 'como-funciona', 'calendario', 'habitos', 'retos', 'sobre-nosotros'];
  if (!valid.includes(viewId)) viewId = 'inicio';
  document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`view-${viewId}`);
  if (target) target.classList.add('active');
  document.querySelectorAll('[data-nav]').forEach(l => l.classList.toggle('active', l.dataset.nav === viewId));
  window.location.hash = viewId;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderAll();
}

function toggleMobileMenu() { document.getElementById('mobile-menu').classList.toggle('hidden'); }
function closeMobileMenu() { document.getElementById('mobile-menu').classList.add('hidden'); }

function getCompletionArray(dateKey, habit) {
  const arr = (state.completions[dateKey] || {})[habit.id] || [];
  return Array.from({ length: habit.reps }, (_, i) => Boolean(arr[i]));
}

function toggleRep(dateKey, habitId, idx) {
  const habit = state.habits.find(h => h.id === habitId);
  if (!habit) return;
  if (!state.completions[dateKey]) state.completions[dateKey] = {};
  const arr = getCompletionArray(dateKey, habit);
  arr[idx] = !arr[idx];
  state.completions[dateKey][habitId] = arr;
  saveState();
  renderAll();
}

function getDayStats(dateKey) {
  let total = 0, done = 0;
  state.habits.forEach(h => {
    total += h.reps;
    done += getCompletionArray(dateKey, h).filter(Boolean).length;
  });
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

function changeMonth(delta) {
  calMonth += delta;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
}

function goToToday() {
  const n = new Date();
  calYear = n.getFullYear(); calMonth = n.getMonth(); selectedDateKey = getDateKey(n);
  renderCalendar();
}

function selectDay(key) { selectedDateKey = key; renderCalendar(); }

function renderCalendar() {
  const grid = document.getElementById('calendar-grid');
  if (!grid) return;
  const displayDate = new Date(calYear, calMonth, 1);
  document.getElementById('calendar-month-title').textContent = displayDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  const todayKey = getDateKey(new Date());
  const tStats = getDayStats(todayKey);
  document.getElementById('stat-today-pct').textContent = `${tStats.pct}%`;
  document.getElementById('stat-today-count').textContent = `${tStats.done} de ${tStats.total}`;
  document.getElementById('stat-today-bar').style.width = `${tStats.pct}%`;
  document.getElementById('stat-month-pct').textContent = `${tStats.pct}%`;
  document.getElementById('stat-month-label').textContent = displayDate.toLocaleDateString('es-ES', { month: 'long' });
  document.getElementById('stat-month-bar').style.width = `${tStats.pct}%`;
  document.getElementById('stat-streak').textContent = tStats.done > 0 ? '1 día' : '0 días';

  const firstDay = displayDate.getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  let html = '';
  for (let i = 0; i < offset; i++) html += '<div></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const k = getDateKey(new Date(calYear, calMonth, d));
    const st = getDayStats(k);
    const dot = st.pct === 100 && st.total > 0 ? 'bg-forest' : (st.done > 0 ? 'bg-sage' : 'bg-cream border border-sage/60');
    html += `<button type="button" onclick="selectDay('${k}')" class="cal-day-btn ${k === selectedDateKey ? 'selected' : 'bg-cream/50 text-charcoal border-sage/30'} ${k === todayKey ? 'today-ring' : ''} h-12 rounded-2xl border flex flex-col items-center justify-center gap-1"><span class="text-sm font-medium">${d}</span><span class="w-2 h-2 rounded-full ${dot}"></span></button>`;
  }
  grid.innerHTML = html;

  const sel = getDayStats(selectedDateKey);
  document.getElementById('selected-date-heading').textContent = selectedDateKey;
  document.getElementById('selected-day-progress-text').textContent = `${sel.pct}% (${sel.done}/${sel.total})`;
  document.getElementById('selected-day-progress-bar').style.width = `${sel.pct}%`;
  document.getElementById('selected-day-habits').innerHTML = state.habits.map(h => {
    const arr = getCompletionArray(selectedDateKey, h);
    return `<div class="bg-cream/60 rounded-2xl p-4 border border-sage/30 space-y-3">
      <div class="flex justify-between"><div><h3 class="text-sm font-semibold">${h.name}</h3><p class="text-xs text-charcoal/55">${h.category}</p></div><button type="button" onclick="deleteHabit('${h.id}')" class="text-xs text-charcoal/50 hover:text-forest">Eliminar</button></div>
      <div class="flex flex-wrap gap-2">${arr.map((c, i) => `<button type="button" onclick="toggleRep('${selectedDateKey}','${h.id}',${i})" class="habit-check-pill ${c ? 'checked' : 'bg-pure border-sage/60'} px-3 py-1.5 rounded-full border text-xs font-medium">${c ? '✓' : '○'} ${(h.repLabels && h.repLabels[i]) || i + 1}</button>`).join('')}</div>
    </div>`;
  }).join('');
}

function setReviewRating(num) {
  currentReviewRating = num;
  document.querySelectorAll('.star-btn').forEach(btn => {
    const val = Number(btn.dataset.star);
    btn.textContent = val <= num ? '★' : '☆';
    btn.classList.toggle('text-sage', val > num);
    btn.classList.toggle('text-forest', val <= num);
  });
}

function submitReview(e) {
  e.preventDefault();
  const name = document.getElementById('review-name').value.trim();
  const comment = document.getElementById('review-comment').value.trim();
  if (!name || !comment) return;

  state.reviews.unshift({
    id: 'r-' + Date.now(),
    name,
    rating: currentReviewRating,
    comment,
    date: 'Ahora mismo'
  });
  saveState();
  e.target.reset();
  setReviewRating(5);
  renderReviews();
  showToast('¡Gracias por tu valoración!');
}

function renderReviews() {
  const grid = document.getElementById('reviews-grid');
  if (!grid) return;

  const reviews = state.reviews || [];
  const count = reviews.length;
  const avg = count ? (reviews.reduce((sum, r) => sum + r.rating, 0) / count) : 0;

  const scoreEl = document.getElementById('avg-rating-score');
  const starsEl = document.getElementById('avg-rating-stars');
  const countEl = document.getElementById('avg-rating-count');
  if (scoreEl) scoreEl.textContent = avg.toFixed(1);
  if (starsEl) starsEl.textContent = '★'.repeat(Math.round(avg)) + '☆'.repeat(5 - Math.round(avg));
  if (countEl) countEl.textContent = `${count} ${count === 1 ? 'valoración' : 'valoraciones'}`;

  grid.innerHTML = reviews.map(r => `
    <article class="bg-cream/60 rounded-2xl p-6 border border-sage/35 flex flex-col justify-between gap-4">
      <div class="space-y-2.5">
        <div class="flex items-center justify-between">
          <span class="text-forest text-sm tracking-wide">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          <span class="text-[11px] text-charcoal/50">${r.date}</span>
        </div>
        <p class="text-sm text-charcoal/80 leading-relaxed">"${escapeHtml(r.comment)}"</p>
      </div>
      <p class="text-xs font-semibold text-forest">— ${escapeHtml(r.name)}</p>
    </article>
  `).join('');
}

function renderAll() {
  renderCalendar();
  renderReviews();

  const homePreview = document.getElementById('home-preview-content');
  if (homePreview) {
    const tk = getDateKey(new Date());
    homePreview.innerHTML = state.habits.slice(0, 3).map(h => {
      const arr = getCompletionArray(tk, h);
      return `<div class="bg-cream/70 rounded-2xl p-4 border border-sage/30 flex items-center justify-between gap-2"><div><p class="text-sm font-semibold">${escapeHtml(h.name)}</p><p class="text-xs text-charcoal/60">${escapeHtml(h.category)}</p></div><span class="text-xs font-medium text-forest bg-sage-light px-2.5 py-1 rounded-full">${arr.filter(Boolean).length}/${h.reps}</span></div>`;
    }).join('');
  }

  const chPrev = document.getElementById('home-challenges-preview');
  const chGrid = document.getElementById('challenges-grid');
  const chHtml = CHALLENGES_CATALOG.map(c => `<article class="bg-pure rounded-2xl p-6 border border-sage/40 shadow-card"><span class="text-[11px] bg-sage-light text-forest px-2.5 py-1 rounded-full">${c.duration} días</span><h3 class="font-serif text-xl text-forest font-medium mt-3 mb-2">${c.title}</h3><p class="text-sm text-charcoal/70">${c.description}</p></article>`).join('');
  if (chPrev) chPrev.innerHTML = chHtml;
  if (chGrid) chGrid.innerHTML = chHtml;

  const hGrid = document.getElementById('habits-list-grid');
  if (hGrid) {
    hGrid.innerHTML = state.habits.map(h => `<article class="bg-pure rounded-3xl p-6 border border-sage/40 shadow-card flex flex-col gap-3"><span class="text-[11px] bg-sage-light text-forest px-2.5 py-1 rounded-full w-fit">${escapeHtml(h.category)}</span><h3 class="font-serif text-xl text-forest font-medium">${escapeHtml(h.name)}</h3><p class="text-xs text-charcoal/60">${h.reps}x al día</p><button type="button" onclick="deleteHabit('${h.id}')" class="text-xs text-left text-charcoal/50 hover:text-forest pt-2 w-fit">Eliminar hábito</button></article>`).join('');
  }
}

function openHabitModal() { document.getElementById('habit-modal').classList.remove('hidden'); }
function closeHabitModal() { document.getElementById('habit-modal').classList.add('hidden'); }

function saveHabitForm(e) {
  e.preventDefault();
  const name = document.getElementById('habit-name').value.trim();
  const category = document.getElementById('habit-category').value;
  const reps = Math.min(8, Math.max(1, Number(document.getElementById('habit-reps').value) || 1));
  if (!name) return;
  state.habits.push({ id: 'h-' + Date.now(), name, category, frequency: 'daily', days: [0,1,2,3,4,5,6], reps, repLabels: Array.from({ length: reps }, (_, i) => `#${i + 1}`) });
  saveState();
  closeHabitModal();
  renderAll();
  showToast('Hábito añadido.');
}

function deleteHabit(id) {
  state.habits = state.habits.filter(h => h.id !== id);
  saveState();
  renderAll();
  showToast('Hábito eliminado.');
}

function submitContactDemo(e) {
  e.preventDefault();
  e.target.reset();
  showToast('Mensaje listo. (Configura Web3Forms o Formspree si quieres recibirlo por correo).');
}

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 2800);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('footer-year').textContent = new Date().getFullYear();
  navigateTo((window.location.hash || '#inicio').replace('#', ''));
});
