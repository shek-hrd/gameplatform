class GameEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // Game state
        this.gameState = 'initial'; // initial, zoomed, playing
        this.clickCount = 0;
        
        // Platform dimensions (large virtual desk)
        this.DESK_WIDTH = 10000;
        this.DESK_HEIGHT = 6000;
        
        // Viewport system - Initialize before setupCanvas
        this.viewport = {
            x: 0,
            y: 0,
            width: 800, // Default width, will be updated in setupCanvas
            height: 600, // Default height, will be updated in setupCanvas
            zoom: 0.01 // Start completely zoomed out (1%)
        };
        
        // Setup canvas after viewport is initialized
        this.setupCanvas();
        
        this.targetZoom = this.viewport.zoom;
        this.zoomTransition = false;
        
        // Game objects
        this.players = new Map();
        this.gameObjects = [];
        this.localPlayer = null;
        
        this.setupEventListeners();
        this.gameLoop();
    }
    
    setupCanvas() {
        const updateSize = () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.viewport.width = this.canvas.width;
            this.viewport.height = this.canvas.height;
        };
        
        updateSize();
        window.addEventListener('resize', updateSize);
    }
    
    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('contextmenu', (e) => this.handleRightClick(e));
        this.canvas.addEventListener('wheel', (e) => this.handleWheel(e));
        
        // Prevent right-click context menu
        this.canvas.addEventListener('contextmenu', e => e.preventDefault());
    }
    
    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const canvasX = e.clientX - rect.left;
        const canvasY = e.clientY - rect.top;
        
        // Convert canvas coordinates to world coordinates
        const worldX = this.viewport.x + (canvasX / this.viewport.zoom);
        const worldY = this.viewport.y + (canvasY / this.viewport.zoom);
        
        if (this.gameState === 'initial' && this.clickCount === 0) {
            // First click - zoom to 10%
            this.zoomToPosition(worldX, worldY, 0.1);
            this.gameState = 'zoomed';
            this.clickCount++;
            this.updateInstructions();
        } else if (this.gameState === 'zoomed' && this.clickCount === 1) {
            // Second click - spawn avatar
            this.spawnLocalPlayer(worldX, worldY);
            this.gameState = 'playing';
            this.clickCount++;
            this.hideInstructions();
        } else if (this.gameState === 'playing' && this.localPlayer) {
            // Teleport player
            this.teleportPlayer(worldX, worldY);
        }
    }
    
    handleRightClick(e) {
        e.preventDefault();
        if (this.gameState === 'playing') {
            this.showAvatarSelector();
        }
    }
    
    handleWheel(e) {
        e.preventDefault();
        
        if (this.gameState === 'playing' || this.gameState === 'zoomed') {
            const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
            const newZoom = Math.max(0.01, Math.min(2, this.viewport.zoom * zoomFactor));
            
            // Zoom towards mouse position
            const rect = this.canvas.getBoundingClientRect();
            const canvasX = e.clientX - rect.left;
            const canvasY = e.clientY - rect.top;
            
            const worldX = this.viewport.x + (canvasX / this.viewport.zoom);
            const worldY = this.viewport.y + (canvasY / this.viewport.zoom);
            
            this.zoomToPosition(worldX, worldY, newZoom, false);
        }
    }
    
    zoomToPosition(worldX, worldY, targetZoom, smooth = true) {
        const oldZoom = this.viewport.zoom;
        this.targetZoom = targetZoom;
        
        if (smooth) {
            this.zoomTransition = true;
            this.smoothZoom(worldX, worldY, targetZoom);
        } else {
            this.viewport.zoom = targetZoom;
            this.centerViewportOn(worldX, worldY);
            this.updateZoomIndicator();
        }
    }
    
    smoothZoom(targetX, targetY, targetZoom) {
        const startZoom = this.viewport.zoom;
        const startTime = performance.now();
        const duration = 1000; // 1 second
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Ease-out animation
            const easeProgress = 1 - Math.pow(1 - progress, 3);
            
            this.viewport.zoom = startZoom + (targetZoom - startZoom) * easeProgress;
            this.centerViewportOn(targetX, targetY);
            this.updateZoomIndicator();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.zoomTransition = false;
            }
        };
        
        requestAnimationFrame(animate);
    }
    
    centerViewportOn(worldX, worldY) {
        this.viewport.x = worldX - (this.viewport.width / (2 * this.viewport.zoom));
        this.viewport.y = worldY - (this.viewport.height / (2 * this.viewport.zoom));
        
        // Keep viewport within bounds
        this.viewport.x = Math.max(0, Math.min(this.DESK_WIDTH - this.viewport.width / this.viewport.zoom, this.viewport.x));
        this.viewport.y = Math.max(0, Math.min(this.DESK_HEIGHT - this.viewport.height / this.viewport.zoom, this.viewport.y));
    }
    
    spawnLocalPlayer(x, y) {
        this.localPlayer = new BallAvatar('local', x, y);
        this.players.set('local', this.localPlayer);
        
        // Notify multiplayer system
        if (window.multiplayerManager) {
            window.multiplayerManager.sendPlayerSpawn(x, y, 'ball');
        }
    }
    
    teleportPlayer(x, y) {
        if (this.localPlayer) {
            const oldVelX = this.localPlayer.velocityX;
            const oldVelY = this.localPlayer.velocityY;
            
            this.localPlayer.x = x;
            this.localPlayer.y = y;
            this.localPlayer.velocityX = oldVelX;
            this.localPlayer.velocityY = oldVelY;
            
            // Notify multiplayer system
            if (window.multiplayerManager) {
                window.multiplayerManager.sendPlayerMove(x, y, oldVelX, oldVelY);
            }
        }
    }
    
    showAvatarSelector() {
        document.getElementById('avatarSelector').classList.remove('hidden');
    }
    
    updateInstructions() {
        const overlay = document.getElementById('instructionOverlay');
        if (overlay && !overlay.classList.contains('hidden')) {
            overlay.innerHTML = `
                <h2>Great! Now click to spawn your avatar</h2>
                <p>Click anywhere on the blue desk to place your ball avatar</p>
                <button id="startGame" onclick="this.parentElement.classList.add('hidden')">Continue</button>
            `;
        }
    }
    
    hideInstructions() {
        document.getElementById('instructionOverlay').classList.add('hidden');
    }
    
    updateZoomIndicator() {
        const zoomPercent = Math.round(this.viewport.zoom * 100);
        document.getElementById('zoomIndicator').textContent = `Zoom: ${zoomPercent}%`;
    }
    
    update(deltaTime) {
        // Update all players
        for (let [playerId, player] of this.players) {
            player.update(deltaTime, this.DESK_WIDTH, this.DESK_HEIGHT);
        }
        
        // Update game objects
        this.gameObjects.forEach(obj => {
            if (obj.update) {
                obj.update(deltaTime, this.DESK_WIDTH, this.DESK_HEIGHT);
            }
        });
    }
    
    render() {
        // Clear canvas
        this.ctx.fillStyle = '#001122';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.save();
        
        // Apply viewport transformation
        this.ctx.scale(this.viewport.zoom, this.viewport.zoom);
        this.ctx.translate(-this.viewport.x, -this.viewport.y);
        
        // Draw desk background
        this.drawDesk();
        
        // Draw grid for reference
        this.drawGrid();
        
        // Draw all players
        for (let [playerId, player] of this.players) {
            player.render(this.ctx);
        }
        
        // Draw game objects
        this.gameObjects.forEach(obj => {
            if (obj.render) {
                obj.render(this.ctx);
            }
        });
        
        this.ctx.restore();
    }
    
    drawDesk() {
        // Main desk background
        this.ctx.fillStyle = '#003366';
        this.ctx.fillRect(0, 0, this.DESK_WIDTH, this.DESK_HEIGHT);
        
        // Desk border
        this.ctx.strokeStyle = '#0066cc';
        this.ctx.lineWidth = 20;
        this.ctx.strokeRect(10, 10, this.DESK_WIDTH - 20, this.DESK_HEIGHT - 20);
    }
    
    drawGrid() {
        if (this.viewport.zoom < 0.05) return; // Don't show grid when too zoomed out
        
        const gridSize = 100;
        this.ctx.strokeStyle = 'rgba(0, 102, 204, 0.2)';
        this.ctx.lineWidth = 1;
        
        const startX = Math.floor(this.viewport.x / gridSize) * gridSize;
        const startY = Math.floor(this.viewport.y / gridSize) * gridSize;
        const endX = this.viewport.x + (this.viewport.width / this.viewport.zoom);
        const endY = this.viewport.y + (this.viewport.height / this.viewport.zoom);
        
        // Vertical lines
        for (let x = startX; x <= endX + gridSize; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, Math.max(0, this.viewport.y));
            this.ctx.lineTo(x, Math.min(this.DESK_HEIGHT, endY));
            this.ctx.stroke();
        }
        
        // Horizontal lines
        for (let y = startY; y <= endY + gridSize; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(Math.max(0, this.viewport.x), y);
            this.ctx.lineTo(Math.min(this.DESK_WIDTH, endX), y);
            this.ctx.stroke();
        }
    }
    
    gameLoop() {
        let lastTime = performance.now();
        
        const loop = (currentTime) => {
            const deltaTime = currentTime - lastTime;
            lastTime = currentTime;
            
            this.update(deltaTime);
            this.render();
            
            requestAnimationFrame(loop);
        };
        
        requestAnimationFrame(loop);
    }
    
    // Multiplayer methods
    addRemotePlayer(playerId, x, y, avatarType) {
        const avatar = window.avatarFactory.createAvatar(avatarType, playerId, x, y);
        this.players.set(playerId, avatar);
    }
    
    updateRemotePlayer(playerId, x, y, velX, velY) {
        const player = this.players.get(playerId);
        if (player) {
            player.x = x;
            player.y = y;
            player.velocityX = velX || 0;
            player.velocityY = velY || 0;
        }
    }
    
    removePlayer(playerId) {
        this.players.delete(playerId);
    }
}