import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveRide,
  SafetyAudioAlertLevel,
  SafetyAudioEventLog,
  SafetyAudioMicStatus,
  SafetyAudioSession,
  StudioLanguage,
} from '../types/tawseela.ts';
import { computeNormalizedAudioLevel } from '../utils/tawseela.ts';
import { resolveSocketEndpointUrl } from '../services/api.ts';

const TARGET_SAMPLE_RATE = 16000;
const CHUNK_SAMPLES = 8000; // 500ms of 16kHz mono PCM

function getSafetyWsUrl(): string {
  return resolveSocketEndpointUrl('/ws/safety-audio');
}

function downsampleToInt16(
  input: Float32Array,
  inputRate: number,
  outputRate: number
): Int16Array {
  if (outputRate >= inputRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }
  const ratio = inputRate / outputRate;
  const newLength = Math.floor(input.length / ratio);
  const result = new Int16Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i += 1) {
      accum += input[i];
      count += 1;
    }
    const avg = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, avg));
    result[offsetResult] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

function int16ToBase64(pcm: Int16Array): string {
  const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return window.btoa(binary);
}

function base64ToFloat32(base64: string): Float32Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i += 1) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

export interface BroadcasterSafetyState {
  isStreaming: boolean;
  micStatus: SafetyAudioMicStatus;
  muted: boolean;
  audioLevel: number;
  elapsedSeconds: number;
  listenerCount: number;
  alertLevel: SafetyAudioAlertLevel;
  wsConnected: boolean;
  lastAdminMessage: { text: string; severity: 'checkin' | 'warning'; timestamp: string } | null;
}

export interface AdminMonitorSafetyState {
  wsConnected: boolean;
  sessions: SafetyAudioSession[];
  logs: SafetyAudioEventLog[];
  listeningRideId: string | null;
  receivedChunks: number;
}

interface UseSafetyAudioParams {
  activeRide: ActiveRide | null;
  riderName: string;
  lang: StudioLanguage;
  onAdminMessage?: (payload: {
    messageAr: string;
    messageEn: string;
    severity: 'checkin' | 'warning';
  }) => void;
  onAdminSosReceived?: (session: SafetyAudioSession) => void;
  onBroadcasterStarted?: (ride: ActiveRide) => void;
}

export function useSafetyAudio({
  activeRide,
  riderName,
  lang,
  onAdminMessage,
  onAdminSosReceived,
  onBroadcasterStarted,
}: UseSafetyAudioParams) {
  const [broadcasterState, setBroadcasterState] = useState<BroadcasterSafetyState>({
    isStreaming: false,
    micStatus: 'idle',
    muted: false,
    audioLevel: 0,
    elapsedSeconds: 0,
    listenerCount: 0,
    alertLevel: 'normal',
    wsConnected: false,
    lastAdminMessage: null,
  });

  const [adminState, setAdminState] = useState<AdminMonitorSafetyState>({
    wsConnected: false,
    sessions: [],
    logs: [],
    listeningRideId: null,
    receivedChunks: 0,
  });

  // Callback refs so sockets don't reconnect when callbacks change
  const onAdminMessageRef = useRef(onAdminMessage);
  const onAdminSosRef = useRef(onAdminSosReceived);
  const onBroadcasterStartedRef = useRef(onBroadcasterStarted);
  const langRef = useRef(lang);
  onAdminMessageRef.current = onAdminMessage;
  onAdminSosRef.current = onAdminSosReceived;
  onBroadcasterStartedRef.current = onBroadcasterStarted;
  langRef.current = lang;

  // Broadcaster refs
  const broadcasterWsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mutedRef = useRef(false);
  const activeRideRef = useRef<ActiveRide | null>(activeRide);
  activeRideRef.current = activeRide;

  // Admin monitor refs
  const adminWsRef = useRef<WebSocket | null>(null);
  const listeningRideIdRef = useRef<string | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef<number>(0);

  const stopMicrophoneCapture = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (captureCtxRef.current) {
      void captureCtxRef.current.close().catch(() => undefined);
      captureCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, []);

  const startMicrophonePipeline = useCallback(
    async (ride: ActiveRide, ws: WebSocket | null) => {
      stopMicrophoneCapture();

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setBroadcasterState((prev) => ({
          ...prev,
          micStatus: 'unsupported',
          audioLevel: 0,
        }));
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'broadcaster:start',
              rideId: ride.id,
              riderName,
              driverName: ride.driverName,
              vehicleModel: ride.vehicleModel,
              vehiclePlate: ride.vehiclePlate,
              pickup: ride.pickup,
              destination: ride.destination,
              hasMicrophone: false,
              muted: false,
              mimeType: 'audio/pcm;rate=16000',
            })
          );
        }
        return false;
      }

      setBroadcasterState((prev) => ({ ...prev, micStatus: 'requesting' }));

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micStreamRef.current = stream;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) {
          setBroadcasterState((prev) => ({ ...prev, micStatus: 'unsupported' }));
          return false;
        }

        const audioCtx = new AudioCtx();
        captureCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        const silentGain = audioCtx.createGain();
        silentGain.gain.value = 0;

        let pendingSamples: number[] = [];
        processor.onaudioprocess = (event) => {
          const input = event.inputBuffer.getChannelData(0);
          const isMuted = mutedRef.current;
          const level = isMuted ? 0 : computeNormalizedAudioLevel(input);

          setBroadcasterState((prev) =>
            prev.audioLevel === level ? prev : { ...prev, audioLevel: level }
          );

          const sock = broadcasterWsRef.current;
          if (!sock || sock.readyState !== WebSocket.OPEN) return;

          if (isMuted) {
            pendingSamples = [];
            sock.send(
              JSON.stringify({
                type: 'broadcaster:audio',
                rideId: ride.id,
                audioLevel: 0,
                muted: true,
                hasMicrophone: true,
                chunkBase64: '',
                mimeType: 'audio/pcm;rate=16000',
              })
            );
            return;
          }

          const pcm = downsampleToInt16(input, audioCtx.sampleRate, TARGET_SAMPLE_RATE);
          for (let i = 0; i < pcm.length; i += 1) {
            pendingSamples.push(pcm[i]);
          }

          if (pendingSamples.length >= CHUNK_SAMPLES) {
            const batch = new Int16Array(pendingSamples.splice(0, CHUNK_SAMPLES));
            sock.send(
              JSON.stringify({
                type: 'broadcaster:audio',
                rideId: ride.id,
                audioLevel: level,
                muted: false,
                hasMicrophone: true,
                chunkBase64: int16ToBase64(batch),
                mimeType: 'audio/pcm;rate=16000',
              })
            );
          }
        };

        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(audioCtx.destination);
        processorRef.current = processor;

        setBroadcasterState((prev) => ({
          ...prev,
          micStatus: mutedRef.current ? 'muted' : 'live',
        }));

        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'broadcaster:start',
              rideId: ride.id,
              riderName,
              driverName: ride.driverName,
              vehicleModel: ride.vehicleModel,
              vehiclePlate: ride.vehiclePlate,
              pickup: ride.pickup,
              destination: ride.destination,
              hasMicrophone: true,
              muted: mutedRef.current,
              mimeType: 'audio/pcm;rate=16000',
            })
          );
        }
        return true;
      } catch {
        setBroadcasterState((prev) => ({
          ...prev,
          micStatus: 'permission-denied',
          audioLevel: 0,
        }));
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'broadcaster:start',
              rideId: ride.id,
              riderName,
              driverName: ride.driverName,
              vehicleModel: ride.vehicleModel,
              vehiclePlate: ride.vehiclePlate,
              pickup: ride.pickup,
              destination: ride.destination,
              hasMicrophone: false,
              muted: false,
              mimeType: 'audio/pcm;rate=16000',
            })
          );
        }
        return false;
      }
    },
    [riderName, stopMicrophoneCapture]
  );

  // 1. Auto-start Broadcaster Safety Audio when activeRide enters 'in-progress'
  const activeRideId = activeRide?.id ?? null;
  const activeRideStage = activeRide?.stage ?? null;

  useEffect(() => {
    if (!activeRideId || activeRideStage !== 'in-progress') {
      stopMicrophoneCapture();
      if (broadcasterWsRef.current) {
        if (broadcasterWsRef.current.readyState === WebSocket.OPEN) {
          broadcasterWsRef.current.send(JSON.stringify({ type: 'broadcaster:stop' }));
        }
        broadcasterWsRef.current.close();
        broadcasterWsRef.current = null;
      }
      mutedRef.current = false;
      setBroadcasterState({
        isStreaming: false,
        micStatus: 'idle',
        muted: false,
        audioLevel: 0,
        elapsedSeconds: 0,
        listenerCount: 0,
        alertLevel: 'normal',
        wsConnected: false,
        lastAdminMessage: null,
      });
      return;
    }

    const ride = activeRideRef.current;
    if (!ride) return;

    let cancelled = false;
    const ws = new WebSocket(getSafetyWsUrl());
    broadcasterWsRef.current = ws;

    setBroadcasterState((prev) => ({
      ...prev,
      isStreaming: true,
      elapsedSeconds: 0,
      alertLevel: 'normal',
      lastAdminMessage: null,
    }));

    ws.onopen = () => {
      if (cancelled) return;
      setBroadcasterState((prev) => ({ ...prev, wsConnected: true }));
      // Register monitoring channel immediately so Admin sees the trip right away
      ws.send(
        JSON.stringify({
          type: 'broadcaster:start',
          rideId: ride.id,
          riderName,
          driverName: ride.driverName,
          vehicleModel: ride.vehicleModel,
          vehiclePlate: ride.vehiclePlate,
          pickup: ride.pickup,
          destination: ride.destination,
          hasMicrophone: false,
          muted: false,
          mimeType: 'audio/pcm;rate=16000',
        })
      );
      onBroadcasterStartedRef.current?.(ride);
      void startMicrophonePipeline(ride, ws);
    };

    ws.onmessage = (event) => {
      if (cancelled) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'broadcaster:ack' || msg.type === 'session:listeners') {
        setBroadcasterState((prev) => ({
          ...prev,
          listenerCount: Number(msg.listenerCount) || 0,
          alertLevel:
            (msg.alertLevel as SafetyAudioAlertLevel) || prev.alertLevel,
        }));
      }

      if (msg.type === 'admin:message') {
        const severity = msg.severity === 'warning' ? 'warning' : 'checkin';
        const messageAr = String(msg.messageAr || '');
        const messageEn = String(msg.messageEn || '');
        const text = langRef.current === 'ar' ? messageAr : messageEn;
        setBroadcasterState((prev) => ({
          ...prev,
          lastAdminMessage: {
            text,
            severity,
            timestamp: String(msg.timestamp || ''),
          },
        }));
        onAdminMessageRef.current?.({ messageAr, messageEn, severity });
      }
    };

    ws.onclose = () => {
      if (!cancelled) {
        setBroadcasterState((prev) => ({ ...prev, wsConnected: false }));
      }
    };

    const elapsedTimer = window.setInterval(() => {
      setBroadcasterState((prev) => ({
        ...prev,
        elapsedSeconds: prev.elapsedSeconds + 1,
      }));
    }, 1000);

    return () => {
      cancelled = true;
      window.clearInterval(elapsedTimer);
      stopMicrophoneCapture();
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'broadcaster:stop', rideId: ride.id }));
      }
      ws.close();
      if (broadcasterWsRef.current === ws) {
        broadcasterWsRef.current = null;
      }
    };
  }, [activeRideId, activeRideStage, riderName, startMicrophonePipeline, stopMicrophoneCapture]);

  // 2. Persistent Admin Monitoring WebSocket (receives live sessions, audio chunks, SOS alerts)
  useEffect(() => {
    let closedByCleanup = false;
    let reconnectTimer: number | null = null;

    const connectAdmin = () => {
      if (closedByCleanup) return;
      const ws = new WebSocket(getSafetyWsUrl());
      adminWsRef.current = ws;

      ws.onopen = async () => {
        if (closedByCleanup) return;
        let token = '';
        try {
          const resp = await fetch('/api/safety-audio/token', {
            credentials: 'same-origin',
            cache: 'no-store',
          });
          if (resp.ok) {
            const body = (await resp.json()) as { token?: string };
            token = typeof body.token === 'string' ? body.token : '';
          }
        } catch {
          token = '';
        }
        if (closedByCleanup || ws.readyState !== WebSocket.OPEN) return;
        setAdminState((prev) => ({ ...prev, wsConnected: true }));
        ws.send(JSON.stringify({ type: 'admin:join', token }));
        if (listeningRideIdRef.current) {
          ws.send(
            JSON.stringify({
              type: 'admin:listen',
              rideId: listeningRideIdRef.current,
              subscribe: true,
            })
          );
        }
      };

      ws.onmessage = (event) => {
        if (closedByCleanup) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'sessions:sync') {
          const nextSessions = Array.isArray(msg.sessions)
            ? (msg.sessions as SafetyAudioSession[])
            : [];
          const nextLogs = Array.isArray(msg.logs)
            ? (msg.logs as SafetyAudioEventLog[])
            : [];
          setAdminState((prev) => {
            const stillExists =
              prev.listeningRideId !== null &&
              nextSessions.some((s) => s.rideId === prev.listeningRideId);
            if (!stillExists) {
              listeningRideIdRef.current = null;
            }
            return {
              ...prev,
              sessions: nextSessions,
              logs: nextLogs,
              listeningRideId: stillExists ? prev.listeningRideId : null,
            };
          });
          return;
        }

        if (msg.type === 'session:level') {
          const rideId = String(msg.rideId || '');
          setAdminState((prev) => ({
            ...prev,
            sessions: prev.sessions.map((s) =>
              s.rideId === rideId
                ? {
                    ...s,
                    audioLevel: Number(msg.audioLevel) || 0,
                    muted: Boolean(msg.muted),
                    hasMicrophone: Boolean(msg.hasMicrophone),
                    chunkCount: Number(msg.chunkCount) || s.chunkCount,
                  }
                : s
            ),
          }));
          return;
        }

        if (msg.type === 'session:sos' && msg.session) {
          onAdminSosRef.current?.(msg.session as SafetyAudioSession);
          return;
        }

        if (msg.type === 'audio:chunk') {
          const rideId = String(msg.rideId || '');
          const chunkBase64 = typeof msg.chunkBase64 === 'string' ? msg.chunkBase64 : '';
          setAdminState((prev) => ({
            ...prev,
            receivedChunks: prev.receivedChunks + 1,
            sessions: prev.sessions.map((s) =>
              s.rideId === rideId
                ? {
                    ...s,
                    audioLevel: Number(msg.audioLevel) || 0,
                    muted: Boolean(msg.muted),
                    chunkCount: Number(msg.chunkCount) || s.chunkCount,
                  }
                : s
            ),
          }));

          // Play real PCM audio chunk smoothly via Web Audio API
          if (
            chunkBase64 &&
            listeningRideIdRef.current === rideId &&
            playbackCtxRef.current
          ) {
            try {
              const ctx = playbackCtxRef.current;
              if (ctx.state === 'suspended') {
                void ctx.resume();
              }
              const samples = base64ToFloat32(chunkBase64);
              const buffer = ctx.createBuffer(1, samples.length, TARGET_SAMPLE_RATE);
              buffer.getChannelData(0).set(samples);
              const src = ctx.createBufferSource();
              src.buffer = buffer;
              src.connect(ctx.destination);
              const startAt = Math.max(ctx.currentTime + 0.04, nextPlayTimeRef.current);
              src.start(startAt);
              nextPlayTimeRef.current = startAt + buffer.duration;
            } catch {
              // Ignore malformed audio chunk
            }
          }
        }
      };

      ws.onclose = () => {
        if (closedByCleanup) return;
        setAdminState((prev) => ({ ...prev, wsConnected: false }));
        reconnectTimer = window.setTimeout(connectAdmin, 2500);
      };
    };

    connectAdmin();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      if (adminWsRef.current) {
        adminWsRef.current.close();
        adminWsRef.current = null;
      }
      if (playbackCtxRef.current) {
        void playbackCtxRef.current.close().catch(() => undefined);
        playbackCtxRef.current = null;
      }
    };
  }, []);

  // Broadcaster interactive actions
  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    if (micStreamRef.current) {
      micStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }
    setBroadcasterState((prev) => ({
      ...prev,
      muted: nextMuted,
      audioLevel: nextMuted ? 0 : prev.audioLevel,
      micStatus:
        prev.micStatus === 'live' || prev.micStatus === 'muted'
          ? nextMuted
            ? 'muted'
            : 'live'
          : prev.micStatus,
    }));
  }, []);

  const retryMicrophone = useCallback(() => {
    const ride = activeRideRef.current;
    if (!ride || ride.stage !== 'in-progress') return;
    void startMicrophonePipeline(ride, broadcasterWsRef.current);
  }, [startMicrophonePipeline]);

  const triggerSos = useCallback((reason?: string) => {
    const ride = activeRideRef.current;
    const ws = broadcasterWsRef.current;
    if (!ride) return;
    setBroadcasterState((prev) => ({ ...prev, alertLevel: 'sos' }));
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'broadcaster:sos',
          rideId: ride.id,
          reason: reason ?? '',
        })
      );
    }
  }, []);

  // Admin Monitor interactive actions
  const toggleListenSession = useCallback((rideId: string) => {
    const ws = adminWsRef.current;
    const isCurrentlyListening = listeningRideIdRef.current === rideId;

    if (isCurrentlyListening) {
      listeningRideIdRef.current = null;
      setAdminState((prev) => ({ ...prev, listeningRideId: null }));
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'admin:listen', rideId, subscribe: false }));
      }
      return;
    }

    // Unsubscribe from any previous stream first
    if (listeningRideIdRef.current && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'admin:listen',
          rideId: listeningRideIdRef.current,
          subscribe: false,
        })
      );
    }

    // Initialize or resume playback AudioContext inside explicit user click gesture
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx && !playbackCtxRef.current) {
      playbackCtxRef.current = new AudioCtx();
    }
    if (playbackCtxRef.current && playbackCtxRef.current.state === 'suspended') {
      void playbackCtxRef.current.resume();
    }
    nextPlayTimeRef.current = 0;

    listeningRideIdRef.current = rideId;
    setAdminState((prev) => ({ ...prev, listeningRideId: rideId }));
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'admin:listen', rideId, subscribe: true }));
    }
  }, []);

  const sendAdminAlert = useCallback(
    (rideId: string, severity: 'checkin' | 'warning', customMessage?: string) => {
      const ws = adminWsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'admin:alert',
            rideId,
            severity,
            message: customMessage ?? '',
          })
        );
      }
    },
    []
  );

  const resolveSos = useCallback((rideId: string) => {
    const ws = adminWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'admin:resolve-sos', rideId }));
    }
  }, []);

  return {
    broadcasterState,
    adminState,
    toggleMute,
    retryMicrophone,
    triggerSos,
    toggleListenSession,
    sendAdminAlert,
    resolveSos,
  };
}
