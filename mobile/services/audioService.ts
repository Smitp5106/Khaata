import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  type AudioRecorder,
  createAudioPlayer,
} from 'expo-audio';

export interface RecordedAudioResult {
  uri: string;
  durationSec: number;
}

export async function requestMicrophonePermission(): Promise<boolean> {
  const status = await AudioModule.requestRecordingPermissionsAsync();
  return status.granted;
}

export async function configureAudioForRecording(): Promise<void> {
  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });
}

export async function startRecordingSession(recorder: AudioRecorder): Promise<void> {
  await configureAudioForRecording();
  await recorder.prepareToRecordAsync(RecordingPresets.HIGH_QUALITY);
  recorder.record();
}

export async function stopRecordingSession(
  recorder: AudioRecorder,
  elapsedSec: number
): Promise<RecordedAudioResult> {
  await recorder.stop();
  await setAudioModeAsync({
    allowsRecording: false,
    playsInSilentMode: true,
  });
  return {
    uri: recorder.uri ?? '',
    durationSec: Math.max(1, elapsedSec),
  };
}

export function playAudioUri(uri: string) {
  const player = createAudioPlayer({ uri });
  player.play();
  return player;
}
