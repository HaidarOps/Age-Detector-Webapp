/**
 * Main Application Module
 * Initializes and coordinates all components
 */

class AgePredictor {
    constructor() {
        this.faceService = new FaceDetectionService();
        this.uiHandler = null;
        this.initialized = false;
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            console.log('Initializing Age Predictor application...');
            
            // Initialize UI handler
            this.uiHandler = new UIHandler(this.faceService);
            
            // Update status
            this.uiHandler.updateModelStatus('loading', 'Loading AI models...');
            
            // Load face detection models
            await this.faceService.loadModels();
            
            // Update status
            this.uiHandler.updateModelStatus('ready', '✅ AI models loaded successfully!');
            
            this.initialized = true;
            console.log('Application initialized successfully');
            
            // Show welcome notification
            this.uiHandler.showNotification('Welcome! Upload an image to start analyzing faces.', 'success');
            
        } catch (error) {
            console.error('Application initialization failed:', error);
            this.uiHandler?.updateModelStatus('error', '❌ Failed to load AI models. Please refresh the page.');
            this.uiHandler?.showError('Failed to initialize the application. Please refresh the page and try again.');
        }
    }

    /**
     * Get application status
     */
    getStatus() {
        return {
            initialized: this.initialized,
            modelsLoaded: this.faceService.modelsLoaded,
            stats: this.faceService.getStats()
        };
    }
}

// Sample images data (you can add real sample images)
const SAMPLE_IMAGES = [
    {
        url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
        alt: 'Sample face 1'
    },
    {
        url: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=200&h=200&fit=crop&crop=face',
        alt: 'Sample face 2'
    },
    {
        url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
        alt: 'Sample face 3'
    },
    {
        url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop&crop=face',
        alt: 'Sample face 4'
    }
];

/**
 * Create sample images in the DOM
 */
function createSampleImages() {
    const sampleGrid = document.querySelector('.sample-grid');
    if (!sampleGrid) return;
    
    SAMPLE_IMAGES.forEach(sample => {
        const img = document.createElement('img');
        img.src = sample.url;
        img.alt = sample.alt;
        img.className = 'sample-image';
        img.title = 'Click to analyze this sample image';
        sampleGrid.appendChild(img);
    });
}

/**
 * Add keyboard shortcuts info
 */
function addKeyboardShortcuts() {
    const shortcuts = document.createElement('div');
    shortcuts.className = 'keyboard-shortcuts';
    shortcuts.innerHTML = `
        <div class="shortcuts-toggle" onclick="this.nextElementSibling.classList.toggle('visible')">
            ⌨️ Keyboard Shortcuts
        </div>
        <div class="shortcuts-list">
            <div><kbd>Ctrl+O</kbd> Open file</div>
            <div><kbd>Ctrl+R</kbd> Reset/New analysis</div>
            <div><kbd>Esc</kbd> Close error messages</div>
        </div>
    `;
    
    // Add styles for shortcuts
    const style = document.createElement('style');
    style.textContent = `
        .keyboard-shortcuts {
            position: fixed;
            bottom: 20px;
            left: 20px;
            z-index: 1000;
        }
        .shortcuts-toggle {
            background: rgba(102, 126, 234, 0.9);
            color: white;
            padding: 8px 12px;
            border-radius: 20px;
            cursor: pointer;
            font-size: 12px;
            user-select: none;
        }
        .shortcuts-list {
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            padding: 10px;
            margin-top: 5px;
            font-size: 12px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            display: none;
        }
        .shortcuts-list.visible {
            display: block;
        }
        .shortcuts-list div {
            margin: 3px 0;
        }
        kbd {
            background: #f5f5f5;
            border: 1px solid #ccc;
            border-radius: 3px;
            padding: 1px 4px;
            font-size: 11px;
        }
    `;
    document.head.appendChild(style);
    document.body.appendChild(shortcuts);
}

/**
 * Add performance monitoring
 */
function addPerformanceMonitoring() {
    // Monitor page load performance
    window.addEventListener('load', () => {
        const perfData = performance.getEntriesByType('navigation')[0];
        console.log('Page load performance:', {
            domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
            loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
            totalTime: perfData.loadEventEnd - perfData.navigationStart
        });
    });
    
    // Monitor memory usage (if supported)
    if ('memory' in performance) {
        setInterval(() => {
            const memory = performance.memory;
            if (memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.9) {
                console.warn('High memory usage detected:', {
                    used: Math.round(memory.usedJSHeapSize / 1024 / 1024) + 'MB',
                    limit: Math.round(memory.jsHeapSizeLimit / 1024 / 1024) + 'MB'
                });
            }
        }, 30000); // Check every 30 seconds
    }
}

/**
 * Initialize service worker for offline support (if needed)
 */
function initServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('ServiceWorker registration successful');
            })
            .catch(error => {
                console.log('ServiceWorker registration failed:', error);
            });
    }
}

/**
 * Global error handler
 */
function setupGlobalErrorHandler(app) {
    window.addEventListener('error', (event) => {
        console.error('Global error:', event.error);
        if (app.uiHandler) {
            app.uiHandler.showError('An unexpected error occurred. Please refresh the page.');
        }
    });
    
    window.addEventListener('unhandledrejection', (event) => {
        console.error('Unhandled promise rejection:', event.reason);
        if (app.uiHandler) {
            app.uiHandler.showError('An unexpected error occurred. Please try again.');
        }
        event.preventDefault();
    });
}

/**
 * Application entry point
 */
document.addEventListener('DOMContentLoaded', async () => {
    console.log('DOM loaded, starting application...');
    
    // Create and initialize the application
    const app = new AgePredictor();
    
    // Setup global error handling
    setupGlobalErrorHandler(app);
    
    // Add additional features
    createSampleImages();
    addKeyboardShortcuts();
    addPerformanceMonitoring();
    
    // Initialize the main application
    await app.init();
    
    // Make app globally available for debugging
    window.agePredictor = app;
    
    console.log('Application ready!');
});

// Export for module systems (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AgePredictor, FaceDetectionService, UIHandler };
}
