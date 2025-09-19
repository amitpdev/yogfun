class FruitSymphony {
    constructor() {
        this.gameContainer = document.getElementById('gameContainer');
        this.fruits = [];
        this.fruitId = 0;
        this.audioContext = null;
        
        // Fruit counts
        this.fruitCounts = {
            banana: 0,
            watermelon: 0,
            apple: 0,
            pear: 0
        };
        
        // Fruit types configuration
        this.fruitTypes = {
            banana: {
                emoji: '🍌',
                unlockThreshold: 0,
                unlocked: true,
                nextFruit: 'watermelon'
            },
            watermelon: {
                emoji: '🍉',
                unlockThreshold: 50,
                unlocked: false,
                nextFruit: 'apple'
            },
            apple: {
                emoji: '🍎',
                unlockThreshold: 50,
                unlocked: false,
                nextFruit: 'pear'
            },
            pear: {
                emoji: '🍐',
                unlockThreshold: 50,
                unlocked: false,
                nextFruit: null
            }
        };
        
        this.sounds = this.createSounds();
        this.init();
    }

    createSounds() {
        return {
            // Banana sounds - original musical notes
            banana: [
                { type: 'sine', freq: 440, duration: 0.2 }, // A4
                { type: 'sine', freq: 523, duration: 0.25 }, // C5
                { type: 'sine', freq: 659, duration: 0.2 }, // E5
                { type: 'sine', freq: 784, duration: 0.15 }, // G5
                { type: 'sine', freq: 880, duration: 0.3 }, // A5
                { type: 'sine', freq: 1047, duration: 0.2 }, // C6
                { type: 'sine', freq: 1319, duration: 0.25 }, // E6
                { type: 'sine', freq: 1568, duration: 0.15 }, // G6
            ],
            // Watermelon sounds - drum-like
            watermelon: [
                { type: 'triangle', freq: 80, duration: 0.3 }, // Deep kick
                { type: 'sawtooth', freq: 120, duration: 0.25 }, // Snare-like
                { type: 'triangle', freq: 100, duration: 0.35 }, // Tom
                { type: 'sawtooth', freq: 150, duration: 0.2 }, // Hi-hat like
                { type: 'triangle', freq: 90, duration: 0.4 }, // Bass drum
                { type: 'sawtooth', freq: 200, duration: 0.15 }, // Cymbal-like
                { type: 'triangle', freq: 110, duration: 0.3 }, // Floor tom
                { type: 'sawtooth', freq: 180, duration: 0.2 }, // Crash-like
            ],
            // Apple sounds - bass guitar-like
            apple: [
                { type: 'sawtooth', freq: 82, duration: 0.5 }, // E2 bass
                { type: 'sawtooth', freq: 110, duration: 0.4 }, // A2 bass
                { type: 'sawtooth', freq: 147, duration: 0.45 }, // D3 bass
                { type: 'sawtooth', freq: 196, duration: 0.35 }, // G3 bass
                { type: 'sawtooth', freq: 123, duration: 0.5 }, // B2 bass
                { type: 'sawtooth', freq: 165, duration: 0.4 }, // E3 bass
                { type: 'sawtooth', freq: 98, duration: 0.6 }, // G2 bass
                { type: 'sawtooth', freq: 131, duration: 0.45 }, // C3 bass
            ],
            // Pear sounds - flute-like
            pear: [
                { type: 'sine', freq: 523, duration: 0.6 }, // C5 flute
                { type: 'sine', freq: 587, duration: 0.5 }, // D5 flute
                { type: 'sine', freq: 659, duration: 0.55 }, // E5 flute
                { type: 'sine', freq: 698, duration: 0.4 }, // F5 flute
                { type: 'sine', freq: 784, duration: 0.6 }, // G5 flute
                { type: 'sine', freq: 880, duration: 0.5 }, // A5 flute
                { type: 'sine', freq: 988, duration: 0.45 }, // B5 flute
                { type: 'sine', freq: 1047, duration: 0.6 }, // C6 flute
            ]
        };
    }

    playSound(fruitType, index) {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        const soundData = this.sounds[fruitType][index % this.sounds[fruitType].length];
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.setValueAtTime(soundData.freq, this.audioContext.currentTime);
        oscillator.type = soundData.type;

        // Different envelope for different fruit types
        let maxGain = 0.3;
        if (fruitType === 'watermelon') maxGain = 0.4; // Drums louder
        if (fruitType === 'apple') maxGain = 0.5; // Bass louder
        if (fruitType === 'pear') maxGain = 0.25; // Flute softer

        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(maxGain, this.audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + soundData.duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + soundData.duration);
    }

    createFruit(fruitType, x = null, y = null, isFirst = false) {
        const fruit = document.createElement('div');
        fruit.className = 'fruit';
        fruit.innerHTML = this.fruitTypes[fruitType].emoji;
        
        const fruitData = {
            id: this.fruitId++,
            element: fruit,
            clicks: 0,
            maxClicks: 5,
            type: fruitType,
            soundIndex: this.fruits.filter(f => f.type === fruitType).length
        };

        // Position the fruit
        if (isFirst) {
            x = window.innerWidth / 2 - 40;
            y = window.innerHeight / 2 - 40;
        } else if (x === null || y === null) {
            const margin = 100;
            x = Math.random() * (window.innerWidth - 2 * margin) + margin;
            y = Math.random() * (window.innerHeight - 2 * margin) + margin;
        }

        fruit.style.left = x + 'px';
        fruit.style.top = y + 'px';

        // Add click counter
        const counter = document.createElement('div');
        counter.className = 'click-counter';
        counter.textContent = `${fruitData.clicks}/${fruitData.maxClicks}`;
        fruit.appendChild(counter);

        // Add click event listener
        fruit.addEventListener('click', (e) => {
            e.preventDefault();
            this.handleFruitClick(fruitData);
        });

        // Add spawning animation for new fruits
        if (!isFirst) {
            fruit.classList.add('spawning');
            setTimeout(() => {
                fruit.classList.remove('spawning');
            }, 800);
        }

        this.gameContainer.appendChild(fruit);
        this.fruits.push(fruitData);

        return fruitData;
    }

    handleFruitClick(fruitData) {
        // Play sound
        this.playSound(fruitData.type, fruitData.soundIndex);
        
        // Increment clicks
        fruitData.clicks++;
        
        // Update counter display
        const counter = fruitData.element.querySelector('.click-counter');
        counter.textContent = `${fruitData.clicks}/${fruitData.maxClicks}`;
        
        // Add click animation
        fruitData.element.style.transform = 'scale(0.8)';
        setTimeout(() => {
            fruitData.element.style.transform = '';
        }, 100);

        // Check if we need to spawn a new fruit
        if (fruitData.clicks >= fruitData.maxClicks) {
            this.spawnNewFruit(fruitData);
            fruitData.clicks = 0;
            counter.textContent = `${fruitData.clicks}/${fruitData.maxClicks}`;
            
            // Increment fruit count
            this.fruitCounts[fruitData.type]++;
            this.updateFruitCounter();
            this.checkUnlocks();
        }
    }

    spawnNewFruit(parentFruit) {
        const parentRect = parentFruit.element.getBoundingClientRect();
        const parentX = parentRect.left + parentRect.width / 2;
        const parentY = parentRect.top + parentRect.height / 2;

        const distance = 150 + Math.random() * 200;
        const angle = Math.random() * 2 * Math.PI;
        
        let newX = parentX + Math.cos(angle) * distance - 40;
        let newY = parentY + Math.sin(angle) * distance - 40;

        const margin = 50;
        newX = Math.max(margin, Math.min(window.innerWidth - margin - 80, newX));
        newY = Math.max(margin, Math.min(window.innerHeight - margin - 80, newY));

        this.createFruit(parentFruit.type, newX, newY, false);
    }

    updateFruitCounter() {
        document.getElementById('bananaCount').textContent = this.fruitCounts.banana;
        document.getElementById('watermelonCount').textContent = this.fruitCounts.watermelon;
        document.getElementById('appleCount').textContent = this.fruitCounts.apple;
        document.getElementById('pearCount').textContent = this.fruitCounts.pear;
    }

    checkUnlocks() {
        Object.keys(this.fruitTypes).forEach(fruitType => {
            const config = this.fruitTypes[fruitType];
            if (!config.unlocked && fruitType !== 'banana') {
                // Check if we should unlock this fruit
                const previousFruitType = this.getPreviousFruitType(fruitType);
                if (previousFruitType && this.fruitCounts[previousFruitType] >= config.unlockThreshold) {
                    this.unlockFruit(fruitType);
                }
            }
        });
    }

    getPreviousFruitType(fruitType) {
        const fruitOrder = ['banana', 'watermelon', 'apple', 'pear'];
        const index = fruitOrder.indexOf(fruitType);
        return index > 0 ? fruitOrder[index - 1] : null;
    }

    unlockFruit(fruitType) {
        this.fruitTypes[fruitType].unlocked = true;
        
        // Update UI
        const counterElement = document.getElementById(fruitType + 'Counter');
        counterElement.classList.remove('locked');
        counterElement.classList.add('unlocked');
        
        // Show unlock message
        this.showUnlockMessage(fruitType);
        
        // Spawn the first fruit of this type
        this.createFruit(fruitType, null, null, false);
    }

    showUnlockMessage(fruitType) {
        const message = document.createElement('div');
        message.className = 'unlock-message';
        message.innerHTML = `
            🎉 NEW FRUIT UNLOCKED! 🎉<br>
            ${this.fruitTypes[fruitType].emoji} ${fruitType.charAt(0).toUpperCase() + fruitType.slice(1)} 
        `;
        
        document.body.appendChild(message);
        
        setTimeout(() => {
            message.remove();
        }, 3000);
    }

    init() {
        // Create the first banana in the center
        this.createFruit('banana', null, null, true);
        this.updateFruitCounter();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.fruits.forEach(fruitData => {
                const rect = fruitData.element.getBoundingClientRect();
                if (rect.right > window.innerWidth || rect.bottom > window.innerHeight) {
                    const newX = Math.min(rect.left, window.innerWidth - 100);
                    const newY = Math.min(rect.top, window.innerHeight - 100);
                    fruitData.element.style.left = newX + 'px';
                    fruitData.element.style.top = newY + 'px';
                }
            });
        });

        // Enable audio context on first user interaction
        document.addEventListener('click', () => {
            if (!this.audioContext) {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
        }, { once: true });
    }
}

// Start the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new FruitSymphony();
});