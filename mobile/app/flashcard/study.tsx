import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, X, RefreshCcw, CheckCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/core/context/ThemeContext';
import { Flashcard, FlashcardStore } from '@/core/storage/flashcardStore';
import { SwipeCard } from '@/components/flashcard/SwipeCard';
import { calculateNextReview } from '@/core/algorithms/spacedRepetition';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

export default function StudyScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sessionStats, setSessionStats] = useState({ correct: 0, incorrect: 0 });

  const loadCards = useCallback(async () => {
    setLoading(true);
    const allCards = await FlashcardStore.getCards(deckId);
    
    // Filtrer les cartes à réviser (dueDate <= maintenant) ou toutes si mode spécifique
    const now = Date.now();
    const dueCards = allCards.filter(c => c.dueDate <= now);
    
    // Si pas de cartes dues, on peut proposer de réviser les nouvelles ou un mélange
    const studySet = dueCards.length > 0 ? dueCards : allCards.slice(0, 10);
    
    // Mélanger les cartes
    setCards(studySet.sort(() => Math.random() - 0.5));
    setLoading(false);
  }, [deckId]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleReview = async (grade: number) => {
    const currentCard = cards[currentIndex];
    if (!currentCard) return;

    // Haptic feedback
    if (grade >= 3) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

    // Mettre à jour les stats de session
    setSessionStats(prev => ({
      correct: prev.correct + (grade >= 3 ? 1 : 0),
      incorrect: prev.incorrect + (grade < 3 ? 1 : 0)
    }));

    // Calculer la prochaine révision
    const updatedCard = calculateNextReview(currentCard, grade);
    await FlashcardStore.updateCard(updatedCard);

    // Passer à la suivante
    setTimeout(() => {
      setCurrentIndex(prev => prev + 1);
    }, 300);
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Écran de fin de session
  if (currentIndex >= cards.length || cards.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()}>
                <X color={colors.text} size={24} />
            </TouchableOpacity>
        </View>
        
        <View style={styles.centerContent}>
            <View style={[styles.iconCircle, { backgroundColor: colors.primary + '20' }]}>
                <CheckCircle size={60} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>Session terminée !</Text>
            <Text style={[styles.subtitle, { color: colors.textDim }]}>
                Tu as révisé {cards.length} cartes aujourd'hui.
            </Text>

            <View style={styles.statsRow}>
                <StatBox label="Correct" value={sessionStats.correct} color="#10b981" />
                <StatBox label="À revoir" value={sessionStats.incorrect} color="#ef4444" />
            </View>

            <TouchableOpacity 
                style={[styles.primaryButton, { backgroundColor: colors.primary }]}
                onPress={() => router.back()}
            >
                <Text style={styles.primaryButtonText}>Retour au menu</Text>
            </TouchableOpacity>
        </View>
      </View>
    );
  }

  const currentCard = cards[currentIndex];
  const progress = (currentIndex / cards.length) * 100;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header avec barre de progression */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <X color={colors.text} size={24} />
        </TouchableOpacity>
        <View style={[styles.progressContainer, { backgroundColor: colors.border }]}>
          <View style={[styles.progressBar, { width: `${progress}%`, backgroundColor: colors.primary }]} />
        </View>
        <Text style={[styles.countText, { color: colors.textMuted }]}>
          {currentIndex + 1}/{cards.length}
        </Text>
      </View>

      {/* Stack de cartes */}
      <View style={styles.cardStack}>
        {/* On affiche la carte suivante en dessous pour l'effet visuel (optionnel) */}
        {currentIndex + 1 < cards.length && (
            <View style={[styles.nextCardShadow, { backgroundColor: colors.card, borderColor: colors.border }]} />
        )}

        <SwipeCard 
          key={currentCard.id}
          front={currentCard.front}
          back={currentCard.back}
          onSwipeLeft={() => handleReview(0)}  // Oublié
          onSwipeRight={() => handleReview(5)} // Facile
          onSwipeUp={() => handleReview(2)}    // Difficile
        />
      </View>

      {/* Boutons d'action rapides */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
          <TouchableOpacity 
            style={[styles.actionBtn, { borderColor: '#ef4444' }]} 
            onPress={() => handleReview(0)}
          >
              <Text style={{ color: '#ef4444', fontWeight: '800' }}>OUBLIÉ</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, { borderColor: '#f59e0b' }]} 
            onPress={() => handleReview(2)}
          >
              <Text style={{ color: '#f59e0b', fontWeight: '800' }}>MOYEN</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, { borderColor: '#10b981' }]} 
            onPress={() => handleReview(5)}
          >
              <Text style={{ color: '#10b981', fontWeight: '800' }}>CONNU</Text>
          </TouchableOpacity>
      </View>
    </View>
  );
}

const StatBox = ({ label, value, color }: { label: string, value: number, color: string }) => (
    <View style={styles.statBox}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    height: 60,
    gap: 15,
  },
  progressContainer: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 40,
  },
  cardStack: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextCardShadow: {
    width: width * 0.82,
    height: width * 0.82 * 1.4,
    borderRadius: 24,
    borderWidth: 1,
    position: 'absolute',
    bottom: height * 0.12,
    opacity: 0.5,
    transform: [{ scale: 0.95 }, { translateY: 20 }],
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 15,
    paddingHorizontal: 20,
  },
  actionBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    minWidth: 100,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 30,
    marginBottom: 50,
  },
  statBox: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    marginTop: 4,
  },
  primaryButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
});
