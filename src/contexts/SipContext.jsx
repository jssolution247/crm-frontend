
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { sipService } from '../services/sip/sipService';
import { useSelector } from 'react-redux';
import api from '../api/axios';
import SipAudio from '../components/sip/SipAudio';
import SipIncomingCall from '../components/sip/SipIncomingCall';

const SipContext = createContext(null);

export const SipProvider = ({ children }) => {
    const { currentUser } = useSelector((state) => state.users);
    const [isRegistered, setIsRegistered] = useState(sipService.isConnected);
    const [registrationStatus, setRegistrationStatus] = useState(sipService.isConnected ? 'Connected' : 'Disconnected');
    const [activeCallStatus, setActiveCallStatus] = useState(null);
    const [incomingCall, setIncomingCall] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);

    // Mic management
    const [selectedMic, setSelectedMic] = useState(localStorage.getItem('sip_selected_mic') || '');

    // Track credentials to prevent redundant initializations
    const lastCredKey = useRef('');
    const initializedRef = useRef(false);

    // Emergency reinit timer (fires only when SIP.js exhausts all 3 native reconnect attempts)
    const emergencyReinitTimer = useRef(null);

    const updateSelectedMic = (deviceId) => {
        setSelectedMic(deviceId);
        localStorage.setItem('sip_selected_mic', deviceId);
        if (sipService.setMicDevice) {
            sipService.setMicDevice(deviceId);
        }
    };

    const normalizeSipDomain = (value) => {
        const raw = String(value || '').trim();
        if (!raw) return '';
        const lower = raw.toLowerCase();
        if (lower === 'cccpl' || lower === 'cloudconnect' || lower === 'cloud-connect') {
            return 'sip2.cloud-connect.in';
        }
        return raw;
    };

    const initSip = useCallback(async (forcedConfig = null) => {
        const sipUsernameRaw = currentUser?.sipUsername;
        const sipUsername = sipUsernameRaw?.includes('@') ? sipUsernameRaw.split('@')[0] : sipUsernameRaw;
        const sipPassword = currentUser?.sipPassword;
        const sipExtension = currentUser?.sipExtension;
        const sipDomain = normalizeSipDomain(currentUser?.sipDomain || import.meta.env.VITE_SIP_DOMAIN || '');
        const sipRegistrar = normalizeSipDomain(import.meta.env.VITE_SIP_REGISTRAR || sipDomain);
        const sipWssUrl = import.meta.env.VITE_SIP_WSS_URL || (sipDomain ? `wss://${sipDomain}:7443/` : '');

        const creds = forcedConfig || {
            username: sipUsername,
            password: sipPassword,
            user: sipExtension || sipUsername,
            extension: sipExtension,
            domain: sipDomain,
            registrar: sipRegistrar,
            wssUrl: sipWssUrl
        };
        const credKey = JSON.stringify(creds);

        if (!forcedConfig && credKey === lastCredKey.current && (sipService.isConnected || sipService.isConnecting)) {
            return;
        }

        if (sipService.session) {
            console.log('🛡️ [SIP] Call in progress. Blocking re-initialization.');
            return;
        }

        try {
            let config = forcedConfig;
            if (!config) {
                if (sipUsername && sipPassword && sipExtension) {
                    config = creds;
                } else {
                    setRegistrationStatus('Fetching Config...');
                    const { data } = await api.get('/calls/sip-config');
                    config = data;
                }
            }

            const normalizedDomain = normalizeSipDomain(config?.domain || config?.registrar || sipDomain);
            config = {
                ...config,
                username: config?.username?.includes('@') ? config.username.split('@')[0] : config?.username,
                user: config?.extension || config?.user || config?.username,
                extension: config?.extension || config?.user,
                domain: normalizedDomain,
                registrar: normalizeSipDomain(config?.registrar || normalizedDomain),
                wssUrl: config?.wssUrl || (normalizedDomain ? `wss://${normalizedDomain}:7443/` : '')
            };

            console.log('📡 [SIP] Initializing with config:', { ...config, password: '***' });

            if (config && config.username && config.user && (config.domain || config.registrar)) {
                lastCredKey.current = credKey;
                await sipService.connect(config);
            } else {
                console.warn('⚠️ [SIP] Incomplete config:', config);
                setRegistrationStatus('Incomplete Config');
            }
        } catch (error) {
            console.error('❌ [SIP] Init failed:', error);
            setRegistrationStatus('Config Error');
        }
    }, [currentUser?.sipUsername, currentUser?.sipPassword, currentUser?.sipExtension, currentUser?.sipDomain]);

    useEffect(() => {
        initializedRef.current = false;
        lastCredKey.current = '';
    }, [currentUser?.id]);

    useEffect(() => {
        const handleRegistration = (registered, status) => {
            setIsRegistered(registered);
            setRegistrationStatus(status);

            // Emergency fallback: if SIP.js exhausts ALL 3 native reconnect attempts,
            // it emits 'Connection Failed'. Do a full disconnect + reinit after 5s.
            if (status === 'Connection Failed') {
                console.warn('🚨 [SipContext] SIP.js native reconnect exhausted. Scheduling full reinit in 5s...');
                if (emergencyReinitTimer.current) clearTimeout(emergencyReinitTimer.current);
                emergencyReinitTimer.current = setTimeout(() => {
                    emergencyReinitTimer.current = null;
                    lastCredKey.current = ''; // Force re-init
                    initializedRef.current = false;
                    sipService.disconnect().catch(() => {}).finally(() => initSip());
                }, 5000);
            }
        };

        const handleCallStatus = (state, status) => {
            // Only play ringback for OUTGOING calls (Calling... state)
            // Incoming ringing is handled by playRingtone() in sipService
            if (status === 'Calling...') {
                sipService.playRingbackTone();
            } else {
                sipService.stopRingbackTone();
            }

            if (status === 'Ended' || status === 'Terminated') {
                setActiveCallStatus('Ended');
                setRemoteStream(null);
                setIncomingCall(null); // Safety: clear any lingering incoming call UI

                // Keep the 'Ended' status visible for 3 seconds
                setTimeout(() => {
                    setActiveCallStatus(prev => prev === 'Ended' ? null : prev);
                }, 3000);
            } else if (status === 'Call Failed' || status?.startsWith('Call Failed')) {
                // Outbound call rejected (480, 503, etc.) — show red failure for 4 seconds
                setActiveCallStatus(status);
                setRemoteStream(null);
                setTimeout(() => {
                    setActiveCallStatus(prev => (prev === status ? null : prev));
                }, 4000);
            } else {
                setActiveCallStatus(status);
            }
        };

        const handleIncomingCall = async (caller) => {
            // Instantly show the incoming call UI without holding it up for the API request
            setIncomingCall({
                callerId: caller,
                leadInfo: null, // Lead info is initially null
                accept: async () => {
                    sipService.stopRingtone();
                    await sipService.answerCall();
                    setIncomingCall(null);
                },
                reject: async () => {
                    sipService.stopRingtone();
                    await sipService.rejectCall();
                    setIncomingCall(null);
                }
            });

            // Then concurrently run the backend search
            try {
                // Use last 10 digits for robust backend search matching
                const searchNumber = String(caller).replace(/\D/g, '').slice(-10);
                if (searchNumber.length >= 10) {
                    const { data } = await api.get(`/appointments/search?phone=${encodeURIComponent(searchNumber)}`);
                    if (data) {
                        const leadInfo = {
                            client: data.client,
                            companyName: data.companyName
                        };
                        // Update the incoming call state with the found lead info
                        setIncomingCall(prev => prev ? { ...prev, leadInfo } : null);
                    }
                }
            } catch (IGNORED_ERROR) {
                // 404 is fine, means no lead found
                void IGNORED_ERROR;
            }
        };

        const handleIncomingCallCancelled = () => {
            console.log('📵 [SipContext] Incoming call was cancelled by remote party.');
            sipService.stopRingtone();
            setIncomingCall(null);
            setActiveCallStatus(null);
        };

        const handleTrackAdded = (stream) => {
            console.log('🎵 [SIP] Remote stream received in context');
            setRemoteStream(stream);
        };

        // Register listeners ONCE — not tied to currentUser so re-renders don't double-register
        console.log('👂 [SIP] Registering listeners in SipContext...');
        sipService.addListener('registration', handleRegistration);
        sipService.addListener('callStatus', handleCallStatus);
        sipService.addListener('incomingCall', handleIncomingCall);
        sipService.addListener('incomingCallCancelled', handleIncomingCallCancelled);
        sipService.addListener('trackAdded', handleTrackAdded);

        // Initial connection attempt — initializedRef guards against double-calls.
        // currentUser check is safe here: initSip itself reads currentUser from the hook closure.
        if (!initializedRef.current) {
            initializedRef.current = true;
            initSip();
        }

        return () => {
            sipService.removeListener('registration', handleRegistration);
            sipService.removeListener('callStatus', handleCallStatus);
            sipService.removeListener('incomingCall', handleIncomingCall);
            sipService.removeListener('incomingCallCancelled', handleIncomingCallCancelled);
            sipService.removeListener('trackAdded', handleTrackAdded);
            // Clean up any pending emergency reinit
            if (emergencyReinitTimer.current) {
                clearTimeout(emergencyReinitTimer.current);
            }
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initSip]); // initSip is stable (useCallback). Do NOT add currentUser here — it causes listener double-registration on every re-render.

    // Sync mic preference to sipService when user changes the selected mic device
    useEffect(() => {
        if (selectedMic && sipService.setMicDevice) {
            sipService.setMicDevice(selectedMic);
        }
    }, [selectedMic]);

    const makeCall = async (number) => {
        try {
            await sipService.makeCall(number);
        } catch (error) {
            console.error('Call failed:', error);
            throw error;
        }
    };

    const hangup = async () => {
        await sipService.hangup();
    };

    const transferCall = async (targetNumber) => {
        try {
            await sipService.transferCall(targetNumber);
        } catch (error) {
            console.error('Transfer failed in context:', error);
            throw error;
        }
    };

    const connect = useCallback(async (extension, username, password) => {
        try {
            if (extension && username && password) {
                await initSip({ extension, username, password, user: extension || username });
            } else {
                await initSip();
            }
        } catch (error) {
            console.error('Connection failed:', error);
        }
    }, [initSip]);

    const toggleMute = (mute) => {
        return sipService.toggleMute(mute);
    };

    const clearAllRegistrations = async () => {
        await sipService.clearAllRegistrations();
    };

    const value = {
        isRegistered,
        registrationStatus,
        activeCallStatus,
        incomingCall,
        remoteStream,
        selectedMic,
        setSelectedMic: updateSelectedMic,
        connect,
        makeCall,
        hangup,
        transferCall,
        toggleMute,
        clearAllRegistrations
    };

    return (
        <SipContext.Provider value={value}>
            {children}
            {/* 🎧 Persistent Audio & Diagnostics Handling at the root level */}
            <SipAudio
                remoteStream={remoteStream}
                selectedMic={selectedMic}
                setSelectedMic={updateSelectedMic}
            />
            {/* 🔔 Global Incoming Call Popup */}
            <SipIncomingCall incomingCall={incomingCall} />
        </SipContext.Provider>
    );
};

export const useSipContext = () => {
    const context = useContext(SipContext);
    if (!context) {
        throw new Error('useSipContext must be used within a SipProvider');
    }
    return context;
};
