const els = {
  loading: document.querySelector('#loading'),
  quiz: document.querySelector('#quiz'),
  card: document.querySelector('#question-card'),
  empty: document.querySelector('#empty'),
  markButton: document.querySelector('#mark-button'),
  filterButton: document.querySelector('#filter-button'),
  images: document.querySelector('#question-images'),
  questionNumber: document.querySelector('#question-number'),
  questionText: document.querySelector('#question-text'),
  answers: document.querySelector('#answers'),
  nextButton: document.querySelector('#next-button'),
  prevButton: document.querySelector('#prev-button'),
  firstButton: document.querySelector('#first-button'),
  lastButton: document.querySelector('#last-button'),
  rewButton: document.querySelector('#rew-button'),
  ffwButton: document.querySelector('#ffw-button')
};

let questions = [];
// ids of questions marked for review; the view is what the navigation walks through
let marked = new Set();
let view = [];

async function init() {
  const response = await fetch('questions.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  questions = data.questions;
  marked = new Set(JSON.parse(localStorage.getItem("markedQuestions") ?? "[]"));
  buildView();
  clampCurrentIndex();
  els.loading.hidden = true;
  els.quiz.hidden = false;
  renderQuestion();
}

function getCurrentIndex() {
  if (localStorage.getItem("currentIndex") !== null) {
    return parseInt(localStorage.getItem("currentIndex"));
  } else {
    return 0;
  }
}

function setCurrentIndex(currentIndex) {
  localStorage.setItem("currentIndex", currentIndex.toString());
}

function isFiltered() {
  return localStorage.getItem("showMarkedOnly") === "true";
}

function buildView() {
  view = isFiltered() ? questions.filter((question) => marked.has(question.id)) : questions;
}

function clampCurrentIndex() {
  setCurrentIndex(Math.min(getCurrentIndex(), Math.max(0, view.length - 1)));
}

function toggleMark() {
  const question = view[getCurrentIndex()];
  if (question === undefined) return;
  if (marked.has(question.id)) {
    marked.delete(question.id);
  } else {
    marked.add(question.id);
  }
  localStorage.setItem("markedQuestions", JSON.stringify([...marked].sort((a, b) => a - b)));
  // in the filtered view the unmarked question drops out and the next one moves
  // into its place; at the end of the list we fall back to the previous question
  buildView();
  clampCurrentIndex();
  if (isFiltered()) {
    renderQuestion();
  } else {
    renderControls();
  }
}

function toggleFilter() {
  const question = view[getCurrentIndex()];
  localStorage.setItem("showMarkedOnly", (!isFiltered()).toString());
  buildView();
  const index = question === undefined ? -1 : view.findIndex((item) => item.id === question.id);
  setCurrentIndex(Math.max(0, index));
  renderQuestion();
}

function renderControls() {
  const question = view[getCurrentIndex()];
  const isMarked = question !== undefined && marked.has(question.id);
  els.markButton.disabled = question === undefined;
  els.markButton.textContent = isMarked ? '★' : '☆';
  els.markButton.setAttribute('aria-pressed', isMarked.toString());
  els.markButton.setAttribute('aria-label', isMarked ? 'Zrušit označení otázky' : 'Označit otázku');
  els.markButton.title = isMarked ? 'Zrušit označení (M)' : 'Označit otázku (M)';
  els.filterButton.textContent = isFiltered()
    ? 'Zobrazit všechny otázky'
    : `Zobrazit jen označené (${marked.size})`;
}

function renderQuestion() {
  const currentIndex = getCurrentIndex();
  const question = view[currentIndex];
  renderControls();

  els.card.hidden = question === undefined;
  els.empty.hidden = question !== undefined;
  if (question === undefined) {
    for (const button of [els.nextButton, els.prevButton, els.firstButton, els.lastButton, els.rewButton, els.ffwButton]) {
      button.disabled = true;
    }
    return;
  }

  els.questionNumber.textContent = `${question.id})`;
  els.questionText.textContent = question.text;
  els.nextButton.disabled = currentIndex >= view.length - 1;
  els.prevButton.disabled = currentIndex <= 0;
  els.firstButton.disabled = currentIndex === 0;
  els.lastButton.disabled = currentIndex === view.length - 1;
  els.rewButton.disabled = currentIndex === 0;
  els.ffwButton.disabled = currentIndex === view.length - 1;

  els.images.replaceChildren();
  const images = Array.isArray(question.images) ? question.images : [];
  els.images.hidden = images.length === 0;
  for (const src of images) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = `Obrázek k otázce ${question.id}`;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.alt = `Obrázek ${src} se nepodařilo načíst`;
      img.classList.add('image-error');
    });
    els.images.append(img);
  }

  els.answers.replaceChildren();
  question.answers.forEach((answer) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'answer-button';
    const letter = document.createElement('span');
    letter.className = 'answer-letter';
    letter.textContent = `${answer.id}) `;
    const copy = document.createElement('span');
    copy.className = 'answer-copy';
    copy.textContent = answer.text;
    button.append(letter, copy);
    button.addEventListener('click', () => chooseAnswer(answer, button));
    button.id = `answer-button-${answer.id}`;
    els.answers.append(button);
  });
}

function chooseAnswer(selectedAnswer, selectedButton) {
  const question = view[getCurrentIndex()];
  const buttons = [...els.answers.querySelectorAll('button')];
  buttons.forEach((button, index) => {
    button.disabled = true;
    const answer = question.answers[index];
    if (answer.correct === true) button.classList.add('is-correct');
  });

  const isCorrect = selectedAnswer.correct === true;
  if (!isCorrect) {
    selectedButton.classList.add('is-wrong');
  }

  els.nextButton.focus({ preventScroll: true });
}

function nextQuestion() {
  if (getCurrentIndex() >= view.length - 1) return;
  setCurrentIndex(getCurrentIndex() + 1);
  renderQuestion();
}

function prevQuestion() {
  if (getCurrentIndex() <= 0) return;
  setCurrentIndex(getCurrentIndex() - 1);
  renderQuestion();
}

document.addEventListener('keydown', (event) => {
  switch (event.code) {
    case 'ArrowRight':
      nextQuestion();
      break;
    case 'ArrowLeft':
      prevQuestion();
      break;
    case 'KeyA':
      document.getElementById('answer-button-A')?.click();
      break;
    case 'KeyB':
      document.getElementById('answer-button-B')?.click();
      break;
    case 'KeyC':
      document.getElementById('answer-button-C')?.click();
      break;
    case 'KeyM':
      toggleMark();
      break;
    case 'KeyF':
      toggleFilter();
      break;
  }
});

els.markButton.addEventListener('click', toggleMark);

els.filterButton.addEventListener('click', toggleFilter);

els.nextButton.addEventListener('click', nextQuestion);

els.prevButton.addEventListener('click', prevQuestion);

els.firstButton.addEventListener('click', () => {
  setCurrentIndex(0);
  renderQuestion();
});

els.lastButton.addEventListener('click', () => {
  setCurrentIndex(view.length - 1);
  renderQuestion();
});

els.rewButton.addEventListener('click', () => {
  setCurrentIndex(Math.max(0, (Math.floor(getCurrentIndex() / 50) * 50) - 1));
  renderQuestion();
});

els.ffwButton.addEventListener('click', () => {
  setCurrentIndex(Math.min(view.length, (Math.floor((getCurrentIndex() + 1) / 50) + 1) * 50) - 1);
  renderQuestion();
});

init();
