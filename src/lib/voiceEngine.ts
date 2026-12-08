import { VoiceSignalPayload } from './firebase';

export type SendSignalFn = (
  targetId: string,
  signal: Omit<VoiceSignalPayload, 'id' | 'timestamp'>
) => void;

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export class PeerVoiceEngine {
  private myId = '';
  private sendSignal: SendSignalFn;
  private onSpeakingPeersChange: (ids: string[]) => void;
  private onAudioBlockedChange: (blocked: boolean) => void;

  private pcs = new Map<string, RTCPeerConnection>();
  private pendingIce = new Map<string, RTCIceCandidateInit[]>();
  private audioElements = new Map<string, HTMLAudioElement>();
  private receivingIds = new Set<string>();
  private localStream: MediaStream | null = null;
  private activeTargets: string[] = [];

  constructor(
    sendSignal: SendSignalFn,
    onSpeakingPeersChange: (ids: string[]) => void,
    onAudioBlockedChange: (blocked: boolean) => void
  ) {
    this.sendSignal = sendSignal;
    this.onSpeakingPeersChange = onSpeakingPeersChange;
    this.onAudioBlockedChange = onAudioBlockedChange;
  }

  setIdentity(myId: string) {
    this.myId = myId;
  }

  unlockAudio() {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
    let blocked = false;
    this.audioElements.forEach((el) => {
      el.play().catch(() => {
        blocked = true;
      });
    });
    this.onAudioBlockedChange(blocked);
  }

  private getOrCreatePC(peerId: string): RTCPeerConnection {
    const existing = this.pcs.get(peerId);
    if (existing && existing.connectionState !== 'closed' && existing.connectionState !== 'failed') {
      return existing;
    }

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.pcs.set(peerId, pc);

    pc.onicecandidate = (ev) => {
      if (ev.candidate && this.myId) {
        this.sendSignal(peerId, {
          fromId: this.myId,
          kind: 'ice',
          data: ev.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams[0] || new MediaStream([ev.track]);
      let audioEl = this.audioElements.get(peerId);
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.autoplay = true;
        audioEl.setAttribute('playsinline', 'true');
        audioEl.volume = 1.0;
        document.body.appendChild(audioEl);
        this.audioElements.set(peerId, audioEl);
      }
      audioEl.srcObject = stream;
      audioEl.play().then(
        () => this.onAudioBlockedChange(false),
        () => this.onAudioBlockedChange(true)
      );

      this.receivingIds.add(peerId);
      this.onSpeakingPeersChange(Array.from(this.receivingIds));

      ev.track.onended = () => {
        this.clearRemoteAudio(peerId);
      };
    };

    pc.onconnectionstatechange = () => {
      if (
        pc.connectionState === 'disconnected' ||
        pc.connectionState === 'failed' ||
        pc.connectionState === 'closed'
      ) {
        this.clearRemoteAudio(peerId);
      }
    };

    return pc;
  }

  private clearRemoteAudio(peerId: string) {
    const el = this.audioElements.get(peerId);
    if (el) {
      el.srcObject = null;
      el.remove();
      this.audioElements.delete(peerId);
    }
    this.receivingIds.delete(peerId);
    this.onSpeakingPeersChange(Array.from(this.receivingIds));
  }

  async startTalking(targetIds: string[]): Promise<void> {
    if (!this.myId || targetIds.length === 0) {
      throw new Error('No online peers to talk to yet.');
    }
    if (!this.localStream) {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    }

    this.activeTargets = Array.from(new Set(targetIds));
    const audioTrack = this.localStream.getAudioTracks()[0];
    if (!audioTrack) return;

    await Promise.all(
      this.activeTargets.map(async (targetId) => {
        const pc = this.getOrCreatePC(targetId);
        const senders = pc.getSenders();
        const existingAudioSender = senders.find((s) => s.track?.kind === 'audio');
        if (existingAudioSender) {
          await existingAudioSender.replaceTrack(audioTrack);
        } else {
          pc.addTrack(audioTrack, this.localStream!);
        }
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        this.sendSignal(targetId, {
          fromId: this.myId,
          kind: 'offer',
          data: offer,
        });
      })
    );
  }

  stopTalking() {
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    for (const targetId of this.activeTargets) {
      if (this.myId) {
        this.sendSignal(targetId, {
          fromId: this.myId,
          kind: 'hangup',
          data: null,
        });
      }
      const pc = this.pcs.get(targetId);
      if (pc) {
        pc.getSenders().forEach((s) => {
          if (s.track?.kind === 'audio') {
            try {
              pc.removeTrack(s);
            } catch {
              // ignore
            }
          }
        });
      }
    }
    this.activeTargets = [];
  }

  async handleIncomingSignal(sig: VoiceSignalPayload): Promise<void> {
    if (!sig.fromId || sig.fromId === this.myId) return;

    if (sig.kind === 'hangup') {
      this.clearRemoteAudio(sig.fromId);
      return;
    }

    const pc = this.getOrCreatePC(sig.fromId);

    if (sig.kind === 'offer') {
      await pc.setRemoteDescription(new RTCSessionDescription(sig.data as RTCSessionDescriptionInit));
      const queued = this.pendingIce.get(sig.fromId) || [];
      for (const c of queued) {
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      this.pendingIce.delete(sig.fromId);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.sendSignal(sig.fromId, {
        fromId: this.myId,
        kind: 'answer',
        data: answer,
      });
    } else if (sig.kind === 'answer') {
      if (pc.signalingState !== 'stable') {
        await pc.setRemoteDescription(
          new RTCSessionDescription(sig.data as RTCSessionDescriptionInit)
        );
        const queued = this.pendingIce.get(sig.fromId) || [];
        for (const c of queued) {
          await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
        }
        this.pendingIce.delete(sig.fromId);
      }
    } else if (sig.kind === 'ice') {
      const candidate = sig.data as RTCIceCandidateInit;
      if (pc.remoteDescription) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        const list = this.pendingIce.get(sig.fromId) || [];
        list.push(candidate);
        this.pendingIce.set(sig.fromId, list);
      }
    }
  }

  destroy() {
    this.stopTalking();
    this.pcs.forEach((pc) => pc.close());
    this.pcs.clear();
    this.audioElements.forEach((el) => {
      el.srcObject = null;
      el.remove();
    });
    this.audioElements.clear();
  }
}
