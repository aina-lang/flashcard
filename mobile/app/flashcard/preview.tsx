import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Save, Trash2, Plus, Edit2, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/core/context/ThemeContext';
import { FlashcardStore, Flashcard, Deck } from '@/core/storage/flashcardStore';
import { INITIAL_SM2_VALUES } from '@/core/algorithms/spacedRepetition';
import * as Haptics from 'expo-haptics';

export default function PreviewScreen() {
  const { cards: cardsParam } = useLocalSearchParams<{ cards: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Parser les cartes reçues
  const initialCards = JSON.parse(cardsParam || '[]');
  const [cards, setCards] = useState<any[]>(initialCards.map((c: any, i: number) => ({ ...c, id: `temp-${i}` })));
  const [saving, setSaving] = useState(false);

  const handleDelete = (id: string) => {
    setCards(cards.filter(c => c.id !== id));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleUpdate = (id: string, field: 'front' | 'back', value: string) => {
    setCards(cards.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const handleSaveAll = async () => {
    if (cards.length === 0) return;
    setSaving(true);
    
    try {
      // Pour l'instant, on crée un deck par défaut ou on demande
      // Simulation: enregistrer dans un deck "Import IA"
      const decks = await FlashcardStore.getDecks();
      let targetDeck = decks.find(d => d.name === "Import IA");
      
      if (!targetDeck) {
        targetDeck = {
          id: Math.random().toString(36).substr(2, 9),
          name: "Import IA",
          color: colors.primary,
          icon: "brain",
          cardCount: 0
        };
        await FlashcardStore.saveDeck(targetDeck);
      }

      const flashcards: Flashcard[] = cards.map(c => ({
        id: Math.random().toString(36).substr(2, 9),
        deckId: targetDeck!.id,
        front: c.front,
        back: c.back,
        ...INITIAL_SM2_VALUES,
        dueDate: Date.now(),
        createdAt: Date.now()
      }));

      await FlashcardStore.saveCards(flashcards);
      
      // Mettre à jour le compte du deck
      targetDeck.cardCount += flashcards.length;
      await FlashcardStore.saveDeck(targetDeck);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Succès", `${flashcards.length} cartes ajoutées au deck "Import IA"`, [
        { text: "OK", onPress: () => router.push('/(tabs)/decks') }
      ]);
    } catch (error) {
      Alert.alert("Erreur", "Impossible de sauvegarder les cartes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft color={colors.text} size={28} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Vérification</Text>
        <TouchableOpacity 
          onPress={handleSaveAll} 
          disabled={saving || cards.length === 0}
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
        >
          <Save color="#fff" size={20} />
          <Text style={styles.saveBtnText}>Enregistrer</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.subtitle, { color: colors.textDim }]}>
          {cards.length} cartes générées. Tu peux les modifier ou supprimer celles qui ne te plaisent pas.
        </Text>

        {cards.map((card, index) => (
          <View key={card.id} style={[styles.cardItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardIndex, { color: colors.primary }]}>CARTE {index + 1}</Text>
              <TouchableOpacity onPress={() => handleDelete(card.id)}>
                <Trash2 size={18} color="#ef4444" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textMuted }]}>RECTO (QUESTION)</Text>
              <TextInput 
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                value={card.front}
                onChangeText={(val) => handleUpdate(card.id, 'front', val)}
                multiline
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textMuted }]}>VERSO (RÉPONSE)</Text>
              <TextInput 
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                value={card.back}
                onChangeText={(val) => handleUpdate(card.id, 'back', val)}
                multiline
              />
            </View>
          </View>
        ))}

        {cards.length === 0 && (
          <View style={styles.empty}>
             <Text style={{ color: colors.textDim }}>Aucune carte à importer.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20, 
    height: 70 
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '900' },
  saveBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    paddingHorizontal: 15, 
    paddingVertical: 8, 
    borderRadius: 12 
  },
  saveBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  
  scrollContent: { padding: 20, paddingBottom: 100 },
  subtitle: { fontSize: 14, marginBottom: 25, lineHeight: 20 },
  
  cardItem: { 
    padding: 20, 
    borderRadius: 24, 
    borderWidth: 1, 
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  cardIndex: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 10, fontWeight: '800', marginBottom: 8, letterSpacing: 0.5 },
  input: { 
    borderWidth: 1, 
    borderRadius: 12, 
    padding: 12, 
    fontSize: 15, 
    textAlignVertical: 'top',
    minHeight: 50
  },
  empty: { height: 200, alignItems: 'center', justifyContent: 'center' }
});
