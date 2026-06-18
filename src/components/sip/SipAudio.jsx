import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Volume2, VolumeX, Mic, MicOff, Settings, Check } from 'lucide-react';

const SipAudio = ({ remoteStream, selectedMic, setSelectedMic }) => {
    const [volume, setVolume] = useState(1.0);
    const [isMuted, setIsMuted] = useState(false);
    const [isMicTestActive, setIsMicTestActive] = useState(false);
    const [micLevel, setMicLevel] = useState(0);
    const [devices, setDevices] = useState([]);
    const [showMicList, setShowMicList] = useState(false);

    const audioRef = useRef(null);
    const loopbackRef = useRef(null);
    const rafRef = useRef(null);

    // Initial Device List
    useEffect(() => {
        const fetchDevices = async () => {
            try {
                const devs = await navigator.mediaDevices.enumerateDevices();
                const mics = devs.filter(d => d.kind === 'audioinput');
                setDevices(mics);
                // If context has no mic but we have some, pick first
                if (mics.length > 0 && !selectedMic) {
                    setSelectedMic(mics[0].deviceId);
                }
            } catch (e) {
                console.error("Failed to fetch devices:", e);
            }
        };
        fetchDevices();
        navigator.mediaDevices.addEventListener('devicechange', fetchDevices);
        return () => navigator.mediaDevices.removeEventListener('devicechange', fetchDevices);
    }, [selectedMic, setSelectedMic]);

    // Remote Audio Handling
    useEffect(() => {
        if (remoteStream && audioRef.current) {
            audioRef.current.srcObject = remoteStream;
            audioRef.current.volume = volume;
            audioRef.current.play().catch(e => console.warn("Autoplay blocked", e.message));
        }
    }, [remoteStream, volume]);

    // Mic Level Monitor (Visual Meter)
    const startMicMonitor = useCallback((stream) => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);

        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const source = audioContext.createMediaStreamSource(stream);
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);

            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const update = () => {
                analyser.getByteFrequencyData(dataArray);
                let sum = 0;
                for (let i = 0; i < bufferLength; i++) {
                    sum += dataArray[i];
                }
                const average = sum / bufferLength;
                setMicLevel(average);
                rafRef.current = requestAnimationFrame(update);
            };
            update();

            return () => {
                if (rafRef.current) cancelAnimationFrame(rafRef.current);
                audioContext.close();
            };
        } catch (e) {
            console.warn("Mic monitor failed", e);
        }
    }, []);

    const toggleMicTest = async () => {
        if (isMicTestActive) {
            if (loopbackRef.current) {
                loopbackRef.current.srcObject?.getTracks().forEach(t => t.stop());
                loopbackRef.current.srcObject = null;
            }
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            setIsMicTestActive(false);
            setMicLevel(0);
            return;
        }

        try {
            const constraints = {
                audio: selectedMic ? { deviceId: { exact: selectedMic } } : true
            };
            const stream = await navigator.mediaDevices.getUserMedia(constraints);

            if (loopbackRef.current) {
                loopbackRef.current.srcObject = stream;
                loopbackRef.current.muted = false;
                loopbackRef.current.volume = 1.0;
                await loopbackRef.current.play();
            }
            setIsMicTestActive(true);
            startMicMonitor(stream);
        } catch (e) {
            console.error('Mic test failed:', e);
            alert("Mic error: " + e.message);
        }
    };

    return (
        <div style={{
            position: 'fixed', bottom: '20px', right: '20px', zIndex: 9999,
            background: 'rgba(15, 23, 42, 0.98)', backdropFilter: 'blur(12px)',
            padding: '16px', borderRadius: '20px', color: 'white',
            display: (remoteStream || isMicTestActive) ? 'flex' : 'none',
            flexDirection: 'column', gap: '12px',
            boxShadow: '0 20px 50px -12px rgba(0, 0, 0, 0.5)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            minWidth: '280px', fontFamily: 'Inter, system-ui, sans-serif'
        }}>
            <audio ref={audioRef} autoPlay />
            <audio ref={loopbackRef} autoPlay style={{ display: 'none' }} />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: '700', letterSpacing: '0.05em', color: '#94a3b8' }}>
                    {isMicTestActive ? "MIC DIAGNOSTICS" : "LIVE CALL AUDIO"}
                </span>
                <div style={{
                    width: '8px', height: '8px', borderRadius: '50%',
                    background: isMicTestActive ? '#3b82f6' : '#10b981',
                    boxShadow: `0 0 12px ${isMicTestActive ? '#3b82f6' : '#10b981'}`
                }} />
            </div>

            {(isMicTestActive || remoteStream) && (
                <div style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '8px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b' }}>
                        <span>Microphone Input Level</span>
                        <span>{micLevel > 5 ? 'Hearing you...' : 'Silent'}</span>
                    </div>
                    <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{
                            height: '100%',
                            width: `${Math.min(100, (micLevel / 150) * 100)}%`,
                            background: micLevel > 100 ? '#ef4444' : (micLevel > 40 ? '#10b981' : '#3b82f6'),
                            transition: 'width 0.1s ease, background 0.3s'
                        }} />
                    </div>
                </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                    onClick={() => {
                        setIsMuted(!isMuted);
                        if (audioRef.current) audioRef.current.muted = !isMuted;
                    }}
                    style={{
                        background: isMuted ? '#ef4444' : 'rgba(255,255,255,0.08)',
                        border: 'none', color: 'white', padding: '10px',
                        borderRadius: '12px', cursor: 'pointer', display: 'flex'
                    }}
                >
                    {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <input
                        type="range" min="0" max="1" step="0.01" value={volume}
                        onChange={(e) => setVolume(parseFloat(e.target.value))}
                        style={{ width: '100%', accentColor: '#3b82f6', cursor: 'pointer' }}
                    />
                </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
                <button
                    onClick={toggleMicTest}
                    style={{
                        flex: 1, background: isMicTestActive ? '#3b82f6' : 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)', color: 'white',
                        padding: '8px', borderRadius: '10px', fontSize: '0.75rem',
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                    }}
                >
                    {isMicTestActive ? <MicOff size={14} /> : <Mic size={14} />}
                    {isMicTestActive ? "Stop Test" : "Test Mic"}
                </button>
                <button
                    onClick={() => setShowMicList(!showMicList)}
                    style={{
                        background: showMicList ? '#3b82f6' : 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)', color: 'white',
                        padding: '8px', borderRadius: '10px', cursor: 'pointer'
                    }}
                    title="Change Microphone"
                >
                    <Settings size={14} />
                </button>
            </div>

            {showMicList && (
                <div style={{
                    maxHeight: '150px', overflowY: 'auto', background: 'rgba(0,0,0,0.4)',
                    borderRadius: '10px', fontSize: '0.75rem', border: '1px solid rgba(255,255,255,0.05)'
                }}>
                    {devices.map(d => (
                        <div
                            key={d.deviceId}
                            onClick={() => {
                                setSelectedMic(d.deviceId);
                                setShowMicList(false);
                            }}
                            style={{
                                padding: '8px 12px', cursor: 'pointer', display: 'flex',
                                alignItems: 'center', justifyContent: 'space-between',
                                background: selectedMic === d.deviceId ? 'rgba(59, 130, 246, 0.2)' : 'transparent'
                            }}
                        >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '180px' }}>
                                {d.label || 'Unknown Mic'}
                            </span>
                            {selectedMic === d.deviceId && <Check size={12} color="#3b82f6" />}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default SipAudio;
