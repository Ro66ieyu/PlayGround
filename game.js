const pokemon = [
  { id: 1, name: 'Bulbasaur', tint: '#e5f0d7' },
  { id: 4, name: 'Charmander', tint: '#f8e2d5' },
  { id: 7, name: 'Squirtle', tint: '#deedf1' },
  { id: 25, name: 'Pikachu', tint: '#f7efc9' },
  { id: 39, name: 'Jigglypuff', tint: '#f5e1e9' },
  { id: 52, name: 'Meowth', tint: '#f2e7d2' },
  { id: 54, name: 'Psyduck', tint: '#f6e8c9' },
  { id: 58, name: 'Growlithe', tint: '#f6e2d0' },
  { id: 63, name: 'Abra', tint: '#f0e2d0' },
  { id: 66, name: 'Machop', tint: '#e3ece1' },
  { id: 74, name: 'Geodude', tint: '#ebe5d8' },
  { id: 94, name: 'Gengar', tint: '#e7e0ef' },
  { id: 133, name: 'Eevee', tint: '#efe5d7' },
  { id: 143, name: 'Snorlax', tint: '#dce8e7' },
  { id: 150, name: 'Mewtwo', tint: '#e7e1ef' },
  { id: 151, name: 'Mew', tint: '#f1e2eb' },
];

const board = document.querySelector('#board');
const statusText = document.querySelector('#statusText');
const progressText = document.querySelector('#progressText');
const progressBar = document.querySelector('#progressBar');
const scoreOne = document.querySelector('#scoreOne');
const scoreTwo = document.querySelector('#scoreTwo');
const playerOne = document.querySelector('#playerOne');
const playerTwo = document.querySelector('#playerTwo');
const resultModal = document.querySelector('#resultModal');
const difficulty = document.querySelector('#difficulty');
let mode = 'duo';
let cards = [];
let selected = [];
let scores = [0, 0];
let activePlayer = 0;
let turns = 0;
let locked = false;
let soundOn = false;
let audioContext;

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function startGame() {
  const pairCount = Number(difficulty.value);
  const picked = shuffled(pokemon).slice(0, pairCount);
  cards = shuffled(picked.flatMap((mon) => [
    { ...mon, key: `${mon.id}-a` },
    { ...mon, key: `${mon.id}-b` },
  ]));
  selected = [];
  scores = [0, 0];
  activePlayer = 0;
  turns = 0;
  locked = false;
  resultModal.hidden = true;
  board.style.setProperty('--cols', pairCount === 6 ? 6 : pairCount === 8 ? 8 : 6);
  board.classList.toggle('large-deck', pairCount === 12);
  updateScoreboard();
  updateProgress();
  statusText.textContent = mode === 'solo' ? 'YOUR TURN — PICK TWO CARDS' : 'ASH’S TURN — PICK TWO CARDS';
  renderBoard();
}

function renderBoard() {
  board.replaceChildren();
  cards.forEach((card, index) => {
    const button = document.createElement('button');
    button.className = 'card';
    button.type = 'button';
    button.dataset.index = String(index);
    button.setAttribute('aria-label', `Face-down card ${index + 1}`);
    button.innerHTML = `<span class="card-inner">
      <span class="card-face card-back" aria-hidden="true"><span class="back-pattern"></span><span class="back-ball"></span></span>
      <span class="card-face card-front" style="--tint:${card.tint}" aria-hidden="true">
        <img class="pokemon-art" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${card.id}.png" alt="" loading="eager" />
        <span class="pokemon-name">${card.name}</span>
      </span>
    </span>`;
    button.addEventListener('click', () => flipCard(index));
    board.append(button);
  });
}

function flipCard(index) {
  if (locked) return;
  const cardElement = board.children[index];
  if (!cardElement || cardElement.classList.contains('is-flipped') || cardElement.classList.contains('is-matched')) return;
  cardElement.classList.add('is-flipped');
  cardElement.setAttribute('aria-label', cards[index].name);
  selected.push(index);
  playTone(480, 0.045);
  if (selected.length === 2) {
    locked = true;
    turns += 1;
    updateScoreboard();
    const [first, second] = selected;
    if (cards[first].id === cards[second].id) {
      window.setTimeout(() => resolveMatch(first, second), 360);
    } else {
      statusText.textContent = mode === 'solo' ? 'NOT A MATCH — TAKE ANOTHER LOOK' : 'NO MATCH — PASSING THE TURN';
      window.setTimeout(() => resolveMiss(first, second), 850);
    }
  }
}

function resolveMatch(first, second) {
  [first, second].forEach((index) => {
    const element = board.children[index];
    element.classList.remove('is-flipped');
    element.classList.add('is-matched');
    element.setAttribute('aria-label', `${cards[index].name}, matched`);
    element.disabled = true;
  });
  scores[activePlayer] += 1;
  selected = [];
  locked = false;
  updateScoreboard();
  updateProgress();
  playTone(660, 0.1);
  if (scores[0] + scores[1] === Number(difficulty.value)) {
    finishGame();
  } else {
    statusText.textContent = mode === 'solo'
      ? 'NICE FIND — YOU GET ANOTHER TURN!'
      : `${activePlayer === 0 ? 'ASH' : 'MISTY'} FOUND A MATCH — GO AGAIN!`;
  }
}

function resolveMiss(first, second) {
  [first, second].forEach((index) => {
    const element = board.children[index];
    element.classList.remove('is-flipped');
    element.setAttribute('aria-label', `Face-down card ${index + 1}`);
  });
  selected = [];
  if (mode === 'duo') activePlayer = 1 - activePlayer;
  locked = false;
  updateScoreboard();
  statusText.textContent = mode === 'solo'
    ? 'YOUR TURN — PICK TWO CARDS'
    : `${activePlayer === 0 ? 'ASH' : 'MISTY'}’S TURN — PICK TWO CARDS`;
}

function updateScoreboard() {
  scoreOne.textContent = String(scores[0]);
  scoreTwo.textContent = String(mode === 'solo' ? turns : scores[1]);
  playerOne.classList.toggle('is-active', activePlayer === 0);
  playerTwo.classList.toggle('is-active', mode === 'duo' && activePlayer === 1);
  document.querySelector('#nameOne').textContent = mode === 'solo' ? 'YOU' : 'ASH';
  document.querySelector('#nameTwo').textContent = mode === 'solo' ? 'TURNS' : 'MISTY';
  document.querySelector('.avatar-one').firstChild.textContent = mode === 'solo' ? '★' : 'P';
  document.querySelector('.avatar-two').firstChild.textContent = mode === 'solo' ? '↗' : 'M';
  document.querySelector('#captionOne').textContent = mode === 'solo' ? 'YOUR SCORE' : activePlayer === 0 ? 'YOUR TURN' : 'ON DECK';
  document.querySelector('#captionTwo').textContent = mode === 'solo' ? 'SO FAR' : activePlayer === 1 ? 'YOUR TURN' : 'ON DECK';
  document.querySelectorAll('.score-unit')[1].textContent = mode === 'solo' ? 'TURNS' : 'MATCHES';
  playerTwo.style.opacity = mode === 'solo' ? '.64' : '1';
  document.querySelector('.score-divider').innerHTML = mode === 'solo' ? '<span>↗</span>' : '<span>VS</span>';
}

function updateProgress() {
  const total = Number(difficulty.value);
  const found = scores[0] + scores[1];
  progressText.textContent = `${found} / ${total} PAIRS FOUND`;
  progressBar.style.width = `${(found / total) * 100}%`;
}

function finishGame() {
  if (mode === 'solo') {
    document.querySelector('#resultTitle').textContent = 'Pokédex complete!';
    document.querySelector('#resultCopy').textContent = `You found all ${difficulty.value} pairs in ${turns} turns. Beautifully done, Trainer!`;
  } else {
    const winner = scores[0] === scores[1] ? 'It’s a tie!' : `${scores[0] > scores[1] ? 'Ash' : 'Misty'} is the champion!`;
    document.querySelector('#resultTitle').textContent = winner;
    document.querySelector('#resultCopy').textContent = `Final score: Ash ${scores[0]} — Misty ${scores[1]}. Every Pokémon found!`;
  }
  statusText.textContent = 'ALL PAIRS FOUND — WELL PLAYED!';
  playTone(790, 0.18);
  resultModal.hidden = false;
  document.querySelector('#playAgain').focus();
}

function playTone(frequency, duration) {
  if (!soundOn) return;
  try {
    audioContext ??= new window.AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.055, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch { /* Audio is optional; the game remains fully playable without it. */ }
}

document.querySelectorAll('.mode-button').forEach((button) => {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('.mode-button').forEach((item) => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    startGame();
  });
});
document.querySelector('#newGame').addEventListener('click', startGame);
document.querySelector('#playAgain').addEventListener('click', startGame);
document.querySelector('#closeModal').addEventListener('click', () => { resultModal.hidden = true; });
resultModal.addEventListener('click', (event) => { if (event.target === resultModal) resultModal.hidden = true; });
difficulty.addEventListener('change', startGame);
document.querySelector('#soundToggle').addEventListener('click', (event) => {
  soundOn = !soundOn;
  document.querySelector('#soundIcon').textContent = soundOn ? '♫' : '♪';
  event.currentTarget.setAttribute('aria-label', soundOn ? 'Mute sound' : 'Enable sound');
  event.currentTarget.classList.toggle('sound-on', soundOn);
  if (soundOn) playTone(520, 0.07);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !resultModal.hidden) resultModal.hidden = true;
});

startGame();
