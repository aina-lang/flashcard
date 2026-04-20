import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '@/core/context/ThemeContext';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { BrainCircuit } from 'lucide-react-native';

interface LoadingOverlayProps {
  visible: boolean;
  message?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ visible, message = "L'IA analyse ton document..." }) => {
  const { colors, isDark } = useTheme();

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.container}>
        <BlurView intensity={30} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        
        <Animated.View 
          entering={FadeIn.duration(400)} 
          exiting={FadeOut.duration(300)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
            <BrainCircuit size={40} color={colors.primary} />
          </View>
          
          <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
          
          <Text style={[styles.title, { color: colors.text }]}>Analyse en cours</Text>
          <Text style={[styles.message, { color: colors.textDim }]}>{message}</Text>
          
          <View style={styles.tipContainer}>
            <Text style={[styles.tipTitle, { color: colors.primary }]}>ASTUCE</Text>
            <Text style={[styles.tipText, { color: colors.textMuted }]}>
              Les flashcards seront classées par importance pédagogique automatiquement.
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  card: {
    width: '80%',
    padding: 30,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  loader: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 30,
  },
  tipContainer: {
    width: '100%',
    padding: 15,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  tipTitle: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 16,
  }
});
