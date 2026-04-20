import React from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { FlipCard } from './FlipCard';

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.4;

interface SwipeCardProps {
  front: string;
  back: string;
  onSwipeLeft: () => void;  // Incorrect
  onSwipeRight: () => void; // Correct
  onSwipeUp?: () => void;   // Hard
}

export const SwipeCard: React.FC<SwipeCardProps> = ({ 
  front, 
  back, 
  onSwipeLeft, 
  onSwipeRight,
  onSwipeUp 
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const isFlipped = useSharedValue(false);
  const [flippedState, setFlippedState] = React.useState(false);

  const toggleFlip = () => {
    setFlippedState(!flippedState);
    isFlipped.value = !isFlipped.value;
  };

  const gesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd((event) => {
      if (Math.abs(event.translationX) > SWIPE_THRESHOLD) {
        // Horizontal Swipe
        const direction = event.translationX > 0 ? 1 : -1;
        translateX.value = withSpring(direction * width * 1.5);
        if (direction > 0) runOnJS(onSwipeRight)();
        else runOnJS(onSwipeLeft)();
      } else if (event.translationY < -SWIPE_THRESHOLD && onSwipeUp) {
        // Upward Swipe
        translateY.value = withSpring(-height * 1.5);
        runOnJS(onSwipeUp)();
      } else {
        // Reset
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    const rotateZ = interpolate(
      translateX.value,
      [-width / 2, 0, width / 2],
      [-10, 0, 10],
      Extrapolate.CLAMP
    );

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotateZ: `${rotateZ}deg` },
      ],
    };
  });

  const overlayStyleLeft = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-SWIPE_THRESHOLD, -50], [1, 0], Extrapolate.CLAMP),
  }));

  const overlayStyleRight = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [50, SWIPE_THRESHOLD], [0, 1], Extrapolate.CLAMP),
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <FlipCard 
          front={front} 
          back={back} 
          isFlipped={flippedState} 
          onFlip={toggleFlip} 
        />
        
        {/* Overlays indicateurs */}
        <Animated.View style={[styles.overlay, styles.overlayLeft, overlayStyleLeft]}>
            <View style={[styles.badge, { borderColor: '#ef4444' }]}>
                <Animated.Text style={[styles.badgeText, { color: '#ef4444' }]}>OUBLIÉ</Animated.Text>
            </View>
        </Animated.View>

        <Animated.View style={[styles.overlay, styles.overlayRight, overlayStyleRight]}>
             <View style={[styles.badge, { borderColor: '#10b981' }]}>
                <Animated.Text style={[styles.badgeText, { color: '#10b981' }]}>CONNU</Animated.Text>
            </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
  },
  overlay: {
    position: 'absolute',
    top: 50,
    padding: 10,
    zIndex: 100,
  },
  overlayLeft: {
    right: 20,
    transform: [{ rotate: '15deg' }],
  },
  overlayRight: {
    left: 20,
    transform: [{ rotate: '-15deg' }],
  },
  badge: {
    borderWidth: 4,
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  badgeText: {
    fontSize: 32,
    fontWeight: '900',
  },
});
