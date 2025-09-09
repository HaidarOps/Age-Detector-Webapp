import * as Human from '@vladmandic/human';

export class HumanService {
    constructor() {
        this.human = null;
        this.modelsLoaded = false;
    }

    async loadModels() {
        try {
            this.human = new Human.Human({
                // Use local models instead of CDN
                modelBasePath: '/models/human/',
                filter: { enabled: true, equalization: false },
                face: {
                    enabled: true,
                    detector: { rotation: false },
                    age: { enabled: true },
                    gender: { enabled: true },
                    emotion: { enabled: true }
                },
                body: { enabled: false },
                hand: { enabled: false },
                object: { enabled: false }
            });

            await this.human.load();
            this.modelsLoaded = true;
            return true;
        } catch (error) {
            console.error('Human Library loading failed:', error);
            throw error;
        }
    }

    async analyzeFaces(imageElement) {
        if (!this.modelsLoaded) {
            throw new Error('Human models not loaded');
        }

        const result = await this.human.detect(imageElement);
        
        if (!result.face || result.face.length === 0) {
            throw new Error('No faces detected');
        }

        return result.face.map((face, index) => ({
            id: index,
            age: Math.round(face.age || 0),
            gender: face.gender || 'unknown',
            genderConfidence: Math.round((face.genderScore || 0) * 100),
            emotion: face.emotion ? face.emotion[0]?.emotion : 'unknown',
            emotionConfidence: face.emotion ? Math.round((face.emotion[0]?.score || 0) * 100) : 0,
            confidence: Math.round((face.faceScore || 0) * 100),
            box: face.box,
            model: 'Human Library'
        }));
    }
}
