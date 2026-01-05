// Store timeout ID for auto-advance
let autoAdvanceTimeout = null;
// Track which cards have been revealed (to move them to bottom when closed)
const revealedCardsSet = new Set();

function revealCard(card, autoAdvance = false) {
    // Clear any existing auto-advance timeout
    if (autoAdvanceTimeout) {
        clearTimeout(autoAdvanceTimeout);
        autoAdvanceTimeout = null;
    }
    
    // Only allow clicking the top card (lowest stack index that's not revealed)
    const allCards = Array.from(document.querySelectorAll('.fact-card'));
    const unrevealedCards = allCards.filter(c => !c.classList.contains('revealed'));
    
    // If no unrevealed cards, allow clicking any revealed card to close it
    if (unrevealedCards.length === 0) {
        card.classList.toggle('revealed');
        updateStackIndices();
        return;
    }
    
    const topCard = unrevealedCards.reduce((min, c) => {
        const minIndex = parseInt(min.getAttribute('data-stack-index'));
        const currentIndex = parseInt(c.getAttribute('data-stack-index'));
        return currentIndex < minIndex ? c : min;
    }, unrevealedCards[0]);
    
    // If this is not the top card and not already revealed, don't do anything
    if (card !== topCard && !card.classList.contains('revealed')) {
        return;
    }
    
    // Toggle the revealed class
    const wasRevealed = card.classList.contains('revealed');
    card.classList.toggle('revealed');
    
    // Track that this card has been revealed
    if (!wasRevealed && card.classList.contains('revealed')) {
        revealedCardsSet.add(card);
    }
    
    // Update stack indices when revealing/closing
    updateStackIndices();
    
    // If we just revealed a card (not closed it), set up auto-advance
    if (!wasRevealed && card.classList.contains('revealed')) {
        autoAdvanceTimeout = setTimeout(() => {
            // Close current card
            card.classList.remove('revealed');
            updateStackIndices();
            
            // Get the next top card
            const remainingCards = Array.from(document.querySelectorAll('.fact-card'));
            const nextUnrevealedCards = remainingCards.filter(c => !c.classList.contains('revealed'));
            
            if (nextUnrevealedCards.length > 0) {
                const nextTopCard = nextUnrevealedCards.reduce((min, c) => {
                    const minIndex = parseInt(min.getAttribute('data-stack-index'));
                    const currentIndex = parseInt(c.getAttribute('data-stack-index'));
                    return currentIndex < minIndex ? c : min;
                }, nextUnrevealedCards[0]);
                
                // Reveal next card after a short delay
                setTimeout(() => {
                    revealCard(nextTopCard, true);
                }, 300);
            }
        }, 3000); // 3 seconds
    }
}

function updateStackIndices() {
    const allCards = Array.from(document.querySelectorAll('.fact-card'));
    const unrevealedCards = allCards.filter(c => !c.classList.contains('revealed'));
    const revealedCards = allCards.filter(c => c.classList.contains('revealed'));
    
    // Rotation values for natural pile effect
    const rotations = [-2, 1.5, -1, 2, -1.5, 1, -2, 1.5, -1, 2];
    
    // Get original order from initial data-stack-index
    const originalOrder = allCards.map(c => ({
        card: c,
        originalIndex: parseInt(c.getAttribute('data-stack-index')) || 0
    })).sort((a, b) => a.originalIndex - b.originalIndex);
    
    // Separate unrevealed cards into two groups:
    // 1. Cards that have never been revealed (keep original order)
    // 2. Cards that were revealed and then closed (go to bottom)
    const neverRevealed = unrevealedCards.filter(c => !revealedCardsSet.has(c));
    const previouslyRevealed = unrevealedCards.filter(c => revealedCardsSet.has(c));
    
    // Sort never-revealed cards by original order
    neverRevealed.sort((a, b) => {
        const aOriginal = originalOrder.find(o => o.card === a)?.originalIndex || 0;
        const bOriginal = originalOrder.find(o => o.card === b)?.originalIndex || 0;
        return aOriginal - bOriginal;
    });
    
    // Sort previously revealed cards by original order (they'll go to bottom)
    previouslyRevealed.sort((a, b) => {
        const aOriginal = originalOrder.find(o => o.card === a)?.originalIndex || 0;
        const bOriginal = originalOrder.find(o => o.card === b)?.originalIndex || 0;
        return aOriginal - bOriginal;
    });
    
    // Combine: never-revealed first, then previously-revealed (at bottom)
    const sortedUnrevealed = [...neverRevealed, ...previouslyRevealed];
    
    // Assign new stack indices and apply transforms: unrevealed cards get 0 to n-1
    sortedUnrevealed.forEach((card, index) => {
        card.setAttribute('data-stack-index', index.toString());
        const offsetY = index * 8;
        const rotation = rotations[index % rotations.length];
        card.style.zIndex = (10 - index).toString();
        card.style.transform = `translateX(-50%) translateY(${offsetY}px) rotate(${rotation}deg)`;
        card.style.transition = 'transform 0.3s ease, z-index 0s';
    });
    
    // Revealed cards get high z-index and special transform
    revealedCards.forEach((card) => {
        card.style.zIndex = '100';
        card.style.transform = 'translateX(-50%) translateY(-20px) rotate(0deg) scale(1.05)';
        card.style.transition = 'transform 0.3s ease, z-index 0s';
    });
}

// Add keyboard support for accessibility
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        // Close all revealed cards when Escape is pressed
        document.querySelectorAll('.fact-card.revealed').forEach(card => {
            card.classList.remove('revealed');
        });
    } else if (e.key === 'Enter' || e.key === ' ') {
        // Allow space/enter to reveal top card
        e.preventDefault();
        const allCards = Array.from(document.querySelectorAll('.fact-card'));
        const topCard = allCards.find(c => !c.classList.contains('revealed'));
        if (topCard) {
            revealCard(topCard);
        }
    }
});

// Add touch support for mobile devices
let touchStartY = 0;
let touchEndY = 0;

document.querySelectorAll('.fact-card').forEach(card => {
    card.addEventListener('touchstart', (e) => {
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });
    
    card.addEventListener('touchend', (e) => {
        touchEndY = e.changedTouches[0].screenY;
        // Only trigger if it's a tap (not a swipe)
        if (Math.abs(touchEndY - touchStartY) < 10) {
            revealCard(card);
        }
    }, { passive: true });
});

// Initialize stack on load
updateStackIndices();

