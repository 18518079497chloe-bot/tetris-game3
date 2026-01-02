// 游戏配置
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 20;

// 方块颜色定义（莫兰迪色系 - 粉色、绿色、蓝色调，低饱和度，稍亮）
const COLORS = [
    null,
    '#B8D8F0', // 浅蓝色 - I
    '#A8E6CF', // 嫩绿色 - O (soft mint green)
    '#E0C8D8', // 浅粉紫色 - T
    '#F0D0E0', // 浅粉色 - S
    '#E8C8D8', // 粉紫色 - Z
    '#C8E8E8', // 浅青蓝色 - J
    '#D0E0C0', // 浅黄绿色 - L
    '#C8E8E8', // 浅青蓝色 - J镜像 (使用J的颜色)
    '#D0E0C0', // 浅黄绿色 - L镜像 (使用L的颜色)
    '#E0C8D8', // 浅粉紫色 - T变体1 (使用T的颜色)
    '#E0C8D8'  // 浅粉紫色 - T变体2 (使用T的颜色)
];

// 方块形状定义（经典7种基础方块 + 镜像变体）
const SHAPES = [
    // I (长条)
    [
        [0,0,0,0],
        [1,1,1,1],
        [0,0,0,0],
        [0,0,0,0]
    ],
    // O (方块)
    [
        [2,2],
        [2,2]
    ],
    // T (T型)
    [
        [0,3,0],
        [3,3,3],
        [0,0,0]
    ],
    // S (S型)
    [
        [0,4,4],
        [4,4,0],
        [0,0,0]
    ],
    // Z (Z型)
    [
        [5,5,0],
        [0,5,5],
        [0,0,0]
    ],
    // J (J型 - 左)
    [
        [6,0,0],
        [6,6,6],
        [0,0,0]
    ],
    // L (L型 - 右)
    [
        [0,0,7],
        [7,7,7],
        [0,0,0]
    ],
    // J镜像 (J型 - 右)
    [
        [0,0,6],
        [6,6,6],
        [0,0,0]
    ],
    // L镜像 (L型 - 左)
    [
        [7,0,0],
        [7,7,7],
        [0,0,0]
    ],
    // T变体1 (T型 - 向下)
    [
        [0,0,0],
        [3,3,3],
        [0,3,0]
    ],
    // T变体2 (T型 - 向上)
    [
        [0,3,0],
        [0,3,3],
        [0,3,0]
    ]
];

// 游戏状态
let canvas, ctx, nextCanvas, nextCtx;
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let gameRunning = false;
let gamePaused = false;
let speed = 5;
let difficulty = 'easy'; // 难度等级：easy, medium, hard

// 难度配置
const DIFFICULTY_CONFIG = {
    easy: {
        name: '简单',
        initialInterval: 1500,  // 初始下降间隔（毫秒）
        intervalDecrease: 80,   // 每级减少的间隔
        minInterval: 400,       // 最小间隔
        linesPerLevel: 15,      // 每多少行升一级
        maxShapes: 7            // 使用的方块类型数量（1-7）
    },
    medium: {
        name: '中等',
        initialInterval: 1000,
        intervalDecrease: 100,
        minInterval: 200,
        linesPerLevel: 10,
        maxShapes: 7
    },
    hard: {
        name: '困难',
        initialInterval: 600,
        intervalDecrease: 120,
        minInterval: 100,
        linesPerLevel: 8,
        maxShapes: 7
    }
};

// 初始化游戏
function init() {
    canvas = document.getElementById('gameCanvas');
    if (!canvas) {
        console.error('Canvas not found!');
        return;
    }
    ctx = canvas.getContext('2d');
    nextCanvas = document.getElementById('nextCanvas');
    nextCtx = nextCanvas.getContext('2d');
    
    // 初始化游戏板
    board = createBoard();
    
    // 绑定事件
    bindEvents();
    
    // 显示难度选择菜单
    document.getElementById('difficultyMenu').classList.remove('hidden');
    if (typeof updateDifficultyDesc === 'function') {
        updateDifficultyDesc('easy');
    }
    
    // 计算画布大小以适应屏幕（延迟一下确保DOM完全加载）
    setTimeout(() => {
        resizeCanvas();
    }, 100);
    
    // 游戏在用户选择难度后才会开始（在restart函数中）
    
    window.addEventListener('resize', () => {
        setTimeout(resizeCanvas, 50);
    });
    window.addEventListener('orientationchange', () => {
        setTimeout(resizeCanvas, 100);
    });
}

// 调整画布大小以适应屏幕
function resizeCanvas() {
    const container = document.querySelector('.game-area');
    if (!container) return;
    
    const containerWidth = container.clientWidth || window.innerWidth;
    const containerHeight = container.clientHeight || window.innerHeight * 0.6;
    const nextWidth = 100;
    
    // 计算可用宽度（减去下一个方块区域）
    const availableWidth = Math.max(200, containerWidth - nextWidth - 20);
    
    // 计算合适的画布大小，设置最小块大小为15像素
    const blockSize = Math.max(15, Math.min(
        Math.floor(availableWidth / COLS),
        Math.floor(containerHeight / ROWS)
    ));
    
    canvas.width = COLS * blockSize;
    canvas.height = ROWS * blockSize;
    
    // 设置画布显示尺寸
    canvas.style.width = canvas.width + 'px';
    canvas.style.height = canvas.height + 'px';
    
    // 下一个方块预览区域更大，以容纳复杂方块
    nextCanvas.width = 5 * blockSize;
    nextCanvas.height = 5 * blockSize;
    nextCanvas.style.width = nextCanvas.width + 'px';
    nextCanvas.style.height = nextCanvas.height + 'px';
    
    // 立即绘制
    if (currentPiece || board) {
        draw();
    }
}

// 创建游戏板
function createBoard() {
    return Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
}

// 创建方块
function createPiece() {
    const shapeIndex = Math.floor(Math.random() * SHAPES.length);
    const shape = SHAPES[shapeIndex].map(row => [...row]);
    return {
        shape: shape,
        x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2),
        y: 0,
        color: shapeIndex + 1
    };
}

// 生成新方块
function spawnPiece() {
    currentPiece = nextPiece;
    nextPiece = createPiece();
    if (collide(board, currentPiece)) {
        gameOver();
    }
    draw();
}

// 碰撞检测
function collide(board, piece) {
    const { shape, x, y } = piece;
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const newX = x + col;
                const newY = y + row;
                
                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return true;
                }
                
                if (newY >= 0 && board[newY][newX]) {
                    return true;
                }
            }
        }
    }
    return false;
}

// 合并方块到游戏板
function merge(board, piece) {
    const { shape, x, y, color } = piece;
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const boardY = y + row;
                const boardX = x + col;
                if (boardY >= 0) {
                    board[boardY][boardX] = color;
                }
            }
        }
    }
}

// 旋转方块（顺时针90度）
function rotate(piece) {
    if (!piece || !piece.shape) return piece;
    
    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    
    // 创建旋转后的矩阵（顺时针90度）
    const rotated = [];
    for (let i = 0; i < cols; i++) {
        rotated[i] = [];
        for (let j = 0; j < rows; j++) {
            rotated[i][j] = piece.shape[rows - 1 - j][i];
        }
    }
    
    // 计算旋转后需要调整的x坐标（保持中心点大致不变）
    const oldWidth = cols;
    const newWidth = rotated[0].length;
    const xAdjust = Math.floor((oldWidth - newWidth) / 2);
    
    // 尝试旋转，如果碰撞则尝试调整位置（墙踢）
    const rotatedPiece = {
        ...piece,
        shape: rotated,
        x: piece.x + xAdjust
    };
    
    // 先尝试调整后的位置
    if (!collide(board, rotatedPiece)) {
        return rotatedPiece;
    }
    
    // 尝试向左移动1格
    rotatedPiece.x = piece.x + xAdjust - 1;
    if (!collide(board, rotatedPiece)) {
        return rotatedPiece;
    }
    
    // 尝试向右移动1格
    rotatedPiece.x = piece.x + xAdjust + 1;
    if (!collide(board, rotatedPiece)) {
        return rotatedPiece;
    }
    
    // 尝试向左移动2格
    rotatedPiece.x = piece.x + xAdjust - 2;
    if (!collide(board, rotatedPiece)) {
        return rotatedPiece;
    }
    
    // 尝试向右移动2格
    rotatedPiece.x = piece.x + xAdjust + 2;
    if (!collide(board, rotatedPiece)) {
        return rotatedPiece;
    }
    
    // 尝试原位置（不调整）
    rotatedPiece.x = piece.x;
    if (!collide(board, rotatedPiece)) {
        return rotatedPiece;
    }
    
    // 如果都不行，返回原方块
    return piece;
}

// 清除完整行
function clearLines() {
    let linesCleared = 0;
    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row].every(cell => cell !== 0)) {
            board.splice(row, 1);
            board.unshift(Array(COLS).fill(0));
            linesCleared++;
            row++; // 重新检查同一行
        }
    }
    
    if (linesCleared > 0) {
        const config = DIFFICULTY_CONFIG[difficulty];
        lines += linesCleared;
        score += linesCleared * 100 * level;
        level = Math.floor(lines / config.linesPerLevel) + 1;
        dropInterval = Math.max(config.minInterval, config.initialInterval - (level - 1) * config.intervalDecrease);
        updateUI();
    }
}

// 移动方块
function movePiece(direction) {
    if (!currentPiece || gamePaused || !gameRunning) return false;
    
    let newPiece = { ...currentPiece };
    
    switch(direction) {
        case 'left':
            newPiece.x--;
            break;
        case 'right':
            newPiece.x++;
            break;
        case 'down':
            newPiece.y++;
            break;
    }
    
    if (!collide(board, newPiece)) {
        currentPiece = newPiece;
        draw();
        return true;
    }
    
    if (direction === 'down') {
        merge(board, currentPiece);
        clearLines();
        spawnPiece();
    }
    
    return false;
}

// 硬降（直接到底）
function hardDrop() {
    if (!currentPiece || gamePaused) return;
    
    while (movePiece('down')) {
        score += 2;
    }
    updateUI();
}

// 绘制游戏
function draw() {
    if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) {
        return;
    }
    
    // 清空画布
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制游戏板
    const blockSize = canvas.width / COLS;
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const value = board[row][col];
            if (value) {
                ctx.fillStyle = COLORS[value];
                ctx.fillRect(col * blockSize, row * blockSize, blockSize - 1, blockSize - 1);
            }
        }
    }
    
    // 绘制当前方块
    if (currentPiece) {
        const { shape, x, y, color } = currentPiece;
        ctx.fillStyle = COLORS[color];
        for (let row = 0; row < shape.length; row++) {
            for (let col = 0; col < shape[row].length; col++) {
                if (shape[row][col]) {
                    ctx.fillRect(
                        (x + col) * blockSize,
                        (y + row) * blockSize,
                        blockSize - 1,
                        blockSize - 1
                    );
                }
            }
        }
    }
    
    // 绘制下一个方块
    drawNext();
}

// 绘制下一个方块
function drawNext() {
    if (!nextCanvas || !nextCtx || nextCanvas.width === 0 || nextCanvas.height === 0) {
        return;
    }
    
    nextCtx.fillStyle = '#000';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    
    if (nextPiece) {
        const { shape, color } = nextPiece;
        const previewSize = 5; // 预览区域大小
        const blockSize = nextCanvas.width / previewSize;
        const offsetX = (previewSize - shape[0].length) / 2;
        const offsetY = (previewSize - shape.length) / 2;
        
        nextCtx.fillStyle = COLORS[color];
        for (let row = 0; row < shape.length; row++) {
            for (let col = 0; col < shape[row].length; col++) {
                if (shape[row][col]) {
                    nextCtx.fillRect(
                        (offsetX + col) * blockSize,
                        (offsetY + row) * blockSize,
                        blockSize - 1,
                        blockSize - 1
                    );
                }
            }
        }
    }
}

// 游戏循环
function gameLoop(time = 0) {
    if (!gameRunning) return;
    
    const deltaTime = time - lastTime;
    lastTime = time;
    
    if (!gamePaused) {
        dropCounter += deltaTime;
        // 速度1最慢(1倍间隔)，速度10最快(0.1倍间隔)
        const speedMultiplier = (11 - speed) / 10;
        const currentDropInterval = dropInterval * speedMultiplier;
        
        if (dropCounter > currentDropInterval) {
            movePiece('down');
            dropCounter = 0;
        }
    }
    
    requestAnimationFrame(gameLoop);
}

// 更新UI
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// 更新难度描述（用于初始化）
function updateDifficultyDesc(diff) {
    const difficultyDesc = document.getElementById('difficultyDesc');
    if (!difficultyDesc) return;
    const desc = {
        easy: '适合新手，下降速度慢，升级较慢',
        medium: '标准难度，速度适中，平衡体验',
        hard: '挑战模式，下降速度快，升级迅速'
    };
    difficultyDesc.textContent = desc[diff];
}

// 游戏结束
function gameOver() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').classList.remove('hidden');
}

// 重新开始游戏
function restart() {
    const config = DIFFICULTY_CONFIG[difficulty];
    board = createBoard();
    score = 0;
    level = 1;
    lines = 0;
    dropCounter = 0;
    dropInterval = config.initialInterval;
    lastTime = 0;
    gameRunning = true;
    gamePaused = false;
    
    nextPiece = createPiece();
    spawnPiece();
    updateUI();
    
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('gamePaused').classList.add('hidden');
    document.getElementById('difficultyMenu').classList.add('hidden');
    
    requestAnimationFrame(gameLoop);
}

// 暂停/继续游戏
function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
    if (gamePaused) {
        document.getElementById('gamePaused').classList.remove('hidden');
        document.getElementById('btnPause').textContent = '继续';
    } else {
        document.getElementById('gamePaused').classList.add('hidden');
        document.getElementById('btnPause').textContent = '暂停';
        lastTime = performance.now();
        requestAnimationFrame(gameLoop);
    }
}

// 绑定事件
function bindEvents() {
    // 难度选择
    const difficultyMenu = document.getElementById('difficultyMenu');
    const changeDifficultyBtn = document.getElementById('changeDifficulty');
    const difficultyButtons = document.querySelectorAll('.difficulty-btn');
    const difficultyDesc = document.getElementById('difficultyDesc');
    
    // 显示难度描述
    function updateDifficultyDesc(diff) {
        const config = DIFFICULTY_CONFIG[diff];
        const desc = {
            easy: '适合新手，下降速度慢，升级较慢',
            medium: '标准难度，速度适中，平衡体验',
            hard: '挑战模式，下降速度快，升级迅速'
        };
        difficultyDesc.textContent = desc[diff];
    }
    
    // 选择难度
    difficultyButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            difficulty = e.target.dataset.difficulty;
            const config = DIFFICULTY_CONFIG[difficulty];
            document.getElementById('currentDifficulty').textContent = config.name;
            difficultyMenu.classList.add('hidden');
            updateDifficultyDesc(difficulty);
            restart();
        });
        // 鼠标悬停显示描述
        btn.addEventListener('mouseenter', (e) => {
            updateDifficultyDesc(e.target.dataset.difficulty);
        });
    });
    
    // 更换难度按钮
    changeDifficultyBtn.addEventListener('click', () => {
        if (gameRunning && !gamePaused) {
            togglePause();
        }
        difficultyMenu.classList.remove('hidden');
    });
    
    // 速度滑块
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');
    
    speedSlider.addEventListener('input', (e) => {
        speed = parseInt(e.target.value);
        speedValue.textContent = speed;
    });
    
    // 虚拟手柄按钮 - 左
    const btnLeft = document.getElementById('btnLeft');
    const handleLeft = (e) => {
        e.preventDefault();
        if (gameRunning && !gamePaused) {
            movePiece('left');
        }
    };
    btnLeft.addEventListener('touchstart', handleLeft);
    btnLeft.addEventListener('click', handleLeft);
    
    // 虚拟手柄按钮 - 右
    const btnRight = document.getElementById('btnRight');
    const handleRight = (e) => {
        e.preventDefault();
        if (gameRunning && !gamePaused) {
            movePiece('right');
        }
    };
    btnRight.addEventListener('touchstart', handleRight);
    btnRight.addEventListener('click', handleRight);
    
    // 长按快速下降
    let downInterval = null;
    const btnDown = document.getElementById('btnDown');
    
    const handleDownStart = (e) => {
        e.preventDefault();
        if (gameRunning && !gamePaused) {
            movePiece('down');
            downInterval = setInterval(() => {
                if (gameRunning && !gamePaused) {
                    movePiece('down');
                } else if (downInterval) {
                    clearInterval(downInterval);
                    downInterval = null;
                }
            }, 50);
        }
    };
    
    const handleDownEnd = (e) => {
        e.preventDefault();
        if (downInterval) {
            clearInterval(downInterval);
            downInterval = null;
        }
    };
    
    btnDown.addEventListener('touchstart', handleDownStart);
    btnDown.addEventListener('touchend', handleDownEnd);
    btnDown.addEventListener('touchcancel', handleDownEnd);
    btnDown.addEventListener('mousedown', handleDownStart);
    btnDown.addEventListener('mouseup', handleDownEnd);
    btnDown.addEventListener('mouseleave', handleDownEnd);
    
    const btnRotate = document.getElementById('btnRotate');
    btnRotate.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (!gamePaused && currentPiece && gameRunning) {
            const newPiece = rotate(currentPiece);
            if (newPiece !== currentPiece) {
                currentPiece = newPiece;
                draw();
            }
        }
    });
    
    btnRotate.addEventListener('click', (e) => {
        e.preventDefault();
        if (!gamePaused && currentPiece && gameRunning) {
            const newPiece = rotate(currentPiece);
            if (newPiece !== currentPiece) {
                currentPiece = newPiece;
                draw();
            }
        }
    });
    
    document.getElementById('btnPause').addEventListener('click', togglePause);
    document.getElementById('btnRestart').addEventListener('click', restart);
    document.getElementById('restartBtn').addEventListener('click', restart);
    document.getElementById('resumeBtn').addEventListener('click', togglePause);
    
    // 键盘控制（桌面端）
    document.addEventListener('keydown', (e) => {
        if (gamePaused && e.key !== 'p' && e.key !== 'P') return;
        
        switch(e.key) {
            case 'ArrowLeft':
            case 'a':
            case 'A':
                e.preventDefault();
                if (gameRunning && !gamePaused) {
                    movePiece('left');
                }
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                e.preventDefault();
                if (gameRunning && !gamePaused) {
                    movePiece('right');
                }
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                e.preventDefault();
                if (gameRunning && !gamePaused) {
                    movePiece('down');
                }
                break;
            case 'ArrowUp':
            case 'w':
            case 'W':
                e.preventDefault();
                if (currentPiece && gameRunning && !gamePaused) {
                    const newPiece = rotate(currentPiece);
                    if (newPiece !== currentPiece) {
                        currentPiece = newPiece;
                        draw();
                    }
                }
                break;
            case ' ':
                e.preventDefault();
                hardDrop();
                break;
            case 'p':
            case 'P':
                e.preventDefault();
                togglePause();
                break;
            case 'r':
            case 'R':
                e.preventDefault();
                restart();
                break;
        }
    });
    
    // 防止移动端滚动
    document.addEventListener('touchmove', (e) => {
        if (e.target.closest('.mobile-controls') || 
            e.target.closest('#gameCanvas') ||
            e.target.closest('#nextCanvas')) {
            e.preventDefault();
        }
    }, { passive: false });
}

// 页面加载完成后初始化
window.addEventListener('load', () => {
    init();
});

