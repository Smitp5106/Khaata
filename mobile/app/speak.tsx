import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RecordingPresets, useAudioRecorder } from 'expo-audio';
import { ArrowLeft, Check, Mic, Play, Square, X } from 'lucide-react-native';
import { SoundBars } from '@/components/SoundBars';
import { useKhaataStore } from '@/hooks/useKhaataStore';
import {
  playAudioUri,
  requestMicrophonePermission,
  startRecordingSession,
  stopRecordingSession,
} from '@/services/audioService';
import {
  advanceSampleUtterance,
  extractTransactionFromTranscript,
  getSimulatedLiveTranscript,
} from '@/services/mockAiService';
import {
  Colors,
  Elevation,
  Fonts,
  IconSize,
  Radius,
  Space,
  Touch,
} from '@/theme/tokens';
import type { LanguageCode } from '@/types/khaata';
import { formatDuration, formatINR } from '@/utils/format';

export default function SpeakScreen() {
  const router = useRouter();
  const { customers, settings, setPendingDraft } = useKhaataStore();

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [language, setLanguage] = useState<LanguageCode>(settings.preferredLanguage);
  const [isRecording, setIsRecording] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [hasMicPermission, setHasMicPermission] = useState(false);

  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.6)).current;
  const sample = getSimulatedLiveTranscript(language);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const granted = await requestMicrophonePermission();
        if (!active) return;
        setHasMicPermission(granted);
        if (granted) {
          await startRecordingSession(recorder);
        }
      } catch {
        // Fallback gracefully on simulators without hardware mic
      }
    })();
    return () => {
      active = false;
    };
  }, [recorder]);

  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  useEffect(() => {
    if (!isRecording) {
      pulseScale.setValue(1);
      pulseOpacity.setValue(0.35);
      return;
    }
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (reduced) return;
        loop = Animated.loop(
          Animated.parallel([
            Animated.sequence([
              Animated.timing(pulseScale, {
                toValue: 1.24,
                duration: 850,
                useNativeDriver: true,
              }),
              Animated.timing(pulseScale, {
                toValue: 1,
                duration: 850,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.timing(pulseOpacity, {
                toValue: 0.2,
                duration: 850,
                useNativeDriver: true,
              }),
              Animated.timing(pulseOpacity, {
                toValue: 0.65,
                duration: 850,
                useNativeDriver: true,
              }),
            ]),
          ])
        );
        loop.start();
      })
      .catch(() => {});
    return () => loop?.stop();
  }, [isRecording, pulseScale, pulseOpacity]);

  const handleDiscard = async () => {
    try {
      if (hasMicPermission && isRecording) {
        await stopRecordingSession(recorder, elapsedSec);
      }
    } catch {
      // Ignore cleanup errors
    }
    router.back();
  };

  const handlePlay = () => {
    if (recordedUri) {
      playAudioUri(recordedUri);
    } else {
      Alert.alert('Saved on Phone', 'You can play the audio clip right after stopping.');
    }
  };

  const handleReview = async () => {
    setIsRecording(false);
    let finalUri = recordedUri;
    try {
      if (hasMicPermission) {
        const res = await stopRecordingSession(recorder, elapsedSec);
        finalUri = res.uri || null;
        setRecordedUri(finalUri);
      }
    } catch {
      // Continue with draft
    }
    const draft = extractTransactionFromTranscript(
      sample.transcript,
      language,
      customers,
      finalUri,
      Math.max(1, elapsedSec)
    );
    advanceSampleUtterance();
    setPendingDraft(draft);
    router.replace('/review');
  };

  const typeLabel =
    sample.type === 'credit_given'
      ? 'Udhaar'
      : sample.type === 'payment_received'
        ? 'Received'
        : 'Cash Sale';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={handleDiscard}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Close voice recorder"
          >
            <ArrowLeft size={20} color={Colors.ink} strokeWidth={IconSize.stroke} />
          </Pressable>

          <View style={styles.langPill}>
            {(
              [
                { code: 'gu', label: 'ગુજરાતી' },
                { code: 'hi', label: 'हिन्दी' },
                { code: 'en', label: 'EN' },
              ] as const
            ).map((opt) => {
              const active = language === opt.code;
              return (
                <Pressable
                  key={opt.code}
                  onPress={() => setLanguage(opt.code)}
                  style={[styles.langBtn, active && styles.langBtnActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.langText, active && styles.langTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.localPill}>
            <Check size={12} color={Colors.success} strokeWidth={2.5} />
            <Text style={styles.localText}>Local</Text>
          </View>
        </View>

        {/* Center Voice Visual (GPU-only animations) */}
        <View style={styles.center}>
          <Text style={styles.statusKicker}>
            {isRecording ? 'LISTENING' : 'PREPARING...'}
          </Text>
          <Text style={styles.headline}>Speak naturally.</Text>

          <View style={styles.micStage}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: pulseScale }],
                  opacity: pulseOpacity,
                },
              ]}
            />
            <View style={styles.micGoldFrame}>
              <View style={styles.micCore}>
                <Mic size={40} color={Colors.gold} strokeWidth={2.2} />
              </View>
            </View>
          </View>

          <Text style={styles.timer}>{formatDuration(elapsedSec)}</Text>
          <SoundBars active={isRecording} count={7} maxHeight={34} />
        </View>

        {/* Bottom Thumb-Zone Group: Transcript + Actions */}
        <View style={styles.bottomArea}>
          <View style={styles.transcriptCard}>
            <View style={styles.transcriptTop}>
              <Text style={styles.transcriptLabel}>LIVE TRANSCRIPT</Text>
              <Pressable onPress={handlePlay} style={styles.playBtn} hitSlop={8}>
                <Play size={11} color={Colors.ink} fill={Colors.ink} />
                <Text style={styles.playText}>Play</Text>
              </Pressable>
            </View>
            <Text style={styles.transcriptText}>
              {elapsedSec >= 1 ? `"${sample.transcript}"` : 'Go ahead, I am listening...'}
            </Text>
            <Text style={styles.parsedSummary}>
              {sample.customerQuery} · {formatINR(sample.amount)} · {typeLabel}
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={handleDiscard}
              style={styles.discardBtn}
              accessibilityRole="button"
              accessibilityLabel="Discard recording"
            >
              <X size={18} color={Colors.ink} />
              <Text style={styles.discardText}>Discard</Text>
            </Pressable>

            <Pressable
              onPress={handleReview}
              android_ripple={{ color: Colors.primaryDeep }}
              style={styles.reviewBtn}
              accessibilityRole="button"
              accessibilityLabel="Stop and review entry"
            >
              <Square size={15} color={Colors.gold} fill={Colors.gold} />
              <Text style={styles.reviewText}>Stop & Review</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Space.sm,
  },
  backBtn: {
    width: Touch.min,
    height: Touch.min,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgGrouped,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPill: {
    flexDirection: 'row',
    backgroundColor: Colors.bgGrouped,
    borderRadius: Radius.full,
    padding: 3,
  },
  langBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  langBtnActive: {
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  langText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.inkSecondary,
  },
  langTextActive: {
    fontFamily: Fonts.bodySemiBold,
    color: Colors.goldInk,
  },
  localPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.successSoft,
  },
  localText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
    color: Colors.success,
  },
  center: {
    alignItems: 'center',
    gap: Space.md,
  },
  statusKicker: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    letterSpacing: 1.5,
    color: Colors.primary,
  },
  headline: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 25,
    color: Colors.ink,
  },
  micStage: {
    width: 170,
    height: 170,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Space.xs,
  },
  pulseRing: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
  },
  micGoldFrame: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: Colors.white,
    borderWidth: 3,
    borderColor: Colors.gold,
    padding: 4,
    ...Elevation.floating,
  },
  micCore: {
    flex: 1,
    borderRadius: 52,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timer: {
    fontFamily: Fonts.displayBold,
    fontSize: 34,
    lineHeight: 40,
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  bottomArea: {
    gap: Space.md,
  },
  transcriptCard: {
    backgroundColor: Colors.surfaceTinted,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    padding: Space.lg,
    gap: 8,
  },
  transcriptTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  transcriptLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: Colors.inkMuted,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  playText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11.5,
    color: Colors.ink,
  },
  transcriptText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 16,
    lineHeight: 23,
    color: Colors.ink,
  },
  parsedSummary: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12.5,
    color: Colors.inkSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: Space.md,
  },
  discardBtn: {
    flex: 0.9,
    minHeight: Touch.cta,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  discardText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.ink,
  },
  reviewBtn: {
    flex: 1.5,
    minHeight: Touch.cta,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  reviewText: {
    fontFamily: Fonts.displaySemiBold,
    fontSize: 15.5,
    color: Colors.white,
  },
});
