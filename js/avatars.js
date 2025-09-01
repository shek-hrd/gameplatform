// Base Avatar class
class Avatar {
    constructor(playerId, x, y) {
        this.playerId = playerId;
        this.x = x;
        this.y = y;
        this.velocityX = 0;
        this.velocityY = 0;
        this.size = 20;
        this.color = '#ff0000';
        this.type = 'generic';
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        // Basic physics - to be overridden by specific avatars
    }
    
    render(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size/2, this.y - this.size/2, this.size, this.size);
    }
}

// Ball Avatar - bounces around
class BallAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 15;
        this.color = '#ff4444';
        this.type = 'ball';
        this.bounce = 0.8;
        this.friction = 0.99;
        this.gravity = 0.3;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        // Apply gravity
        this.velocityY += this.gravity;
        
        // Apply friction
        this.velocityX *= this.friction;
        this.velocityY *= 0.999; // Less friction on Y to maintain bouncing
        
        // Update position
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        // Bounce off walls
        if (this.x - this.size/2 <= 0) {
            this.x = this.size/2;
            this.velocityX = -this.velocityX * this.bounce;
        }
        if (this.x + this.size/2 >= worldWidth) {
            this.x = worldWidth - this.size/2;
            this.velocityX = -this.velocityX * this.bounce;
        }
        if (this.y - this.size/2 <= 0) {
            this.y = this.size/2;
            this.velocityY = -this.velocityY * this.bounce;
        }
        if (this.y + this.size/2 >= worldHeight) {
            this.y = worldHeight - this.size/2;
            this.velocityY = -this.velocityY * this.bounce;
        }
    }
    
    render(ctx) {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size/2, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw highlight
        ctx.fillStyle = '#ffaaaa';
        ctx.beginPath();
        ctx.arc(this.x - 3, this.y - 3, this.size/4, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Pac-Man Avatar
class PacManAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 18;
        this.color = '#ffff00';
        this.type = 'pacman';
        this.mouthAngle = 0;
        this.direction = 0; // 0: right, 1: down, 2: left, 3: up
        this.speed = 2;
        this.animationTime = 0;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        this.animationTime += deltaTime * 0.01;
        this.mouthAngle = Math.sin(this.animationTime * 0.3) * 0.5 + 0.5;
        
        // Simple movement pattern
        if (Math.random() < 0.01) {
            this.direction = Math.floor(Math.random() * 4);
        }
        
        const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        const [dx, dy] = directions[this.direction];
        
        this.x += dx * this.speed;
        this.y += dy * this.speed;
        
        // Wrap around edges
        if (this.x < 0) this.x = worldWidth;
        if (this.x > worldWidth) this.x = 0;
        if (this.y < 0) this.y = worldHeight;
        if (this.y > worldHeight) this.y = 0;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.direction * Math.PI / 2);
        
        // Draw Pac-Man body
        ctx.fillStyle = this.color;
        ctx.beginPath();
        const mouthSize = this.mouthAngle * Math.PI / 3;
        ctx.arc(0, 0, this.size/2, mouthSize, 2 * Math.PI - mouthSize);
        ctx.lineTo(0, 0);
        ctx.fill();
        
        ctx.restore();
        
        // Add some dots around if this is the local player
        if (this.playerId === 'local') {
            this.spawnDots(ctx);
        }
    }
    
    spawnDots(ctx) {
        // Spawn small dots behind Pac-Man occasionally
        if (Math.random() < 0.1) {
            window.gameEngine.gameObjects.push(new PacDot(this.x - 20, this.y));
        }
    }
}

// Mario Avatar
class MarioAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 16;
        this.color = '#ff0000';
        this.type = 'mario';
        this.isJumping = false;
        this.jumpVelocity = -8;
        this.gravity = 0.4;
        this.speed = 3;
        this.groundY = y;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        // Simple jump pattern
        if (!this.isJumping && Math.random() < 0.02) {
            this.velocityY = this.jumpVelocity;
            this.isJumping = true;
        }
        
        // Apply gravity
        this.velocityY += this.gravity;
        this.y += this.velocityY;
        
        // Ground collision
        if (this.y >= this.groundY) {
            this.y = this.groundY;
            this.velocityY = 0;
            this.isJumping = false;
        }
        
        // Move horizontally
        this.x += this.speed;
        if (this.x > worldWidth) this.x = 0;
        
        // Spawn pipes occasionally
        if (Math.random() < 0.005) {
            window.gameEngine.gameObjects.push(new MarioPipe(this.x + 100, this.groundY));
        }
    }
    
    render(ctx) {
        // Draw Mario (simplified)
        ctx.fillStyle = '#ff0000'; // Hat
        ctx.fillRect(this.x - 6, this.y - 12, 12, 6);
        
        ctx.fillStyle = '#ffddaa'; // Face
        ctx.fillRect(this.x - 4, this.y - 6, 8, 6);
        
        ctx.fillStyle = '#0000ff'; // Body
        ctx.fillRect(this.x - 5, this.y, 10, 8);
        
        ctx.fillStyle = '#654321'; // Legs
        ctx.fillRect(this.x - 3, this.y + 8, 2, 4);
        ctx.fillRect(this.x + 1, this.y + 8, 2, 4);
    }
}

// Sonic Avatar
class SonicAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 14;
        this.color = '#0066ff';
        this.type = 'sonic';
        this.speed = 5;
        this.trailPositions = [];
        this.animationTime = 0;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        this.animationTime += deltaTime * 0.001;
        
        // Fast horizontal movement
        this.x += this.speed;
        this.y += Math.sin(this.animationTime * 2) * 0.5; // Slight vertical bob
        
        // Wrap around
        if (this.x > worldWidth) this.x = 0;
        
        // Trail effect
        this.trailPositions.push({x: this.x, y: this.y, life: 1.0});
        if (this.trailPositions.length > 10) {
            this.trailPositions.shift();
        }
        
        // Update trail
        this.trailPositions.forEach(pos => pos.life -= 0.1);
        
        // Spawn rings occasionally
        if (Math.random() < 0.02) {
            window.gameEngine.gameObjects.push(new SonicRing(this.x - 30, this.y));
        }
    }
    
    render(ctx) {
        // Draw trail
        this.trailPositions.forEach((pos, index) => {
            ctx.fillStyle = `rgba(0, 102, 255, ${pos.life * 0.5})`;
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, this.size/2 * pos.life, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // Draw Sonic
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size/2, 0, Math.PI * 2);
        ctx.fill();
        
        // Spikes
        ctx.fillStyle = '#004499';
        for (let i = 0; i < 3; i++) {
            const angle = (i * Math.PI * 2 / 3) - Math.PI/2;
            const x = this.x + Math.cos(angle) * this.size/2;
            const y = this.y + Math.sin(angle) * this.size/2;
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// Tetris Block Avatar
class TetrisAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 16;
        this.color = '#ff00ff';
        this.type = 'tetris';
        this.shape = this.generateRandomShape();
        this.rotationAngle = 0;
        this.fallSpeed = 1;
    }
    
    generateRandomShape() {
        const shapes = [
            [[1,1,1,1]], // I
            [[1,1],[1,1]], // O
            [[0,1,0],[1,1,1]], // T
            [[1,0],[1,0],[1,1]], // L
            [[0,1],[0,1],[1,1]], // J
            [[1,1,0],[0,1,1]], // S
            [[0,1,1],[1,1,0]]  // Z
        ];
        return shapes[Math.floor(Math.random() * shapes.length)];
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        // Slow fall
        this.y += this.fallSpeed;
        
        // Rotate occasionally
        if (Math.random() < 0.01) {
            this.rotationAngle += Math.PI / 2;
        }
        
        // Reset when reaching bottom
        if (this.y > worldHeight - 50) {
            this.y = 0;
            this.x = Math.random() * worldWidth;
            this.shape = this.generateRandomShape();
        }
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotationAngle);
        
        ctx.fillStyle = this.color;
        for (let row = 0; row < this.shape.length; row++) {
            for (let col = 0; col < this.shape[row].length; col++) {
                if (this.shape[row][col]) {
                    ctx.fillRect(col * this.size - this.size, row * this.size - this.size, this.size - 1, this.size - 1);
                }
            }
        }
        
        ctx.restore();
    }
}

// Snake Avatar
class SnakeAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 12;
        this.color = '#00ff00';
        this.type = 'snake';
        this.segments = [{x: x, y: y}];
        this.direction = {x: 1, y: 0};
        this.moveCounter = 0;
        this.gridSize = 20;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        this.moveCounter += deltaTime;
        
        if (this.moveCounter > 200) { // Move every 200ms
            this.moveCounter = 0;
            
            // Change direction randomly
            if (Math.random() < 0.1) {
                const directions = [{x:1,y:0}, {x:-1,y:0}, {x:0,y:1}, {x:0,y:-1}];
                this.direction = directions[Math.floor(Math.random() * 4)];
            }
            
            // Move head
            const head = this.segments[0];
            const newHead = {
                x: head.x + this.direction.x * this.gridSize,
                y: head.y + this.direction.y * this.gridSize
            };
            
            // Wrap around edges
            if (newHead.x < 0) newHead.x = worldWidth;
            if (newHead.x > worldWidth) newHead.x = 0;
            if (newHead.y < 0) newHead.y = worldHeight;
            if (newHead.y > worldHeight) newHead.y = 0;
            
            this.segments.unshift(newHead);
            
            // Remove tail (unless growing)
            if (this.segments.length > 5) {
                this.segments.pop();
            }
            
            // Update position to head
            this.x = newHead.x;
            this.y = newHead.y;
            
            // Spawn food occasionally
            if (Math.random() < 0.05) {
                window.gameEngine.gameObjects.push(new SnakeFood(
                    Math.floor(Math.random() * worldWidth / this.gridSize) * this.gridSize,
                    Math.floor(Math.random() * worldHeight / this.gridSize) * this.gridSize
                ));
            }
        }
    }
    
    render(ctx) {
        // Draw snake segments
        this.segments.forEach((segment, index) => {
            ctx.fillStyle = index === 0 ? '#00ff00' : '#00cc00'; // Head brighter
            ctx.fillRect(segment.x, segment.y, this.size, this.size);
            
            if (index === 0) {
                // Draw eyes
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(segment.x + 2, segment.y + 2, 2, 2);
                ctx.fillRect(segment.x + 8, segment.y + 2, 2, 2);
            }
        });
    }
}

// Additional avatar classes following similar patterns...
class FroggerAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 14;
        this.color = '#00ff00';
        this.type = 'frogger';
        this.hopTimer = 0;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        this.hopTimer += deltaTime;
        
        if (this.hopTimer > 1000) { // Hop every second
            this.hopTimer = 0;
            this.velocityY = -5;
            this.velocityX = (Math.random() - 0.5) * 4;
        }
        
        this.velocityY += 0.2; // Gravity
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        // Ground collision
        if (this.y > worldHeight - 20) {
            this.y = worldHeight - 20;
            this.velocityY = 0;
        }
        
        // Side boundaries
        if (this.x < 0 || this.x > worldWidth) {
            this.velocityX = -this.velocityX;
            this.x = Math.max(0, Math.min(worldWidth, this.x));
        }
    }
    
    render(ctx) {
        // Simple frog
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - 6, this.y - 6, 12, 10);
        
        // Eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x - 3, this.y - 3, 2, 0, Math.PI * 2);
        ctx.arc(this.x + 3, this.y - 3, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

class AsteroidShipAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 12;
        this.color = '#ffffff';
        this.type = 'asteroid';
        this.angle = 0;
        this.thrust = false;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        // Rotate
        this.angle += 0.02;
        
        // Thrust occasionally
        if (Math.random() < 0.1) {
            this.thrust = !this.thrust;
        }
        
        if (this.thrust) {
            this.velocityX += Math.cos(this.angle) * 0.2;
            this.velocityY += Math.sin(this.angle) * 0.2;
        }
        
        // Apply momentum and friction
        this.x += this.velocityX;
        this.y += this.velocityY;
        this.velocityX *= 0.99;
        this.velocityY *= 0.99;
        
        // Wrap around edges
        if (this.x < 0) this.x = worldWidth;
        if (this.x > worldWidth) this.x = 0;
        if (this.y < 0) this.y = worldHeight;
        if (this.y > worldHeight) this.y = 0;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // Draw ship
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, -4);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4);
        ctx.closePath();
        ctx.stroke();
        
        // Thrust trail
        if (this.thrust) {
            ctx.strokeStyle = '#ff6600';
            ctx.beginPath();
            ctx.moveTo(-2, 0);
            ctx.lineTo(-8, 0);
            ctx.stroke();
        }
        
        ctx.restore();
    }
}

class CentipedeAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.size = 8;
        this.color = '#ff00ff';
        this.type = 'centipede';
        this.segments = [];
        this.direction = 1;
        this.dropDown = false;
        
        // Create segments
        for (let i = 0; i < 8; i++) {
            this.segments.push({x: x - i * 10, y: y});
        }
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        const head = this.segments[0];
        
        // Move horizontally
        head.x += this.direction * 2;
        
        // Check boundaries and drop down
        if (head.x <= 0 || head.x >= worldWidth) {
            this.direction *= -1;
            this.segments.forEach(segment => segment.y += 20);
        }
        
        // Follow the leader movement
        for (let i = 1; i < this.segments.length; i++) {
            const prev = this.segments[i - 1];
            const curr = this.segments[i];
            const dx = prev.x - curr.x;
            const dy = prev.y - curr.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > 12) {
                curr.x += (dx / dist) * 8;
                curr.y += (dy / dist) * 8;
            }
        }
        
        this.x = head.x;
        this.y = head.y;
        
        // Wrap vertically
        if (head.y > worldHeight) {
            this.segments.forEach(segment => segment.y = 0);
        }
    }
    
    render(ctx) {
        this.segments.forEach((segment, index) => {
            const alpha = (this.segments.length - index) / this.segments.length;
            ctx.fillStyle = `rgba(255, 0, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(segment.x, segment.y, this.size/2, 0, Math.PI * 2);
            ctx.fill();
        });
    }
}

class PongPaddleAvatar extends Avatar {
    constructor(playerId, x, y) {
        super(playerId, x, y);
        this.width = 12;
        this.height = 40;
        this.color = '#ffffff';
        this.type = 'pong';
        this.direction = 1;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        // Move up and down
        this.y += this.direction * 3;
        
        if (this.y <= this.height/2 || this.y >= worldHeight - this.height/2) {
            this.direction *= -1;
        }
        
        // Spawn ball occasionally
        if (Math.random() < 0.01) {
            window.gameEngine.gameObjects.push(new PongBall(this.x + 30, this.y));
        }
    }
    
    render(ctx) {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.width/2, this.y - this.height/2, this.width, this.height);
    }
}

// Game Objects (collectibles, obstacles, etc.)
class PacDot {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 3;
        this.life = 5000; // 5 seconds
    }
    
    update(deltaTime) {
        this.life -= deltaTime;
        return this.life > 0;
    }
    
    render(ctx) {
        ctx.fillStyle = '#ffff99';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class MarioPipe {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 60;
        this.life = 10000;
    }
    
    update(deltaTime) {
        this.life -= deltaTime;
        return this.life > 0;
    }
    
    render(ctx) {
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(this.x, this.y - this.height, this.width, this.height);
        ctx.fillStyle = '#008800';
        ctx.fillRect(this.x, this.y - this.height, this.width, 10);
    }
}

class SonicRing {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 8;
        this.life = 8000;
        this.rotation = 0;
    }
    
    update(deltaTime) {
        this.life -= deltaTime;
        this.rotation += 0.1;
        return this.life > 0;
    }
    
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.strokeStyle = '#ffff00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

class SnakeFood {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 8;
        this.life = 15000;
    }
    
    update(deltaTime) {
        this.life -= deltaTime;
        return this.life > 0;
    }
    
    render(ctx) {
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(this.x, this.y, this.size, this.size);
    }
}

class PongBall {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.velocityX = 3;
        this.velocityY = 2;
        this.size = 6;
        this.life = 10000;
    }
    
    update(deltaTime, worldWidth, worldHeight) {
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        if (this.y <= 0 || this.y >= worldHeight) {
            this.velocityY *= -1;
        }
        
        if (this.x <= 0 || this.x >= worldWidth) {
            this.velocityX *= -1;
        }
        
        this.life -= deltaTime;
        return this.life > 0;
    }
    
    render(ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size/2, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Avatar Factory
class AvatarFactory {
    constructor() {
        this.avatarTypes = {
            'ball': BallAvatar,
            'pacman': PacManAvatar,
            'mario': MarioAvatar,
            'sonic': SonicAvatar,
            'tetris': TetrisAvatar,
            'snake': SnakeAvatar,
            'frogger': FroggerAvatar,
            'asteroid': AsteroidShipAvatar,
            'centipede': CentipedeAvatar,
            'pong': PongPaddleAvatar
        };
    }
    
    createAvatar(type, playerId, x, y) {
        const AvatarClass = this.avatarTypes[type] || BallAvatar;
        return new AvatarClass(playerId, x, y);
    }
    
    getAvailableTypes() {
        return Object.keys(this.avatarTypes);
    }
}

// Global avatar factory instance
window.avatarFactory = new AvatarFactory();