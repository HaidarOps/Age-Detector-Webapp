import * as faceapi from '@vladmandic/face-api';

export class FaceApiService {
    constructor() {
        this.modelsLoaded = false;
        this.MODEL_URL = '/models/face-api/'; // Local models
    }

    async loadModels() {
        try {
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(this.MODEL_URL),
                faceapi.nets.ageGenderNet.loadFromUri(this.MODEL_URL),
                faceapi.nets.faceExpressionNet.loadFromUri(this.MODEL_URL)
            ]);
            
            this.modelsLoaded = true;
            return true;
        } catch (error) {
            console.error('Face-API loading failed:', error);
            throw error;
        }
    }

    async analyzeFaces(imageElement) {
        if (!this.modelsLoaded) {
            throw new Error('Models not loaded');
        }

        const detections = await faceapi
            .detectAllFaces(imageElement, new faceapi.TinyFaceDetectorOptions())
            .withAgeAndGender()
            .withFaceExpressions();

        return detections.map((detection, index) => ({
            id: index,
            age: Math.round(detection.age),
            gender: detection.gender,
            genderConfidence: Math.round(detection.genderProbability * 100),
            emotion: this.getBestExpression(detection.expressions),
            confidence: Math.round(detection.detection.score * 100),
            box: detection.detection.box,
            model: 'Face-API'
        }));
    }

    getBestExpression(expressions) {
        return Object.entries(expressions)
            .reduce((best, [emotion, score]) => 
                score > best.score ? { emotion, score } : best, 
                { emotion: 'neutral', score: 0 }
            ).emotion;
    }
}
