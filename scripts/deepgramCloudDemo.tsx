// @ts-nocheck
/**
 * Deepgram Nova-2 Real-Time WebSocket Streaming Template
 * 
 * Demonstrates streaming live microphone chunks directly from React Native
 * to Deepgram's ultra-low latency Cloud API over WebSockets.
 * 
 * Dependencies:
 * - react-native-live-audio-stream (for raw microphone buffer access)
 * - buffer (to serialize base64 chunks to raw binary buffers)
 */

import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, SafeAreaView } from 'react-native';
import AudioRecord from 'react-native-live-audio-stream';
import { Buffer } from 'buffer';

const DEEPGRAM_API_KEY = 'YOUR_DEEPGRAM_API_KEY'; // Replace with secure env variable

export default function DeepgramStreamingDemo() {
  const [transcript, setTranscript] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // 1. Initialize react-native-live-audio-stream
    // Must capture 16kHz Mono 16-bit PCM for optimal Deepgram accuracy
    AudioRecord.init({
      sampleRate: 16000,
      channels: 1,
      bitsPerSample: 16,
      audioSource: 6, // VOICE_RECOGNITION mic source (highly optimized by OS)
    });

    // Clean up streams and socket on component unmount
    return () => {
      handleStopStreaming();
    };
  }, []);

  const handleStartStreaming = async () => {
    setError(null);
    setTranscript('');

    try {
      addLog('Connecting to Deepgram Cloud WebSocket...');
      
      // 2. Connect to Deepgram's real-time streaming endpoint
      // Nova-2 provides the fastest time-to-first-token in 2026
      const wsUrl = 'wss://api.deepgram.com/v1/listen?encoding=linear16&sample_rate=16000&channels=1&model=nova-2';
      const ws = new WebSocket(wsUrl, ['token', DEEPGRAM_API_KEY]);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        setIsStreaming(true);
        addLog('WebSocket connected! Starting microphone recorder.');

        // 3. Audio record chunk-received callback
        AudioRecord.on('data', (base64Chunk: string) => {
          // Convert base64 string chunk from mic to raw binary buffer
          const pcmBuffer = Buffer.from(base64Chunk, 'base64');
          
          if (ws.readyState === WebSocket.OPEN) {
            // Stream raw binary bytes to cloud socket
            ws.send(pcmBuffer);
          }
        });

        // Start capturing microphone chunks
        AudioRecord.start();
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        const alternatives = data.channel?.alternatives;
        
        if (alternatives && alternatives[0]) {
          const textChunk = alternatives[0].transcript;
          // is_final = true indicates a fully completed phrase segment
          if (textChunk && data.is_final) {
            setTranscript((prev) => prev + (prev ? ' ' : '') + textChunk);
          }
        }
      };

      ws.onerror = (e) => {
        console.error('[Deepgram WS Error]', e);
        setError('WebSocket pipeline failure. Check connection or API token.');
      };

      ws.onclose = () => {
        setIsConnected(false);
        setIsStreaming(false);
        addLog('Deepgram connection closed cleanly.');
      };

    } catch (err: any) {
      setError(`Failed to initialize WebSocket: ${err.message}`);
    }
  };

  const handleStopStreaming = () => {
    // 1. Stop mic recorder
    try {
      AudioRecord.stop();
    } catch (e) {}

    // 2. Send close packet and close WebSocket
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) {
        // Send close JSON payload to let Deepgram flush final buffers
        wsRef.current.send(JSON.stringify({ type: 'CloseStream' }));
      }
      wsRef.current.close();
      wsRef.current = null;
    }

    setIsStreaming(false);
    setIsConnected(false);
  };

  const addLog = (msg: string) => {
    console.log(`[Deepgram Demo] ${msg}`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Cloud Dictation</Text>
        <Text style={styles.subtitle}>Deepgram Nova-2 (WebSocket Streaming)</Text>
      </View>

      <View style={styles.statusCard}>
        <Text style={styles.cardHeader}>Connection Pipeline</Text>
        <View style={styles.row}>
          <View style={[styles.dot, isConnected ? styles.dotGreen : styles.dotRed]} />
          <Text style={styles.statusText}>
            {isConnected ? 'Connected to api.deepgram.com (Live WebSocket)' : 'Disconnected'}
          </Text>
        </View>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>

      <View style={styles.transcriptCard}>
        <Text style={styles.badge}>Nova-2 Real-Time Tokenizer</Text>
        <Text style={styles.transcriptText}>
          {transcript || (isStreaming ? 'Listening and streaming audio...' : 'Press Start to Dictate')}
        </Text>
        {isStreaming && <ActivityIndicator color="#22D3EE" style={styles.indicator} />}
      </View>

      <View style={styles.controls}>
        {!isStreaming ? (
          <TouchableOpacity style={[styles.button, styles.startButton]} onPress={handleStartStreaming}>
            <Text style={styles.buttonText}>Start Cloud Dictation</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.button, styles.stopButton]} onPress={handleStopStreaming}>
            <Text style={styles.buttonText}>Stop WebSocket Connection</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030E14',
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
  statusCard: {
    backgroundColor: '#091E29',
    borderColor: '#0F3C54',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dotGreen: {
    backgroundColor: '#22D3EE',
  },
  dotRed: {
    backgroundColor: '#EF4444',
  },
  statusText: {
    color: '#E2E8F0',
    fontSize: 13,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    marginTop: 8,
  },
  transcriptCard: {
    flex: 1,
    backgroundColor: '#0E1C26',
    borderColor: '#19394D',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  badge: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#22D3EE',
    backgroundColor: 'rgba(34, 211, 238, 0.1)',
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
  indicator: {
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  controls: {
    marginBottom: 20,
  },
  button: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButton: {
    backgroundColor: '#22D3EE',
  },
  stopButton: {
    backgroundColor: '#EF4444',
  },
  buttonText: {
    color: '#080C14',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
