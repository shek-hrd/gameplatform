const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const fs = require('fs');

// Create HTTP server for serving files
const server = http.createServer((req, res) => {
    // Simple file server for development
    let filePath = path.join(__dirname, req.url === '/' ? '/index.html' : req.url);
    
    // Security: prevent directory traversal
    if (filePath.indexOf(__dirname) !== 0) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }
    
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end('Not Found');
            return;
        }
        
        // Set content type based on file extension
        const ext = path.extname(filePath);
        const contentTypes = {
            '.html': 'text/html',
            '.css': 'text/css',
            '.js': 'text/javascript',
            '.json': 'application/json'
        };
        
        res.writeHead(200, {'Content-Type': contentTypes[ext] || 'text/plain'});
        res.end(data);
    });
});

// Create WebSocket server
const wss = new WebSocket.Server({ 
    port: 3001,
    perMessageDeflate: false 
});

// Game state
const gameState = {
    players: new Map(),
    gameObjects: new Map()
};

// Broadcast to all connected clients
function broadcast(data, excludeClient = null) {
    const message = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client !== excludeClient && client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

// Handle WebSocket connections
wss.on('connection', (ws) => {
    console.log('New player connected');
    
    ws.on('message', (data) => {
        try {
            const message = JSON.parse(data);
            handleMessage(ws, message);
        } catch (error) {
            console.error('Invalid message format:', error);
        }
    });
    
    ws.on('close', () => {
        // Find and remove the player
        for (let [playerId, playerData] of gameState.players.entries()) {
            if (playerData.ws === ws) {
                gameState.players.delete(playerId);
                console.log(`Player ${playerId} disconnected`);
                
                // Notify other players
                broadcast({
                    type: 'player_left',
                    playerId: playerId
                }, ws);
                break;
            }
        }
    });
    
    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
    });
});

function handleMessage(ws, message) {
    switch (message.type) {
        case 'connect':
            handlePlayerConnect(ws, message);
            break;
            
        case 'player_spawn':
            handlePlayerSpawn(ws, message);
            break;
            
        case 'player_move':
            handlePlayerMove(ws, message);
            break;
            
        case 'avatar_change':
            handleAvatarChange(ws, message);
            break;
            
        default:
            console.warn('Unknown message type:', message.type);
    }
}

function handlePlayerConnect(ws, message) {
    const playerId = message.playerId;
    
    // Store player data
    gameState.players.set(playerId, {
        ws: ws,
        playerId: playerId,
        x: 0,
        y: 0,
        avatarType: 'ball',
        lastUpdate: Date.now()
    });
    
    console.log(`Player ${playerId} joined the game`);
    
    // Send current game state to new player
    for (let [existingPlayerId, playerData] of gameState.players.entries()) {
        if (existingPlayerId !== playerId) {
            ws.send(JSON.stringify({
                type: 'player_joined',
                playerId: existingPlayerId,
                x: playerData.x,
                y: playerData.y,
                avatarType: playerData.avatarType
            }));
        }
    }
}

function handlePlayerSpawn(ws, message) {
    const playerData = gameState.players.get(message.playerId);
    if (playerData) {
        playerData.x = message.x;
        playerData.y = message.y;
        playerData.avatarType = message.avatarType;
        playerData.lastUpdate = Date.now();
        
        // Notify other players
        broadcast({
            type: 'player_joined',
            playerId: message.playerId,
            x: message.x,
            y: message.y,
            avatarType: message.avatarType
        }, ws);
    }
}

function handlePlayerMove(ws, message) {
    const playerData = gameState.players.get(message.playerId);
    if (playerData) {
        playerData.x = message.x;
        playerData.y = message.y;
        playerData.velocityX = message.velocityX;
        playerData.velocityY = message.velocityY;
        playerData.lastUpdate = Date.now();
        
        // Notify other players
        broadcast({
            type: 'player_moved',
            playerId: message.playerId,
            x: message.x,
            y: message.y,
            velocityX: message.velocityX,
            velocityY: message.velocityY
        }, ws);
    }
}

function handleAvatarChange(ws, message) {
    const playerData = gameState.players.get(message.playerId);
    if (playerData) {
        playerData.avatarType = message.avatarType;
        playerData.x = message.x;
        playerData.y = message.y;
        playerData.lastUpdate = Date.now();
        
        // Notify other players
        broadcast({
            type: 'avatar_changed',
            playerId: message.playerId,
            avatarType: message.avatarType,
            x: message.x,
            y: message.y
        }, ws);
    }
}

// Cleanup inactive players
setInterval(() => {
    const now = Date.now();
    const timeout = 30000; // 30 seconds
    
    for (let [playerId, playerData] of gameState.players.entries()) {
        if (now - playerData.lastUpdate > timeout) {
            console.log(`Removing inactive player: ${playerId}`);
            gameState.players.delete(playerId);
            
            broadcast({
                type: 'player_left',
                playerId: playerId
            });
        }
    }
}, 10000); // Check every 10 seconds

// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🎮 Game Platform Server running on port ${PORT}`);
    console.log(`📡 WebSocket server running on port 3001`);
    console.log(`🌐 Open http://localhost:${PORT} to play`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    
    // Close all WebSocket connections
    wss.clients.forEach(client => {
        client.close();
    });
    
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});

// Error handling
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});