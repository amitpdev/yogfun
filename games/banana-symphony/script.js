class BananaGame {
    constructor() {
        this.gameContainer = document.getElementById('gameContainer');
        this.bananas = [];
        this.bananaId = 0;
        this.sounds = this.createSounds();
        this.init();
    }

    createSounds() {
        // Create different sound frequencies for each banana
        const frequencies = [
            { freq: 440, duration: 0.2 }, // A4
            { freq: 523, duration: 0.25 }, // C5
            { freq: 659, duration: 0.2 }, // E5
            { freq: 784, duration: 0.15 }, // G5
            { freq: 880, duration: 0.3 }, // A5
            { freq: 1047, duration: 0.2 }, // C6
            { freq: 1319, duration: 0.25 }, // E6
            { freq: 1568, duration: 0.15 }, // G6
        ];
        
        return frequencies;
    }

    playSound(bananaIndex) {
        // Create audio context if it doesn't exist
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        const soundData = this.sounds[bananaIndex % this.sounds.length];
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        oscillator.frequency.setValueAtTime(soundData.freq, this.audioContext.currentTime);
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.3, this.audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + soundData.duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + soundData.duration);
    }

    createBanana(x = null, y = null, isFirst = false) {
        const banana = document.createElement('div');
        banana.className = 'banana';
        banana.innerHTML = '🍌';
        
        const bananaData = {
            id: this.bananaId++,
            element: banana,
            clicks: 0,
            maxClicks: 5,
            soundIndex: this.bananas.length
        };

        // Position the banana
        if (isFirst) {
            // Center the first banana
            x = window.innerWidth / 2 - 40;
            y = window.innerHeight / 2 - 40;
        } else if (x === null || y === null) {
            // Random position for new bananas, but not too close to edges
            const margin = 100;
            x = Math.random() * (window.innerWidth - 2 * margin) + margin;
            y = Math.random() * (window.innerHeight - 2 * margin) + margin;
        }

        banana.style.left = x + 'px';
        banana.style.top = y + 'px';

        // Add click counter
        const counter = document.createElement('div');
        counter.className = 'click-counter';
        counter.textContent = `${bananaData.clicks}/${bananaData.maxClicks}`;
        banana.appendChild(counter);

        // Add click event listener
        banana.addEventListener('click', (e) => {
            e.preventDefault();
            this.handleBananaClick(bananaData);
        });

        // Add spawning animation for new bananas
        if (!isFirst) {
            banana.classList.add('spawning');
            setTimeout(() => {
                banana.classList.remove('spawning');
            }, 800);
        }

        this.gameContainer.appendChild(banana);
        this.bananas.push(bananaData);

        return bananaData;
    }

    handleBananaClick(bananaData) {
        // Play sound
        this.playSound(bananaData.soundIndex);
        
        // Increment clicks
        bananaData.clicks++;
        
        // Update counter display
        const counter = bananaData.element.querySelector('.click-counter');
        counter.textContent = `${bananaData.clicks}/${bananaData.maxClicks}`;
        
        // Add click animation
        bananaData.element.style.transform = 'scale(0.8)';
        setTimeout(() => {
            bananaData.element.style.transform = '';
        }, 100);

        // Check if we need to spawn a new banana
        if (bananaData.clicks >= bananaData.maxClicks) {
            this.spawnNewBanana(bananaData);
            bananaData.clicks = 0; // Reset counter
            counter.textContent = `${bananaData.clicks}/${bananaData.maxClicks}`;
        }
    }

    spawnNewBanana(parentBanana) {
        const parentRect = parentBanana.element.getBoundingClientRect();
        const parentX = parentRect.left + parentRect.width / 2;
        const parentY = parentRect.top + parentRect.height / 2;

        // Generate random position around the parent banana
        const distance = 150 + Math.random() * 200; // Random distance between 150-350px
        const angle = Math.random() * 2 * Math.PI; // Random angle
        
        let newX = parentX + Math.cos(angle) * distance - 40; // -40 to center the banana
        let newY = parentY + Math.sin(angle) * distance - 40;

        // Keep within screen bounds
        const margin = 50;
        newX = Math.max(margin, Math.min(window.innerWidth - margin - 80, newX));
        newY = Math.max(margin, Math.min(window.innerHeight - margin - 80, newY));

        this.createBanana(newX, newY, false);
    }

    init() {
        // Create the first banana in the center
        this.createBanana(null, null, true);
        
        // Handle window resize
        window.addEventListener('resize', () => {
            // Reposition bananas if they're outside the new window bounds
            this.bananas.forEach(bananaData => {
                const rect = bananaData.element.getBoundingClientRect();
                if (rect.right > window.innerWidth || rect.bottom > window.innerHeight) {
                    const newX = Math.min(rect.left, window.innerWidth - 100);
                    const newY = Math.min(rect.top, window.innerHeight - 100);
                    bananaData.element.style.left = newX + 'px';
                    bananaData.element.style.top = newY + 'px';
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
    new BananaGame();
});
