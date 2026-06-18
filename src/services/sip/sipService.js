import { UserAgent, Inviter, SessionState, Registerer } from 'sip.js';
import api from '../../api/axios';


class SipService {
    constructor() {
        this.userAgent = null;
        this.registerer = null;
        this.session = null;
        this.isConnected = false;
        this.isRegistered = false;

        // Multi-listener support
        this.listeners = {
            registration: new Set(),
            callStatus: new Set(),
            incomingCall: new Set(),
            incomingCallCancelled: new Set(),
            trackAdded: new Set()
        };

        // Concurrency guards
        this.isConnecting = false;
        this.connectPromise = null;
        this.retryCount = 0;

        this.selectedMicId = localStorage.getItem('sip_selected_mic') || '';
        this.micBoostLevel = 4.0; // Reduced from 15.0 to reduce noise
        this.micGainNode = null;
        this.isMicMuted = false;
        this.instanceId = this.ensureSipInstanceId();
        this.registrationCleanupAttempted = false;
        this.registrationCleanupInProgress = false;
        this.registrationCleanupTimer = null;
        this.lastInviteFailure = null;

        // ─── Outbound Dial Prefix ─────────────────────────────────────────────────
        // CloudConnect trunks often require a prefix before the destination number.
        // Common values: '0' (STD prefix), '9' (outside line), '91' (country code).
        // Set via localStorage key 'sip_outbound_prefix' or leave empty for none.
        // To test: localStorage.setItem('sip_outbound_prefix', '0') then reload.
        this.outboundPrefix = this.getOutboundPrefix();
    }

    async waitForRegistererIdle(timeoutMs = 6000) {
        if (!this.registerer) return false;
        if (!this.registerer.waiting) return true;

        return new Promise((resolve) => {
            let settled = false;

            const finish = (result) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                this.registerer?.waitingChange?.removeListener(onWaitingChange);
                resolve(result);
            };

            const onWaitingChange = (isWaiting) => {
                if (!isWaiting) finish(true);
            };

            const timer = setTimeout(() => {
                finish(!this.registerer?.waiting);
            }, timeoutMs);

            this.registerer.waitingChange.addListener(onWaitingChange);
        });
    }

    // schedulePostRegisterCleanup was removed — it caused an infinite registration loop.
    // Calling cleanupStaleRegistrations({ reRegister: true }) after a Registered state event
    // triggers another Registered event → another cleanup → endless cycle.
    // Use clearAllRegistrations() (manual button only) or let the PBX handle contact cleanup naturally.

    async cleanupStaleRegistrations(options = {}) {
        // IMPORTANT: reRegister defaults to FALSE to avoid the infinite loop:
        // unregister-all → re-register → Registered state fires → triggers cleanup again → ∞
        // The caller (clearAllRegistrations) must explicitly opt-in to re-registration AND
        // must not be called from a registration state-change listener.
        const { reRegister = false, source = 'manual' } = options;
        if (!this.registerer || this.registrationCleanupInProgress) return false;

        this.registrationCleanupInProgress = true;
        try {
            const idleBeforeCleanup = await this.waitForRegistererIdle();
            if (!idleBeforeCleanup) {
                console.warn('[SIP] Skipping cleanup: registerer is still busy.');
                return false;
            }

            console.log(`[SIP] Cleaning stale PBX contacts (${source})...`);
            await this.registerer.unregister({ all: true });

            if (reRegister) {
                const idleBeforeRegister = await this.waitForRegistererIdle();
                if (!idleBeforeRegister) {
                    console.warn('[SIP] Cleanup sent, but re-register skipped because registerer stayed busy.');
                    return false;
                }

                await this.registerer.register();
            }

            console.log('[SIP] Stale contact cleanup completed.');
            return true;
        } catch (error) {
            console.warn('[SIP] Stale contact cleanup failed (continuing with current registration):', error?.message || error);
            return false;
        } finally {
            this.registrationCleanupInProgress = false;
        }
    }

    normalizeSipDomain(value) {
        const raw = String(value ?? '').trim();
        if (!raw) return '';

        const lower = raw.toLowerCase();
        // CloudConnect tenant aliases seen in this project; map to actual SIP domain.
        if (lower === 'cccpl' || lower === 'cloudconnect' || lower === 'cloud-connect') {
            return 'sip2.cloud-connect.in';
        }
        return raw;
    }

    getOutboundPrefix() {
        const envPrefix = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SIP_OUTBOUND_PREFIX)
            ? String(import.meta.env.VITE_SIP_OUTBOUND_PREFIX)
            : '';
        const storagePrefix = localStorage.getItem('sip_outbound_prefix');
        // CloudConnect default dial-plan preference: try `0 + 10-digit` first.
        const chosenPrefix = storagePrefix !== null ? storagePrefix : (envPrefix || '0');
        const resolved = String(chosenPrefix ?? '').trim();
        // Keep only dial-safe symbols in prefix (digits + DTMF symbols).
        return resolved.replace(/[^\d*#]/g, '');
    }

    normalizeDialDestination(destination) {
        const rawInput = String(destination ?? '').trim();
        const compact = rawInput.replace(/\s+/g, '');

        if (!compact) {
            throw new Error('Please enter a phone number or extension.');
        }

        // Allow one leading + and then only digits / DTMF symbols.
        if (/[^0-9+#*]/.test(compact.replace(/^\+/, ''))) {
            throw new Error('Number contains unsupported characters.');
        }

        const digitsOnly = compact.replace(/\D/g, '');
        if (!digitsOnly) {
            throw new Error('Please enter a valid number.');
        }

        const isLikelyExtension = digitsOnly.length >= 2 && digitsOnly.length <= 6 && !compact.startsWith('+');
        if (isLikelyExtension) {
            return {
                cleanDest: digitsOnly,
                dialDest: digitsOnly,
                outboundPrefix: ''
            };
        }

        let cleanDest = digitsOnly;
        if (compact.startsWith('+91') && digitsOnly.length === 12) {
            cleanDest = digitsOnly.slice(2);
            console.log(`[SIP] Stripped +91 -> base: ${cleanDest}`);
        } else if (digitsOnly.startsWith('91') && digitsOnly.length === 12) {
            cleanDest = digitsOnly.slice(2);
            console.log(`[SIP] Stripped 91 -> base: ${cleanDest}`);
        } else if (digitsOnly.startsWith('0') && digitsOnly.length === 11) {
            cleanDest = digitsOnly.slice(1);
            console.log(`[SIP] Stripped leading 0 -> base: ${cleanDest}`);
        } else if (digitsOnly.length > 10) {
            // Keep the local number portion for inputs carrying country/trunk prefixes.
            cleanDest = digitsOnly.slice(-10);
            console.log(`[SIP] Reduced long number -> base: ${cleanDest}`);
        }

        const outboundPrefix = this.getOutboundPrefix();
        const shouldApplyPrefix = cleanDest.length === 10 && !!outboundPrefix && !cleanDest.startsWith(outboundPrefix);
        const dialDest = shouldApplyPrefix ? `${outboundPrefix}${cleanDest}` : cleanDest;

        return { cleanDest, dialDest, outboundPrefix };
    }

    extractInviteFailure(response) {
        const message = response?.message;
        const statusCode = Number(message?.statusCode || 0) || null;
        const reasonPhrase = String(message?.reasonPhrase || '').trim();

        let reasonHeader = '';
        try {
            reasonHeader = String(message?.getHeader?.('Reason') || '').trim();
        } catch (IGNORED_REASON_HEADER_ERROR) {
            void IGNORED_REASON_HEADER_ERROR;
        }

        const q850Cause = reasonHeader.match(/cause=(\d+)/i)?.[1] || null;
        const q850Text = reasonHeader.match(/text="?([^";]+)"?/i)?.[1] || null;

        return { statusCode, reasonPhrase, reasonHeader, q850Cause, q850Text };
    }

    formatInviteFailure(failure) {
        if (!failure?.statusCode) return null;

        const details = [];
        if (failure.reasonPhrase) details.push(failure.reasonPhrase);
        if (failure.q850Text && !details.includes(failure.q850Text)) {
            details.push(failure.q850Text);
        }

        return details.length
            ? `Call Failed (${failure.statusCode}: ${details.join(' | ')})`
            : `Call Failed (${failure.statusCode})`;
    }

    shouldRetryInviteFailure(failure) {
        const statusCode = Number(failure?.statusCode || 0);
        // Retry only for dial-plan/routing style failures where another format may work.
        return [404, 408, 480, 484, 503, 604].includes(statusCode);
    }

    buildDialCandidates({ cleanDest, dialDest, outboundPrefix }) {
        const candidates = [];
        const pushUnique = (value) => {
            const normalized = String(value ?? '').trim();
            if (!normalized) return;
            if (!candidates.includes(normalized)) {
                candidates.push(normalized);
            }
        };

        if (/^\d{10}$/.test(cleanDest)) {
            // CloudConnect dial-plan: try formats in decreasing probability order.
            // Q.850 cause=16 (NORMAL_CLEARING) means the PBX is routing the call but
            // the trunk is rejecting the number format. Try all 4 common formats.
            // The PBX admin can also configure a specific format via the dial-plan if needed.
            pushUnique(cleanDest);           // e.g. 9843240703  (plain 10-digit, most common)
            pushUnique(`0${cleanDest}`);     // e.g. 09843240703 (STD/trunk access prefix)
            pushUnique(`+91${cleanDest}`);   // e.g. +919843240703 (E.164, international standard)
            pushUnique(`91${cleanDest}`);    // e.g. 919843240703 (country code without +)
            return candidates;
        }

        pushUnique(dialDest);
        if (cleanDest !== dialDest) {
            pushUnique(cleanDest);
        }

        return candidates;
    }

    waitForInviteOutcome(session, timeoutMs = 45000) {
        return new Promise((resolve) => {
            let settled = false;
            let timer = null;

            const finish = (payload) => {
                if (settled) return;
                settled = true;
                if (timer) clearTimeout(timer);
                session?.stateChange?.removeListener?.(onStateChange);
                resolve(payload);
            };

            const onStateChange = (state) => {
                if (state === SessionState.Established) {
                    finish({ established: true, state });
                    return;
                }
                if (state === SessionState.Terminated) {
                    finish({ established: false, state });
                }
            };

            if (session?.state === SessionState.Established) {
                finish({ established: true, state: session.state });
                return;
            }
            if (session?.state === SessionState.Terminated) {
                finish({ established: false, state: session.state });
                return;
            }

            timer = setTimeout(() => {
                // Timeout: treat as non-established so caller can decide to retry/fail.
                finish({ established: false, state: session?.state, timedOut: true });
            }, timeoutMs);

            session.stateChange.addListener(onStateChange);
        });
    }

    generateUuid() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID();
        }
        // RFC 4122 v4-compatible fallback
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    ensureSipInstanceId() {
        const storageKey = 'sip_instance_id';
        const existing = localStorage.getItem(storageKey);
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (existing && uuidRegex.test(existing)) return existing;

        const generated = this.generateUuid();
        localStorage.setItem(storageKey, generated);
        return generated;
    }

    setMicDevice(deviceId) {
        console.log(`🎤 [SIP] Mic preference updated: ${deviceId}`);
        this.selectedMicId = deviceId;
    }


    async boostMicStream(stream) {
        try {
            console.log("🚀 [SIP] Applying 15x Mic Boost via GainNode...");

            // Reuse existing context if available (prevents garbage collection)
            if (!this._audioContext || this._audioContext.state === 'closed') {
                this._audioContext = new (window.AudioContext || window.webkitAudioContext)();
            }
            const audioContext = this._audioContext;

            // CRITICAL: Resume the AudioContext — browsers start it suspended
            if (audioContext.state === 'suspended') {
                await audioContext.resume();
                console.log("▶️ [SIP] AudioContext resumed from suspended state.");
            }
            console.log(`🔊 [SIP] AudioContext state: ${audioContext.state}`);

            // Keep nodes in a set to prevent GC
            if (!this._audioNodes) this._audioNodes = new Set();

            const source = audioContext.createMediaStreamSource(stream);
            const gainNode = audioContext.createGain();
            gainNode.gain.value = this.micBoostLevel;
            this.micGainNode = gainNode;

            const destination = audioContext.createMediaStreamDestination();
            source.connect(gainNode);
            gainNode.connect(destination);

            // Store nodes to keep them alive
            this._audioNodes.add(source);
            this._audioNodes.add(gainNode);
            this._audioNodes.add(destination);

            console.log("✅ [SIP] Microphone Boosted Successfully (15x, context running).");
            return destination.stream;
        } catch (e) {
            console.warn("⚠️ [SIP] Mic Boost Failed, using original stream:", e.message);
            return stream;
        }
    }

    addListener(type, callback) {
        if (this.listeners[type]) {
            this.listeners[type].add(callback);
        }
    }

    removeListener(type, callback) {
        if (this.listeners[type]) {
            this.listeners[type].delete(callback);
        }
    }

    emit(type, ...args) {
        if (this.listeners[type]) {
            this.listeners[type].forEach(callback => {
                try { callback(...args); } catch (e) { console.error(`Error in SIP listener [${type}]:`, e); }
            });
        }
    }

    /**
     * Connect to CloudConnect PBX via WebSocket (no SIP REGISTER needed for outgoing calls)
     * WSS: wss://sip2.cloud-connect.in:7443/
     * username: 102597701, password: B&Y@005#
     */
    async connect(config = {}) {
        // For CloudConnect, the SIP URI (AOR) MUST use the full 9-digit username (e.g., 102597701)
        // rather than the short 3-digit extension (e.g., 701). If we send the short extension,
        // the PBX rejects outbound calls with 480 NORMAL_CLEARING.
        const usernameInputRaw = String(config.username ?? config.user ?? '').trim();
        const usernameInput = usernameInputRaw.includes('@') ? usernameInputRaw.split('@')[0] : usernameInputRaw;
        
        const userInput = String(config.user ?? config.extension ?? config.username ?? '').trim();
        const user = userInput.includes('@') ? userInput.split('@')[0] : userInput;
        
        const extensionInput = String(config.extension ?? '').trim();
        const password = config.password;
        const domainInput = this.normalizeSipDomain(config.domain);
        const registrarInput = this.normalizeSipDomain(config.registrar);
        const wssInput = String(config.wssUrl ?? '').trim();

        // Device Audit
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            console.log("🎙️ [HARDWARE] Available Microphones:", devices.filter(d => d.kind === 'audioinput').map(d => d.label || 'Unnamed'));
        } catch (IGNORED_DEVICE_ENUM_ERROR) {
            void IGNORED_DEVICE_ENUM_ERROR;
        }

        const activeDomain = this.normalizeSipDomain(domainInput || registrarInput || 'sip2.cloud-connect.in');
        const activeRegistrar = this.normalizeSipDomain(registrarInput || activeDomain);
        this.activeDomain = activeDomain; // Store for makeCall
        this.outboundPrefix = this.getOutboundPrefix();

        // Use the full 9-digit username for both Authentication and Routing (AOR)
        const authUsername = usernameInput || user;
        const aorUser = authUsername; // Crucial Fix: Force AOR to be the full username, not the extension!
        const displayIdentity = extensionInput || authUsername;

        if (!aorUser || !authUsername) {
            console.error('❌ SIP Connect: Missing required config', { user: aorUser, username: authUsername });
            return false;
        }

        if (this.userAgent && (this.isConnected || this.isConnecting)) {
            console.log("⏭️ [SIP] Already connected or connecting. Skipping redundant connect.");
            return true;
        }

        this.isConnecting = true;
        this.connectPromise = (async () => {
            try {
                const wsServer = wssInput || `wss://${activeRegistrar}:7443/`;

                const uriDomain = activeRegistrar;   // sip2.cloud-connect.in → routing domain

                // Match CloudConnect's working desktop client:
                // - AOR user is the full login ID (e.g. 102597701)
                // - Extension (e.g. 701) is used only for display/contact name
                const uri = `sip:${aorUser}@${uriDomain}`;

                console.log(`🔄 [SIP] Registering: ${uri} | Outbound: ${activeDomain} | Auth: ${authUsername}`);

                this.userAgent = new UserAgent({
                    uri: UserAgent.makeURI(uri),
                    transportOptions: {
                        server: wsServer,
                        traceSip: true,
                        connectionTimeout: 60,
                        keepAliveInterval: 15,
                        keepAliveDebounce: 10
                    },
                    forceRport: true,
                    // Use a completely deterministic IP/host for the Contact URI using hackIpInContact
                    // By setting viaHost to a static value, we guarantee the Contact URI string is EXACTLY
                    // the same across page reloads. This forces FreeSWITCH to natively overwrite the old
                    // database record, eliminating stale "ghost" registrations WITHOUT needing Contact: * !
                    viaHost: '192.0.2.200',
                    hackIpInContact: false,
                    authorizationUsername: authUsername,
                    authorizationPassword: password,
                    displayName: displayIdentity,
                    contactName: user, // Test: Force strictly extension (704) instead of 102597704 for the AOR URI
                    contactParams: { transport: 'ws', ob: null },
                    userAgentString: 'SIP.js/0.21.1',
                    instanceId: this.instanceId,
                    sipExtension100rel: 2,
                    reconnectionAttempts: 3,
                    reconnectionDelay: 4,
                    logLevel: 'debug',
                    sessionDescriptionHandlerFactoryOptions: {
                        peerConnectionConfiguration: {
                            iceServers: [
                                { urls: "stun:stun.l.google.com:19302" },
                                { urls: "stun:global.stun.twilio.com:3478" },
                                { urls: "stun:stun.cloudflare.com:3478" }
                            ]
                        },
                        constraints: {
                            audio: this.selectedMicId ? { deviceId: { exact: this.selectedMicId } } : true,
                            video: false
                        }
                    },
                    delegate: {
                        onConnect: async () => {
                            console.log('✅ [SIP] WebSocket Connected! Cleaning up stale contacts then registering...');
                            this.isConnected = true;
                            this.retryCount = 0;
                            
                            if (this.registerer) {
                                this.registerer = null;
                            }

                            this.registerer = new Registerer(this.userAgent, {
                                expires: 3600,
                                regId: 1
                            });

                            this.registerer.stateChange.addListener((newState) => {
                                console.log(`📋 [SIP] Registration State: ${newState}`);
                                if (newState === 'Registered') {
                                    this.isRegistered = true;
                                    this.emit('registration', true, 'Connected & Registered');
                                } else {
                                    this.isRegistered = false;
                                    this.emit('registration', false, newState);
                                }
                            });

                            try {
                                // ─── ONE-TIME PURGE OF OLD GHOSTS ───
                                // Before registering, check if we need to sweep the 12 old zombie 
                                // contacts generated by previous `hackIpInContact` randomizations.
                                if (localStorage.getItem('sip_legacy_contacts_purged_v2') !== 'done') {
                                    console.log('🧹 [SIP] Performing ONE-TIME purge of old ghost contacts from PBX...');
                                    const sweepReg = new Registerer(this.userAgent, { expires: 0 });
                                    await sweepReg.unregister({ all: true }).catch(() => {});
                                    localStorage.setItem('sip_legacy_contacts_purged_v2', 'done');
                                }

                                this.registerer.register().catch(e => console.warn('Registration ignored:', e.message));
                            } catch (e) {
                                console.error('❌ [SIP] Registerer failed:', e);
                            }
                        },
                        onDisconnect: (error) => {
                            console.warn('[SIP] WebSocket Disconnected', error);
                            if (this.registrationCleanupTimer) {
                                clearTimeout(this.registrationCleanupTimer);
                                this.registrationCleanupTimer = null;
                            }
                            this.isConnected = false;
                            this.isRegistered = false;
                            this.emit('registration', false, 'Reconnecting...');

                            // ── CRITICAL FIX: Do NOT start a custom retry here ──
                            // SIP.js natively reconnects via reconnectionAttempts (set to 3 above).
                            // Running our own setTimeout(() => this.connect(config)) SIMULTANEOUSLY
                            // creates a SECOND UserAgent while SIP.js is already reconnecting its own.
                            // Both reconnects succeed → two Registerers send two REGISTERs →
                            // contacts accumulate → server force-closes → repeat every ~2 minutes.
                            //
                            // SIP.js will fire onConnect again when it reconnects, which creates
                            // a clean Registerer (see above). If SIP.js exhausts all 3 attempts and
                            // the UA reports 'Connection Failed' state, we fall back to a full reset.
                            console.log('⏳ [SIP] Waiting for SIP.js native reconnect (up to 3 attempts)...');
                        },
                        onInvite: (invitation) => {
                            console.log('🚨🚨🚨 [SIP] >>> INCOMING INVITE RECEIVED! <<<');
                            console.log('🚨 [SIP] From:', invitation.remoteIdentity?.uri?.toString());
                            console.log('🚨 [SIP] State:', invitation.state);
                            this.handleIncomingCall(invitation);
                        },
                    }
                });

                await this.userAgent.start();

                // ─── RAW TRANSPORT INTERCEPT (CRITICAL DIAGNOSTIC) ────────────
                const origOnMsg = this.userAgent.transport.onMessage?.bind(this.userAgent.transport);
                if (origOnMsg) {
                    this.userAgent.transport.onMessage = (rawMsg) => {
                        if (typeof rawMsg === 'string') {
                            // Log ALL incoming SIP messages to debug routing
                            console.log('📨 [SIP RAW] Incoming Message:\n', rawMsg.substring(0, 500));
                            // Extra highlight for INVITE specifically
                            if (rawMsg.startsWith('INVITE ')) {
                                console.log('🚨🚨🚨 [SIP RAW] INCOMING INVITE DETECTED IN RAW TRANSPORT!');
                            }
                        }
                        return origOnMsg(rawMsg);
                    };
                }
                // ─────────────────────────────────────────────────────────────

                return true;
            } catch (error) {
                console.error('❌ [SIP] Connection failed:', error);
                this.isConnected = false;
                throw error;
            } finally {
                this.isConnecting = false;
                this.connectPromise = null;
            }
        })();

        return this.connectPromise;
    }

    async disconnect() {
        if (this.registrationCleanupTimer) {
            clearTimeout(this.registrationCleanupTimer);
            this.registrationCleanupTimer = null;
        }

        this.isConnected = false;
        this.isRegistered = false;
        if (this.registerer) {
            if (this.userAgent && this.userAgent.transport && this.userAgent.transport.isConnected()) {
                try {
                    await this.registerer.unregister();
                } catch (IGNORED_UNREGISTER_ERROR) {
                    // Ignore unregister failures during teardown.
                    void IGNORED_UNREGISTER_ERROR;
                }
            }
            this.registerer = null;
        }
        if (this.userAgent) {
            try {
                await this.userAgent.stop();
            } catch (IGNORED_STOP_ERROR) {
                // Ignore stop failures during teardown.
                void IGNORED_STOP_ERROR;
            }
            this.userAgent = null;
        }
        this.session = null;
    }

    /**
     * MASTER RESET: Clears ALL registrations for this extension from the PBX,
     * then immediately re-registers with a fresh REGISTER request.
     * Use this ONLY when triggered by a manual user action (button click).
     * DO NOT call this from any SIP state-change listener — it will cause an infinite loop.
     */
    async clearAllRegistrations() {
        if (!this.userAgent || !this.isConnected) {
            console.warn('[SIP] Cannot clear registrations: Not connected.');
            return false;
        }

        // Guard: prevent double-calls (e.g. rapid button clicks)
        if (this.registrationCleanupInProgress) {
            console.warn('[SIP] Master Reset already in progress. Ignoring duplicate call.');
            return false;
        }

        console.log('[SIP] Initiating Master Reset (clear all contacts and re-register)...');
        // reRegister: true is safe here because this is ONLY called by manual button click,
        // never from inside a stateChange listener.
        return this.cleanupStaleRegistrations({ reRegister: true, source: 'manual-reset' });
    }

    /**
     * Make an outgoing call directly via WebSocket INVITE (no registration required)
     * destination: phone number like "9876543210"
     */
    async makeCall(destination) {
        if (!this.userAgent || !this.isConnected) {
            throw new Error('SIP WebSocket not connected. Please refresh or check network.');
        }

        if (this.session) throw new Error('A call is already in progress.');

        this.lastInviteFailure = null;
        this.outboundPrefix = this.getOutboundPrefix();

        const { cleanDest, dialDest, outboundPrefix } = this.normalizeDialDestination(destination);
        const dialCandidates = this.buildDialCandidates({ cleanDest, dialDest, outboundPrefix });
        console.log(`[SIP] Normalized: ${cleanDest} (${cleanDest.length} digits) -> Dial candidates: ${dialCandidates.join(', ')}`);

        const activeDomain = this.activeDomain || 'sip2.cloud-connect.in';

        let callLogId = null;

        // Start backend log asynchronously so call setup is never blocked by API latency.
        const phoneForLog = cleanDest.length === 10 ? `+91${cleanDest}` : cleanDest;
        api.post('/calls', {
            phoneNumber: phoneForLog,
            personName: 'SIP User',
            companyName: 'CloudConnect',
            direction: 'outbound'
        }).then(({ data: log }) => {
            callLogId = log._id?.trim();
            // Wire callLogId into session listeners retroactively
            if (this.session) {
                this._pendingCallLogId = callLogId;
            }
        }).catch(e => console.warn('[SIP] Non-critical: Failed to log call:', e.message));

        let lastError = null;

        for (let attemptIndex = 0; attemptIndex < dialCandidates.length; attemptIndex += 1) {
            const dialCandidate = dialCandidates[attemptIndex];
            const targetUri = `sip:${dialCandidate}@${activeDomain}`;
            const uri = UserAgent.makeURI(targetUri);
            if (!uri) {
                console.warn(`[SIP] Skipping invalid dial candidate: ${dialCandidate}`);
                continue;
            }

            const isFinalAttempt = attemptIndex === dialCandidates.length - 1;
            console.log(`[SIP] Attempt ${attemptIndex + 1}/${dialCandidates.length}: Calling ${targetUri}`);

            try {
                this.session = new Inviter(this.userAgent, uri, {
                    delegate: {
                        onSessionDescriptionHandler: (sdh) => this.interceptSDH(sdh)
                    }
                });
                const attemptSession = this.session;

                attemptSession.__suppressFailureStatus = !isFinalAttempt;
                attemptSession.__retryAttempt = attemptIndex + 1;
                attemptSession.__retryTotal = dialCandidates.length;

                this.setupSessionListeners(attemptSession, false, null);

                await attemptSession.invite({
                    sessionDescriptionHandlerOptions: {},
                    requestDelegate: {
                        onReject: (response) => {
                            const failure = this.extractInviteFailure(response);
                            // 401/407 are expected during digest auth and should not be treated as call failure.
                            if (!failure.statusCode || failure.statusCode === 401 || failure.statusCode === 407) {
                                return;
                            }
                            this.lastInviteFailure = failure;
                            if (attemptSession) {
                                attemptSession.__lastInviteFailure = failure;
                            }
                            console.warn('[SIP] Outbound INVITE rejected:', failure);
                        }
                    }
                });
                const inviteOutcome = await this.waitForInviteOutcome(attemptSession);
                if (inviteOutcome.established) {
                    return;
                }

                const failure = attemptSession?.__lastInviteFailure || this.lastInviteFailure || null;
                const shouldRetry = !isFinalAttempt && this.shouldRetryInviteFailure(failure);
                if (!shouldRetry) {
                    if (attemptSession?.__suppressFailureStatus) {
                        const status = this.formatInviteFailure(failure) || 'Call Failed';
                        this.emit('callStatus', SessionState.Terminated, status);
                        const finalCallLogId = callLogId || this._pendingCallLogId;
                        if (finalCallLogId) {
                            api.patch(`/calls/${finalCallLogId}`, { status: 'failed', duration: 0 })
                                .catch(() => { });
                        }
                        this._pendingCallLogId = null;
                        this.lastInviteFailure = null;
                    }

                    this.session = null;
                    if (inviteOutcome.timedOut) {
                        throw new Error('Call setup timed out.');
                    }
                    throw new Error(this.formatInviteFailure(failure) || 'Call Failed');
                }

                const code = failure?.statusCode || 'unknown';
                console.warn(`[SIP] Auto-retrying with alternate format after ${code}.`);
                lastError = new Error(this.formatInviteFailure(failure) || `Call failed with ${code}`);
                // Brief pause before next attempt so PBX can finish processing the rejection
                await new Promise(r => setTimeout(r, 600));
            } catch (error) {
                const failure = this.session?.__lastInviteFailure || this.lastInviteFailure || null;
                const shouldRetry = !isFinalAttempt && this.shouldRetryInviteFailure(failure);
                if (!shouldRetry) {
                    if (this.session?.__suppressFailureStatus) {
                        const status = this.formatInviteFailure(failure) || 'Call Failed';
                        this.emit('callStatus', SessionState.Terminated, status);
                        const finalCallLogId = callLogId || this._pendingCallLogId;
                        if (finalCallLogId) {
                            api.patch(`/calls/${finalCallLogId}`, { status: 'failed', duration: 0 })
                                .catch(() => { });
                        }
                        this._pendingCallLogId = null;
                        this.lastInviteFailure = null;
                    }
                    this.session = null;
                    throw error;
                }

                const code = failure?.statusCode || 'unknown';
                console.warn(`[SIP] Auto-retrying with alternate format after ${code}.`);
                lastError = error;
            }
        }

        this.session = null;
        throw lastError || new Error('Failed to initiate call.');
    }

    /**
     * Handle incoming INVITE from the PBX
     */
    async handleIncomingCall(invitation) {
        if (this.session?.state === SessionState.Terminated) {
            // Clear stale terminated session so a new incoming invite is not rejected.
            this.session = null;
        }
        const fromUri = invitation?.remoteIdentity?.uri?.toString?.() || 'Unknown';
        console.log('[SIP] handleIncomingCall triggered:', fromUri);
        if (this.session) {
            console.warn('⚠️ [SIP] Rejecting incoming call: already in another session.');
            invitation.reject({ statusCode: 486 });
            return;
        }

        const caller = invitation.remoteIdentity?.uri?.user || 'Unknown';
        console.log(`📲 Incoming call from: ${caller}`);

        let callLogId = null;
        try {
            // Point 5: Ensure backend log entry for incoming call
            const { data: log } = await api.post('/calls', {
                phoneNumber: caller,
                personName: 'Incoming Call',
                companyName: 'CloudConnect SIP',
                direction: 'inbound',
                status: 'ringing'
            });
            callLogId = log._id?.trim();
        } catch (e) {
            console.error('Failed to log incoming call:', e);
        }

        this.session = invitation;
        this.session.delegate = {
            onSessionDescriptionHandler: (sdh) => this.interceptSDH(sdh)
        };
        this.setupSessionListeners(this.session, true, callLogId);

        // ══════════════════════════════════════════════════════════════════
        // CRITICAL: Listen for the invitation being cancelled by the PBX
        // (caller hangs up before we answer). If the invite state becomes
        // Terminated while we haven't connected yet, emit incomingCallCancelled
        // so the UI can clear the popup automatically.
        // ══════════════════════════════════════════════════════════════════
        // Note: SessionState.Terminated === 'Terminated' in sip.js
        invitation.stateChange.addListener((state) => {
            if (state === SessionState.Terminated && this.session === invitation) {
                console.log('📵 [SIP] Incoming call cancelled by remote party.');
                this.stopRingtone();
                this.session = null;
                this.emit('incomingCallCancelled');
            }
        });

        // Play ringtone for incoming call (distinct from outgoing ringback)
        this.playRingtone();

        this.emit('incomingCall', caller, invitation);
    }

    async updateCallDuration(logId) {
        if (!logId || !this.callStartTime || !this.callEndTime) return;
        try {
            // Point 8: Send timestamps for backend duration calculation
            await api.patch(`/calls/${logId}`, {
                callStart: this.callStartTime.toISOString(),
                callEnd: this.callEndTime.toISOString(),
                status: 'completed'
            });
        } catch (err) {
            console.error('Failed to update call duration:', err);
        }
    }

    async answerCall() {
        if (!this.session) return;
        try {
            await this.session.accept({
                // Remove local constraints to use UserAgent factory (with boost)
            });
        } catch (error) {
            console.error('Error answering call:', error);
        }
    }

    /**
     * Blind Transfer (Forward) an active call to another destination
     */
    async transferCall(targetDestination) {
        if (!this.session) {
            throw new Error('No active call to transfer.');
        }

        const state = this.session.state;
        if (state !== SessionState.Established) {
            throw new Error('Call must be established before transferring.');
        }

        const cleanDest = String(targetDestination).replace(/[^\d+]/g, '');
        const activeDomain = this.activeDomain || 'sip2.cloud-connect.in';
        const targetUri = `sip:${cleanDest}@${activeDomain}`;
        const uri = UserAgent.makeURI(targetUri);

        if (!uri) throw new Error(`Invalid transfer destination: ${cleanDest}`);

        console.log(`🔄 [SIP] Initiating Blind Transfer to ${targetUri}...`);
        try {
            await this.session.refer(uri);
            console.log(`✅ [SIP] Blind Transfer initiated successfully.`);
            // Usually, the PBX will send a BYE to us after a successful transfer
            // But we can also proactively hang up if desired. For now, let PBX handle it.
        } catch (error) {
            console.error('❌ [SIP] Transfer failed:', error);
            throw error;
        }
    }

    async rejectCall() {
        if (!this.session) return;
        try {
            await this.session.reject();
        } catch (IGNORED_REJECT_ERROR) {
            // Ignore reject race conditions when caller already hung up.
            void IGNORED_REJECT_ERROR;
        }
        this.session = null;
    }

    async hangup() {
        if (!this.session) return;
        const state = this.session.state;
        console.log(`📴[SIP] Hangup requested(Current State: ${state})`);

        // Already gone - no op
        if (state === SessionState.Terminating || state === SessionState.Terminated) {
            console.log('⏭️ [SIP] Session already terminating/terminated. Skipping hangup.');
            this.session = null;
            return;
        }

        try {
            if (state === SessionState.Established) {
                await this.session.bye();
            } else if (state === SessionState.Initial || state === SessionState.Establishing) {
                if (this.session instanceof Inviter) {
                    await this.session.cancel();
                } else {
                    await this.session.reject();
                }
            }
        } catch (error) {
            // Ignore "invalid session state" errors - these happen when the remote end
            // has already terminated the call and our state machine is catching up.
            if (error.message?.includes('Invalid session state')) {
                console.log('📡 [SIP] Hangup ignored (session already gone):', error.message);
            } else {
                console.error('Error hanging up:', error);
            }
        } finally {
            this.session = null;
        }
    }

    toggleMute(mute) {
        this.isMicMuted = mute;
        if (!this.session) return false;

        let trackFound = false;

        // 1. Mute via GainNode if available (most reliable for Web Audio tracks)
        if (this.micGainNode && this._audioContext) {
            this.micGainNode.gain.setTargetAtTime(mute ? 0 : this.micBoostLevel, this._audioContext.currentTime, 0.05);
            console.log(`🎤 Local mic track ${mute ? 'MUTED' : 'UNMUTED'} (via GainNode)`);
            trackFound = true;
        }

        try {
            const sdh = this.session.sessionDescriptionHandler;

            // 2. Mute the WebRTC senders (what goes to the PBX)
            if (sdh?.peerConnection) {
                const senders = sdh.peerConnection.getSenders();
                senders.forEach(sender => {
                    if (sender.track && sender.track.kind === 'audio') {
                        sender.track.enabled = !mute;
                        trackFound = true;
                        console.log(`🎤 Local mic track ${mute ? 'MUTED' : 'UNMUTED'} (via WebRTC Sender: ${sender.track.label})`);
                    }
                });
            }

            // 3. MOST IMPORTANT: Mute the raw local stream tracks from getUserMedia
            if (sdh?.localStream) {
                sdh.localStream.getAudioTracks().forEach(track => {
                    track.enabled = !mute;
                    trackFound = true;
                    console.log(`🎤 Hardware mic track ${mute ? 'MUTED' : 'UNMUTED'} (via LocalStream: ${track.label})`);
                });
            }
        } catch (e) {
            console.error('Failed to toggle mute:', e);
        }
        return trackFound;
    }

    _getAudioContext() {
        if (!this._audioContext || this._audioContext.state === 'closed') {
            this._audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this._audioContext.state === 'suspended') {
            this._audioContext.resume();
        }
        return this._audioContext;
    }

    /**
     * Outgoing ringback tone — plays while waiting for the called party to pick up.
     * Two-frequency blend at 400+450 Hz, repeating every 3s.
     */
    playRingbackTone() {
        if (this.ringbackInterval) return;
        console.log('🎵 Playing Ringback Tone...');
        try {
            const ctx = this._getAudioContext();

            const createBeep = () => {
                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();

                osc1.frequency.value = 400;
                osc2.frequency.value = 450;

                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(ctx.destination);

                gain.gain.setValueAtTime(0, ctx.currentTime);
                gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.1);
                gain.gain.setValueAtTime(0.3, ctx.currentTime + 1.0);
                gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.1);

                osc1.start(ctx.currentTime);
                osc2.start(ctx.currentTime);
                osc1.stop(ctx.currentTime + 1.2);
                osc2.stop(ctx.currentTime + 1.2);
            };

            createBeep();
            this.ringbackInterval = setInterval(createBeep, 3000);
        } catch (e) {
            console.warn('Failed to play ringback tone:', e);
        }
    }

    stopRingbackTone() {
        if (this.ringbackInterval) {
            clearInterval(this.ringbackInterval);
            this.ringbackInterval = null;
            console.log('🔇 Stopped Ringback Tone');
        }
    }

    /**
     * Incoming ringtone — plays a distinct higher-pitched pattern (425+480 Hz)
     * so users can distinguish an incoming call from an outgoing ringback.
     */
    playRingtone() {
        if (this.ringtoneInterval) return;
        console.log('🔔 Playing Incoming Ringtone...');
        try {
            const ctx = this._getAudioContext();

            const createRing = () => {
                // First burst
                const playBurst = (startOffset) => {
                    const osc1 = ctx.createOscillator();
                    const osc2 = ctx.createOscillator();
                    const gain = ctx.createGain();

                    osc1.frequency.value = 425;
                    osc2.frequency.value = 480;

                    osc1.connect(gain);
                    osc2.connect(gain);
                    gain.connect(ctx.destination);

                    const t = ctx.currentTime + startOffset;
                    gain.gain.setValueAtTime(0, t);
                    gain.gain.linearRampToValueAtTime(0.4, t + 0.05);
                    gain.gain.setValueAtTime(0.4, t + 0.35);
                    gain.gain.linearRampToValueAtTime(0, t + 0.4);

                    osc1.start(t);
                    osc2.start(t);
                    osc1.stop(t + 0.45);
                    osc2.stop(t + 0.45);
                };

                // Two quick bursts per ring cycle
                playBurst(0);
                playBurst(0.5);
            };

            createRing();
            this.ringtoneInterval = setInterval(createRing, 3000);
        } catch (e) {
            console.warn('Failed to play ringtone:', e);
        }
    }

    stopRingtone() {
        if (this.ringtoneInterval) {
            clearInterval(this.ringtoneInterval);
            this.ringtoneInterval = null;
            console.log('🔕 Stopped Ringtone');
        }
    }

    /**
     * Central point to intercept SDH and apply diagnostics
     */
    interceptSDH(sdh) {
        console.log('🛠️ [SIP] SDH Created. Applying native codec preferences.');

        const pc = sdh.peerConnection;

        const applyCodecPreferences = () => {
            if (window.RTCRtpReceiver && RTCRtpReceiver.getCapabilities) {
                const capabilities = RTCRtpReceiver.getCapabilities('audio');
                const g711 = capabilities.codecs.filter(c =>
                    c.mimeType.toLowerCase() === 'audio/pcma' ||
                    c.mimeType.toLowerCase() === 'audio/pcmu'
                );

                const transceivers = pc.getTransceivers();
                if (transceivers.length > 0) {
                    transceivers.forEach(t => {
                        if (t.sender && t.sender.track?.kind === 'audio') {
                            console.log(`✅[SIP] Applying native PCMA / PCMU preferences to transceiver`);
                            try {
                                t.setCodecPreferences(g711);
                            } catch (e) {
                                console.warn('⚠️ [SIP] setCodecPreferences failed:', e.message);
                            }
                        }
                    });
                }
            }
        };

        // Standard Hook: Apply preferences when negotiation is needed
        pc.addEventListener('negotiationneeded', () => {
            console.log('🔄 [SIP] PeerConnection negotiationneeded - re-enforcing codecs');
            applyCodecPreferences();
        });

        // Immediate Hook
        applyCodecPreferences();

        // Start real-time media diagnostics
        this.startMediaDiagnostics(pc);

        // When connection is established, replace the raw mic track with a boosted one.
        // NOTE: SIP.js's built-in sessionDescriptionHandlerFactory ignores the
        //       mediaStreamFactory in sessionDescriptionHandlerFactoryOptions.
        //       The only reliable way to inject boosted audio is via replaceTrack after connection.
        pc.addEventListener('connectionstatechange', async () => {
            console.log(`🔌[SIP] PC Connection State: ${pc.connectionState} `);
            if (pc.connectionState === 'connected') {
                const audioSender = pc.getSenders().find(s => s.track?.kind === 'audio');
                if (audioSender && audioSender.track) {
                    // Check if we've already replaced it (label check)
                    if (audioSender.track.label === 'MediaStreamAudioDestinationNode') {
                        console.log('⏩ [SIP] Audio already boosted, skipping replaceTrack.');
                        return;
                    }

                    console.log('🎙️ [SIP] Connected. Injecting boosted mic track via replaceTrack...');
                    try {
                        // REUSE the existing track instead of calling getUserMedia again!
                        // This is much more stable and respects existing permissions/hardware state.
                        const originalTrack = audioSender.track;
                        const originalStream = new MediaStream([originalTrack]);

                        const boostedStream = await this.boostMicStream(originalStream);
                        const boostedTrack = boostedStream.getAudioTracks()[0];

                        if (boostedTrack) {
                            // Apply current mute state immediately to the new track
                            boostedTrack.enabled = !this.isMicMuted;

                            await audioSender.replaceTrack(boostedTrack);
                            console.log(`🔥[SIP] Boosted mic track injected successfully! Track: ${boostedTrack.label}, enabled: ${boostedTrack.enabled} `);
                        }
                    } catch (e) {
                        console.error('❌ [SIP] replaceTrack with boosted mic failed:', e.message);
                    }
                } else {
                    console.warn('⚠️ [SIP] No audio sender or track found at connection time!');
                }
            }
        });

        sdh.peerConnection.addEventListener('track', (e) => {
            console.log('🎵 [SIP] Remote track added:', e.track.kind, {
                enabled: e.track.enabled,
                muted: e.track.muted,
                label: e.track.label
            });
            if (e.track.kind === 'audio') {
                // Force unmute the incoming track so audio plays
                e.track.enabled = true;
                e.track.onmute = () => {
                    console.warn('🔇 [SIP] Remote audio track muted! Re-enabling...');
                    e.track.enabled = true;
                };
                if (e.streams && e.streams[0]) {
                    this.emit('trackAdded', e.streams[0]);
                } else {
                    // Fallback: create a stream manually if none attached
                    const stream = new MediaStream([e.track]);
                    this.emit('trackAdded', stream);
                }
            }
        });

        // Monitor Local Stream Tracks
        const monitorTracks = () => {
            const localStream = sdh.localStream;
            if (localStream) {

                localStream.getAudioTracks().forEach(track => {
                    console.log(`🎤[HARDWARE] Mic Device: "${track.label || 'Unknown'}"`, {
                        id: track.id,
                        enabled: track.enabled,
                        muted: track.muted,
                        settings: track.getSettings()
                    });
                    // Force kick
                    track.enabled = true;
                });
            } else {
                // If not ready, check again in 500ms
                setTimeout(monitorTracks, 500);
            }
        };
        monitorTracks();
    }

    /**
     * Real-time Media Tracker: Monitor if bytes are actually leaving the browser
     */
    startMediaDiagnostics(pc) {
        let lastBytesSent = 0;
        const interval = setInterval(async () => {
            if (pc.signalingState === 'closed' || this.session?.state === SessionState.Terminated) {
                clearInterval(interval);
                return;
            }

            try {
                const stats = await pc.getStats();
                stats.forEach(report => {
                    // TX: Monitor if bytes and volume are leaving the browser
                    if (report.type === 'outbound-rtp' && report.kind === 'audio') {
                        const bytes = report.bytesSent;
                        const delta = bytes - lastBytesSent;
                        const kbps = ((delta * 8) / 1000).toFixed(1);

                        if (delta > 0) {
                            console.log(`📊[SIP TRACKER] TX: ${kbps} kbps | Total: ${(bytes / 1024).toFixed(1)} KB`);
                        } else {
                            console.warn('🔇 [SIP TRACKER] WARNING: No audio bytes leaving browser');
                        }
                        lastBytesSent = bytes;
                    }

                    // RX: Monitor if incoming volume is detected
                    if (report.type === 'inbound-rtp' && report.kind === 'audio') {
                        const level = report.audioLevel || 0;
                        if (level > 0.001) {
                            console.log(`🎵[SIP TRACKER] RX Volume(Remote Speaking): ${(level * 100).toFixed(1)}% `);
                        }
                    }

                    // MIC: Monitor raw capture hardware
                    if (report.type === 'media-source' && report.kind === 'audio') {
                        const level = report.audioLevel || 0;
                        if (level > 0.001) {
                            console.log(`🎤[SIP TRACKER] Local Mic Level: ${(level * 100).toFixed(1)}% `);
                        } else if (level > 0) {
                            console.log(`🎤[DEBUG] Near - zero Mic level: ${level} `);
                        } else {
                            console.warn('🔇 [SIP TRACKER] Mic Input is ABSOLUTE ZERO');
                        }
                    }
                });
            } catch (e) {
                console.warn('[SIP TRACKER] Stats error:', e);
            }
        }, 2000);
    }

    /**
     * Setup listeners for session state
     */
    setupSessionListeners(session, isIncoming, callLogIdParam = null) {
        let callStart = null;
        let callEnd = null;
        let wasEstablished = false;

        session.stateChange.addListener(async (state) => {
            // For outbound calls, the callLogId may arrive async after the invite is sent.
            // Resolve it here at each state change from the pending slot if not set inline.
            const callLogId = callLogIdParam || (isIncoming ? null : this._pendingCallLogId) || null;
            console.log(`📞 SIP Session State: ${state} `);

            let statusString = state;
            if (state === SessionState.Establishing) statusString = isIncoming ? 'Ringing' : 'Calling...';
            if (state === SessionState.Established) {
                statusString = 'Connected';
                callStart = new Date();
                wasEstablished = true;
                this.lastInviteFailure = null;

                // Stop ringtone when incoming call is answered
                if (isIncoming) this.stopRingtone();

                if (callLogId) {
                    try {
                        await api.patch(`/calls/${callLogId}`, { status: 'in-progress' });
                    } catch (e) {
                        console.error('Failed to update call status to in-progress:', e);
                    }
                }
            }
            if (state === SessionState.Terminated) {
                const suppressFailureStatus = !!session.__suppressFailureStatus;
                // Build a meaningful status string for the user
                if (!wasEstablished && !isIncoming) {
                    if (suppressFailureStatus) {
                        const nextAttempt = Number(session.__retryAttempt || 0) + 1;
                        const totalAttempts = Number(session.__retryTotal || 0);
                        statusString = totalAttempts > 0
                            ? `Retrying... (${nextAttempt}/${totalAttempts})`
                            : 'Retrying...';
                    } else {
                        // Outbound call that never connected: surface SIP/Q.850 reason when available.
                        const failure = session?.__lastInviteFailure || this.lastInviteFailure || null;
                        statusString = this.formatInviteFailure(failure) || 'Call Failed';
                    }
                } else {
                    statusString = 'Ended';
                }

                // Stop any tones
                this.stopRingbackTone();
                this.stopRingtone();
                this.session = null;
                if (!suppressFailureStatus) {
                    this._pendingCallLogId = null; // Clear for next call
                    this.lastInviteFailure = null;
                }

                // Update duration in backend if we have a log ID
                if (callLogId && !suppressFailureStatus) {
                    callEnd = new Date();
                    try {
                        const patchData = {
                            status: wasEstablished ? 'completed' : 'failed'
                        };

                        // Point 8: Send timestamps for backend duration calculation
                        if (callStart) {
                            patchData.callStart = callStart.toISOString();
                            patchData.callEnd = callEnd.toISOString();
                        } else {
                            patchData.duration = 0;
                        }

                        await api.patch(`/calls/${callLogId}`, patchData);
                    } catch (e) {
                        console.error('Failed to update call duration:', e);
                    }
                }
            }

            this.emit('callStatus', state, statusString);
        });
    }
}

// Singleton instance shared across the app
export const sipService = new SipService();




