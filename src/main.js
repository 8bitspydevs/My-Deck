import './style.css'
import { createDeck, shuffleDeck, drawCard } from './card-utils.js'

// Setup app structure with Inverted Layout
document.querySelector('#app').innerHTML = `
  <button id="theme-toggle" title="Toggle Theme">🌙</button>

  <div id="game-container">
    <div class="header-row">
      <h1>My Deck</h1>
    </div>
    
    <div class="hand-row">
      <div class="area-wrapper full-width fill-height">
        <label>HAND (Click to expand)</label>
        <div id="hand-area" class="area-container compact-hand dynamic-height"></div>
      </div>
    </div>
    
    <div class="bottom-area">
      <div class="area-wrapper">
         <label>DECK</label>
         <div id="deck-area" class="area-container"></div>
      </div>
      
      <div id="controls">
        <button id="shuffle-btn">Shuffle</button>
        <button id="draw-btn">Draw Card</button>
        <button id="discard-btn" disabled>Discard Selected</button>
      </div>
      
      <div class="area-wrapper">
        <label>DISCARD (Click to expand)</label>
        <div id="discard-area" class="area-container compact-discard"></div>
      </div>
    </div>

  </div>

  <!-- Modal -->
  <div id="modal-overlay" class="hidden">
    <div id="modal-content">
      <h2 id="modal-title">Area View</h2>
      <button id="close-modal">X</button>
      <div id="modal-grid"></div>
    </div>
  </div>
`;

// State
let deck = [];
let hand = [];
let discardPile = [];
let selectedIndices = new Set();

// DOM Elements
const deckArea = document.querySelector('#deck-area');
const handArea = document.querySelector('#hand-area');
const discardArea = document.querySelector('#discard-area');
const shuffleBtn = document.querySelector('#shuffle-btn');
const drawBtn = document.querySelector('#draw-btn');
const discardBtn = document.querySelector('#discard-btn');
const modalOverlay = document.querySelector('#modal-overlay');
const modalTitle = document.querySelector('#modal-title');
const modalGrid = document.querySelector('#modal-grid');
const closeModalBtn = document.querySelector('#close-modal');
const themeToggleBtn = document.querySelector('#theme-toggle');

// Initialization
function init() {
  deck = createDeck();
  deck = shuffleDeck(deck);
  initTheme();
  render();

  // Theme Toggle
  themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    themeToggleBtn.innerText = isLight ? '☀️' : '🌙';
  });

  // Event Listeners
  shuffleBtn.addEventListener('click', () => {
    deck = [...deck, ...hand, ...discardPile];
    hand = [];
    discardPile = [];
    selectedIndices.clear();
    deck = shuffleDeck(deck);
    animateShuffle();
    render();
  });

  drawBtn.addEventListener('click', () => {
    if (deck.length > 0) {
      const card = drawCard(deck);
      hand.push(card);
      render();
    } else {
      alert('Deck is empty!');
    }
  });

  discardBtn.addEventListener('click', () => {
    discardSelected();
  });

  // Modal interactions
  handArea.parentElement.addEventListener('click', (e) => {
    if (e.target.closest('.card')) return;
    openModal('HAND', hand);
  });

  discardArea.parentElement.addEventListener('click', (e) => {
    openModal('DISCARD', discardPile);
  });

  closeModalBtn.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
}

// Logic
function toggleSelection(index) {
  if (selectedIndices.has(index)) {
    selectedIndices.delete(index);
  } else {
    selectedIndices.add(index);
  }
  renderHand();
  updateControls();

  // Update modal if open and showing hand
  if (!modalOverlay.classList.contains('hidden') && modalTitle.innerText === 'HAND') {
    renderModalGrid(hand);
  }
}

function discardSelected() {
  const newHand = [];
  const toDiscard = [];

  hand.forEach((card, index) => {
    if (selectedIndices.has(index)) {
      toDiscard.push(card);
    } else {
      newHand.push(card);
    }
  });

  hand = newHand;
  discardPile = [...discardPile, ...toDiscard];
  selectedIndices.clear();

  playSound('discard');
  render();

  // If modal is open, refresh it
  if (!modalOverlay.classList.contains('hidden')) {
    const type = modalTitle.innerText;
    if (type === 'HAND') renderModalGrid(hand);
    if (type === 'DISCARD') renderModalGrid(discardPile);
  }
}

// Rendering
function render() {
  renderDeck();
  renderHand();
  renderDiscard();
  updateControls();
}

function updateControls() {
  drawBtn.disabled = deck.length === 0;
  discardBtn.disabled = selectedIndices.size === 0;
  discardBtn.innerText = selectedIndices.size > 0 ? `Discard (${selectedIndices.size})` : 'Discard Select';
}

function renderDeck() {
  deckArea.innerHTML = '';
  if (deck.length > 0) {
    const deckCount = document.createElement('div');
    deckCount.className = 'card card-back';
    // REMOVED STACK SHADOW EFFECT
    deckCount.style.boxShadow = 'none';
    deckCount.innerHTML = `<span style="color:white; font-size: 1.5rem; font-weight:bold;">${deck.length}</span>`;
    deckArea.appendChild(deckCount);
  } else {
    deckArea.innerHTML = '<div class="empty-slot">EMPTY</div>';
  }
}

function renderHand() {
  handArea.innerHTML = '';
  hand.forEach((card, index) => {
    const cardEl = createCardElement(card);
    if (selectedIndices.has(index)) {
      cardEl.classList.add('selected');
    }
    // No more z-index needed for grid flow, but harmless
    // No more absolute positioning logic (was handled by CSS mostly)

    cardEl.onclick = (e) => {
      e.stopPropagation();
      toggleSelection(index);
    };
    handArea.appendChild(cardEl);
  });
}

function renderDiscard() {
  discardArea.innerHTML = '';
  if (discardPile.length > 0) {
    const limit = 5;
    const start = Math.max(0, discardPile.length - limit);
    const visiblePile = discardPile.slice(start);

    visiblePile.forEach((card, i) => {
      const cardEl = createCardElement(card);
      cardEl.style.position = 'absolute';
      cardEl.style.transform = `rotate(${Math.random() * 15 - 7}deg) translate(${i * 2}px, ${i * -2}px)`;
      cardEl.style.zIndex = i;
      discardArea.appendChild(cardEl);
    });
  } else {
    discardArea.innerHTML = '<div class="empty-slot">EMPTY</div>';
  }
}

// --- Card Face Generation ---
function createCardElement(card) {
  const el = document.createElement('div');
  const isRed = (card.suit === 'hearts' || card.suit === 'diamonds');
  el.className = `card ${isRed ? 'red' : 'black'}`;

  const symbol = getSuitSymbol(card.suit);

  const corners = `
    <div class="corner-top"><span>${card.value}</span><div>${symbol}</div></div>
    <div class="corner-bottom"><span>${card.value}</span><div>${symbol}</div></div>
  `;

  let middle = '';
  if (['J', 'Q', 'K'].includes(card.value)) {
    const icons = { J: '⚔️', Q: '👑', K: '🛡️' };
    middle = `<div class="face-card-art">${icons[card.value]}</div>`;
  } else if (card.value === 'A') {
    middle = `<div class="ace-symbol">${symbol}</div>`;
  } else {
    const count = parseInt(card.value);
    middle = `<div class="pips-container pips-${count}">${generatePips(count, symbol)}</div>`;
  }

  el.innerHTML = corners + middle;
  return el;
}

function generatePips(count, symbol) {
  return Array(count).fill(`<div class="pip">${symbol}</div>`).join('');
}

function getSuitSymbol(suit) {
  return { 'hearts': '♥', 'diamonds': '♦', 'clubs': '♣', 'spades': '♠' }[suit];
}

function animateShuffle() {
  deckArea.animate([
    { transform: 'translateX(0)' },
    { transform: 'translateX(-5px)' },
    { transform: 'translateX(5px)' },
    { transform: 'translateX(0)' }
  ], { duration: 300 });
}

function playSound(type) { }

// Modal functions
function openModal(title, cardList) {
  modalTitle.innerText = title;
  modalOverlay.classList.remove('hidden');
  renderModalGrid(cardList);
}

function closeModal() {
  modalOverlay.classList.add('hidden');
}

function renderModalGrid(cardList) {
  modalGrid.innerHTML = '';
  const isHand = modalTitle.innerText === 'HAND';

  cardList.forEach((card, arrayIndex) => {
    // We need the original index to map back to selection
    // Since cardList matches hand/discardPile order, arrayIndex IS the logic index

    // BUT wait, discardPile doesn't have selection logic. Only Hand.
    // So only do selection logic if isHand.

    const cardEl = createCardElement(card);
    cardEl.classList.add('modal-card');

    if (isHand) {
      if (selectedIndices.has(arrayIndex)) {
        cardEl.classList.add('selected');
      }
      cardEl.onclick = () => toggleSelection(arrayIndex);
    }

    modalGrid.appendChild(cardEl);
  });
}

function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    document.body.classList.add('light-mode');
    themeToggleBtn.innerText = '☀️';
  } else {
    document.body.classList.remove('light-mode');
    themeToggleBtn.innerText = '🌙';
  }
}

init();
