import { Platform } from 'react-native';

// URL du backend (10.0.2.2 pour l'émulateur Android, localhost pour iOS/Web)
const API_BASE_URL = Platform.OS === 'android' ? 'http://10.0.2.2:8000' : 'http://localhost:8000';

export interface GeneratedCard {
  front: string;
  back: string;
}

export interface GenerateResponse {
  cards: GeneratedCard[];
  count: number;
  extracted_text?: string;
  deck_name?: string;
}

export const apiClient = {
  /**
   * Génère des flashcards à partir d'une image
   */
  async generateFromImage(imageUri: string, language: string = 'fr', count: number = 10): Promise<GenerateResponse> {
    const formData = new FormData();
    
    // Préparation de l'image
    const filename = imageUri.split('/').pop() || 'image.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : `image/jpeg`;

    formData.append('image', {
      uri: imageUri,
      name: filename,
      type,
    } as any);
    
    formData.append('language', language);
    formData.append('count', count.toString());

    try {
      const response = await fetch(`${API_BASE_URL}/flashcard/generate-from-image`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la génération');
      }

      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  /**
   * Génère des flashcards à partir de texte brut
   */
  async generateFromText(text: string, language: string = 'fr', count: number = 10): Promise<GenerateResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/flashcard/generate-from-text`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, language, count }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Erreur lors de la génération');
      }

      return await response.json();
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }
};
