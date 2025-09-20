const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score');
const startScreen = document.getElementById('start-screen');
const characterSelectScreen = document.getElementById('character-select-screen');
const gameScreen = document.getElementById('game-screen');
const playerNameInput = document.getElementById('playerName');
const startButton = document.getElementById('startButton');
const startGameButton = document.getElementById('startGameButton');
const playerNameDisplay = document.getElementById('playerNameDisplay');
const upBtn = document.getElementById('up-btn');
const downBtn = document.getElementById('down-btn');
const leftBtn = document.getElementById('left-btn');
const rightBtn = document.getElementById('right-btn');
const leaderboardList = document.getElementById('leaderboard-list');
const resetLeaderboardBtn = document.getElementById('reset-leaderboard-btn');
const characterButtons = document.querySelectorAll('.char-btn');
const playerColorInput = document.getElementById('playerColor');

// Dimensiones del tablero
const gridSize = 20; /* Tamaño de la cuadrícula aumentado para mejor visibilidad */
canvas.width = 280; /* Tamaño fijo */
canvas.height = 280; /* Tamaño fijo */
const tileCount = canvas.width / gridSize;

// Emojis de frutas
const fruitEmojis = ['🍎', '🍌', '🍐', '🍇', '🍉', '🍍', '🍓'];
let currentFoodEmoji = '';

// Estado del juego
let snake = [{ x: Math.floor(tileCount / 2), y: Math.floor(tileCount / 2) }];
let food = {};
let dx = 0;
let dy = 0;
let score = 0;
const initialGameSpeed = 300; /* Velocidad inicial más lenta para mayor jugabilidad */
let gameSpeed = initialGameSpeed;
let isMoving = false;
let playerName = 'Jugador';
let gameInterval;

// Opciones de personalización del jugador
let playerCharacter = 'snake';
let playerColor = '#00ffc8';

// --- Lógica del Ranking ---
let leaderboard = JSON.parse(localStorage.getItem('snakeLeaderboard')) || [];

function saveScore(name, finalScore) {
    if (finalScore === 0) return;
    leaderboard.push({ name: name, score: finalScore });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 5);
    localStorage.setItem('snakeLeaderboard', JSON.stringify(leaderboard));
    renderLeaderboard();
}

function renderLeaderboard() {
    leaderboardList.innerHTML = '';
    leaderboard.forEach((entry, index) => {
        const listItem = document.createElement('li');
        listItem.innerHTML = `${index + 1}. ${entry.name} <span>${entry.score}</span>`;
        leaderboardList.appendChild(listItem);
    });
}

function resetLeaderboard() {
    if (confirm("¿Estás seguro de que quieres reiniciar la tabla de récords? Esta acción es irreversible.")) {
        localStorage.removeItem('snakeLeaderboard');
        leaderboard = [];
        renderLeaderboard();
        alert("Tabla de récords reiniciada.");
    }
}

renderLeaderboard();
resetLeaderboardBtn.addEventListener('click', resetLeaderboard);

// --- Manejo de pantallas ---
startButton.addEventListener('click', () => {
    const name = playerNameInput.value.trim();
    playerName = name || 'Anónimo';
    playerNameDisplay.textContent = playerName;
    startScreen.classList.remove('active');
    characterSelectScreen.classList.add('active');
    resetGame();
});

startGameButton.addEventListener('click', () => {
    characterSelectScreen.classList.remove('active');
    gameScreen.classList.add('active');
    if (!gameInterval) {
        gameInterval = setInterval(main, initialGameSpeed);
    }
});

// --- Lógica de selección de personaje y color ---
characterButtons.forEach(button => {
    button.addEventListener('click', () => {
        characterButtons.forEach(btn => btn.classList.remove('selected'));
        button.classList.add('selected');
        playerCharacter = button.dataset.char;
    });
});
document.querySelector('.char-btn[data-char="snake"]').classList.add('selected');

playerColorInput.addEventListener('input', (e) => {
    playerColor = e.target.value;
});

function createFood() {
    food = {
        x: Math.floor(Math.random() * tileCount),
        y: Math.floor(Math.random() * tileCount)
    };
    currentFoodEmoji = fruitEmojis[Math.floor(Math.random() * fruitEmojis.length)];
    for (const segment of snake) {
        if (segment.x === food.x && segment.y === food.y) {
            createFood();
            return;
        }
    }
}

// Dibujar la serpiente (o el personaje elegido)
function drawPlayerCharacter(segment, index) {
    let charEmoji = '';
    switch (playerCharacter) {
        case 'snake': charEmoji = '🐍'; break;
        case 'frog': charEmoji = '🐸'; break;
        case 'rabbit': charEmoji = '🐰'; break;
        case 'tiger': charEmoji = '🐯'; break;
        case 'butterfly': charEmoji = '🦋'; break;
        case 'bee': charEmoji = '🐝'; break;
        case 'cat': charEmoji = '🐱'; break;
        case 'dog': charEmoji = '🐶'; break;
        default: charEmoji = '🐍'; break;
    }

    ctx.font = `${gridSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.save();
    ctx.translate(segment.x * gridSize + gridSize / 2, segment.y * gridSize + gridSize / 2);

    if (index === 0) {
        ctx.fillText(charEmoji, 0, 0);
    } else {
        ctx.fillStyle = playerColor;
        ctx.shadowBlur = 5;
        ctx.shadowColor = playerColor;
        ctx.fillRect(-gridSize / 2 + 1, -gridSize / 2 + 1, gridSize - 2, gridSize - 2);
    }
    ctx.restore();
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    snake.forEach((segment, index) => drawPlayerCharacter(segment, index));

    // Dibujar la comida
    ctx.font = `${gridSize}px 'Segoe UI Emoji', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(currentFoodEmoji, food.x * gridSize + gridSize / 2, food.y * gridSize + gridSize / 2);

    ctx.shadowBlur = 0;
}

function updateGame() {
    if (!isMoving) return;
    const head = { x: snake[0].x + dx, y: snake[0].y + dy };
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
        score++;
        scoreDisplay.textContent = score;
        createFood();
    } else {
        snake.pop();
    }
    if (isCollision(head)) {
        gameOver();
    }
}

function isCollision(head) {
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        return true;
    }
    for (let i = 1; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            return true;
        }
    }
    return false;
}

function gameOver() {
    isMoving = false;
    clearInterval(gameInterval);
    gameInterval = null;
    saveScore(playerName, score);
    setTimeout(() => {
        alert(`¡Juego terminado, ${playerName}! Tu puntuación final es: ${score}`);
        gameScreen.classList.remove('active');
        startScreen.classList.add('active');
        resetGame();
    }, 100);
}

function resetGame() {
    snake = [{ x: Math.floor(tileCount / 2), y: Math.floor(tileCount / 2) }];
    dx = 0;
    dy = 0;
    score = 0;
    gameSpeed = initialGameSpeed;
    isMoving = false;
    scoreDisplay.textContent = score;
    createFood();
    drawGame();
}

document.addEventListener('keydown', e => {
    if (!gameScreen.classList.contains('active')) return;

    if (e.key === 'ArrowUp' && dy === 1) return;
    if (e.key === 'ArrowDown' && dy === -1) return;
    if (e.key === 'ArrowLeft' && dx === 1) return;
    if (e.key === 'ArrowRight' && dx === -1) return;

    isMoving = true;
    switch (e.key) {
        case 'ArrowUp': dx = 0; dy = -1; break;
        case 'ArrowDown': dx = 0; dy = 1; break;
        case 'ArrowLeft': dx = -1; dy = 0; break;
        case 'ArrowRight': dx = 1; dy = 0; break;
    }
});

upBtn.addEventListener('click', () => {
    if (dy !== 1) { dx = 0; dy = -1; isMoving = true; }
});
downBtn.addEventListener('click', () => {
    if (dy !== -1) { dx = 0; dy = 1; isMoving = true; }
});
leftBtn.addEventListener('click', () => {
    if (dx !== 1) { dx = -1; dy = 0; isMoving = true; }
});
rightBtn.addEventListener('click', () => {
    if (dx !== -1) { dx = 1; dy = 0; isMoving = true; }
});

function main() {
    updateGame();
    drawGame();
}