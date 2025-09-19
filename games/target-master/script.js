class TargetMaster {
    constructor() {
        this.gameContainer = document.getElementById('gameContainer');
        this.crosshair = document.getElementById('crosshair');
        this.timerBar = document.getElementById('timerBar');
        this.gameOverScreen = document.getElementById('gameOverScreen');
        
        // Game state
        this.score = 0;
        this.hits = 0;
        this.shots = 0;
        this.level = 1;
        this.lives = 5;
        this.maxLives = 10; // Maximum lives cap
        this.lastExtraLifeScore = 0; // Track when last extra life was awarded
        this.targets = [];
        this.targetId = 0;
        this.gameRunning = false;
        this.timeLeft = 60; // seconds
        this.maxTime = 60;
        
        // Level configuration - more gradual difficulty progression
        this.levelConfig = {
            1: { targetCount: 3, spawnRate: 2500, targetSpeed: 0.8, targetLifetime: 5000 },
            2: { targetCount: 3, spawnRate: 2300, targetSpeed: 0.9, targetLifetime: 4700 },
            3: { targetCount: 4, spawnRate: 2100, targetSpeed: 1.0, targetLifetime: 4400 },
            4: { targetCount: 4, spawnRate: 1900, targetSpeed: 1.1, targetLifetime: 4100 },
            5: { targetCount: 5, spawnRate: 1700, targetSpeed: 1.2, targetLifetime: 3800 },
            6: { targetCount: 5, spawnRate: 1500, targetSpeed: 1.3, targetLifetime: 3500 },
            7: { targetCount: 6, spawnRate: 1300, targetSpeed: 1.4, targetLifetime: 3200 },
            8: { targetCount: 6, spawnRate: 1100, targetSpeed: 1.5, targetLifetime: 2900 },
            9: { targetCount: 7, spawnRate: 1000, targetSpeed: 1.6, targetLifetime: 2600 },
            10: { targetCount: 8, spawnRate: 900, targetSpeed: 1.7, targetLifetime: 2300 },
        };
        
        this.audioContext = null;
        
        // Background gradients for level changes
        this.backgroundGradients = [
            'linear-gradient(135deg, #1e3c72 0%, #2a5298 50%, #4facfe 100%)', // Default blue
            'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)', // Purple-pink
            'linear-gradient(135deg, #f093fb 0%, #f5576c 50%, #4facfe 100%)', // Pink-blue
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 50%, #4facfe 100%)', // Green-cyan
            'linear-gradient(135deg, #fa709a 0%, #fee140 50%, #4facfe 100%)', // Pink-yellow
            'linear-gradient(135deg, #a8edea 0%, #fed6e3 50%, #4facfe 100%)', // Mint-pink
            'linear-gradient(135deg, #ff9a9e 0%, #fecfef 50%, #fecfef 100%)', // Coral-pink
            'linear-gradient(135deg, #ffecd2 0%, #fcb69f 50%, #4facfe 100%)', // Peach
            'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 50%, #4facfe 100%)', // Purple-pink
            'linear-gradient(135deg, #fad0c4 0%, #ffd1ff 50%, #4facfe 100%)', // Warm pink
        ];
        
        this.audioContext = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.startGame();
    }

    setupEventListeners() {
        // Mouse movement for crosshair
        document.addEventListener('mousemove', (e) => {
            this.crosshair.style.left = e.clientX + 'px';
            this.crosshair.style.top = e.clientY + 'px';
        });

        // Click to shoot
        this.gameContainer.addEventListener('click', (e) => {
            if (this.gameRunning && e.target === this.gameContainer) {
                this.shoot(e.clientX, e.clientY);
            }
        });

        // Target clicks
        document.addEventListener('click', (e) => {
            if (e.target.closest('.target')) {
                const target = e.target.closest('.target');
                this.hitTarget(target, e.clientX, e.clientY);
                e.stopPropagation(); // Prevent the shoot event from firing
            }
        });

        // Enable audio context on first interaction
        document.addEventListener('click', () => {
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
        }, { once: true });
    }

    startGame() {
        this.gameRunning = true;
        this.score = 0;
        this.hits = 0;
        this.shots = 0;
        this.level = 1;
        this.lives = 5;
        this.lastExtraLifeScore = 0;
        this.timeLeft = this.maxTime;
        this.targets = [];
        
        this.updateUI();
        this.startTimer();
        this.startTargetSpawning();
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timeLeft -= 0.1;
            const percentage = (this.timeLeft / this.maxTime) * 100;
            this.timerBar.style.width = percentage + '%';
            
            if (this.timeLeft <= 0 || this.lives <= 0) {
                this.endGame();
            }
        }, 100);
    }

    startTargetSpawning() {
        const config = this.levelConfig[this.level] || this.levelConfig[8];
        
        this.spawnInterval = setInterval(() => {
            if (this.gameRunning && this.targets.length < config.targetCount) {
                this.spawnTarget();
            }
        }, config.spawnRate);
    }

    spawnTarget() {
        const target = document.createElement('div');
        target.className = 'target spawning';
        target.id = 'target-' + this.targetId++;
        
        // Random target type
        const targetTypes = ['normal', 'small', 'large'];
        const targetType = targetTypes[Math.floor(Math.random() * targetTypes.length)];
        
        const bullseye = document.createElement('div');
        bullseye.className = `target-bullseye ${targetType === 'small' ? 'target-small' : targetType === 'large' ? 'target-large' : ''}`;
        target.appendChild(bullseye);
        
        // Add warning overlay
        const warningOverlay = document.createElement('div');
        warningOverlay.className = 'target-warning-overlay';
        target.appendChild(warningOverlay);
        
        // Random position (avoiding edges)
        const margin = 100;
        const x = Math.random() * (window.innerWidth - 2 * margin) + margin;
        const y = Math.random() * (window.innerHeight - 2 * margin - 200) + margin + 100; // Avoid UI elements
        
        target.style.left = x + 'px';
        target.style.top = y + 'px';
        
        const targetData = {
            element: target,
            type: targetType,
            id: target.id,
            startX: x,
            startY: y,
            currentX: x,
            currentY: y,
            velocityX: (Math.random() - 0.5) * 2,
            velocityY: (Math.random() - 0.5) * 2,
            lifetime: this.levelConfig[this.level]?.targetLifetime || 2000,
            points: targetType === 'small' ? 150 : targetType === 'large' ? 75 : 100,
            spawnTime: Date.now(),
            warningStarted: false
        };
        
        this.gameContainer.appendChild(target);
        this.targets.push(targetData);
        
        // Remove spawning animation
        setTimeout(() => {
            target.classList.remove('spawning');
        }, 600);
        
        // Start movement
        this.animateTarget(targetData);
        
        // Auto-remove after lifetime and lose life
        setTimeout(() => {
            if (this.gameRunning && this.targets.find(t => t.id === targetData.id)) {
                this.loseLife(targetData.currentX + 40, targetData.currentY + 40);
                this.removeTarget(targetData.id);
            }
        }, targetData.lifetime);
    }

    animateTarget(targetData) {
        const config = this.levelConfig[this.level] || this.levelConfig[8];
        
        const animate = () => {
            if (!this.gameRunning || !document.getElementById(targetData.id)) {
                return;
            }
            
            // Update position
            targetData.currentX += targetData.velocityX * config.targetSpeed;
            targetData.currentY += targetData.velocityY * config.targetSpeed;
            
            // Bounce off walls
            const margin = 50;
            if (targetData.currentX <= margin || targetData.currentX >= window.innerWidth - margin - 80) {
                targetData.velocityX *= -1;
                targetData.currentX = Math.max(margin, Math.min(window.innerWidth - margin - 80, targetData.currentX));
            }
            if (targetData.currentY <= 120 || targetData.currentY >= window.innerHeight - margin - 80) {
                targetData.velocityY *= -1;
                targetData.currentY = Math.max(120, Math.min(window.innerHeight - margin - 80, targetData.currentY));
            }
            
            // Apply position
            targetData.element.style.left = targetData.currentX + 'px';
            targetData.element.style.top = targetData.currentY + 'px';
            
            // Update warning level based on remaining time
            this.updateTargetWarning(targetData);
            
            requestAnimationFrame(animate);
        };
        
        animate();
    }

    updateTargetWarning(targetData) {
        const currentTime = Date.now();
        const elapsedTime = currentTime - targetData.spawnTime;
        const remainingTime = targetData.lifetime - elapsedTime;
        
        // Start warning 4 seconds before disappearing
        const warningThreshold = 4000; // 4 seconds
        
        if (remainingTime <= warningThreshold) {
            const warningProgress = 1 - (remainingTime / warningThreshold); // 0 to 1
            
            // Apply smooth red overlay that gets redder over time - much more intense
            const warningOverlay = targetData.element.querySelector('.target-warning-overlay');
            if (warningOverlay) {
                // Exponential progression for faster red buildup
                const exponentialProgress = Math.pow(warningProgress, 0.5); // Square root for faster progression
                const opacity = Math.min(0.97, exponentialProgress * 0.97); // Max opacity of 97%
                const redIntensity = Math.min(255, 150 + (exponentialProgress * 105)); // Red from 150 to 255
                
                warningOverlay.style.opacity = opacity;
                warningOverlay.style.background = `radial-gradient(circle, transparent 0%, transparent 10%, rgba(${redIntensity}, 0, 0, ${opacity}) 100%)`;
            }
        } else {
            // Remove warning overlay when not in warning period
            const warningOverlay = targetData.element.querySelector('.target-warning-overlay');
            if (warningOverlay) {
                warningOverlay.style.opacity = '0';
            }
        }
    }

    shoot(x, y) {
        this.shots++;
        this.playSound('shoot');
        this.createMissEffect(x, y);
        this.updateUI();
    }

    hitTarget(targetElement, x, y) {
        const targetData = this.targets.find(t => t.element === targetElement);
        if (!targetData) return;
        
        this.shots++; // Count this as a shot
        this.hits++;
        this.score += targetData.points;
        
        // Play hit sound
        this.playSound('hit');
        
        // Create hit effect
        this.createHitEffect(x, y, targetData.points);
        
        // Remove target with animation
        targetElement.classList.add('hit');
        setTimeout(() => {
            this.removeTarget(targetData.id);
        }, 400);
        
        this.updateUI();
        this.checkExtraLife();
        this.checkLevelUp();
    }

    removeTarget(targetId) {
        const targetIndex = this.targets.findIndex(t => t.id === targetId);
        if (targetIndex !== -1) {
            const target = this.targets[targetIndex];
            if (target.element && target.element.parentNode) {
                target.element.parentNode.removeChild(target.element);
            }
            this.targets.splice(targetIndex, 1);
        }
    }

    createHitEffect(x, y, points) {
        const effect = document.createElement('div');
        effect.className = 'hit-effect';
        effect.textContent = '+' + points;
        effect.style.left = x + 'px';
        effect.style.top = y + 'px';
        
        this.gameContainer.appendChild(effect);
        
        setTimeout(() => {
            if (effect.parentNode) {
                effect.parentNode.removeChild(effect);
            }
        }, 1000);
    }

    createMissEffect(x, y) {
        const effect = document.createElement('div');
        effect.className = 'miss-effect';
        effect.style.left = (x - 15) + 'px';
        effect.style.top = (y - 15) + 'px';
        
        this.gameContainer.appendChild(effect);
        
        setTimeout(() => {
            if (effect.parentNode) {
                effect.parentNode.removeChild(effect);
            }
        }, 500);
    }

    playSound(type) {
        if (!this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        if (type === 'hit') {
            // High-pitched ding for hits
            oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.1);
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.2);
        } else if (type === 'shoot') {
            // Quick pop for shooting
            oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
            oscillator.type = 'square';
            gainNode.gain.setValueAtTime(0.1, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.05);
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.05);
        } else if (type === 'death') {
            // Low-pitched death sound
            oscillator.frequency.setValueAtTime(150, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(80, this.audioContext.currentTime + 0.3);
            oscillator.type = 'sawtooth';
            gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.4);
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.4);
        } else if (type === 'extraLife') {
            // Happy ascending sound for extra life
            oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(800, this.audioContext.currentTime + 0.2);
            oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.4);
            oscillator.type = 'sine';
            gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + 0.5);
        }
    }

    loseLife(x, y) {
        this.lives--;
        this.playSound('death');
        this.createDeathIndicator(x, y);
        this.updateUI();
        
        // Flash lives indicator
        const livesElement = document.getElementById('livesValue');
        livesElement.classList.add('lives-indicator');
        setTimeout(() => {
            livesElement.classList.remove('lives-indicator');
        }, 300);
    }

    checkExtraLife() {
        const extraLifeThreshold = Math.floor(this.score / 10000) * 10000;
        if (extraLifeThreshold > this.lastExtraLifeScore && this.lives < this.maxLives) {
            this.lives++;
            this.lastExtraLifeScore = extraLifeThreshold;
            this.createExtraLifeIndicator();
            this.playSound('extraLife');
            this.updateUI();
        }
    }

    checkLevelUp() {
        const requiredScore = this.level * 750; // Slightly higher score requirement for more gradual progression
        if (this.score >= requiredScore && this.level < 10) {
            this.level++;
            this.timeLeft += 8; // Smaller bonus time for more balanced gameplay
            this.updateUI();
            
            // Restart spawning with new level config
            clearInterval(this.spawnInterval);
            this.startTargetSpawning();
            
            // Show level up message
            this.showLevelUpMessage();
            
            // Change background color
            this.changeBackgroundColor();
        }
    }

    showLevelUpMessage() {
        const message = document.createElement('div');
        message.className = 'hit-effect';
        message.textContent = `LEVEL ${this.level}!`;
        message.style.left = '50%';
        message.style.top = '50%';
        message.style.transform = 'translate(-50%, -50%)';
        message.style.fontSize = '36px';
        message.style.color = '#ffa502';
        
        this.gameContainer.appendChild(message);
        
        setTimeout(() => {
            if (message.parentNode) {
                message.parentNode.removeChild(message);
            }
        }, 1000);
    }

    changeBackgroundColor() {
        // Pick a random background gradient (excluding the current one)
        const randomIndex = Math.floor(Math.random() * this.backgroundGradients.length);
        const newGradient = this.backgroundGradients[randomIndex];
        
        // Apply to body with smooth transition
        document.body.style.transition = 'background 1s ease-in-out';
        document.body.style.background = newGradient;
    }

    createDeathIndicator(x, y) {
        const indicator = document.createElement('div');
        indicator.className = 'death-indicator';
        indicator.textContent = '💀 LIFE LOST!';
        indicator.style.left = x + 'px';
        indicator.style.top = y + 'px';
        indicator.style.transform = 'translate(-50%, -50%)';
        
        this.gameContainer.appendChild(indicator);
        
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.parentNode.removeChild(indicator);
            }
        }, 1500);
    }

    createExtraLifeIndicator() {
        const indicator = document.createElement('div');
        indicator.className = 'extra-life-indicator';
        indicator.textContent = '❤️ EXTRA LIFE!';
        indicator.style.left = '50%';
        indicator.style.top = '40%';
        indicator.style.transform = 'translate(-50%, -50%)';
        
        this.gameContainer.appendChild(indicator);
        
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.parentNode.removeChild(indicator);
            }
        }, 2000);
    }

    updateUI() {
        document.getElementById('scoreValue').textContent = this.score;
        document.getElementById('hitsValue').textContent = this.hits;
        document.getElementById('levelValue').textContent = this.level;
        document.getElementById('levelIndicator').textContent = `Level ${this.level}`;
        document.getElementById('livesValue').textContent = this.lives;
        
        const accuracy = this.shots > 0 ? Math.min(100, Math.round((this.hits / this.shots) * 100)) : 0;
        document.getElementById('accuracyValue').textContent = accuracy + '%';
    }

    endGame() {
        this.gameRunning = false;
        clearInterval(this.timerInterval);
        clearInterval(this.spawnInterval);
        
        // Remove all targets
        this.targets.forEach(target => {
            if (target.element && target.element.parentNode) {
                target.element.parentNode.removeChild(target.element);
            }
        });
        this.targets = [];
        
        // Show game over screen
        const accuracy = this.shots > 0 ? Math.min(100, Math.round((this.hits / this.shots) * 100)) : 0;
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalAccuracy').textContent = accuracy + '%';
        document.getElementById('finalLevel').textContent = this.level;
        
        this.gameOverScreen.style.display = 'flex';
    }

    restart() {
        this.gameOverScreen.style.display = 'none';
        clearInterval(this.timerInterval);
        clearInterval(this.spawnInterval);
        
        // Remove all targets
        this.targets.forEach(target => {
            if (target.element && target.element.parentNode) {
                target.element.parentNode.removeChild(target.element);
            }
        });
        this.targets = [];
        
        this.startGame();
    }
}

// Global game instance
let game;

// Start the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    game = new TargetMaster();
});
