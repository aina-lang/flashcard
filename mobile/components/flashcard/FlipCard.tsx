import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  interpolate,
  withTiming
} from 'react-native-reanimated';
import { useTheme } from '@/core/context/ThemeContext';

interface FlipCardProps {
  front: string;
  back: string;
  isFlipped: boolean;
  onFlip: () => void;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH * 1.4;

export const FlipCard: React.FC<FlipCardProps> = ({ front, back, isFlipped, onFlip }) => {
  const { colors } = useTheme();
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withSpring(isFlipped ? 180 : 0, {
      damping: 15,
      stiffness: 90
    });
  }, [isFlipped]);

  const frontStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotateY: `${rotation.value}deg` }],
      backfaceVisibility: 'hidden',
    };
  });

  const backStyle = useAnimatedStyle(() => {
    return {
      transform: [{ rotateY: `${rotation.value - 180}deg` }],
      backfaceVisibility: 'hidden',
    };
  });

  return (
    <TouchableOpacity activeOpacity={1} onPress={onFlip} style={styles.container}>
      <View>
        <Animated.View style={[styles.card, frontStyle, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textMuted }]}>QUESTION</Text>
          <Text style={[styles.text, { color: colors.text }]}>{front}</Text>
        </Animated.View>

        <Animated.View style={[styles.card, styles.cardBack, backStyle, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.primary }]}>RÉPONSE</Text>
          <Text style={[styles.text, { color: colors.text }]}>{back}</Text>
        </Animated.View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 24,
    padding: 32,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  cardBack: {
    position: 'absolute',
    top: 0,
  },
  label: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    position: 'absolute',
    top: 30,
  },
  text: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 34,
  },
});
