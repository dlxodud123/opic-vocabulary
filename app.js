const STORAGE_KEY = 'opic-vocabulary-state-v1';
const WORD_COUNT = 305;
let words = [];
let state = null;
let revealed = false;
let touchStartX = 0;

const $ = (id) => document.getElementById(id);
const els = Object.fromEntries(['category','position','progressBar','card','partOfSpeech','word','pronunciation','meaning','example','translation','reviewBtn','completeBtn','prevBtn','nextBtn','completedCount','reshuffleBtn','resetBtn'].map((id) => [id, $(id)]));

function shuffle(ids) {
  const result = [...ids];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function newState() {
  return { order: shuffle(words.map((word) => word.id)), index: 0, completed: [], review: [] };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !Array.isArray(saved.order)) throw new Error('No saved state');
    const validIds = new Set(words.map((word) => word.id));
    const retainedOrder = [...new Set(saved.order.filter((id) => validIds.has(id)))];
    const missingIds = shuffle(words.map((word) => word.id).filter((id) => !retainedOrder.includes(id)));
    const currentId = Number.isInteger(saved.index) ? saved.order.slice(Math.max(0, saved.index)).find((id) => validIds.has(id)) : null;
    state = {
      order: [...retainedOrder, ...missingIds],
      index: Math.max(0, retainedOrder.indexOf(currentId)),
      completed: Array.isArray(saved.completed) ? saved.completed : [],
      review: Array.isArray(saved.review) ? saved.review : [],
    };
  } catch { state = newState(); }
  state.completed = [...new Set(state.completed)].filter((id) => state.order.includes(id));
  state.review = [...new Set(state.review)].filter((id) => state.order.includes(id) && !state.completed.includes(id));
}

function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function currentWord() { return words.find((word) => word.id === state.order[state.index]); }
function setRevealed(value) { revealed = value; els.card.classList.toggle('is-hidden', !value); els.card.setAttribute('aria-label', value ? '카드를 눌러 답 숨기기' : '카드를 눌러 뜻과 예문 보기'); }

function render(direction = '') {
  const word = currentWord();
  els.category.textContent = word.category;
  els.position.textContent = `${state.index + 1}/${words.length}`;
  els.progressBar.style.width = `${((state.index + 1) / words.length) * 100}%`;
  els.partOfSpeech.textContent = `${word.partOfSpeech.toUpperCase()} · ${word.partOfSpeech}`;
  els.word.textContent = word.word;
  els.pronunciation.textContent = word.pronunciation;
  els.meaning.textContent = word.meaning;
  els.example.textContent = word.example;
  els.translation.textContent = word.translation;
  els.completedCount.textContent = `암기 완료 ${state.completed.length}/${words.length}`;
  els.prevBtn.disabled = state.index === 0;
  els.nextBtn.textContent = state.index === words.length - 1 ? '다시 섞기' : '다음 ›';
  setRevealed(false);
  if (direction) {
    els.card.classList.remove('slide-next', 'slide-prev');
    void els.card.offsetWidth;
    els.card.classList.add(direction === 'next' ? 'slide-next' : 'slide-prev');
  }
}

function go(delta) {
  const nextIndex = state.index + delta;
  if (nextIndex < 0 || nextIndex >= words.length) return;
  state.index = nextIndex;
  saveState();
  render(delta > 0 ? 'next' : 'prev');
}

function mark(status) {
  const id = currentWord().id;
  state.completed = state.completed.filter((item) => item !== id);
  state.review = state.review.filter((item) => item !== id);
  if (status === 'completed') state.completed.push(id);
  if (status === 'review') state.review.push(id);
  saveState();
  if (state.index < words.length - 1) go(1); else render();
}

function reshuffle() {
  if (!confirm('새 순서로 학습을 시작할까요? 현재 암기 상태는 유지됩니다.')) return;
  state.order = shuffle(words.map((word) => word.id));
  state.index = 0;
  saveState();
  render('next');
}

function reset() {
  if (!confirm('학습 위치와 암기 상태를 모두 초기화할까요? 이 작업은 되돌릴 수 없습니다.')) return;
  localStorage.removeItem(STORAGE_KEY);
  state = newState();
  saveState();
  render('next');
}

function bindEvents() {
  els.card.addEventListener('click', () => setRevealed(!revealed));
  els.card.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setRevealed(!revealed); } });
  els.card.addEventListener('touchstart', (event) => { touchStartX = event.changedTouches[0].screenX; }, { passive: true });
  els.card.addEventListener('touchend', (event) => { const distance = event.changedTouches[0].screenX - touchStartX; if (Math.abs(distance) > 50) go(distance < 0 ? 1 : -1); }, { passive: true });
  els.reviewBtn.addEventListener('click', () => mark('review'));
  els.completeBtn.addEventListener('click', () => mark('completed'));
  els.prevBtn.addEventListener('click', () => go(-1));
  els.nextBtn.addEventListener('click', () => state.index === words.length - 1 ? reshuffle() : go(1));
  els.reshuffleBtn.addEventListener('click', reshuffle);
  els.resetBtn.addEventListener('click', reset);
  document.addEventListener('keydown', (event) => { if (event.target.tagName === 'BUTTON') return; if (event.key === 'ArrowRight') go(1); if (event.key === 'ArrowLeft') go(-1); });
}

async function start() {
  try {
    // GitHub's browser uploader stores selected files at repository root.
    // Read that published location first, then use the local development path.
    let response = await fetch('./words.json?v=305');
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
      response = await fetch('./data/words.json');
    }
    if (!response.ok) throw new Error('단어 데이터 파일을 찾을 수 없습니다.');
    words = await response.json();
    const uniqueIds = new Set(words.map((word) => word.id));
    if (words.length !== WORD_COUNT || uniqueIds.size !== WORD_COUNT) throw new Error('단어 데이터 검증에 실패했습니다.');
    loadState(); saveState(); bindEvents(); render();
  } catch (error) {
    els.card.classList.remove('is-hidden');
    els.word.textContent = '데이터를 불러올 수 없습니다';
    els.meaning.textContent = error.message;
  }
}
start();
