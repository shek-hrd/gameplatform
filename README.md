# Multiplayer Game Platform

A unique multiplayer online platform game where players can zoom into a large blue desk environment and control various classic 2D game avatars.

## Features

### Core Gameplay
- **Large Virtual Desk**: 10,000 x 6,000 pixel deep blue playing field
- **Zoom System**: Start completely zoomed out (1%), zoom to 10% on first click
- **Two-Click Spawn System**:
  1. First click: Zoom to clicked location (10% view)
  2. Second click: Spawn avatar at clicked location
- **Teleportation**: Left-click to teleport your avatar while maintaining momentum
- **Dynamic Zoom**: Mouse wheel to zoom in/out (1% to 200%)

### Avatar System
Choose from 10 classic 2D game avatars, each with unique behaviors:

1. **Ball** - Bounces around with physics, affected by gravity
2. **Pac-Man** - Moves around and spawns dots
3. **Mario** - Jumps around and spawns pipes
4. **Sonic** - Moves fast with trail effects and spawns rings
5. **Tetris Block** - Rotates and falls with random tetris shapes
6. **Snake Head** - Moves in segments and spawns food
7. **Frogger** - Hops around the platform
8. **Asteroid Ship** - Flies around with thrust and rotation
9. **Centipede** - Moves in segments horizontally
10. **Pong Paddle** - Moves up/down and spawns balls

### Multiplayer Features
- Real-time multiplayer with WebSocket connection
- See other players' avatars moving in real-time
- Bot players for demonstration when alone
- Local mode fallback if server unavailable

### Controls
- **First Click**: Zoom to location (10% view)
- **Second Click**: Spawn your avatar
- **Left Click**: Teleport avatar to cursor position
- **Right Click**: Open avatar selection menu
- **Mouse Wheel**: Zoom in/out
- **Space**: Toggle instructions
- **R**: Open avatar selector
- **F**: Toggle fullscreen
- **1-0**: Quick select avatars
- **Escape**: Close menus

## Installation & Setup

### Prerequisites
- Node.js 14.0.0 or higher
- A modern web browser

### Quick Start
1. Navigate to the gameplatform directory
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open your browser to `http://localhost:3000`

### Development Mode
The game includes debug features:
- Press F12 and type `toggleDebug()` in console for debug panel
- Performance monitoring with FPS display
- Error handling and recovery

## Technical Architecture

### Client-Side Components
- **GameEngine** (`js/gameEngine.js`): Core game loop, viewport management, physics
- **Avatars** (`js/avatars.js`): All avatar classes and game objects
- **Multiplayer** (`js/multiplayer.js`): WebSocket communication and bot simulation
- **Main** (`js/main.js`): Application initialization and UI management

### Server-Side
- **WebSocket Server** (`server.js`): Real-time multiplayer communication
- **HTTP Server**: Serves static files for development
- **Game State Management**: Tracks all connected players

### Key Features Implementation
- **Viewport System**: Efficient rendering of large world with camera controls
- **Physics Engine**: Basic collision detection and momentum preservation
- **Dynamic Object Spawning**: Avatar-specific objects appear based on selection
- **Smooth Animations**: Zoom transitions and avatar movements
- **Performance Optimization**: Object cleanup and efficient rendering

## Game Objects by Avatar

Each avatar spawns related objects from their classic games:

- **Pac-Man**: Yellow dots to collect
- **Mario**: Green pipes as obstacles
- **Sonic**: Golden rings in circular formation
- **Snake**: Red food blocks
- **Pong**: White bouncing balls
- **Tetris**: Various shaped blocks
- **Others**: Unique elements based on their original games

## Browser Compatibility
- Chrome/Chromium (recommended)
- Firefox
- Safari
- Edge

## Troubleshooting

### Connection Issues
- Game automatically falls back to local mode with bot players
- Check console for WebSocket connection status
- Server restart may be needed: `npm start`

### Performance
- Lower zoom levels improve performance
- Use `toggleDebug()` to monitor FPS
- Modern browsers required for optimal performance

### Controls Not Working
- Ensure canvas has focus (click on game area)
- Check browser console for JavaScript errors
- Refresh page if needed

## Future Enhancements
- More avatar types from classic arcade games
- Power-ups and collectibles
- Player scoring system
- Chat system
- Mobile touch controls
- Persistent world state
- Avatar customization

## License
MIT License - Feel free to modify and distribute.