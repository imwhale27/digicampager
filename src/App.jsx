import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import {
  Camera,
  Users,
  Bell,
  Play,
  Plus,
  ArrowUp,
  Smartphone,
  LayoutDashboard,
  Volume2,
  VolumeX,
  Vibrate,
  Check,
  X,
  RefreshCw,
  Send,
  Tv,
  Code2,
  Copy,
  CheckCheck,
  Lock,
  QrCode,
  ShieldCheck,
  Delete,
  AlertTriangle,
  ExternalLink,
  Settings,
  Trash2,
} from 'lucide-react';

// --- Firebase Initialization (Mandatory Pattern) ---
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const app = firebaseConfig ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// --- Default 10-Camera Fleet Blueprint (Empty, Ready-to-Use) ---
const DEFAULT_CAMERAS = [
  { id: 'CAM-01', label: 'Cam #01', model: 'Ricoh GR III', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-02', label: 'Cam #02', model: 'Fujifilm X100V', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-03', label: 'Cam #03', model: 'Canon G7X III', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-04', label: 'Cam #04', model: 'Sony RX100 VII', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-05', label: 'Cam #05', model: 'Ricoh GR IIIx', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-06', label: 'Cam #06', model: 'Fujifilm X100VI', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-07', label: 'Cam #07', model: 'Canon G7X II', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-08', label: 'Cam #08', model: 'Sony ZV-1', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-09', label: 'Cam #09', model: 'Olympus TG-6', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-10', label: 'Cam #10', model: 'Instax Mini Evo', status: 'available', ticketId: null, ticket: null, borrower: null, endsAt: null, durationMins: 12, telegramChatId: null, telegramLinked: false, nudgeSent: false },
];

const DEFAULT_CONFIG = {
  turnDuration: 12,
  staffPin: '1234',
  botUsername: 'YourEventCamBot',
  nextTicketNum: 1,
  totalServed: 0,
};

// --- Helpers ---
const formatTimer = (totalSeconds) => {
  const isNegative = totalSeconds < 0;
  const abs = Math.abs(Math.floor(totalSeconds));
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  return `${isNegative ? '-' : ''}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const formatTimeNow = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

const playPagerChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [880, 1174.66, 1396.91].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.18, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.25);
    });
  } catch {
    // Autoplay blocked by browser policy
  }
};

// --- Copyable Code Snippet Component ---
function CodeSnippet({ title, language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-[#0a0a0c] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold text-amber-400">{title}</span>
          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">
            {language}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors"
        >
          {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-zinc-300 overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export default function App() {
  // --- Auth & Connection State ---
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [dbError, setDbError] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  // --- Firestore Synced State ---
  const [cameras, setCameras] = useState([]);
  const [queue, setQueue] = useState([]);
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  // --- Navigation & Local UI State ---
  const [activeTab, setActiveTab] = useState('guest'); // 'guest' | 'staff' | 'board' | 'setup'
  const [myTicketId, setMyTicketId] = useState(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('ticket') || null;
  });
  const [guestNameInput, setGuestNameInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [currentTimeStr, setCurrentTimeStr] = useState(formatTimeNow());

  // --- Staff PIN & Settings State ---
  const [isStaffUnlocked, setIsStaffUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [botUsernameDraft, setBotUsernameDraft] = useState(DEFAULT_CONFIG.botUsername);
  const [staffPinDraft, setStaffPinDraft] = useState(DEFAULT_CONFIG.staffPin);
  const [confirmResetModal, setConfirmResetModal] = useState(false);

  // --- QR Code Modal ---
  const [showQrModal, setShowQrModal] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);

  const prevCalledTicketRef = useRef(null);
  const initialQueueLoadedRef = useRef(false);
  const seenWaitingIdsRef = useRef(new Set());
  const notifiedExpiredPickupRef = useRef(new Set());

  const liveOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-digicam-pager.vercel.app';

  // --- Toast Helper ---
  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3400);
  };

  // --- Live 1-Second Clock Tick ---
  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
      setCurrentTimeStr(formatTimeNow());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- RULE 3: Auth First ---
  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      setLoadingData(false);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        setDbError(`Authentication failed: ${err.message}`);
      } finally {
        setAuthReady(true);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // --- RULE 1 & 2: Firestore Real-Time Listeners (Simple Collection Queries, JS Sorting) ---
  useEffect(() => {
    if (!user || !db) return;

    const configRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'main');
    const camsCol = collection(db, 'artifacts', appId, 'public', 'data', 'cameras');
    const queueCol = collection(db, 'artifacts', appId, 'public', 'data', 'queue');

    const unsubConfig = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = { ...DEFAULT_CONFIG, ...snap.data() };
          setConfig(data);
          setBotUsernameDraft(data.botUsername || '');
          setStaffPinDraft(data.staffPin || '1234');
        } else {
          setDoc(configRef, DEFAULT_CONFIG).catch((err) =>
            console.error('Init config error:', err)
          );
        }
      },
      (err) => {
        console.error('Config listener error:', err);
        setDbError(err.message);
      }
    );

    const unsubCams = onSnapshot(
      camsCol,
      (snap) => {
        if (snap.empty) {
          // Initialize empty 10-camera fleet (no fake guests or timers)
          const batch = writeBatch(db);
          DEFAULT_CAMERAS.forEach((cam) => {
            batch.set(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', cam.id), cam);
          });
          batch.commit().catch((err) => console.error('Init cameras error:', err));
          setCameras(DEFAULT_CAMERAS);
        } else {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => a.id.localeCompare(b.id));
          setCameras(list);
        }
        setLoadingData(false);
      },
      (err) => {
        console.error('Cameras listener error:', err);
        setDbError(err.message);
        setLoadingData(false);
      }
    );

    const unsubQueue = onSnapshot(
      queueCol,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.sortOrder ?? a.order ?? 0) - (b.sortOrder ?? b.order ?? 0));
        setQueue(list);

// Notify staff when a brand new guest joins (skip initial page load)
const currentWaiting = list.filter((g) => g.status === 'waiting');
if (!initialQueueLoadedRef.current) {
  currentWaiting.forEach((g) => seenWaitingIdsRef.current.add(g.id));
  initialQueueLoadedRef.current = true;
} else {
  const newlyJoined = currentWaiting.filter((g) => !seenWaitingIdsRef.current.has(g.id));
  newlyJoined.forEach((g) => {
    seenWaitingIdsRef.current.add(g.id);
    if (soundEnabled) playPagerChime();
    showToast(`New guest in queue: ${g.ticket} (${g.name})`, 'info');
  });
}
      },
      (err) => {
        console.error('Queue listener error:', err);
        setDbError(err.message);
      }
    );

    return () => {
      unsubConfig();
      unsubCams();
      unsubQueue();
    };
  }, [user]);

  // --- Send Real Telegram Alert via Vercel Serverless Function ---
  const sendRealTelegramAlert = async (chatId, text) => {
    if (!chatId) return { skipped: true };
    try {
      const res = await fetch('/api/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId, message: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error('Telegram API error:', data);
        showToast('Telegram alert failed — check Bot Setup & Vercel logs', 'warn');
        return { ok: false, error: data };
      }
      return { ok: true, data };
    } catch (err) {
      console.error('Network error calling /api/telegram:', err);
      showToast('Could not reach /api/telegram endpoint', 'warn');
      return { ok: false, error: err.message };
    }
  };

  // --- Derived Lists ---
  const waitingQueue = useMemo(() => queue.filter((g) => g.status === 'waiting'), [queue]);
  const calledGuests = useMemo(() => queue.filter((g) => g.status === 'called'), [queue]);
  const availableCams = useMemo(() => cameras.filter((c) => c.status === 'available'), [cameras]);

  const getSecondsLeft = (cam) => {
    if (!cam?.endsAt) return 0;
    return Math.floor((cam.endsAt - nowMs) / 1000);
  };

  const overdueCount = useMemo(
    () => cameras.filter((c) => c.status === 'in_use' && getSecondsLeft(c) < 0).length,
    [cameras, nowMs]
  );

  // --- Derived Guest State ---
  const myQueueEntry = useMemo(
    () => (myTicketId ? queue.find((g) => g.id === myTicketId) || null : null),
    [queue, myTicketId]
  );
  const myCamera = useMemo(
    () =>
      myTicketId
        ? cameras.find(
            (c) => c.ticketId === myTicketId && (c.status === 'in_use' || c.status === 'called')
          ) || null
        : null,
    [cameras, myTicketId]
  );
  const myPosition = useMemo(() => {
    if (!myQueueEntry || myQueueEntry.status !== 'waiting') return null;
    const idx = waitingQueue.findIndex((g) => g.id === myTicketId);
    return idx >= 0 ? idx + 1 : null;
  }, [waitingQueue, myQueueEntry, myTicketId]);

  const estimatedWaitMins = useMemo(() => {
    if (!myPosition) return 0;
    if (myPosition <= availableCams.length) return 0;
    const fleetSize = Math.max(1, cameras.length || 10);
    return Math.ceil(((myPosition - availableCams.length) * config.turnDuration) / fleetSize);
  }, [myPosition, availableCams.length, cameras.length, config.turnDuration]);

  // --- Trigger Pager Chime / Vibration when Guest is Called ---
  useEffect(() => {
    if (myQueueEntry?.status === 'called' && prevCalledTicketRef.current !== myQueueEntry.id) {
      if (soundEnabled) playPagerChime();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([250, 100, 250, 100, 400]);
      }
      prevCalledTicketRef.current = myQueueEntry.id;
    } else if (myQueueEntry?.status !== 'called' && prevCalledTicketRef.current === myTicketId) {
      prevCalledTicketRef.current = null;
    }
  }, [myQueueEntry, myTicketId, soundEnabled]);

  // --- Staff Alert: 3-min Pickup Window Expired ---
useEffect(() => {
  cameras.forEach((cam) => {
    if (cam.status === 'called' && cam.endsAt && nowMs >= cam.endsAt) {
      const key = `${cam.id}_${cam.ticketId}`;
      if (!notifiedExpiredPickupRef.current.has(key)) {
        notifiedExpiredPickupRef.current.add(key);
        if (soundEnabled) playPagerChime();
        showToast(
          `Pickup timer expired for ${cam.ticket} (${cam.label})! Move to back?`,
          'warn'
        );
      }
    }
  });
}, [cameras, nowMs, soundEnabled]);
  
  // --- Guest Action: Join Queue (Atomic Ticket Number Transaction) ---
  const handleJoinQueue = async (e) => {
    e.preventDefault();
    if (!db || !user) {
      showToast('Database not connected yet.', 'warn');
      return;
    }
    const trimmed = guestNameInput.trim();
    if (!trimmed) return;

    setJoining(true);
    try {
      const configRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'main');
      const result = await runTransaction(db, async (tx) => {
        const snap = await tx.get(configRef);
        const currentNext = snap.exists() ? snap.data().nextTicketNum || 1 : 1;
        const ticketId = `TICKET_${currentNext}`;
        const ticketLabel = `#${String(currentNext).padStart(3, '0')}`;
        const entry = {
          id: ticketId,
          ticket: ticketLabel,
          name: trimmed,
          order: currentNext,
          sortOrder: currentNext * 100,
          status: 'waiting',
          assignedCam: null,
          telegramChatId: null,
          telegramLinked: false,
          createdAt: Date.now(),
        };
        const queueDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'queue', ticketId);
        tx.set(queueDocRef, entry);
        tx.set(configRef, { nextTicketNum: currentNext + 1 }, { merge: true });
        return entry;
      });

      setMyTicketId(result.id);
      setGuestNameInput('');
      // Put ticket ID in URL query string so guest can refresh without losing their ticket
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('ticket', result.id);
        window.history.replaceState({}, '', url.toString());
      }
      showToast(`Ticket ${result.ticket} issued!`, 'success');
    } catch (err) {
      console.error('Join queue error:', err);
      showToast('Failed to join queue. Please try again.', 'warn');
    } finally {
      setJoining(false);
    }
  };

  // --- Staff PIN Keypad ---
  const handlePinDigit = (digit) => {
    if (pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    setPinError(false);
    if (next.length === 4) {
      if (next === (config.staffPin || '1234')) {
        setTimeout(() => {
          setIsStaffUnlocked(true);
          setPinInput('');
          setPinError(false);
          showToast('Staff Booth unlocked!', 'success');
        }, 120);
      } else {
        setPinError(true);
        setTimeout(() => {
          setPinInput('');
          setPinError(false);
        }, 600);
      }
    }
  };

  // --- Staff Actions (All Synced to Firestore) ---
  const handleCallNext = async (camId) => {
    if (!db) return;
    const nextGuest = waitingQueue[0];
    if (!nextGuest) {
      showToast('No guests waiting in queue!', 'warn');
      return;
    }
    const cam = cameras.find((c) => c.id === camId);

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'queue', nextGuest.id), {
        status: 'called',
        assignedCam: camId,
      });

      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', camId), {
        status: 'called',
        ticketId: nextGuest.id,
        ticket: nextGuest.ticket,
        borrower: nextGuest.name,
        endsAt: Date.now() + 3 * 60 * 1000, // 3 min pickup window
        durationMins: config.turnDuration,
        telegramChatId: nextGuest.telegramChatId || null,
        telegramLinked: Boolean(nextGuest.telegramLinked && nextGuest.telegramChatId),
        nudgeSent: false,
      });

      if (soundEnabled) playPagerChime();

      if (nextGuest.telegramChatId) {
        const alertRes = await sendRealTelegramAlert(
          nextGuest.telegramChatId,
          `📸 <b>It's your turn!</b>\n\nTicket <b>${nextGuest.ticket}</b> (${nextGuest.name}) — Please head to the Digicam Booth within 3 mins to grab <b>${cam?.label || camId}</b> (${cam?.model || 'Camera'}).`
        );
        if (alertRes.ok) {
          showToast(`Called ${nextGuest.ticket} + sent Telegram buzz!`, 'success');
        }
      } else {
        showToast(`Called ${nextGuest.ticket} → ${cam?.label || camId}`, 'success');
      }
    } catch (err) {
      console.error('Call next error:', err);
      showToast('Failed to call next guest.', 'warn');
    }
  };

  const handleStartTimer = async (camId) => {
    if (!db) return;
    const cam = cameras.find((c) => c.id === camId);
    if (!cam) return;
    const duration = config.turnDuration || 12;

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', camId), {
        status: 'in_use',
        endsAt: Date.now() + duration * 60 * 1000,
        durationMins: duration,
        nudgeSent: false,
      });
      if (cam.ticketId) {
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'queue', cam.ticketId), {
          status: 'active',
        });
      }
      showToast(`Started ${duration}m timer for ${cam.label}`, 'success');
    } catch (err) {
      console.error('Start timer error:', err);
      showToast('Failed to start timer.', 'warn');
    }
  };

  const handleExtendTime = async (camId, extraMins = 2) => {
    if (!db) return;
    const cam = cameras.find((c) => c.id === camId);
    if (!cam) return;
    try {
      const baseTime = cam.endsAt && cam.endsAt > Date.now() ? cam.endsAt : Date.now();
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', camId), {
        endsAt: baseTime + extraMins * 60 * 1000,
        durationMins: (cam.durationMins || config.turnDuration) + extraMins,
      });
      showToast(`Extended ${cam.label} by +${extraMins} min`, 'success');
    } catch (err) {
      console.error('Extend error:', err);
      showToast('Failed to extend timer.', 'warn');
    }
  };

  const handleSend2mNudge = async (camId) => {
    if (!db) return;
    const cam = cameras.find((c) => c.id === camId);
    if (!cam) return;
    if (!cam.telegramChatId) {
      showToast('Guest has not linked Telegram.', 'warn');
      return;
    }

    const res = await sendRealTelegramAlert(
      cam.telegramChatId,
      `⏳ <b>2 mins left on ${cam.label}!</b>\n\nPlease start heading back to the Digicam Booth so the next guest can shoot.`
    );
    if (res.ok) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', camId), {
        nudgeSent: true,
      });
      showToast(`Sent 2m Telegram nudge to ${cam.ticket}`, 'success');
    }
  };

  const handleMarkReturned = async (camId) => {
    if (!db) return;
    const cam = cameras.find((c) => c.id === camId);
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', camId), {
        status: 'available',
        ticketId: null,
        ticket: null,
        borrower: null,
        endsAt: null,
        telegramChatId: null,
        telegramLinked: false,
        nudgeSent: false,
      });

      if (cam?.ticketId) {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'queue', cam.ticketId));
      }

      const configRef = doc(db, 'artifacts', appId, 'public', 'data', 'config', 'main');
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(configRef);
        const served = snap.exists() ? snap.data().totalServed || 0 : 0;
        tx.set(configRef, { totalServed: served + 1 }, { merge: true });
      });

      showToast(`${cam?.label || camId} returned and ready!`, 'success');
    } catch (err) {
      console.error('Return camera error:', err);
      showToast('Failed to mark returned.', 'warn');
    }
  };

  const handleSkipGuest = async (entry) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'queue', entry.id));
      showToast(`Removed ${entry.ticket} from queue`);
    } catch (err) {
      console.error('Skip guest error:', err);
      showToast('Failed to remove guest.', 'warn');
    }
  };

  // Move a no-show guest (whose 3-min pickup window expired) to the back of the queue
const handleMoveToBack = async (cam) => {
  if (!db || !cam?.ticketId) return;
  const entry = queue.find((g) => g.id === cam.ticketId);
  if (!entry) return;

  try {
    const maxSort = queue.reduce(
      (max, g) => Math.max(max, g.sortOrder ?? (g.order || 0) * 100),
      0
    );

    const batch = writeBatch(db);
    // Move ticket to the back of the waiting queue
    batch.update(doc(db, 'artifacts', appId, 'public', 'data', 'queue', entry.id), {
      status: 'waiting',
      assignedCam: null,
      sortOrder: maxSort + 100,
      requeuedCount: (entry.requeuedCount || 0) + 1,
    });
    // Free up the camera for the next person
    batch.update(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', cam.id), {
      status: 'available',
      ticketId: null,
      ticket: null,
      borrower: null,
      endsAt: null,
      telegramChatId: null,
      telegramLinked: false,
      nudgeSent: false,
    });
    await batch.commit();

    // Let them know on Telegram if linked
    if (entry.telegramChatId) {
      await sendRealTelegramAlert(
        entry.telegramChatId,
        `⏳ <b>Missed your 3-min pickup window!</b>\n\nYou've been pushed to the back of the queue for Ticket <b>${entry.ticket}</b>. We'll buzz you again when it's your turn!`
      );
    }

    showToast(`Moved ${entry.ticket} to back of queue & freed ${cam.label}`, 'warn');
  } catch (err) {
    console.error('Move to back error:', err);
    showToast('Failed to move guest to back.', 'warn');
  }
};

// One-tap Telegram bump to ask an active guest to return the camera
const handleBumpReturnCamera = async (cam) => {
  if (!db || !cam) return;
  if (!cam.telegramChatId) {
    showToast('Guest has not linked Telegram.', 'warn');
    return;
  }

  const res = await sendRealTelegramAlert(
    cam.telegramChatId,
    `📸 <b>Time to return ${cam.label}!</b>\n\nYour turn is wrapping up—please head back to the Digicam Booth so the next guest can shoot. Thank you!`
  );
  if (res.ok) {
    showToast(`Sent return reminder to ${cam.ticket} (${cam.label})`, 'success');
  }
};
  
  const handleMoveUp = async (guestId) => {
    if (!db) return;
    const idx = waitingQueue.findIndex((g) => g.id === guestId);
    if (idx <= 0) return;
    const current = waitingQueue[idx];
    const above = waitingQueue[idx - 1];
    try {
      const batch = writeBatch(db);
      const currOrder = current.sortOrder ?? current.order * 100;
      const aboveOrder = above.sortOrder ?? above.order * 100;
      batch.update(doc(db, 'artifacts', appId, 'public', 'data', 'queue', current.id), {
        sortOrder: aboveOrder,
      });
      batch.update(doc(db, 'artifacts', appId, 'public', 'data', 'queue', above.id), {
        sortOrder: currOrder,
      });
      await batch.commit();
    } catch (err) {
      console.error('Move up error:', err);
      showToast('Failed to reorder queue.', 'warn');
    }
  };

  const handleSetTurnDuration = async (mins) => {
    if (!db) return;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'config', 'main'),
        { turnDuration: mins },
        { merge: true }
      );
      showToast(`Default turn duration set to ${mins}m`, 'success');
    } catch (err) {
      console.error('Set duration error:', err);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!db) return;
    const cleanBot = botUsernameDraft.replace(/^@/, '').trim();
    const cleanPin = staffPinDraft.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) {
      showToast('Staff PIN must be exactly 4 digits.', 'warn');
      return;
    }
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'config', 'main'),
        { botUsername: cleanBot || 'YourEventCamBot', staffPin: cleanPin },
        { merge: true }
      );
      setShowSettingsModal(false);
      showToast('Settings saved & synced!', 'success');
    } catch (err) {
      console.error('Save settings error:', err);
      showToast('Failed to save settings.', 'warn');
    }
  };

  const handleResetQueue = async () => {
    if (!db) return;
    try {
      const batch = writeBatch(db);
      queue.forEach((g) => {
        batch.delete(doc(db, 'artifacts', appId, 'public', 'data', 'queue', g.id));
      });
      DEFAULT_CAMERAS.forEach((cam) => {
        batch.set(doc(db, 'artifacts', appId, 'public', 'data', 'cameras', cam.id), cam);
      });
      batch.set(
        doc(db, 'artifacts', appId, 'public', 'data', 'config', 'main'),
        { nextTicketNum: 1, totalServed: 0 },
        { merge: true }
      );
      await batch.commit();
      setConfirmResetModal(false);
      setMyTicketId(null);
      showToast('Queue and all 10 cameras reset!', 'success');
    } catch (err) {
      console.error('Reset queue error:', err);
      showToast('Failed to reset queue.', 'warn');
    }
  };

  const handleCopyUrl = () => {
    try {
      navigator.clipboard.writeText(liveOrigin);
      setUrlCopied(true);
      setTimeout(() => setUrlCopied(false), 2000);
    } catch {
      setUrlCopied(false);
    }
  };

  const cleanBotName = (config.botUsername || 'YourEventCamBot').replace(/^@/, '');
  const telegramDeepLink = myQueueEntry
    ? `https://t.me/${cleanBotName}?start=${myQueueEntry.id}`
    : `https://t.me/${cleanBotName}`;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&bgcolor=ffffff&color=0f0f11&margin=12&data=${encodeURIComponent(
    liveOrigin
  )}`;

  // --- Graceful Unconfigured Firebase State ---
  if (!firebaseConfig) {
    return (
      <div className="min-h-screen bg-[#0f0f11] text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#151518] border border-amber-500/40 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-white">Firebase Not Configured</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            This production app requires <code className="text-amber-300 font-mono">__firebase_config</code> to sync tickets and cameras in real time across devices. Please connect your Firebase project to continue.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f11] text-zinc-100 font-sans selection:bg-amber-500/30 selection:text-amber-200 flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium shadow-2xl flex items-center gap-2 backdrop-blur-md ${
              toast.type === 'success'
                ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
                : toast.type === 'warn'
                ? 'bg-amber-950/90 border-amber-500/50 text-amber-200'
                : 'bg-zinc-900/95 border-zinc-700 text-zinc-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current" />
            {toast.msg}
          </div>
        </div>
      )}

      {/* Database Error Banner */}
      {dbError && (
        <div className="bg-red-950/80 border-b border-red-500/40 px-4 py-2 text-center text-xs text-red-200 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Sync Error: {dbError}</span>
        </div>
      )}

      {/* ==================== GUEST QR CODE MODAL ==================== */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#151518] border border-zinc-700 rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/60">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#f59e0b] text-zinc-950 flex items-center justify-center">
                  <QrCode className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Live Queue QR Code</h3>
                  <p className="text-[11px] text-zinc-400">Scan to join the Digicam Pager</p>
                </div>
              </div>
              <button
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col items-center text-center space-y-5">
              <div className="p-3 bg-white rounded-2xl shadow-[0_0_40px_rgba(245,158,11,0.15)] border-4 border-[#f59e0b]">
                <img
                  src={qrImageUrl}
                  alt="Guest Queue QR Code"
                  className="w-56 h-56 sm:w-64 sm:h-64 rounded-lg block"
                />
              </div>

              <div className="w-full space-y-2 text-left">
                <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 block">
                  Live App URL (Auto-detected)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={liveOrigin}
                    className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-mono text-zinc-200"
                  />
                  <button
                    onClick={handleCopyUrl}
                    className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-mono flex items-center gap-1 shrink-0"
                  >
                    {urlCopied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {urlCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STAFF SETTINGS MODAL ==================== */}
      {showSettingsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowSettingsModal(false)}
        >
          <form
            onSubmit={handleSaveSettings}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#151518] border border-zinc-700 rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/60">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#f59e0b]" />
                Booth Configuration
              </h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Telegram Bot Username (no @)
                </label>
                <input
                  type="text"
                  value={botUsernameDraft}
                  onChange={(e) => setBotUsernameDraft(e.target.value)}
                  placeholder="YourEventCamBot"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-[#f59e0b] outline-none text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Staff Booth PIN (4 Digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={staffPinDraft}
                  onChange={(e) => setStaffPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-[#f59e0b] outline-none text-sm font-mono text-white tracking-widest"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-semibold hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#f59e0b] text-zinc-950 text-xs font-bold hover:bg-amber-400"
                >
                  Save Settings
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== CONFIRM RESET QUEUE MODAL ==================== */}
      {confirmResetModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmResetModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#151518] border border-red-500/50 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-white">Reset Entire Queue?</h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              This will clear all waiting tickets, return all 10 cameras to Available, and reset the ticket counter back to <span className="font-mono text-white">#001</span>.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmResetModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-semibold hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                onClick={handleResetQueue}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
              >
                Yes, Reset Queue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HEADER & NAVIGATION ==================== */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#0f0f11]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#f59e0b] text-zinc-950 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)]">
              <Camera className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="hidden md:block leading-tight">
              <h1 className="font-bold tracking-tight text-sm text-white flex items-center gap-1.5">
                DIGICAM <span className="text-[#f59e0b]">PAGER</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  LIVE
                </span>
              </h1>
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                10 Units • Real-Time Sync
              </p>
            </div>
          </div>

          <nav className="flex items-center p-1 bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto max-w-full">
            {[
              { id: 'guest', label: 'Guest Pager', icon: Smartphone, alert: myQueueEntry?.status === 'called' },
              {
                id: 'staff',
                label: 'Staff Booth',
                icon: isStaffUnlocked ? LayoutDashboard : Lock,
                badge: overdueCount > 0 ? overdueCount : null,
              },
              { id: 'board', label: 'Now Serving', icon: Tv },
              { id: 'setup', label: 'Bot Setup', icon: Code2 },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#f59e0b] text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  {tab.alert && <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />}
                  {tab.badge && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-red-500 text-white">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setSoundEnabled((s) => !s)}
            title="Toggle Pager Chime"
            className={`p-2 rounded-lg border transition-colors shrink-0 ${
              soundEnabled
                ? 'bg-zinc-900 border-zinc-700 text-[#f59e0b]'
                : 'bg-zinc-900/50 border-zinc-800 text-zinc-500'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* ==================== LOADING STATE ==================== */}
      {(!authReady || loadingData) && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3 text-zinc-400">
            <RefreshCw className="w-7 h-7 text-[#f59e0b] animate-spin" />
            <p className="text-xs font-mono uppercase tracking-widest">Connecting to live queue...</p>
          </div>
        </div>
      )}

      {/* ==================== MAIN CONTENT ==================== */}
      {authReady && !loadingData && (
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6">
          {/* ==================== TAB 1: GUEST PAGER ==================== */}
          {activeTab === 'guest' && (
            <div className="flex flex-col items-center justify-center py-2">
              <div
                className={`w-full max-w-[400px] rounded-[2.5rem] border-[6px] shadow-2xl overflow-hidden transition-all duration-500 ${
                  myQueueEntry?.status === 'called'
                    ? 'border-amber-300 bg-[#f59e0b] text-zinc-950 shadow-[0_0_60px_rgba(245,158,11,0.55)]'
                    : 'border-zinc-800 bg-[#151518] text-zinc-100'
                }`}
              >
                <div className="pt-3 pb-2 flex justify-center">
                  <div
                    className={`w-24 h-5 rounded-full ${
                      myQueueEntry?.status === 'called' ? 'bg-zinc-950/30' : 'bg-zinc-950'
                    }`}
                  />
                </div>

                <div className="px-6 pb-8 pt-2 min-h-[540px] flex flex-col justify-between">
                  {/* STATE 1: IT'S YOUR TURN! */}
                  {myQueueEntry?.status === 'called' ? (
  <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5 py-2">
    <div className="w-20 h-20 rounded-full bg-zinc-950 text-[#f59e0b] flex items-center justify-center shadow-2xl animate-bounce">
      <Bell className="w-10 h-10" />
    </div>
    <div>
      <span className="inline-block px-3 py-1 rounded-full bg-zinc-950/15 font-mono text-xs font-bold uppercase tracking-widest mb-2">
        Ticket {myQueueEntry.ticket}
      </span>
      <h2 className="text-4xl font-black tracking-tight uppercase leading-none">
        IT'S YOUR TURN!
      </h2>
      <p className="mt-2 font-semibold text-zinc-900/90 text-sm">
        Head to the Digicam Booth within 3 mins to collect your camera.
      </p>
    </div>

    <div className="w-full bg-zinc-950 text-white rounded-2xl p-4 shadow-xl border border-zinc-800">
      <p className="text-[10px] font-mono uppercase tracking-widest text-[#f59e0b]">
        Assigned Unit
      </p>
      <p className="text-3xl font-mono font-black tracking-wider mt-1">
        {myCamera?.label || myQueueEntry.assignedCam}
      </p>
      <p className="text-xs text-zinc-400 mt-0.5">
        {myCamera?.model || 'Digital Camera'}
      </p>
    </div>

    {myCamera?.endsAt && (() => {
      const pickupSecs = getSecondsLeft(myCamera);
      return (
        <div
          className={`w-full rounded-2xl p-4 text-center border ${
            pickupSecs > 0
              ? 'bg-zinc-950/90 border-zinc-800 text-[#f59e0b]'
              : 'bg-red-950 border-red-500 text-red-200'
          }`}
        >
          {pickupSecs > 0 ? (
            <>
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                Pickup window closes in
              </p>
              <p className="text-4xl font-mono font-black tabular-nums mt-1">
                {formatTimer(pickupSecs)}
              </p>
            </>
          ) : (
            <p className="text-xs sm:text-sm font-semibold leading-relaxed">
              Your 3-minute pickup window has ended—you&apos;ll be moved to the back of the queue if you haven&apos;t checked in at the booth.
            </p>
          )}
        </div>
      );
    })()}
  </div>
) :

                      <div className="w-full bg-zinc-950 text-white rounded-2xl p-4 shadow-xl border border-zinc-800">
                        <p className="text-[10px] font-mono uppercase tracking-widest text-[#f59e0b]">
                          Assigned Unit
                        </p>
                        <p className="text-3xl font-mono font-black tracking-wider mt-1">
                          {myCamera?.label || myQueueEntry.assignedCam}
                        </p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {myCamera?.model || 'Digital Camera'}
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          playPagerChime();
                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            navigator.vibrate([200, 100, 200]);
                          }
                        }}
                        className="w-full py-2.5 rounded-xl bg-zinc-950/15 hover:bg-zinc-950/25 font-semibold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Vibrate className="w-3.5 h-3.5" />
                        Test Chime / Vibrate
                      </button>
                    </div>
                  ) : myCamera && myCamera.status === 'in_use' ? (
                    /* STATE 2: ACTIVE CAMERA COUNTDOWN */
                    <div className="flex-1 flex flex-col justify-between py-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                            Active Loan
                          </p>
                          <h2 className="text-xl font-bold text-white">{myCamera.label}</h2>
                          <p className="text-xs text-zinc-400">{myCamera.model}</p>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700 font-mono text-xs text-[#f59e0b]">
                          {myCamera.ticket}
                        </span>
                      </div>

                      <div className="my-6 flex flex-col items-center">
                        {(() => {
                          const secs = getSecondsLeft(myCamera);
                          return (
                            <div
                              className={`w-56 h-56 rounded-full border-4 flex flex-col items-center justify-center transition-colors ${
                                secs < 0
                                  ? 'border-red-500 bg-red-950/30 shadow-[0_0_40px_rgba(239,68,68,0.25)]'
                                  : secs < 120
                                  ? 'border-[#f59e0b] bg-amber-950/25 shadow-[0_0_40px_rgba(245,158,11,0.2)]'
                                  : 'border-emerald-500 bg-zinc-900/80'
                              }`}
                            >
                              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 mb-1">
                                {secs < 0 ? 'OVERDUE BY' : 'TIME LEFT'}
                              </p>
                              <span
                                className={`text-5xl font-mono font-black tracking-tight tabular-nums ${
                                  secs < 0
                                    ? 'text-red-400 animate-pulse'
                                    : secs < 120
                                    ? 'text-[#f59e0b]'
                                    : 'text-white'
                                }`}
                              >
                                {formatTimer(secs)}
                              </span>
                              <span className="mt-2 text-xs text-zinc-500 font-mono">
                                {myCamera.durationMins} min turn
                              </span>
                            </div>
                          );
                        })()}
                      </div>

                      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center text-xs text-zinc-400">
                        {getSecondsLeft(myCamera) < 0
                          ? 'Please return the camera to the booth ASAP!'
                          : 'Return before 00:00 so the next guest can shoot.'}
                      </div>
                    </div>
                  ) : myQueueEntry ? (
                    /* STATE 3: WAITING IN QUEUE + REAL TELEGRAM DEEP LINK */
                    <div className="flex-1 flex flex-col justify-between py-2">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                            Queue Live
                          </span>
                        </div>
                        <button
                          onClick={() => {
                            setMyTicketId(null);
                            if (typeof window !== 'undefined') {
                              const url = new URL(window.location.href);
                              url.searchParams.delete('ticket');
                              window.history.replaceState({}, '', url.toString());
                            }
                          }}
                          className="text-xs text-zinc-500 hover:text-zinc-300 underline"
                        >
                          Leave / New Ticket
                        </button>
                      </div>

                      <div className="text-center my-3">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
                          Your Digital Ticket
                        </p>
                        <div className="text-6xl font-mono font-black tracking-tight text-[#f59e0b]">
                          {myQueueEntry.ticket}
                        </div>
                        <p className="text-sm font-medium text-zinc-300">{myQueueEntry.name}</p>
                      </div>

                      {myQueueEntry.requeuedCount > 0 && (
  <div className="mt-3 rounded-xl bg-amber-500/10 border border-amber-500/40 px-3 py-2 text-xs text-amber-200 leading-relaxed">
    You&apos;ve been pushed to the back of the queue because your pickup window ended. We&apos;ll buzz you again when it&apos;s your turn!
  </div>
)}

                      <div className="grid grid-cols-2 gap-3 my-2">
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 text-center">
                          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                            Position
                          </p>
                          <p className="text-3xl font-mono font-bold text-white mt-0.5">
                            #{myPosition || 1}
                          </p>
                          <p className="text-[10px] text-zinc-500">of {waitingQueue.length} waiting</p>
                        </div>
                        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 text-center">
                          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                            Est. Wait
                          </p>
                          <p className="text-3xl font-mono font-bold text-[#f59e0b] mt-0.5">
                            {estimatedWaitMins === 0 ? 'NOW' : `~${estimatedWaitMins}m`}
                          </p>
                          <p className="text-[10px] text-zinc-500">
                            {availableCams.length}/{cameras.length || 10} free
                          </p>
                        </div>
                      </div>

                      {/* Real Telegram Deep Link Card */}
                      <div
                        className={`mt-3 rounded-2xl border p-4 transition-all ${
                          myQueueEntry.telegramLinked
                            ? 'bg-emerald-950/30 border-emerald-500/40'
                            : 'bg-zinc-900 border-sky-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <Send className="w-4 h-4 text-sky-400" />
                            <span className="text-xs font-bold text-white">Telegram Alerts</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              myQueueEntry.telegramLinked
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {myQueueEntry.telegramLinked ? 'LINKED ✓' : 'NOT LINKED'}
                          </span>
                        </div>

                        {myQueueEntry.telegramLinked ? (
                          <p className="text-xs text-emerald-200/90 leading-relaxed">
                            Your phone is connected! You can lock your screen—we will buzz you on Telegram when it's your turn.
                          </p>
                        ) : (
                          <>
                            <p className="text-[11px] text-zinc-400 mb-3 leading-relaxed">
                              Tap below to open <span className="text-sky-300 font-mono">@{cleanBotName}</span> and press <strong>Start</strong> to get buzzed on your locked phone.
                            </p>
                            <a
                              href={telegramDeepLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg transition-all active:scale-95"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Link Telegram Alerts
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* STATE 4: JOIN QUEUE FORM */
                    <div className="flex-1 flex flex-col justify-center py-4">
                      <div className="text-center mb-6">
                        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 text-[#f59e0b] flex items-center justify-center mb-3">
                          <Camera className="w-8 h-8" />
                        </div>
                        <h2 className="text-2xl font-bold tracking-tight text-white">
                          Join Digicam Queue
                        </h2>
                        <p className="text-xs text-zinc-400 mt-1">
                          {cameras.length || 10} cameras • {config.turnDuration} min turns • {waitingQueue.length} waiting
                        </p>
                      </div>

                      <form onSubmit={handleJoinQueue} className="space-y-3.5">
                        <input
                          type="text"
                          required
                          value={guestNameInput}
                          onChange={(e) => setGuestNameInput(e.target.value)}
                          placeholder="Your Name or @IG handle"
                          className="w-full px-4 py-3.5 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-[#f59e0b] outline-none text-white placeholder:text-zinc-500 text-sm"
                        />
                        <button
                          type="submit"
                          disabled={joining}
                          className="w-full py-3.5 rounded-xl bg-[#f59e0b] hover:bg-amber-400 disabled:bg-zinc-700 text-zinc-950 font-bold text-sm shadow-[0_0_20px_rgba(245,158,11,0.25)] transition-all active:scale-95"
                        >
                          {joining ? 'Getting Ticket...' : 'Join Queue'}
                        </button>
                      </form>
                    </div>
                  )}

                  <div className="mt-4 flex justify-center">
                    <div
                      className={`w-28 h-1 rounded-full ${
                        myQueueEntry?.status === 'called' ? 'bg-zinc-950/30' : 'bg-zinc-700'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: STAFF BOOTH (PIN-LOCKED) ==================== */}
          {activeTab === 'staff' && !isStaffUnlocked && (
            <div className="flex items-center justify-center py-8 sm:py-14">
              <div className="w-full max-w-sm bg-[#151518] border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 text-[#f59e0b] flex items-center justify-center mb-4">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h2 className="text-xl font-bold text-white">Staff Booth Locked</h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Enter the 4-digit PIN to manage the 10-camera fleet.
                </p>

                <div className={`flex items-center justify-center gap-3 my-6 ${pinError ? 'animate-pulse' : ''}`}>
                  {[0, 1, 2, 3].map((i) => {
                    const filled = i < pinInput.length;
                    return (
                      <div
                        key={i}
                        className={`w-4 h-4 rounded-full border-2 transition-all ${
                          pinError
                            ? 'bg-red-500 border-red-400 scale-110'
                            : filled
                            ? 'bg-[#f59e0b] border-[#f59e0b] scale-110 shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                            : 'bg-zinc-900 border-zinc-700'
                        }`}
                      />
                    );
                  })}
                </div>

                {pinError && (
                  <p className="text-xs font-mono text-red-400 -mt-3 mb-4">
                    Incorrect PIN. Try again.
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2.5 max-w-[240px] mx-auto">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      onClick={() => handlePinDigit(digit)}
                      className="h-14 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-mono text-xl font-bold transition-all active:scale-95"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    onClick={() => setPinInput('')}
                    className="h-14 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 font-mono text-xs uppercase font-semibold"
                  >
                    Clear
                  </button>
                  <button
                    onClick={() => handlePinDigit('0')}
                    className="h-14 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-mono text-xl font-bold transition-all active:scale-95"
                  >
                    0
                  </button>
                  <button
                    onClick={() => setPinInput((p) => p.slice(0, -1))}
                    className="h-14 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 flex items-center justify-center"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>

                <p className="mt-6 text-[11px] font-mono text-zinc-500">
                  Default PIN: <span className="text-[#f59e0b]">1234</span> (changeable in Settings)
                </p>
              </div>
            </div>
          )}

          {activeTab === 'staff' && isStaffUnlocked && (
            <div className="space-y-6">
              {/* Top Stats & Toolbar */}
              <div className="bg-[#151518] border border-zinc-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="grid grid-cols-3 sm:flex items-center gap-4 sm:gap-7">
                  <div>
                    <p className="text-[10px] font-mono uppercase text-zinc-500">Available</p>
                    <p className="text-2xl font-mono font-bold text-emerald-400">
                      {availableCams.length}
                      <span className="text-zinc-500 text-sm">/{cameras.length || 10}</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-zinc-500">Waiting</p>
                    <p className="text-2xl font-mono font-bold text-[#f59e0b]">
                      {waitingQueue.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-mono uppercase text-zinc-500">Served</p>
                    <p className="text-2xl font-mono font-bold text-white">
                      {config.totalServed || 0}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-zinc-800">
                  <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 mr-1">
                    Turn:
                  </span>
                  {[10, 12, 15].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => handleSetTurnDuration(mins)}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-all ${
                        config.turnDuration === mins
                          ? 'bg-[#f59e0b] text-zinc-950 border-amber-400'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-700 hover:text-white'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}

                  <div className="w-px h-6 bg-zinc-800 mx-1 hidden sm:block" />

                  <button
                    onClick={() => setShowQrModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[#f59e0b] font-semibold text-xs flex items-center gap-1.5"
                  >
                    <QrCode className="w-3.5 h-3.5" /> Show QR
                  </button>

                  <button
                    onClick={() => setShowSettingsModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Settings className="w-3.5 h-3.5" /> Settings
                  </button>

                  <button
                    onClick={() => setConfirmResetModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-red-950/40 border border-zinc-700 hover:border-red-500/50 text-red-400 font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Reset Queue
                  </button>

                  <button
                    onClick={() => setIsStaffUnlocked(false)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5" /> Lock
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* 10-Camera Fleet Grid */}
                <div className="xl:col-span-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {cameras.map((cam) => {
                      const isAvailable = cam.status === 'available';
                      const isCalled = cam.status === 'called';
                      const secsLeft = getSecondsLeft(cam);
                      const isOverdue = cam.status === 'in_use' && secsLeft < 0;
                      const isWarning = cam.status === 'in_use' && secsLeft >= 0 && secsLeft < 120;

                      return (
                        <div
                          key={cam.id}
                          className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                            isOverdue
                              ? 'bg-red-950/20 border-red-500/60'
                              : isWarning
                              ? 'bg-amber-950/15 border-amber-500/50'
                              : isCalled
                              ? 'bg-amber-500/10 border-[#f59e0b]/60'
                              : 'bg-[#151518] border-zinc-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-base text-white">
                                  {cam.label}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                                    isAvailable
                                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                      : isCalled
                                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 animate-pulse'
                                      : isOverdue
                                      ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse'
                                      : isWarning
                                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                      : 'bg-zinc-800 text-zinc-200 border-zinc-700'
                                  }`}
                                >
                                  {isAvailable
                                    ? 'Available'
                                    : isCalled
                                    ? 'Called'
                                    : isOverdue
                                    ? 'Overdue'
                                    : isWarning
                                    ? 'Warning <2m'
                                    : 'In Use'}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-500 mt-0.5">{cam.model}</p>
                            </div>

                            {!isAvailable && (
                              <div className="text-right">
                                <p
                                  className={`font-mono font-black text-2xl tabular-nums leading-none ${
                                    isOverdue
                                      ? 'text-red-400'
                                      : isWarning || isCalled
                                      ? 'text-[#f59e0b]'
                                      : 'text-white'
                                  }`}
                                >
                                  {formatTimer(secsLeft)}
                                </p>
                                <p className="text-[10px] font-mono text-zinc-500 mt-1">
                                  {isCalled ? 'PICKUP WINDOW' : isOverdue ? 'OVERDUE' : 'REMAINING'}
                                </p>
                              </div>
                            )}
                          </div>

                          {isAvailable ? (
                            <div className="pt-2.5 border-t border-zinc-800 flex items-center justify-between">
                              <span className="text-xs text-zinc-500">Ready at booth</span>
                              <button
                                onClick={() => handleCallNext(cam.id)}
                                disabled={waitingQueue.length === 0}
                                className="px-3.5 py-2 rounded-xl bg-[#f59e0b] hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95"
                              >
                                <Bell className="w-3.5 h-3.5" />
                                Call Next Guest
                              </button>
                            </div>
                          ) : (
                            <div className="pt-2.5 border-t border-zinc-800 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="font-mono font-bold text-[#f59e0b]">
                                    {cam.ticket}
                                  </span>
                                  <span className="text-zinc-300 truncate">{cam.borrower}</span>
                                </div>
                                {cam.telegramLinked && (
                                  <span className="shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30 flex items-center gap-1">
                                    <Send className="w-2.5 h-2.5" /> TG
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {isCalled && (
                                  <button
                                    onClick={() => handleStartTimer(cam.id)}
                                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#f59e0b] hover:bg-amber-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-1"
                                  >
                                    <Play className="w-3 h-3 fill-current" /> Start Timer
                                  </button>
                                )}
                                {!isCalled && (
                                  <>
                                    <button
                                      onClick={() => handleExtendTime(cam.id, 2)}
                                      className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 font-mono text-xs font-semibold"
                                    >
                                      +2m
                                    </button>
                                    <button
                                      onClick={() => handleSend2mNudge(cam.id)}
                                      disabled={!cam.telegramChatId}
                                      title={cam.telegramChatId ? 'Send Telegram nudge' : 'Guest did not link Telegram'}
                                      className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center gap-1"
                                    >
                                      <Send className="w-3 h-3" /> 2 mins left
                                    </button>
                                  </>
                                )}
                                <button
                                  onClick={() => handleMarkReturned(cam.id)}
                                  className="ml-auto px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1"
                                >
                                  <Check className="w-3.5 h-3.5" /> Returned
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Waiting Queue List */}
                <div className="xl:col-span-4 bg-[#151518] border border-zinc-800 rounded-2xl overflow-hidden">
                  <div className="p-4 border-b border-zinc-800 flex items-center justify-between gap-2">
                    <h2 className="text-sm font-mono uppercase tracking-wider text-white flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#f59e0b]" />
                      Waiting Queue ({waitingQueue.length})
                    </h2>
                  </div>

                  <div className="divide-y divide-zinc-800/80 max-h-[580px] overflow-y-auto">
                    {waitingQueue.length === 0 ? (
                      <div className="p-8 text-center text-xs text-zinc-500">
                        No guests waiting. Share the QR code to start the queue!
                      </div>
                    ) : (
                      waitingQueue.map((guest, idx) => (
                        <div
                          key={guest.id}
                          className={`p-3.5 flex items-center justify-between gap-2 ${
                            idx === 0 ? 'bg-amber-500/5' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-11 h-11 rounded-xl font-mono font-bold text-xs flex items-center justify-center shrink-0 border ${
                                idx === 0
                                  ? 'bg-[#f59e0b] text-zinc-950 border-amber-400'
                                  : 'bg-zinc-900 text-zinc-200 border-zinc-700'
                              }`}
                            >
                              {guest.ticket}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-sm font-semibold text-white truncate">
                                  {guest.name}
                                </p>
                                {guest.telegramLinked && (
                                  <span className="shrink-0 text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
                                    TG ✓
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] font-mono text-zinc-500">
                                Pos #{idx + 1}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {idx > 0 && (
                              <button
                                onClick={() => handleMoveUp(guest.id)}
                                title="Move Up"
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => handleSkipGuest(guest)}
                              title="Skip / Remove"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-950/30"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: NOW SERVING BOARD ==================== */}
          {activeTab === 'board' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800 pb-4">
                <div>
                  <p className="text-xs font-mono uppercase tracking-[0.25em] text-[#f59e0b]">
                    Live Public Display Board
                  </p>
                  <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-white mt-1">
                    NOW SERVING
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                  <button
                    onClick={() => setShowQrModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-amber-400 text-zinc-950 font-bold text-sm flex items-center gap-2 shadow-lg transition-all active:scale-95"
                  >
                    <QrCode className="w-4 h-4 stroke-[2.5]" />
                    Show QR
                  </button>
                  <div className="text-right">
                    <p className="text-[11px] font-mono uppercase text-zinc-500">Available</p>
                    <p className="text-4xl font-mono font-black text-emerald-400">
                      {availableCams.length}
                      <span className="text-zinc-600 text-2xl">/{cameras.length || 10}</span>
                    </p>
                  </div>
                  <div className="text-right hidden md:block">
                    <p className="text-[11px] font-mono uppercase text-zinc-500">Live Clock</p>
                    <p className="text-2xl font-mono font-bold text-zinc-300 tabular-nums">
                      {currentTimeStr}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-[#151518] border border-amber-500/40 rounded-3xl p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <span className="w-3 h-3 rounded-full bg-[#f59e0b] animate-ping" />
                    <h3 className="text-sm font-mono uppercase tracking-widest text-[#f59e0b] font-bold">
                      Now Calling to Booth
                    </h3>
                  </div>

                  {calledGuests.length === 0 ? (
                    <div className="py-20 text-center">
                      <p className="text-2xl font-mono text-zinc-500">
                        Stand by — Next ticket will be called shortly.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {calledGuests.map((g) => {
                        const cam = cameras.find((c) => c.id === g.assignedCam);
                        return (
                          <div
                            key={g.id}
                            className="rounded-2xl bg-[#f59e0b] text-zinc-950 p-6 flex flex-col items-center justify-center text-center shadow-[0_0_40px_rgba(245,158,11,0.25)]"
                          >
                            <p className="text-xs font-mono font-bold uppercase tracking-widest opacity-80">
                              Ticket Number
                            </p>
                            <p className="text-7xl font-mono font-black tracking-tight my-1">
                              {g.ticket}
                            </p>
                            <div className="mt-2 px-4 py-1.5 rounded-full bg-zinc-950 text-[#f59e0b] font-mono font-bold text-sm">
                              → {cam?.label || g.assignedCam}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 bg-[#151518] border border-zinc-800 rounded-3xl p-6">
                  <h3 className="text-sm font-mono uppercase tracking-widest text-zinc-400 font-bold mb-4">
                    Next Up in Line
                  </h3>
                  <div className="space-y-3">
                    {waitingQueue.slice(0, 6).map((g, idx) => (
                      <div
                        key={g.id}
                        className="flex items-center justify-between px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-800"
                      >
                        <span className="text-2xl font-mono font-black text-white">{g.ticket}</span>
                        <span className="text-xs font-mono text-zinc-500">
                          {idx === 0 ? 'NEXT' : `POS #${idx + 1}`}
                        </span>
                      </div>
                    ))}
                    {waitingQueue.length === 0 && (
                      <p className="text-sm text-zinc-500 py-8 text-center">No one waiting!</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: BOT SETUP & LIVE STATUS GUIDE ==================== */}
          {activeTab === 'setup' && (
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="bg-[#151518] border border-zinc-800 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-400 flex items-center justify-center">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">Bot Setup & Webhook Guide</h2>
                    <p className="text-xs text-zinc-400">
                      Current bot username:{' '}
                      <span className="text-sky-300 font-mono">@{cleanBotName}</span> (editable in Staff Booth → Settings)
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-mono uppercase tracking-wider text-[#f59e0b]">
                  Step 1: Add Environment Variables in Vercel
                </h3>
                <p className="text-xs text-zinc-400">
                  Go to Vercel → <strong>Settings → Environment Variables</strong> and add:
                </p>
                <CodeSnippet
                  title="Vercel Environment Variables"
                  language="text"
                  code={`TELEGRAM_BOT_TOKEN=your_botfather_token_here
FIREBASE_SERVICE_ACCOUNT={"type":"service_account",...}
APP_ID=${appId}`}
                />
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-mono uppercase tracking-wider text-[#f59e0b]">
                  Step 2: Register Your Telegram Webhook
                </h3>
                <p className="text-xs text-zinc-400">
                  Open this URL in your browser (replace <code className="text-zinc-200">&lt;YOUR_TOKEN&gt;</code> with your BotFather token):
                </p>
                <CodeSnippet
                  title="setWebhook URL (Live Origin Detected)"
                  language="text"
                  code={`https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook?url=${liveOrigin}/api/telegram`}
                />
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-mono uppercase tracking-wider text-[#f59e0b]">
                  Step 3: Production api/telegram.js (Saves chatId to Firestore)
                </h3>
                <CodeSnippet
                  title="api/telegram.js"
                  language="javascript"
                  code={`import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

if (!getApps().length && process.env.FIREBASE_SERVICE_ACCOUNT) {
  initializeApp({
    credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)),
  });
}

const db = getApps().length ? getFirestore() : null;
const appId = process.env.APP_ID || 'default-app-id';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(500).json({ error: 'Missing TELEGRAM_BOT_TOKEN' });

  const sendMessage = async (chatId, text) => {
    const r = await fetch(\`https://api.telegram.org/bot\${token}/sendMessage\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    });
    return r.json();
  };

  try {
    const body = req.body || {};

    // 1. Incoming webhook when a guest taps Start in Telegram
    if (body.message?.chat) {
      const chatId = body.message.chat.id;
      const text = (body.message.text || '').trim();

      if (text.startsWith('/start TICKET_')) {
        const ticketId = text.replace('/start ', '').trim();
        const ticketNum = ticketId.replace('TICKET_', '');

        if (db) {
          const ref = db.doc(\`artifacts/\${appId}/public/data/queue/\${ticketId}\`);
          await ref.set({ telegramChatId: String(chatId), telegramLinked: true }, { merge: true });
        }

        await sendMessage(
          chatId,
          \`✅ <b>Digicam Pager Linked!</b>\\n\\nYou are connected for Ticket <b>#\${ticketNum.padStart(3, '0')}</b>. We will buzz you here when it is your turn!\`
        );
      } else if (text.startsWith('/start')) {
        await sendMessage(
          chatId,
          '📸 Scan the QR code at the Digicam Booth to get a ticket first, then tap "Link Telegram Alerts".'
        );
      }
      return res.status(200).json({ ok: true });
    }

    // 2. Outgoing alert triggered by Staff Booth
    if (body.chatId && body.message) {
      const result = await sendMessage(body.chatId, body.message);
      return res.status(200).json(result);
    }

    return res.status(400).json({ error: 'Invalid payload' });
  } catch (err) {
    console.error('Telegram API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}`}
                />
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
