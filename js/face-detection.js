/**
 * Face Detection and Analysis Module
 * Handles all face-api.js related functionality
 */

class FaceDetectionService {
    constructor() {
        this.modelsLoaded = false;
        this.MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';
        this.detectionOptions = new faceapi.TinyFaceDetectorOptions({
            inputSize: 416,
            scoreThreshold: 0.5
        });
        this.stats = {
            totalAnalyses: 0,
            facesDetected: 0,
            averageAge: 0,
            genderDistribution: { male: 0, female: 0 }
        };
    }

    /**
     * Initialize and load all required models
     */
    async loadModels() {
        try {
            console.log('Loading face detection models...');
            
            // Load all required models
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(this.MODEL_URL),
                faceapi.nets.ageGenderNet.loadFromUri(this.MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(this.MODEL_URL),
                faceapi.nets.faceExpressionNet.loadFromUri(this.MODEL_URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(this.MODEL_URL)
            ]);

            this.modelsLoaded = true;
            console.log('All models loaded successfully');
            return true;
        } catch (error) {
            console.error('Error loading models:', error);
            throw new Error('Failed to load AI models. Please check your internet connection.');
        }
    }

    /**
     * Detect faces and analyze age, gender, and expressions
     */
    async analyzeFaces(imageElement) {
        if (!this.modelsLoaded) {
            throw new Error('Models not loaded yet. Please wait.');
        }

        try {
            console.log('Starting face analysis...');
            
            // Detect faces with all features
            const detections = await faceapi
                .detectAllFaces(imageElement, this.detectionOptions)
                .withAgeAndGender()
                .withFaceExpressions()
                .withFaceLandmarks();

            if (detections.length === 0) {
                throw new Error('No faces detected in the image. Please try another image with clear, visible faces.');
            }

            console.log(`Detected ${detections.length} face(s)`);

            // Process and enhance detection results
            const processedResults = detections.map((detection, index) => {
                const age = Math.round(detection.age);
                const gender = detection.gender;
                const genderConfidence = Math.round(detection.genderProbability * 100);
                
                // Get dominant expression
                const expressions = detection.expressions;
                const dominantExpression = this.getDominantExpression(expressions);
                
                // Calculate face position relative to image
                const box = detection.detection.box;
                const relativePosition = this.calculateRelativePosition(box, imageElement);

                return {
                    id: index,
                    age,
                    gender,
                    genderConfidence,
                    expressions,
                    dominantExpression,
                    box,
                    relativePosition,
                    landmarks: detection.landmarks,
                    detection: detection.detection
                };
            });

            // Update statistics
            this.updateStats(processedResults);

            return processedResults;
        } catch (error) {
            console.error('Face analysis error:', error);
            throw error;
        }
    }

    /**
     * Get the dominant facial expression
     */
    getDominantExpression(expressions) {
        let maxExpression = { name: 'neutral', confidence: 0 };
        
        Object.entries(expressions).forEach(([expression, confidence]) => {
            if (confidence > maxExpression.confidence) {
                maxExpression = { name: expression, confidence };
            }
        });

        return {
            name: maxExpression.name,
            confidence: Math.round(maxExpression.confidence * 100)
        };
    }

    /**
     * Calculate relative position of face in image
     */
    calculateRelativePosition(box, imageElement) {
        const imageWidth = imageElement.width || imageElement.naturalWidth;
        const imageHeight = imageElement.height || imageElement.naturalHeight;
        
        const centerX = (box.x + box.width / 2) / imageWidth;
        const centerY = (box.y + box.height / 2) / imageHeight;
        
        let position = '';
        if (centerY < 0.33) position += 'top ';
        else if (centerY > 0.66) position += 'bottom ';
        else position += 'center ';
        
        if (centerX < 0.33) position += 'left';
        else if (centerX > 0.66) position += 'right';
        else position += 'center';
        
        return position.trim();
    }

    /**
     * Draw face detection overlays on canvas
     */
    drawFaceDetections(canvas, detections, displaySize) {
        const ctx = canvas.getContext('2d');
        
        // Clear previous drawings
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Set canvas size
        canvas.width = displaySize.width;
        canvas.height = displaySize.height;
        
        detections.forEach((result, index) => {
            const { box } = result;
            
            // Calculate scale factors
            const scaleX = displaySize.width / displaySize.originalWidth;
            const scaleY = displaySize.height / displaySize.originalHeight;
            
            // Draw face bounding box
            ctx.strokeStyle = this.getFaceColor(index);
            ctx.lineWidth = 3;
            ctx.strokeRect(
                box.x * scaleX,
                box.y * scaleY,
                box.width * scaleX,
                box.height * scaleY
            );
            
            // Draw face number
            ctx.fillStyle = this.getFaceColor(index);
            ctx.font = 'bold 16px Arial';
            ctx.fillText(
                `#${index + 1}`,
                box.x * scaleX + 5,
                box.y * scaleY - 10
            );
            
            // Draw age and gender info
            ctx.font = '14px Arial';
            ctx.fillText(
                `${result.age}y, ${result.gender}`,
                box.x * scaleX + 5,
                (box.y + box.height) * scaleY + 20
            );
            
            // Draw dominant expression
            ctx.font = '12px Arial';
            ctx.fillText(
                `${result.dominantExpression.name} (${result.dominantExpression.confidence}%)`,
                box.x * scaleX + 5,
                (box.y + box.height) * scaleY + 40
            );
        });
    }

    /**
     * Get color for face detection box
     */
    getFaceColor(index) {
        const colors = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#00f2fe'];
        return colors[index % colors.length];
    }

    /**
     * Update analysis statistics
     */
    updateStats(results) {
        this.stats.totalAnalyses++;
        this.stats.facesDetected += results.length;
        
        // Calculate average age
        const totalAge = results.reduce((sum, result) => sum + result.age, 0);
        this.stats.averageAge = Math.round(totalAge / results.length);
        
        // Update gender distribution
        results.forEach(result => {
            this.stats.genderDistribution[result.gender]++;
        });
    }

    /**
     * Get current statistics
     */
    getStats() {
        return { ...this.stats };
    }

    /**
     * Reset statistics
     */
    resetStats() {
        this.stats = {
            totalAnalyses: 0,
            facesDetected: 0,
            averageAge: 0,
            genderDistribution: { male: 0, female: 0 }
        };
    }

    /**
     * Compare two faces for similarity (basic implementation)
     */
    async compareFaces(face1Element, face2Element) {
        if (!this.modelsLoaded) {
            throw new Error('Models not loaded yet.');
        }

        try {
            // Get face descriptors
            const descriptor1 = await faceapi
                .detectSingleFace(face1Element, this.detectionOptions)
                .withFaceLandmarks()
                .withFaceDescriptor();

            const descriptor2 = await faceapi
                .detectSingleFace(face2Element, this.detectionOptions)
                .withFaceLandmarks()
                .withFaceDescriptor();

            if (!descriptor1 || !descriptor2) {
                throw new Error('Could not detect faces in one or both images.');
            }

            // Calculate distance between face descriptors
            const distance = faceapi.euclideanDistance(descriptor1.descriptor, descriptor2.descriptor);
            
            // Convert distance to similarity percentage (lower distance = higher similarity)
            const similarity = Math.max(0, Math.round((1 - distance) * 100));

            return {
                similarity,
                distance,
                match: similarity > 70 // Consider it a match if similarity > 70%
            };
        } catch (error) {
            console.error('Face comparison error:', error);
            throw error;
        }
    }

    /**
     * Validate image for face detection
     */
    validateImage(file) {
        const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        const maxSize = 10 * 1024 * 1024; // 10MB

        if (!validTypes.includes(file.type)) {
            throw new Error('Please select a valid image file (JPEG, PNG, GIF, or WebP).');
        }

        if (file.size > maxSize) {
            throw new Error('File size too large. Please select an image smaller than 10MB.');
        }

        return true;
    }

    /**
     * Process image for optimal face detection
     */
    processImageForDetection(imageElement) {
        // Create canvas for image processing
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Set optimal size for face detection (max 640px width)
        const maxWidth = 640;
        const ratio = Math.min(maxWidth / imageElement.naturalWidth, maxWidth / imageElement.naturalHeight);
        
        canvas.width = imageElement.naturalWidth * ratio;
        canvas.height = imageElement.naturalHeight * ratio;
        
        // Draw image to canvas
        ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);
        
        return canvas;
    }
}
