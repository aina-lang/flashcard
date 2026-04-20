import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useTheme } from '@/core/context/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera as CameraIcon, FileText, Image as ImageIcon, Sparkles } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { apiClient } from '@/core/api/apiClient';
import { LoadingOverlay } from '@/components/ui/LoadingOverlay';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function ScanScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  const handlePickImage = async (useCamera: boolean) => {
    const permissionResult = useCamera 
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert("Permission requise", "L'accès à la caméra ou à la galerie est nécessaire.");
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8, base64: false })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.8, base64: false });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      processImage(result.assets[0].uri);
    }
  };

  const processImage = async (uri: string) => {
    setLoading(true);
    setLoadingMessage("L'IA analyse ton document...");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      const response = await apiClient.generateFromImage(uri);
      
      if (response.cards && response.cards.length > 0) {
        // Navigation vers la preview avec les cartes
        router.push({
          pathname: '/flashcard/preview',
          params: { cards: JSON.stringify(response.cards) }
        });
      } else {
        Alert.alert("Aucune carte", "L'IA n'a pas pu extraire de questions de cette image.");
      }
    } catch (error: any) {
      Alert.alert("Erreur IA", error.message || "Impossible d'analyser l'image.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 20 }]}>
      <LoadingOverlay visible={loading} message={loadingMessage} />

      <View style={styles.header}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
            <Sparkles size={30} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Scan & Import</Text>
        <Text style={[styles.subtitle, { color: colors.textDim }]}>
            Prends une photo de tes cours ou de tes notes, et laisse l'IA créer tes flashcards.
        </Text>
      </View>

      <View style={styles.grid}>
          <ScanOption 
            icon={<CameraIcon size={32} color={colors.primary} />} 
            label="Prendre Photo" 
            onPress={() => handlePickImage(true)}
            colors={colors} 
          />
          <ScanOption 
            icon={<ImageIcon size={32} color={colors.primary} />} 
            label="Galerie" 
            onPress={() => handlePickImage(false)}
            colors={colors} 
          />
          <ScanOption 
            icon={<FileText size={32} color={colors.primary} />} 
            label="Importer PDF" 
            onPress={() => Alert.alert("Bientôt", "L'import PDF arrive prochainement !")}
            colors={colors} 
            disabled
          />
      </View>

      <View style={[styles.infoBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.infoTitle, { color: colors.text }]}>Comment ça marche ?</Text>
          <Text style={[styles.infoText, { color: colors.textMuted }]}>
              Notre IA (Llama 3.2 + LLaVA) analyse le contenu visuel, extrait le texte et formule des questions/réponses pédagogiques pertinentes.
          </Text>
      </View>
    </View>
  );
}

const ScanOption = ({ icon, label, colors, onPress, disabled }: any) => (
    <TouchableOpacity 
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.option, 
        { backgroundColor: colors.card, borderColor: colors.border },
        disabled && { opacity: 0.5 }
      ]}
    >
        {icon}
        <Text style={[styles.optionLabel, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 25 },
  header: { alignItems: 'center', marginBottom: 40 },
  iconCircle: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 32, fontWeight: '900', marginBottom: 12 },
  subtitle: { fontSize: 16, textAlign: 'center', lineHeight: 24, paddingHorizontal: 10 },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 15, justifyContent: 'center' },
  option: { 
    width: '47%', 
    aspectRatio: 1, 
    borderRadius: 28, 
    borderWidth: 1, 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: 15,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  optionLabel: { fontWeight: '800', fontSize: 15 },

  infoBox: { marginTop: 40, padding: 25, borderRadius: 24, borderWidth: 1 },
  infoTitle: { fontSize: 18, fontWeight: '900', marginBottom: 10 },
  infoText: { fontSize: 14, lineHeight: 22 }
});
