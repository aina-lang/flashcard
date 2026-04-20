import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { useTheme } from '@/core/context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashcardStore } from '@/core/storage/flashcardStore';
import { Trophy, Flame, Calendar, CheckCircle, TrendingUp, Clock } from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function StatsScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [stats, setStats] = useState({
    totalCards: 0,
    masteredCount: 0,
    dueToday: 0,
    streak: 7, // Mock streak
    accuracy: 85, // Mock accuracy
    weeklyData: [12, 18, 5, 25, 14, 20, 10] // Mock data
  });

  const loadStats = useCallback(async () => {
    const cards = await FlashcardStore.getCards();
    const mastered = cards.filter(c => c.ease > 3).length;
    const now = Date.now();
    const due = cards.filter(c => c.dueDate <= now).length;
    
    setStats(prev => ({
      ...prev,
      totalCards: cards.length,
      masteredCount: mastered,
      dueToday: due
    }));
  }, []);

  useEffect(() => {
    loadStats();
    const sub = FlashcardStore.subscribe(loadStats);
    return () => sub();
  }, [loadStats]);

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 100 }}
    >
      <Text style={[styles.title, { color: colors.text }]}>Tableau de bord</Text>
      
      {/* Top Cards */}
      <View style={styles.topGrid}>
          <View style={[styles.topCard, { backgroundColor: colors.primary }]}>
              <Flame size={24} color="#fff" fill="#fff" />
              <Text style={styles.topCardVal}>{stats.streak}</Text>
              <Text style={styles.topCardLab}>Jours de série</Text>
          </View>
          <View style={[styles.topCard, { backgroundColor: '#3b82f6' }]}>
              <Trophy size={24} color="#fff" fill="#fff" />
              <Text style={styles.topCardVal}>{stats.masteredCount}</Text>
              <Text style={styles.topCardLab}>Cartes maîtrisées</Text>
          </View>
      </View>

      {/* Main Stats */}
      <View style={[styles.mainStats, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.statRow}>
              <StatItem 
                icon={<CheckCircle size={20} color="#10b981" />} 
                label="Précision" 
                value={`${stats.accuracy}%`} 
                colors={colors} 
              />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <StatItem 
                icon={<Clock size={20} color="#f59e0b" />} 
                label="Temps d'étude" 
                value="2.5h" 
                colors={colors} 
              />
          </View>
      </View>

      {/* Activity Chart */}
      <View style={[styles.chartContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.chartHeader}>
              <TrendingUp size={20} color={colors.primary} />
              <Text style={[styles.chartTitle, { color: colors.text }]}>Activité hebdomadaire</Text>
          </View>
          
          <View style={styles.barChart}>
              {stats.weeklyData.map((val, i) => (
                  <View key={i} style={styles.barWrapper}>
                      <View 
                        style={[
                            styles.bar, 
                            { 
                                height: val * 4, 
                                backgroundColor: i === 6 ? colors.primary : colors.primary + '30',
                                borderRadius: 6
                            }
                        ]} 
                      />
                      <Text style={[styles.barLab, { color: colors.textMuted }]}>
                          {['L', 'M', 'M', 'J', 'V', 'S', 'D'][i]}
                      </Text>
                  </View>
              ))}
          </View>
      </View>

      {/* Detailed Progress */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Progression détaillée</Text>
      <ProgressRow label="Nouveau" count={stats.totalCards - stats.masteredCount} total={stats.totalCards} color="#94a3b8" colors={colors} />
      <ProgressRow label="En cours" count={stats.dueToday} total={stats.totalCards} color="#f59e0b" colors={colors} />
      <ProgressRow label="Appris" count={stats.masteredCount} total={stats.totalCards} color="#10b981" colors={colors} />

    </ScrollView>
  );
}

const StatItem = ({ icon, label, value, colors }: any) => (
    <View style={styles.statItem}>
        <View style={styles.statIconHeader}>
            {icon}
            <Text style={[styles.statItemLab, { color: colors.textDim }]}>{label}</Text>
        </View>
        <Text style={[styles.statItemVal, { color: colors.text }]}>{value}</Text>
    </View>
);

const ProgressRow = ({ label, count, total, color, colors }: any) => {
    const progress = total > 0 ? (count / total) * 100 : 0;
    return (
        <View style={styles.progressRow}>
            <View style={styles.progressText}>
                <Text style={[styles.progressLab, { color: colors.text }]}>{label}</Text>
                <Text style={[styles.progressCount, { color: colors.textDim }]}>{count}</Text>
            </View>
            <View style={[styles.progressBg, { backgroundColor: colors.border }]}>
                <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: color }]} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 25 },
  title: { fontSize: 32, fontWeight: '900', marginBottom: 25 },
  
  topGrid: { flexDirection: 'row', gap: 15, marginBottom: 25 },
  topCard: { flex: 1, padding: 20, borderRadius: 28, elevation: 4 },
  topCardVal: { fontSize: 28, fontWeight: '900', color: '#fff', marginTop: 12 },
  topCardLab: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.8)' },

  mainStats: { padding: 20, borderRadius: 28, borderWidth: 1, marginBottom: 25 },
  statRow: { flexDirection: 'row', alignItems: 'center' },
  statItem: { flex: 1, alignItems: 'center' },
  statIconHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  statItemLab: { fontSize: 12, fontWeight: '700' },
  statItemVal: { fontSize: 20, fontWeight: '900' },
  divider: { width: 1, height: 40, marginHorizontal: 10 },

  chartContainer: { padding: 25, borderRadius: 32, borderWidth: 1, marginBottom: 35 },
  chartHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 30 },
  chartTitle: { fontSize: 16, fontWeight: '800' },
  barChart: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 120 },
  barWrapper: { alignItems: 'center', gap: 10 },
  bar: { width: 20 },
  barLab: { fontSize: 10, fontWeight: '800' },

  sectionTitle: { fontSize: 20, fontWeight: '900', marginBottom: 20 },
  progressRow: { marginBottom: 20 },
  progressText: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  progressLab: { fontSize: 15, fontWeight: '700' },
  progressCount: { fontSize: 14, fontWeight: '800' },
  progressBg: { height: 10, borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%' },
});
