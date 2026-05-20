// @ts-nocheck
/**
 * react-native-executorch Production Integration Template
 * 
 * Demonstrates on-device speech-to-text using Meta's ExecuTorch runtime 
 * for React Native, maintained by Software Mansion (React Native core team).
 * 
 * ExecuTorch operates models fully locally using highly optimized C++ kernels
 * and delegates processing to the XNNPACK backend for massive performance boosts
 * on mobile CPU/NPU chips.
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View, Button, ActivityIndicator, SafeAreaView } from 'react-native';
import { useSpeechToText, SpeechToTextLanguage, WHISPER_TINY_EN } from 'react-native-executorch';

export default function ExecuTorchSpeechDemo() {
  const [transcript, setTranscript] = useState('');
  const [isInferenceRunning, setIsInferenceRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ==========================================
  // INITIALIZE EXECUTORCH HOOK
  // ==========================================
  // Configures the Hugging Face weights and model runtime targets.
  // Models are cached on the device filesystem once downloaded.
  const { transcribe, isModelLoaded } = useSpeechToText({
    model: 'WHISPER_TINY_EN',
    encoderSource: 'https://huggingface.co/software-mansion/executorch-whisper/resolve/main/whisper_encoder.pte',
    decoderSource: 'https://huggingface.co/software-mansion/executorch-whisper/resolve/main/whisper_decoder.pte',
    tokenizerSource: 'https://huggingface.co/software-mansion/executorch-whisper/resolve/main/tokenizer.json',
  });

  /**
   * Run ExecuTorch Whisper inference on raw 16kHz Mono Float32 PCM sample array
   * @param rawPCMFloatArray Raw 16kHz mono audio float buffer
   */
  const handleTranscribeAudioBuffer = async (rawPCMFloatArray: Float32Array) => {
    if (!isModelLoaded) {
      setError('ExecuTorch Whisper weights are still downloading/loading...');
      return;
    }

    setIsInferenceRunning(true);
    setTranscript('');
    setError(null);

    try {
      const startTime = Date.now();

      // Execute on-device quantized model
      const result = await transcribe({
        audioData: rawPCMFloatArray, // Must be 16kHz Mono Float32 PCM array
        audioLanguage: SpeechToTextLanguage.English, // Options: Spanish, French, Multilingual etc.
      });

      const latencyMs = Date.now() - startTime;
      setTranscript(result.text);
      console.log(`[ExecuTorch completed in ${latencyMs}ms]: "${result.text}"`);
    } catch (err: any) {
      console.error('[ExecuTorch Inference Error]', err);
      setError(`Inference failed: ${err.message || err}`);
    } finally {
      setIsInferenceRunning(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>ExecuTorch STT</Text>
        <Text style={styles.subtitle}>react-native-executorch (Meta AI)</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardHeader}>Engine Status</Text>
        <Text style={[styles.statusText, isModelLoaded ? styles.loadedText : styles.loadingText]}>
          {isModelLoaded
            ? '✓ Whisper Quantized Model Compiled & Loaded (XNNPACK Backend active)'
            : '⏱ Loading model weights. Fetching PTE binaries from Hugging Face...'}
        </Text>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>

      <View style={styles.transcriptCard}>
        <Text style={styles.badge}>Quantized Whisper-tiny</Text>
        {isInferenceRunning ? (
          <View style={styles.loader}>
            <ActivityIndicator color="#E879F9" size="large" />
            <Text style={styles.loaderText}>Running ExecuTorch forward tensor pass...</Text>
          </View>
        ) : (
          <Text style={styles.transcriptText}>
            {transcript || 'Awaiting microphone buffer transcription...'}
          </Text>
        )}
      </View>

      <View style={styles.controls}>
        <Button
          title="Simulate Transcribing PCM Buffer"
          color="#E879F9"
          disabled={!isModelLoaded || isInferenceRunning}
          onPress={() => {
            // Send empty/dummy 1-second 16kHz audio buffer for demonstration
            const dummyBuffer = new Float32Array(16000);
            handleTranscribeAudioBuffer(dummyBuffer);
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09050F',
    padding: 16,
  },
  header: {
    marginVertical: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF',
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#150E22',
    borderColor: '#2D1B4E',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 6,
  },
  statusText: {
    fontSize: 13,
    lineHeight: 18,
  },
  loadingText: {
    color: '#FBBF24',
  },
  loadedText: {
    color: '#E879F9',
    fontWeight: '600',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    marginTop: 8,
  },
  transcriptCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  badge: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#E879F9',
    backgroundColor: 'rgba(232, 121, 249, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  transcriptText: {
    fontSize: 15,
    color: '#E2E8F0',
    lineHeight: 22,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loaderText: {
    color: '#94A3B8',
    fontSize: 13,
  },
  controls: {
    marginBottom: 20,
  },
});
