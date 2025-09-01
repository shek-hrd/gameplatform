// Main application entry point
class GamePlatform {
    constructor() {
        this.gameEngine = null;
        this.multiplayerManager = null;
        this.initialized = false;
        
        this.init();
    }
    
    init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.start());
        } else {
            this.start();
        }
    }
    
    start() {
        console.log('Initializing Game Platform...');
        
        // Get canvas element
        const canvas = document.getElementById('gameCanvas');
        if (!canvas) {
            console.error('Canvas element not found!');
            return;
        }
        
        // Initialize game engine
        this.gameEngine = new GameEngine(canvas);
        window.gameEngine = this.gameEngine; // Make globally accessible
        
        // Initialize multiplayer
        this.multiplayerManager = window.multiplayerManager;
        
        // Setup UI event listeners
        this.setupUIEvents();
        
        // Connect to multiplayer (or start local mode)
        this.multiplayerManager.connect();
        
        this.initialized = true;
        console.log('Game Platform initialized successfully!');
        
        // Clean up game objects periodically
        this.startCleanupRoutine();
    }
    
    setupUIEvents() {
        // Start game button
        document.getElementById('startGame').addEventListener('click', () => {
            document.getElementById('instructionOverlay').classList.add('hidden');
        });
        
        // Handle window unload
        window.addEventListener('beforeunload', () => {
            if (this.multiplayerManager) {
                this.multiplayerManager.disconnect();
            }
        });
        
        // Handle visibility change (pause when tab is not visible)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                console.log('Game paused (tab not visible)');
            } else {
                console.log('Game resumed');
            }
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            this.handleKeyboardShortcuts(e);
        });
    }
    
    handleKeyboardShortcuts(e) {
        switch (e.key) {
            case 'Escape':
                // Close any open overlays
                document.getElementById('avatarSelector').classList.add('hidden');
                break;
                
            case ' ': // Spacebar
                e.preventDefault();
                // Toggle instructions
                const instructions = document.getElementById('instructionOverlay');
                instructions.classList.toggle('hidden');
                break;
                
            case 'r':
            case 'R':
                // Show avatar selector
                if (this.gameEngine && this.gameEngine.gameState === 'playing') {
                    this.gameEngine.showAvatarSelector();
                }
                break;
                
            case 'f':
            case 'F':
                // Toggle fullscreen
                this.toggleFullscreen();
                break;
                
            case '1':
            case '2':
            case '3':
            case '4':
            case '5':
            case '6':
            case '7':
            case '8':
            case '9':
            case '0':
                // Quick avatar selection
                this.selectAvatarByNumber(parseInt(e.key));
                break;
        }
    }
    
    selectAvatarByNumber(number) {
        const avatarTypes = ['ball', 'pacman', 'mario', 'sonic', 'tetris', 'snake', 'frogger', 'asteroid', 'centipede', 'pong'];
        const index = number === 0 ? 9 : number - 1;
        
        if (index >= 0 && index < avatarTypes.length && this.gameEngine && this.gameEngine.gameState === 'playing') {
            this.multiplayerManager.changeAvatar(avatarTypes[index]);
        }
    }
    
    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log('Error attempting to enable fullscreen:', err);
            });
        } else {
            document.exitFullscreen();
        }
    }
    
    startCleanupRoutine() {
        // Clean up expired game objects every 5 seconds
        setInterval(() => {
            if (this.gameEngine) {
                this.gameEngine.gameObjects = this.gameEngine.gameObjects.filter(obj => {
                    if (obj.update) {
                        return obj.update(0); // Pass 0 deltaTime for cleanup check
                    }
                    return true;
                });
            }
        }, 5000);
    }
    
    // Debug methods
    addDebugInfo() {
        if (!this.debugPanel) {
            this.debugPanel = document.createElement('div');
            this.debugPanel.style.cssText = `
                position: fixed;
                top: 50px;
                right: 10px;
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 10px;
                border-radius: 5px;
                font-family: monospace;
                font-size: 12px;
                z-index: 1000;
                pointer-events: none;
            `;
            document.body.appendChild(this.debugPanel);
        }
        
        if (this.gameEngine) {
            const info = {
                'Players': this.gameEngine.players.size,
                'Game Objects': this.gameEngine.gameObjects.length,
                'Game State': this.gameEngine.gameState,
                'Zoom': Math.round(this.gameEngine.viewport.zoom * 100) + '%',
                'Viewport X': Math.round(this.gameEngine.viewport.x),
                'Viewport Y': Math.round(this.gameEngine.viewport.y)
            };
            
            this.debugPanel.innerHTML = Object.entries(info)
                .map(([key, value]) => `${key}: ${value}`)
                .join('<br>');
        }
    }
    
    toggleDebug() {
        if (this.debugInterval) {
            clearInterval(this.debugInterval);
            this.debugInterval = null;
            if (this.debugPanel) {
                this.debugPanel.remove();
                this.debugPanel = null;
            }
        } else {
            this.addDebugInfo();
            this.debugInterval = setInterval(() => this.addDebugInfo(), 500);
        }
    }
}

// Performance monitoring
class PerformanceMonitor {
    constructor() {
        this.frameCount = 0;
        this.startTime = performance.now();
        this.lastTime = this.startTime;
        this.fps = 0;
        
        this.monitor();
    }
    
    monitor() {
        const currentTime = performance.now();
        this.frameCount++;
        
        if (currentTime - this.startTime >= 1000) { // Update every second
            this.fps = Math.round(this.frameCount * 1000 / (currentTime - this.startTime));
            this.frameCount = 0;
            this.startTime = currentTime;
            
            // Log performance warnings
            if (this.fps < 30) {
                console.warn(`Low FPS detected: ${this.fps}`);
            }
        }
        
        this.lastTime = currentTime;
        requestAnimationFrame(() => this.monitor());
    }
    
    getFPS() {
        return this.fps;
    }
}

// Error handling
window.addEventListener('error', (e) => {
    console.error('Game Platform Error:', e.error);
    
    // Try to recover from certain errors
    if (e.error && e.error.message && e.error.message.includes('Canvas')) {
        console.log('Canvas error detected, attempting to reinitialize...');
        // Could attempt to recreate the canvas here
    }
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled Promise Rejection:', e.reason);
});

// Initialize the game platform when script loads
const gamePlatform = new GamePlatform();
const performanceMonitor = new PerformanceMonitor();

// Make some functions globally accessible for debugging
window.gamePlatform = gamePlatform;
window.performanceMonitor = performanceMonitor;
window.toggleDebug = () => gamePlatform.toggleDebug();

// Console commands for debugging
console.log('🎮 Game Platform Loaded!');
console.log('Debug commands:');
console.log('  toggleDebug() - Toggle debug panel');
console.log('  gamePlatform.selectAvatarByNumber(1-10) - Quick avatar change');
console.log('  performanceMonitor.getFPS() - Get current FPS');
console.log('Keyboard shortcuts:');
console.log('  Space - Toggle instructions');
console.log('  R - Show avatar selector');
console.log('  F - Toggle fullscreen');
console.log('  1-0 - Quick select avatars');