/**
 * expo-speech-recognition Production Integration Template
 * 
 * This script provides a complete React Native component demonstrating how to
 * implement speech recognition using 'expo-speech-recognition'.
 * This package wraps iOS SFSpeechRecognizer and Android SpeechRecognizer.
 * 
 * Features:
 * - Full permission handling
 * - Live streaming dictation (interim results)
 * - On-Device offline recognition fallback (privacy/no network support)
 * - Proper event listeners cleanup on unmount
 */

import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { ExpoSpeechRecognitionModule as SpeechRecognition, useSpeechRecognitionEvent } from 'expo-speech-recognition';

export default function ExpoSpeechRecognitionDemo() {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ==========================================
  // EVENT LISTENERS (Standard Web Speech API Polyfill)
  // ==========================================

  // Fired when the speech engine starts listening
  useSpeechRecognitionEvent('start', () => {
    setIsListening(true);
    setError(null);
  });

  // Fired when the session ends
  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
  });

  // Fired in real-time as words are spoken
  useSpeechRecognitionEvent('result', (event) => {
    const speechResult = event.results[0]?.transcript || '';
    setTranscript(speechResult);
  });

  // Fired on system or permissions error
  useSpeechRecognitionEvent('error', (event) => {
    console.error('[SpeechRecognition Error]', event.error, event.message);
    setError(`Error: ${event.message || event.error}`);
    setIsListening(false);
  });

  // ==========================================
  // SPEECH CONTROL FUNCTIONS
  // ==========================================

  const handleStartListening = async () => {
    try {
      // 1. Request microphone and speech recognition permissions
      const { granted } = await SpeechRecognition.requestPermissionsAsync();
      if (!granted) {
        setError('Microphone & Speech permissions are required.');
        return;
      }

      setTranscript('');

      // 2. Start the native engine
      SpeechRecognition.start({
        lang: 'en-US',
        interimResults: true, // Return text in real-time while speaking
        continuous: true,      // Continuous listening (doesn't cut off after pauses)

        // CRITICAL FOR PRIVACY: Force on-device machine learning
        // Runs Siri/Google ASR locally on-device. Eliminates server traffic and functions offline!
        // Supported on iOS and Android 13+
        requiresOnDeviceRecognition: true,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to start speech recognition');
    }
  };

  const handleStopListening = () => {
    SpeechRecognition.stop();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>OS Native Speech</Text>
        <Text style={styles.subtitle}>expo-speech-recognition v3.1.x</Text>
      </View>

      <View style={styles.transcriptCard}>
        <Text style={styles.cardHeader}>Transcript</Text>
        <Text style={styles.transcriptText}>
          {transcript || (isListening ? 'Speak now, listening...' : 'Press Start to speak')}
        </Text>
      </View>

      {error && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.controls}>
        {!isListening ? (
          <TouchableOpacity style={[styles.button, styles.startButton]} onPress={handleStartListening}>
            <Text style={styles.buttonText}>Start Recording</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.button, styles.stopButton]} onPress={handleStopListening}>
            <Text style={styles.buttonText}>Stop & Finalize</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 16,
  },
  header: {
    marginVertical: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  transcriptCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    marginVertical: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#A855F7',
    textTransform: 'uppercase',
    marginBottom: 10,
    letterSpacing: 1,
  },
  transcriptText: {
    fontSize: 16,
    color: '#E2E8F0',
    lineHeight: 24,
  },
  errorCard: {
    backgroundColor: '#451A03',
    borderColor: '#78350F',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#FDBA74',
    fontSize: 14,
    textAlign: 'center',
  },
  controls: {
    alignItems: 'center',
    marginBottom: 20,
  },
  button: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  startButton: {
    backgroundColor: '#A855F7',
  },
  stopButton: {
    backgroundColor: '#EF4444',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
