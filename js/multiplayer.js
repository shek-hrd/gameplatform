class MultiplayerManager {
    constructor() {
        this.ws = null;
        this.playerId = this.generatePlayerId();
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
        
        this.setupEventListeners();
    }
    
    generatePlayerId() {
        return 'player_' + Math.random().toString(36).substr(2, 9);
    }
    
    setupEventListeners() {
        // Handle avatar selector
        document.addEventListener('DOMContentLoaded', () => {
            const avatarOptions = document.querySelectorAll('.avatar-option');
            avatarOptions.forEach(option => {
                option.addEventListener('click', () => {
                    const avatarType = option.dataset.type;
                    this.changeAvatar(avatarType);
                    
                    // Update UI
                    avatarOptions.forEach(opt => opt.classList.remove('selected'));
                    option.classList.add('selected');
                });
            });
            
            document.getElementById('closeSelector').addEventListener('click', () => {
                document.getElementById('avatarSelector').classList.add('hidden');
            });
        });
    }
    
    connect() {
        try {
            // Try to connect to WebSocket server
            // For development, we'll simulate multiplayer locally
            this.simulateMultiplayer();
            this.updateConnectionStatus('Connected (Local Mode)');
        } catch (error) {
            console.warn('WebSocket connection failed, running in local mode:', error);
            this.simulateMultiplayer();
            this.updateConnectionStatus('Local Mode');
        }
    }
    
    simulateMultiplayer() {
        // Simulate other players for demonstration
        this.isConnected = true;
        
        // Add some bot players after a delay
        setTimeout(() => {
            this.addBotPlayer('bot1', 1000, 1000, 'pacman');
        }, 3000);
        
        setTimeout(() => {
            this.addBotPlayer('bot2', 2000, 1500, 'sonic');
        }, 5000);
        
        setTimeout(() => {
            this.addBotPlayer('bot3', 1500, 800, 'mario');
        }, 7000);
    }
    
    addBotPlayer(playerId, x, y, avatarType) {
        if (window.gameEngine) {
            window.gameEngine.addRemotePlayer(playerId, x, y, avatarType);
            
            // Make bots move around randomly
            setInterval(() => {
                const player = window.gameEngine.players.get(playerId);
                if (player) {
                    const newX = player.x + (Math.random() - 0.5) * 100;
                    const newY = player.y + (Math.random() - 0.5) * 100;
                    const velX = (Math.random() - 0.5) * 10;
                    const velY = (Math.random() - 0.5) * 10;
                    
                    window.gameEngine.updateRemotePlayer(playerId, newX, newY, velX, velY);
                }
            }, 2000 + Math.random() * 3000);
        }
    }
    
    connectWebSocket() {
        // This would connect to a real WebSocket server
        // For now, we'll use a mock implementation
        
        const wsUrl = 'ws://localhost:3001'; // Would be your server URL
        
        try {
            this.ws = new WebSocket(wsUrl);
            
            this.ws.onopen = () => {
                console.log('Connected to game server');
                this.isConnected = true;
                this.reconnectAttempts = 0;
                this.updateConnectionStatus('Connected');
                
                // Send initial connection message
                this.sendMessage({
                    type: 'connect',
                    playerId: this.playerId
                });
            };
            
            this.ws.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    this.handleMessage(message);
                } catch (error) {
                    console.error('Failed to parse message:', error);
                }
            };
            
            this.ws.onclose = () => {
                console.log('Disconnected from game server');
                this.isConnected = false;
                this.updateConnectionStatus('Disconnected');
                this.attemptReconnect();
            };
            
            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.updateConnectionStatus('Connection Error');
            };
            
        } catch (error) {
            console.error('Failed to create WebSocket connection:', error);
            this.simulateMultiplayer();
        }
    }
    
    attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            this.updateConnectionStatus(`Reconnecting... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
            
            setTimeout(() => {
                this.connectWebSocket();
            }, this.reconnectDelay * this.reconnectAttempts);
        } else {
            this.updateConnectionStatus('Connection Failed - Local Mode');
            this.simulateMultiplayer();
        }
    }
    
    sendMessage(message) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        }
    }
    
    handleMessage(message) {
        switch (message.type) {
            case 'player_joined':
                if (window.gameEngine && message.playerId !== this.playerId) {
                    window.gameEngine.addRemotePlayer(
                        message.playerId,
                        message.x,
                        message.y,
                        message.avatarType
                    );
                }
                break;
                
            case 'player_moved':
                if (window.gameEngine && message.playerId !== this.playerId) {
                    window.gameEngine.updateRemotePlayer(
                        message.playerId,
                        message.x,
                        message.y,
                        message.velocityX,
                        message.velocityY
                    );
                }
                break;
                
            case 'player_left':
                if (window.gameEngine) {
                    window.gameEngine.removePlayer(message.playerId);
                }
                break;
                
            case 'avatar_changed':
                if (window.gameEngine && message.playerId !== this.playerId) {
                    window.gameEngine.removePlayer(message.playerId);
                    window.gameEngine.addRemotePlayer(
                        message.playerId,
                        message.x,
                        message.y,
                        message.avatarType
                    );
                }
                break;
        }
    }
    
    sendPlayerSpawn(x, y, avatarType) {
        this.sendMessage({
            type: 'player_spawn',
            playerId: this.playerId,
            x: x,
            y: y,
            avatarType: avatarType,
            timestamp: Date.now()
        });
    }
    
    sendPlayerMove(x, y, velocityX, velocityY) {
        this.sendMessage({
            type: 'player_move',
            playerId: this.playerId,
            x: x,
            y: y,
            velocityX: velocityX,
            velocityY: velocityY,
            timestamp: Date.now()
        });
    }
    
    sendAvatarChange(avatarType, x, y) {
        this.sendMessage({
            type: 'avatar_change',
            playerId: this.playerId,
            avatarType: avatarType,
            x: x,
            y: y,
            timestamp: Date.now()
        });
    }
    
    changeAvatar(avatarType) {
        if (window.gameEngine && window.gameEngine.localPlayer) {
            const currentX = window.gameEngine.localPlayer.x;
            const currentY = window.gameEngine.localPlayer.y;
            
            // Remove old avatar
            window.gameEngine.players.delete('local');
            
            // Create new avatar
            const newAvatar = window.avatarFactory.createAvatar(avatarType, 'local', currentX, currentY);
            window.gameEngine.localPlayer = newAvatar;
            window.gameEngine.players.set('local', newAvatar);
            
            // Notify other players
            this.sendAvatarChange(avatarType, currentX, currentY);
            
            // Hide selector
            document.getElementById('avatarSelector').classList.add('hidden');
            
            // Spawn related objects based on avatar type
            this.spawnAvatarObjects(avatarType, currentX, currentY);
        }
    }
    
    spawnAvatarObjects(avatarType, x, y) {
        if (!window.gameEngine) return;
        
        // Spawn objects specific to the avatar type
        switch (avatarType) {
            case 'pacman':
                // Spawn some dots around Pac-Man
                for (let i = 0; i < 10; i++) {
                    const dotX = x + (Math.random() - 0.5) * 200;
                    const dotY = y + (Math.random() - 0.5) * 200;
                    window.gameEngine.gameObjects.push(new PacDot(dotX, dotY));
                }
                break;
                
            case 'mario':
                // Spawn some pipes
                for (let i = 0; i < 3; i++) {
                    const pipeX = x + (Math.random() - 0.5) * 400;
                    const pipeY = y + 100;
                    window.gameEngine.gameObjects.push(new MarioPipe(pipeX, pipeY));
                }
                break;
                
            case 'sonic':
                // Spawn some rings
                for (let i = 0; i < 15; i++) {
                    const ringX = x + (Math.random() - 0.5) * 300;
                    const ringY = y + (Math.random() - 0.5) * 100;
                    window.gameEngine.gameObjects.push(new SonicRing(ringX, ringY));
                }
                break;
                
            case 'snake':
                // Spawn some food
                for (let i = 0; i < 8; i++) {
                    const foodX = Math.floor((x + (Math.random() - 0.5) * 400) / 20) * 20;
                    const foodY = Math.floor((y + (Math.random() - 0.5) * 400) / 20) * 20;
                    window.gameEngine.gameObjects.push(new SnakeFood(foodX, foodY));
                }
                break;
                
            case 'pong':
                // Spawn some pong balls
                for (let i = 0; i < 3; i++) {
                    const ballX = x + (Math.random() - 0.5) * 200;
                    const ballY = y + (Math.random() - 0.5) * 200;
                    window.gameEngine.gameObjects.push(new PongBall(ballX, ballY));
                }
                break;
                
            case 'tetris':
                // Could spawn some tetris-like blocks as obstacles
                break;
                
            case 'asteroid':
                // Could spawn some asteroids to avoid
                break;
                
            case 'frogger':
                // Could spawn cars and logs
                break;
                
            case 'centipede':
                // Could spawn mushrooms as obstacles
                break;
        }
    }
    
    updateConnectionStatus(status) {
        const statusElement = document.getElementById('connectionStatus');
        if (statusElement) {
            statusElement.textContent = status;
            
            // Color coding
            if (status.includes('Connected')) {
                statusElement.style.color = '#00ff00';
            } else if (status.includes('Connecting') || status.includes('Reconnecting')) {
                statusElement.style.color = '#ffff00';
            } else {
                statusElement.style.color = '#ff4444';
            }
        }
    }
    
    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        this.isConnected = false;
    }
}

// Create global multiplayer manager
window.multiplayerManager = new MultiplayerManager();