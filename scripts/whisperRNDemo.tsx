// @ts-nocheck
/**
 * whisper.rn Production Integration Template
 * 
 * Demonstrates on-device Whisper speech recognition using OpenAI's whisper.cpp 
 * bound directly to React Native's JS runtime via JSI.
 * 
 * Critical React Pattern:
 * - Always hold the 'WhisperContext' object inside a React 'useRef' hook!
 * - If you store it in local state, it will be garbage collected and re-instantiated
 *   on every single render, causing heavy native resource leaks and model reloads.
 */

import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Button, ActivityIndicator, SafeAreaView } from 'react-native';
import { initWhisperContext, WhisperContext } from 'whisper.rn';

export default function WhisperOnDeviceDemo() {
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [isModelReady, setIsModelReady] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isInferenceRunning, setIsInferenceRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // HOLD THE CONTEXT PERSISTENTLY
  const whisperContextRef = useRef<WhisperContext | null>(null);

  useEffect(() => {
    async function loadWhisperModel() {
      try {
        setIsModelLoading(true);
        setError(null);

        // 1. Initialize whisper.rn with a quantized tiny model compiled for ARM
        // Note: The model file (.bin format) MUST be bundled in iOS Assets or Android raw resources
        const context = await initWhisperContext({
          filePath: 'assets/whisper-tiny-en-q5.bin', // Quantized tiny model (~40-50MB)
          isModelInAssets: true,
        });

        // 2. Persist the reference
        whisperContextRef.current = context;
        setIsModelReady(true);
        console.log('[Whisper] Model loaded successfully in JSI runtime.');
      } catch (err: any) {
        console.error('[Whisper Load Error]', err);
        setError(`Failed to load model: ${err.message}`);
      } finally {
        setIsModelLoading(false);
      }
    }

    loadWhisperModel();

    // Cleanup context when component unmounts to prevent C++ memory leaks
    return () => {
      if (whisperContextRef.current) {
        whisperContextRef.current.release()
          .then(() => console.log('[Whisper] Context released cleanly.'))
          .catch((err) => console.error('[Whisper Release Error]', err));
      }
    };
  }, []);

  /**
   * Transcribe a recorded WAV file fully offline on the device CPU/GPU
   * @param localAudioUri Path to local audio (e.g. file:///path/to/record.wav)
   */
  const handleTranscribeLocalFile = async (localAudioUri: string) => {
    if (!whisperContextRef.current || !isModelReady) {
      setError('Whisper model is not ready yet.');
      return;
    }

    setIsInferenceRunning(true);
    setTranscript('');
    setError(null);

    try {
      const startTime = Date.now();

      // Start inference transcription promise
      const { promise } = whisperContextRef.current.transcribe(localAudioUri, {
        language: 'en',       // Language selector ('en' or 'auto')
        maxLen: 1,            // Token segmentation for VAD
        tokenTimestamps: false,
      });

      // Wait for execution completion
      const result = await promise;
      const durationMs = Date.now() - startTime;

      setTranscript(result.text);
      console.log(`[Whisper Inference] Completed in ${durationMs}ms: "${result.text}"`);
    } catch (err: any) {
      console.error('[Whisper Inference Error]', err);
      setError(`Transcription failed: ${err.message}`);
    } finally {
      setIsInferenceRunning(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>On-Device Whisper</Text>
        <Text style={styles.subtitle}>whisper.rn v0.5.x (whisper.cpp JSI)</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Runtime Status</Text>
        {isModelLoading && (
          <View style={styles.row}>
            <ActivityIndicator color="#A855F7" size="small" />
            <Text style={styles.statusText}>Compiling and loading Whisper weights...</Text>
          </View>
        )}

        {isModelReady && (
          <Text style={[styles.statusText, { color: '#4ADE80', fontWeight: 'bold' }]}>
            ✓ Model Cached & Loaded (Ready Offline)
          </Text>
        )}

        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>

      <View style={styles.transcriptCard}>
        <Text style={styles.cardHeader}>Offline Transcript</Text>
        {isInferenceRunning ? (
          <View style={styles.inferenceLoader}>
            <ActivityIndicator color="#C084FC" size="large" />
            <Text style={styles.loaderText}>Processing audio tensors on local CPU...</Text>
          </View>
        ) : (
          <Text style={styles.transcriptText}>
            {transcript || 'No transcript generated yet.'}
          </Text>
        )}
      </View>

      <View style={styles.controls}>
        <Button
          title="Transcribe Recorded File"
          color="#A855F7"
          disabled={!isModelReady || isInferenceRunning}
          onPress={() => handleTranscribeLocalFile('file:///Users/jayaprakash/Desktop/speachRecognitionScript/test.wav')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F19',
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
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    color: '#CBD5E1',
    fontSize: 14,
  },
  errorText: {
    color: '#F87171',
    fontSize: 14,
    marginTop: 6,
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
  cardHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A855F7',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  transcriptText: {
    fontSize: 15,
    color: '#E2E8F0',
    lineHeight: 22,
  },
  inferenceLoader: {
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
