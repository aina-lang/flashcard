import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  ease: number;
  interval: number;
  repetitions: number;
  dueDate: number;
  createdAt: number;
}

export interface Deck {
  id: string;
  name: string;
  description?: string;
  color: string;
  icon: string;
  cardCount: number;
}

const DECKS_KEY = "zaraflash_decks";
const CARDS_KEY = "zaraflash_cards";

type Listener = () => void;

export const FlashcardStore = {
  listeners: new Set<Listener>(),

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  },

  notify() {
    this.listeners.forEach(l => l());
  },

  async getDecks(): Promise<Deck[]> {
    const data = await AsyncStorage.getItem(DECKS_KEY);
    return data ? JSON.parse(data) : [];
  },

  async saveDeck(deck: Deck): Promise<void> {
    const decks = await this.getDecks();
    const index = decks.findIndex(d => d.id === deck.id);
    if (index > -1) decks[index] = deck;
    else decks.push(deck);
    await AsyncStorage.setItem(DECKS_KEY, JSON.stringify(decks));
    this.notify();
  },

  async getCards(deckId?: string): Promise<Flashcard[]> {
    const data = await AsyncStorage.getItem(CARDS_KEY);
    const allCards: Flashcard[] = data ? JSON.parse(data) : [];
    if (deckId) return allCards.filter(c => c.deckId === deckId);
    return allCards;
  },

  async saveCards(cards: Flashcard[]): Promise<void> {
    const existing = await this.getCards();
    const cardMap = new Map(existing.map(c => [c.id, c]));
    cards.forEach(c => cardMap.set(c.id, c));
    await AsyncStorage.setItem(CARDS_KEY, JSON.stringify(Array.from(cardMap.values())));
    this.notify();
  },

  async updateCard(card: Flashcard): Promise<void> {
    const cards = await this.getCards();
    const index = cards.findIndex(c => c.id === card.id);
    if (index > -1) {
      cards[index] = card;
      await AsyncStorage.setItem(CARDS_KEY, JSON.stringify(cards));
      this.notify();
    }
  }
};
