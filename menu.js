const playBtn = document.getElementById('playBtn');
const howBtn = document.getElementById('howBtn');
const quitBtn = document.getElementById('quitBtn');
const backBtn = document.getElementById('backBtn');

const menu = document.getElementById('menu');
const howTo = document.getElementById('howTo');
const gameCanvas = document.getElementById('gameCanvas');

playBtn.addEventListener('click', () => {
  menu.classList.add('hidden');
  gameCanvas.classList.remove('hidden');
  startGame();
});

howBtn.addEventListener('click', () => {
  document.getElementById('buttons').classList.add('hidden');
  howTo.classList.remove('hidden');
});

backBtn.addEventListener('click', () => {
  howTo.classList.add('hidden');
  document.getElementById('buttons').classList.remove('hidden');
});

quitBtn.addEventListener('click', () => {
  alert('Thanks for playing Cyberdash!');
});

function startGame() {
  const ctx = gameCanvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, gameCanvas.width, gameCanvas.height);
  ctx.fillStyle = '#00ff88';
  ctx.font = '28px Orbitron';
  ctx.fillText('CYBERDASH GAME STARTED', 280, 300);
  // Your shooter code will go here soon
}
