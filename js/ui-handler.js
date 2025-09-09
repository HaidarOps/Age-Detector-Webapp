/**
 * UI Handler Module
 * Manages all user interface interactions and updates
 */

class UIHandler {
    constructor(faceDetectionService) {
        this.faceService = faceDetectionService;
        this.elements = {};
        this.currentResults = null;
        this.currentImageElement = null;
        this.initializeElements();
        this.setupEventListeners();
    }

    /**
     * Initialize DOM element references
     */
    initializeElements() {
        this.elements = {
            // Upload section
            uploadSection: document.getElementById('uploadSection'),
            fileInput: document.getElementById('fileInput'),
            sampleImages: document.querySelectorAll('.sample-image'),
            
            // Analysis section
            analysisSection: document.getElementById('analysisSection'),
            analyzedImage: document.getElementById('analyzedImage'),
            overlay: document.getElementById('overlay'),
            
            // Results
            resultsPanel: document.getElementById('resultsPanel'),
            faceResults: document.getElementById('faceResults'),
            
            // Status and feedback
            modelStatus: document.getElementById('modelStatus'),
            loading: document.getElementById('loading'),
            error: document.getElementById('error'),
            errorText: document.getElementById('errorText'),
            
            // Buttons
            analyzeAgainBtn: document.getElementById('analyzeAgainBtn'),
            downloadResultsBtn: document.getElementById('downloadResultsBtn'),
            compareBtn: document.getElementById('compareBtn'),
            
            // Stats
            statsSection: document.getElementById('statsSection'),
            totalAnalyses: document.getElementById('totalAnalyses'),
            facesDetected: document.getElementById('facesDetected'),
            averageAge: document.getElementById('averageAge'),
            genderRatio: document.getElementById('genderRatio')
        };
    }

    /**
     * Set up all event listeners
     */
    setupEventListeners() {
        // File upload events
        this.elements.uploadSection?.addEventListener('click', () => this.triggerFileUpload());
        this.elements.fileInput?.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Drag and drop events
        this.elements.uploadSection?.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.elements.uploadSection?.addEventListener('drop', (e) => this.handleDrop(e));
        this.elements.uploadSection?.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        
        // Sample image events
        this.elements.sampleImages?.forEach(img => {
            img.addEventListener('click', () => this.handleSampleImageClick(img));
        });
        
        // Button events
        this.elements.analyzeAgainBtn?.addEventListener('click', () => this.resetInterface());
        this.elements.downloadResultsBtn?.addEventListener('click', () => this.downloadResults());
        this.elements.compareBtn?.addEventListener('click', () => this.showCompareFaces());
        
        // Prevent default drag behaviors
        document.addEventListener('dragover', (e) => e.preventDefault());
        document.addEventListener('drop', (e) => e.preventDefault());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    /**
     * Handle keyboard shortcuts
     */
    handleKeyboardShortcuts(e) {
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'o':
                    e.preventDefault();
                    this.triggerFileUpload();
                    break;
                case 'r':
                    e.preventDefault();
                    this.resetInterface();
                    break;
            }
        }
        
        if (e.key === 'Escape') {
            this.hideError();
        }
    }

    /**
     * Update model loading status
     */
    updateModelStatus(status, message) {
        if (!this.elements.modelStatus) return;
        
        this.elements.modelStatus.className = `model-status ${status}`;
        this.elements.modelStatus.textContent = message;
        this.elements.modelStatus.style.display = 'block';
        
        if (status === 'ready') {
            setTimeout(() => {
                this.elements.modelStatus.style.display = 'none';
            }, 3000);
        }
    }

    /**
     * Trigger file upload dialog
     */
    triggerFileUpload() {
        if (!this.faceService.modelsLoaded) {
            this.showError('Please wait for AI models to load before uploading an image.');
            return;
        }
        this.elements.fileInput?.click();
    }

    /**
     * Handle file selection
     */
    async handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            await this.processFile(file);
        }
    }

    /**
     * Handle drag over event
     */
    handleDragOver(e) {
        e.preventDefault();
        this.elements.uploadSection?.classList.add('dragover');
    }

    /**
     * Handle drag leave event
     */
    handleDragLeave(e) {
        e.preventDefault();
        this.elements.uploadSection?.classList.remove('dragover');
    }

    /**
     * Handle drop event
     */
    async handleDrop(e) {
        e.preventDefault();
        this.elements.uploadSection?.classList.remove('dragover');
        
        if (!this.faceService.modelsLoaded) {
            this.showError('Please wait for AI models to load before uploading an image.');
            return;
        }
        
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            await this.processFile(files[0]);
