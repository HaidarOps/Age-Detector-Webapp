import * as tf from '@tensorflow/tfjs';
import * as faceDetection from '@tensorflow-models/face-detection';

export class TensorFlowService {
    constructor() {
        this.detector = null;
        this.ageModel = null;
        this.modelsLoaded = false;
    }

    async loadModels() {
        try {
            // Load face detection
            this.detector = await faceDetection.createDetector(
                faceDetection.SupportedModels.MediaPipeBlazeFace,
                { runtime: 'tfjs' }
            );

            // Load or create age model
            this.ageModel = await this.loadAgeModel();
            
            this.modelsLoaded = true;
            return true;
        } catch (error) {
            console.error('TensorFlow.js loading failed:', error);
            throw error;
        }
    }

    async loadAgeModel() {
        try {
            // Try to load custom model first
            return await tf.loadLayersModel('/models/custom-age-model/model.json');
        } catch (error) {
            console.log('Custom model not found, creating demo model...');
            return this.createDemoAgeModel();
        }
    }

    createDemoAgeModel() {
        const model = tf.sequential({
            layers: [
                tf.layers.flatten({ inputShape: [64, 64, 3] }),
                tf.layers.dense({ units: 128, activation: 'relu' }),
                tf.layers.dropout({ rate: 0.2 }),
                tf.layers.dense({ units: 64, activation: 'relu' }),
                tf.layers.dense({ units: 1, activation: 'linear' })
            ]
        });

        model.compile({
            optimizer: 'adam',
            loss: 'meanSquaredError',
            metrics: ['mae']
        });

        return model;
    }

    async analyzeFaces(imageElement) {
        if (!this.modelsLoaded) {
            throw new Error('TensorFlow models not loaded');
        }

        const faces = await this.detector.estimateFaces(imageElement);
        
        if (faces.length === 0) {
            throw new Error('No faces detected');
        }

        return faces.map((face, index) => {
            // For demo - replace with real age prediction
            const demoAge = Math.round(20 + Math.random() * 50);
            
            return {
                id: index,
                age: demoAge,
                gender: Math.random() > 0.5 ? 'male' : 'female',
                genderConfidence: Math.round(50 + Math.random() * 40),
                emotion: 'neutral',
                confidence: Math.round(face.probability * 100),
                box: {
                    x: face.box.xMin,
                    y: face.box.yMin,
                    width: face.box.width,
                    height: face.box.height
                },
                model: 'TensorFlow.js'
            };
        });
    }
}
