import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, TextInput, Modal } from 'react-native';
import { useTheme } from '@/core/context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashcardStore, Deck } from '@/core/storage/flashcardStore';
import { Plus, Book, MoreVertical, Play, Trash2, Edit3 } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function DecksScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [decks, setDecks] = useState<Deck[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newDeckName, setNewDeckName] = useState('');

  const loadDecks = useCallback(async () => {
    const data = await FlashcardStore.getDecks();
    setDecks(data);
  }, []);

  useEffect(() => {
    loadDecks();
    const sub = FlashcardStore.subscribe(loadDecks);
    return () => sub();
  }, [loadDecks]);

  const handleCreateDeck = async () => {
    if (!newDeckName.trim()) return;

    const newDeck: Deck = {
      id: Math.random().toString(36).substr(2, 9),
      name: newDeckName,
      color: colors.primary,
      icon: 'book',
      cardCount: 0
    };

    await FlashcardStore.saveDeck(newDeck);
    setNewDeckName('');
    setModalVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const renderDeckItem = ({ item }: { item: Deck }) => (
    <TouchableOpacity 
      style={[styles.deckCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => router.push({ pathname: '/flashcard/study', params: { deckId: item.id } })}
    >
      <View style={[styles.deckIcon, { backgroundColor: item.color + '15' }]}>
        <Book size={24} color={item.color} />
      </View>
      
      <View style={styles.deckInfo}>
        <Text style={[styles.deckName, { color: colors.text }]}>{item.name}</Text>
        <Text style={[styles.deckCount, { color: colors.textDim }]}>{item.cardCount} cartes</Text>
      </View>

      <TouchableOpacity style={styles.playBtn} onPress={() => router.push({ pathname: '/flashcard/study', params: { deckId: item.id } })}>
        <Play size={20} color={colors.primary} fill={colors.primary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 20 }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Mes Decks</Text>
        <TouchableOpacity 
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => setModalVisible(true)}
        >
            <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList 
        data={decks}
        renderItem={renderDeckItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
            <View style={styles.emptyContainer}>
                <Text style={{ color: colors.textDim }}>Aucun deck pour le moment.</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 10 }}>Crées-en un ou utilise le Scan IA !</Text>
            </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide">
          <View style={styles.modalOverlay}>
              <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Nouveau Deck</Text>
                  <TextInput 
                    style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                    placeholder="Nom du deck (ex: Anatomie, Histoire...)"
                    placeholderTextColor={colors.textMuted}
                    value={newDeckName}
                    onChangeText={setNewDeckName}
                    autoFocus
                  />
                  <View style={styles.modalButtons}>
                      <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.modalBtn}>
                          <Text style={{ color: colors.textDim }}>Annuler</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        onPress={handleCreateDeck} 
                        style={[styles.modalBtn, styles.modalBtnPrimary, { backgroundColor: colors.primary }]}
                      >
                          <Text style={{ color: '#fff', fontWeight: '800' }}>Créer</Text>
                      </TouchableOpacity>
                  </View>
              </View>
          </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 25,
    marginBottom: 25
  },
  title: { fontSize: 32, fontWeight: '900' },
  addBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  
  listContent: { paddingHorizontal: 25, paddingBottom: 100 },
  deckCard: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 18, 
    borderRadius: 24, 
    borderWidth: 1, 
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5
  },
  deckIcon: { width: 50, height: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  deckInfo: { flex: 1, marginLeft: 15 },
  deckName: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  deckCount: { fontSize: 13, fontWeight: '600' },
  playBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },

  emptyContainer: { height: 300, alignItems: 'center', justifyContent: 'center' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { padding: 30, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  modalTitle: { fontSize: 24, fontWeight: '900', marginBottom: 20 },
  input: { borderWidth: 1, borderRadius: 16, padding: 15, fontSize: 16, marginBottom: 25 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 15 },
  modalBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12 },
  modalBtnPrimary: { minWidth: 100, alignItems: 'center' }
});
