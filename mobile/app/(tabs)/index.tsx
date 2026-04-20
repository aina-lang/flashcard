import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { Play, Zap, Calendar, TrendingUp, BookOpen } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/core/context/ThemeContext';
import { FlashcardStore } from '@/core/storage/flashcardStore';

export default function DashboardScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [dueCount, setDueCount] = useState(0);
  const [totalCards, setTotalCards] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const cards = await FlashcardStore.getCards();
    const now = Date.now();
    const due = cards.filter(c => c.dueDate <= now);
    setDueCount(due.length);
    setTotalCards(cards.length);
  }, []);

  useEffect(() => {
    loadData();
    const sub = FlashcardStore.subscribe(loadData);
    return () => sub();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 100 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.textMuted }]}>Bonjour ! 👋</Text>
          <Text style={[styles.title, { color: colors.text }]}>Prêt à réviser ?</Text>
        </View>
        <TouchableOpacity style={[styles.streakBadge, { backgroundColor: colors.primary + '15' }]}>
            <Zap size={16} color={colors.primary} fill={colors.primary} />
            <Text style={[styles.streakText, { color: colors.primary }]}>7 jours</Text>
        </TouchableOpacity>
      </View>

      {/* Main Action Card */}
      <TouchableOpacity 
        style={[styles.mainCard, { backgroundColor: colors.primary }]}
        onPress={() => router.push('/flashcard/study')}
      >
          <View style={styles.mainCardContent}>
              <Text style={styles.mainCardCount}>{dueCount}</Text>
              <Text style={styles.mainCardLabel}>Cartes à réviser aujourd'hui</Text>
              <View style={styles.startButton}>
                  <Play size={20} color={colors.primary} fill={colors.primary} />
                  <Text style={[styles.startButtonText, { color: colors.primary }]}>COMMENCER</Text>
              </View>
          </View>
          <View style={styles.mainCardDecoration} />
      </TouchableOpacity>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
          <View style={[styles.statItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.statIcon, { backgroundColor: '#3b82f620' }]}>
                  <BookOpen size={20} color="#3b82f6" />
              </View>
              <Text style={[styles.statVal, { color: colors.text }]}>{totalCards}</Text>
              <Text style={[styles.statLab, { color: colors.textDim }]}>Total cartes</Text>
          </View>
          
          <View style={[styles.statItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.statIcon, { backgroundColor: '#10b98120' }]}>
                  <TrendingUp size={20} color="#10b981" />
              </View>
              <Text style={[styles.statVal, { color: colors.text }]}>85%</Text>
              <Text style={[styles.statLab, { color: colors.textDim }]}>Maîtrise</Text>
          </View>
      </View>

      {/* Daily Goal */}
      <View style={[styles.goalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.goalHeader}>
              <Calendar size={18} color={colors.textMuted} />
              <Text style={[styles.goalTitle, { color: colors.text }]}>Objectif du jour</Text>
              <Text style={[styles.goalProgress, { color: colors.primary }]}>12/20</Text>
          </View>
          <View style={[styles.progressBg, { backgroundColor: colors.border }]}>
              <View style={[styles.progressFill, { width: '60%', backgroundColor: colors.primary }]} />
          </View>
      </View>

      {/* Recent Activity Placeholder */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Activité récente</Text>
      <View style={styles.emptyActivity}>
          <Text style={{ color: colors.textMuted }}>Pas encore d'activité aujourd'hui.</Text>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  greeting: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  title: { fontSize: 26, fontWeight: '900' },
  streakBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  streakText: { fontWeight: '800', fontSize: 13 },
  
  mainCard: { height: 200, borderRadius: 32, overflow: 'hidden', marginBottom: 25, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 15 },
  mainCardContent: { flex: 1, padding: 25, justifyContent: 'center' },
  mainCardCount: { fontSize: 48, fontWeight: '900', color: '#fff' },
  mainCardLabel: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginBottom: 20 },
  mainCardDecoration: { position: 'absolute', right: -40, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.1)' },
  
  startButton: { backgroundColor: '#fff', alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 14 },
  startButtonText: { fontWeight: '900', fontSize: 14, letterSpacing: 1 },

  statsGrid: { flexDirection: 'row', gap: 15, marginBottom: 25 },
  statItem: { flex: 1, padding: 15, borderRadius: 20, borderWidth: 1 },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  statVal: { fontSize: 18, fontWeight: '800' },
  statLab: { fontSize: 12, fontWeight: '600' },

  goalCard: { padding: 20, borderRadius: 20, borderWidth: 1, marginBottom: 30 },
  goalHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 15 },
  goalTitle: { flex: 1, fontSize: 15, fontWeight: '700' },
  goalProgress: { fontWeight: '800' },
  progressBg: { height: 8, borderRadius: 4 },
  progressFill: { height: '100%', borderRadius: 4 },

  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 15 },
  emptyActivity: { height: 100, alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: '#ccc', borderRadius: 20 }
});