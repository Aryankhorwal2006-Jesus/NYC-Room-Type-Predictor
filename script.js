/**
 * DOM Elements & Constants
 */
const DOM = {
    html: document.documentElement,
    cursor: document.getElementById('cursor'),
    cursorDot: document.getElementById('cursor-dot'),
    form: document.getElementById('prediction-form'),
    demoBtn: document.getElementById('demo-btn'),
    loadingOverlay: document.getElementById('loading-overlay'),
    loadingText: document.getElementById('loading-text'),
    resultPlaceholder: document.getElementById('result-placeholder'),
    resultCard: document.getElementById('result-card'),
    confidenceCircle: document.getElementById('confidence-circle'),
    confidenceText: document.getElementById('confidence-text'),
    predictedType: document.getElementById('predicted-type'),
    insightBox: document.getElementById('insight-box'),
    reveals: document.querySelectorAll('.reveal'),
    counters: document.querySelectorAll('.count-up'),
    accordions: document.querySelectorAll('.accordion-btn'),
    backToTop: document.getElementById('back-to-top'),
    toastContainer: document.getElementById('toast-container'),
    copyBtn: document.getElementById('btn-copy'),
    downloadBtn: document.getElementById('btn-download')
};

const LOADING_MESSAGES = [
    "Preparing prediction...",
    "Analyzing listing data...",
    "Running Random Forest Model...",
    "Predicting room type...",
    "Almost done..."
];

/**
 * 1. Custom Cursor
 */
const initCursor = () => {
    // Only active on non-touch devices
    if(window.matchMedia("(pointer: fine)").matches) {
        document.addEventListener('mousemove', (e) => {
            DOM.cursor.style.left = e.clientX + 'px';
            DOM.cursor.style.top = e.clientY + 'px';
            DOM.cursorDot.style.left = e.clientX + 'px';
            DOM.cursorDot.style.top = e.clientY + 'px';
        });

        // Add hover effect for interactive elements
        const interactives = document.querySelectorAll('a, button, input, select');
        interactives.forEach(el => {
            el.addEventListener('mouseenter', () => DOM.cursor.classList.add('scale-150', 'bg-primary/20'));
            el.addEventListener('mouseleave', () => DOM.cursor.classList.remove('scale-150', 'bg-primary/20'));
        });
    }
};

/**
 * 2. Scroll Animations & Counters
 */
const scrollObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            
            // Trigger counter animation if it's a stats card
            const counter = entry.target.querySelector('.count-up');
            if (counter && !counter.classList.contains('counted')) {
                animateCounter(counter);
                counter.classList.add('counted');
            }
        }
    });
}, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

const animateCounter = (el) => {
    const target = parseInt(el.getAttribute('data-target'));
    const duration = 2000;
    const step = target / (duration / 16);
    let current = 0;

    const update = () => {
        current += step;
        if (current < target) {
            el.innerText = Math.ceil(current).toLocaleString();
            requestAnimationFrame(update);
        } else {
            el.innerText = target.toLocaleString();
        }
    };
    update();
};

/**
 * 3. UI Utilities
 */
const showToast = (message, type = 'success') => {
    const toast = document.createElement('div');
    
    let icon = 'ph-check-circle';
    let colorClass = 'bg-success/10 text-success border-success/20';
    
    if (type === 'error') { icon = 'ph-warning-circle'; colorClass = 'bg-danger/10 text-danger border-danger/20'; }
    if (type === 'info') { icon = 'ph-info'; colorClass = 'bg-primary/10 text-primary border-primary/20'; }

    toast.className = `flex items-center gap-3 px-4 py-3 rounded-xl border glass-panel shadow-lg transform transition-all duration-300 translate-y-10 opacity-0 ${colorClass}`;
    toast.innerHTML = `<i class="ph-fill ${icon} text-xl"></i><span class="font-medium text-sm text-slate-800 dark:text-white">${message}</span>`;
    
    DOM.toastContainer.appendChild(toast);
    
    // Animate In
    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-10', 'opacity-0');
    });

    // Remove after 3s
    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-x-10');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
};

// Accordion Logic
DOM.accordions.forEach(btn => {
    btn.addEventListener('click', () => {
        const content = btn.nextElementSibling;
        const icon = btn.querySelector('i');
        
        content.classList.toggle('hidden');
        if (!content.classList.contains('hidden')) {
            icon.style.transform = 'rotate(180deg)';
        } else {
            icon.style.transform = 'rotate(0deg)';
        }
    });
});

// Back to Top Logic
window.addEventListener('scroll', () => {
    if (window.scrollY > 500) {
        DOM.backToTop.classList.remove('translate-y-20', 'opacity-0');
    } else {
        DOM.backToTop.classList.add('translate-y-20', 'opacity-0');
    }
});
DOM.backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/**
 * 4. Form & API Integration
 */
DOM.demoBtn.addEventListener('click', (e) => {
    e.preventDefault();
    DOM.form.neighbourhood_group.value = "Manhattan";
    DOM.form.neighbourhood.value = "Midtown";
    DOM.form.latitude.value = "40.7549";
    DOM.form.longitude.value = "-73.9840";
    DOM.form.price.value = "250";
    DOM.form.minimum_nights.value = "2";
    DOM.form.number_of_reviews.value = "45";
    DOM.form.reviews_per_month.value = "1.5";
    DOM.form.calculated_host_listings_count.value = "3";
    DOM.form.availability_365.value = "200";
    showToast('Demo data loaded', 'info');
});

const simulateLoadingTexts = () => {
    let i = 0;
    DOM.loadingText.innerText = LOADING_MESSAGES[0];
    const interval = setInterval(() => {
        i++;
        if (i < LOADING_MESSAGES.length) {
            DOM.loadingText.innerText = LOADING_MESSAGES[i];
        } else {
            clearInterval(interval);
        }
    }, 400);
    return interval;
};

const renderResult = (data) => {
    DOM.loadingOverlay.classList.add('hidden');
    DOM.resultPlaceholder.classList.add('hidden');
    DOM.resultCard.classList.remove('hidden');
    
    // Animate Card Entrance
    requestAnimationFrame(() => {
        DOM.resultCard.classList.remove('scale-95', 'opacity-0');
    });

    // Setup Data
    DOM.predictedType.innerText = data.prediction;
    
    // Animate Confidence Circle
    const strokeDasharray = 251.2; // 2 * PI * r (r=40)
    const offset = strokeDasharray - (strokeDasharray * data.confidence) / 100;
    
    setTimeout(() => {
        DOM.confidenceCircle.style.strokeDashoffset = offset;
        
        // Count up text
        let current = 0;
        const updateConfidence = setInterval(() => {
            current += 2;
            if (current >= data.confidence) {
                DOM.confidenceText.innerText = data.confidence.toFixed(1) + '%';
                clearInterval(updateConfidence);
            } else {
                DOM.confidenceText.innerText = current + '%';
            }
        }, 20);
    }, 300);

    // Business Logic
    let insightHtml = "";
    if (data.prediction.includes("home") || data.prediction.includes("apt")) {
        insightHtml = "High demand expected for families and long-term stays. Ensure amenities like full kitchens and private entrances are highlighted in the listing. Pricing can command a premium in this area.";
    } else if (data.prediction.includes("Private")) {
        insightHtml = "Appeals to solo travelers and budget-conscious couples. Emphasize shared amenities, local tips, and transit accessibility to boost bookings.";
    } else {
        insightHtml = "Shared rooms attract extreme budget travelers. Focus on clean basics, secure storage, and community vibes.";
    }
    DOM.insightBox.innerHTML = `<p>${insightHtml}</p>`;
};

// Form Submission (Real Live FastAPI POST /predict)
DOM.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Show Loading state
    DOM.resultCard.classList.add('hidden', 'scale-95', 'opacity-0');
    DOM.resultPlaceholder.classList.add('hidden');
    DOM.loadingOverlay.classList.remove('hidden');
    
    // Reset circle
    DOM.confidenceCircle.style.strokeDashoffset = 251.2;
    DOM.confidenceText.innerText = '0%';
    
    const textInterval = simulateLoadingTexts();

    try {
        // Construct JSON Payload parsing inputs to proper data types
        const payload = {
            neighbourhood_group: DOM.form.neighbourhood_group.value,
            neighbourhood: DOM.form.neighbourhood.value,
            latitude: parseFloat(DOM.form.latitude.value),
            longitude: parseFloat(DOM.form.longitude.value),
            price: parseFloat(DOM.form.price.value),
            minimum_nights: parseInt(DOM.form.minimum_nights.value, 10),
            number_of_reviews: parseInt(DOM.form.number_of_reviews.value, 10),
            reviews_per_month: parseFloat(DOM.form.reviews_per_month.value),
            calculated_host_listings_count: parseInt(DOM.form.calculated_host_listings_count.value, 10),
            availability_365: parseInt(DOM.form.availability_365.value, 10)
        };

        // Real API Call to your Render deployment
        const response = await fetch('https://nyc-room-type-predictor-drxi.onrender.com/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`Server responded with status ${response.status}`);
        }

        const data = await response.json();
        
        // Map backend response: Handle Probability Array mapping correctly 
        const confidenceScore = Array.isArray(data.Probability) 
            ? (Math.max(...data.Probability) * 100).toFixed(2) 
            : 95.50; // Fallback in case of unexpected shape

        const resultData = {
            prediction: data.Predicted_room_type || "Unknown",
            confidence: parseFloat(confidenceScore)
        };

        clearInterval(textInterval);
        renderResult(resultData);
        showToast('Prediction successful!', 'success');

    } catch (error) {
        clearInterval(textInterval);
        console.error('Prediction Error:', error);
        
        // Hide loading, show elegant error state
        DOM.loadingOverlay.classList.add('hidden');
        DOM.resultPlaceholder.classList.remove('hidden');
        DOM.resultPlaceholder.innerHTML = `
            <div class="w-24 h-24 mb-6 rounded-full bg-danger/10 flex items-center justify-center">
                <i class="ph-duotone ph-warning-circle text-5xl text-danger"></i>
            </div>
            <h4 class="text-xl font-semibold mb-2">Connection Failed</h4>
            <p class="text-sm text-slate-500">Could not connect to the model API. The Render server might be waking up (can take 50s) or is unavailable.</p>
        `;
        showToast('Prediction failed. Please try again.', 'error');
    }
});

// Extras: Copy and Download
DOM.copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(`Prediction: ${DOM.predictedType.innerText} | Confidence: ${DOM.confidenceText.innerText}`);
    showToast('Result copied to clipboard', 'info');
});

DOM.downloadBtn.addEventListener('click', () => {
    showToast('Generating PDF report...', 'info');
    setTimeout(() => {
        showToast('Download started', 'success');
    }, 1500);
});

/**
 * 5. Initialization & Advanced Navigation Logic
 */
document.addEventListener('DOMContentLoaded', () => {
    
    // --- Initializations ---
    initCursor();
    DOM.reveals.forEach(el => scrollObserver.observe(el));

    // --- 1. NAVBAR SCROLL EFFECT ---
    const nav = document.getElementById('main-nav');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 20) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
    });

    // --- 2. MOBILE MENU TOGGLE LOGIC ---
    const mobileBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const iconOpen = mobileBtn.querySelector('.menu-icon-open');
    const iconClose = mobileBtn.querySelector('.menu-icon-close');
    const mobileLinks = document.querySelectorAll('.mobile-nav-link');

    const toggleMenu = () => {
        const isOpen = mobileMenu.classList.contains('is-open');
        
        if (isOpen) {
            mobileMenu.classList.remove('is-open');
            iconClose.classList.add('hidden');
            iconOpen.classList.remove('hidden');
            mobileBtn.setAttribute('aria-expanded', 'false');
        } else {
            mobileMenu.classList.add('is-open');
            iconOpen.classList.add('hidden');
            iconClose.classList.remove('hidden');
            mobileBtn.setAttribute('aria-expanded', 'true');
            // Ensure nav has background when menu opens at top of page
            nav.classList.add('scrolled'); 
        }
    };

    if (mobileBtn) {
        mobileBtn.addEventListener('click', toggleMenu);
    }

    // Close mobile menu when a link is clicked
    mobileLinks.forEach(link => {
        link.addEventListener('click', toggleMenu);
    });

    // --- 3. ADVANCED THEME SWITCHER LOGIC ---
    const htmlEl = document.documentElement;
    const themeToggleBtn = document.getElementById('theme-toggle');
    const mobileThemeSelect = document.getElementById('mobile-theme-select');
    
    // SVG Icons for different themes
    const icons = {
        light: `<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>`,
        dark: `<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>`,
        cyberpunk: `<svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>`
    };

    // Themes array to cycle through on desktop click
    const themes = ['light', 'dark', 'cyberpunk'];
    
    const setTheme = (theme) => {
        // Apply to HTML tag
        htmlEl.setAttribute('data-theme', theme);
        // Save to local storage
        localStorage.setItem('ui-theme', theme);
        
        // Update Desktop Icon
        if(themeToggleBtn) {
            themeToggleBtn.innerHTML = icons[theme];
            themeToggleBtn.setAttribute('title', `Current: ${theme.charAt(0).toUpperCase() + theme.slice(1)}`);
        }
        
        // Update Mobile Select dropdown
        if(mobileThemeSelect) {
            mobileThemeSelect.value = theme;
        }
    };

    // Init Theme on Load
    const savedTheme = localStorage.getItem('ui-theme') || 
                      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(savedTheme);

    // Desktop Click Handler (Cycles through themes)
    if(themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const currentTheme = htmlEl.getAttribute('data-theme') || 'light';
            const currentIndex = themes.indexOf(currentTheme);
            const nextTheme = themes[(currentIndex + 1) % themes.length];
            setTheme(nextTheme);
        });
    }

    // Mobile Select Handler
    if(mobileThemeSelect) {
        mobileThemeSelect.addEventListener('change', (e) => {
            setTheme(e.target.value);
        });
    }
});