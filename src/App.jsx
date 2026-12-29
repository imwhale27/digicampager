import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Camera,
  Clock,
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
  Unlock,
  QrCode,
  ShieldCheck,
  Delete,
  ExternalLink,
} from 'lucide-react';

// --- Initial Demo Data ---
const INITIAL_CAMERAS = [
  { id: 'CAM-01', label: 'Cam #01', model: 'Ricoh GR III', status: 'in_use', ticket: '#097', borrower: 'Chloe Tan (@chloet)', secondsLeft: 512, durationMins: 12, telegramLinked: true, nudgeSent: false },
  { id: 'CAM-02', label: 'Cam #02', model: 'Fujifilm X100V', status: 'in_use', ticket: '#098', borrower: 'Marcus Lim', secondsLeft: 95, durationMins: 12, telegramLinked: true, nudgeSent: true },
  { id: 'CAM-03', label: 'Cam #03', model: 'Canon G7X III', status: 'in_use', ticket: '#099', borrower: 'Siti Aisyah', secondsLeft: -38, durationMins: 12, telegramLinked: true, nudgeSent: true },
  { id: 'CAM-04', label: 'Cam #04', model: 'Sony RX100 VII', status: 'called', ticket: '#100', borrower: 'Devon Ong', secondsLeft: 720, durationMins: 12, telegramLinked: true, nudgeSent: false },
  { id: 'CAM-05', label: 'Cam #05', model: 'Ricoh GR IIIx', status: 'available', ticket: null, borrower: null, secondsLeft: 0, durationMins: 12, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-06', label: 'Cam #06', model: 'Fujifilm X100VI', status: 'available', ticket: null, borrower: null, secondsLeft: 0, durationMins: 12, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-07', label: 'Cam #07', model: 'Canon G7X II', status: 'available', ticket: null, borrower: null, secondsLeft: 0, durationMins: 12, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-08', label: 'Cam #08', model: 'Sony ZV-1', status: 'available', ticket: null, borrower: null, secondsLeft: 0, durationMins: 12, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-09', label: 'Cam #09', model: 'Olympus TG-6', status: 'available', ticket: null, borrower: null, secondsLeft: 0, durationMins: 12, telegramLinked: false, nudgeSent: false },
  { id: 'CAM-10', label: 'Cam #10', model: 'Instax Mini Evo', status: 'available', ticket: null, borrower: null, secondsLeft: 0, durationMins: 12, telegramLinked: false, nudgeSent: false },
];

const INITIAL_QUEUE = [
  { id: 'q-100', ticket: '#100', name: 'Devon Ong', order: 100, status: 'called', assignedCam: 'CAM-04', telegramLinked: true },
  { id: 'q-101', ticket: '#101', name: 'Wei Jie (@weijie)', order: 101, status: 'waiting', assignedCam: null, telegramLinked: true },
  { id: 'q-102', ticket: '#102', name: 'Priya Nair', order: 102, status: 'waiting', assignedCam: null, telegramLinked: false },
  { id: 'q-103', ticket: '#103', name: 'Ethan Koh', order: 103, status: 'waiting', assignedCam: null, telegramLinked: true },
  { id: 'q-104', ticket: '#104', name: 'Maya Chen', order: 104, status: 'waiting', assignedCam: null, telegramLinked: false },
  { id: 'q-105', ticket: '#105', name: 'Rizal Hakim', order: 105, status: 'waiting', assignedCam: null, telegramLinked: true },
];

const INITIAL_MESSAGES = [
  {
    id: 'm-1',
    ticket: '#100',
    text: "📸 Ticket #100 (Devon Ong) — It's your turn! Grab Cam #04 (Sony RX100 VII) at the Digicam Booth within 3 mins.",
    type: 'called',
    timestamp: 'Just now',
  },
  {
    id: 'm-2',
    ticket: '#101',
    text: '✅ Telegram Linked! You will get a pocket buzz when Ticket #101 is called. Current position: #1 in line.',
    type: 'linked',
    timestamp: '2m ago',
  },
  {
    id: 'm-3',
    ticket: '#098',
    text: '⏳ 2 mins left on Cam #02! Please start heading back to the booth so the next guest can shoot.',
    type: 'warning',
    timestamp: '1m ago',
  },
  {
    id: 'm-4',
    ticket: '#099',
    text: '🔴 Time is up! Please return Cam #03 (Canon G7X III) to the Digicam Booth ASAP.',
    type: 'overdue',
    timestamp: '38s ago',
  },
];

const TEST_NAMES = [
  'Zoe Goh', 'Lucas Tay', 'Hana Yusof', 'Caleb Ng', 'Tessa Lee', 'Aaron Raj', 'Mei Ling', 'Jayden Teo', 'Ryan Tan', 'Alya Rahman',
];

const STAFF_PIN = '1234';

// --- Helper Functions ---
const formatTimer = (totalSeconds) => {
  const isNegative = totalSeconds < 0;
  const abs = Math.abs(totalSeconds);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  return `${isNegative ? '-' : ''}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const formatTimeNow = () => {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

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
    // Audio blocked by browser autoplay policy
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
  // --- Core In-Memory State (Syncs all 4 tabs instantly) ---
  const [cameras, setCameras] = useState(INITIAL_CAMERAS);
  const [queue, setQueue] = useState(INITIAL_QUEUE);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [nextTicketNum, setNextTicketNum] = useState(106);
  const [totalServed, setTotalServed] = useState(96);
  const [turnDuration, setTurnDuration] = useState(12);

  // --- Navigation & UI State ---
  const [activeTab, setActiveTab] = useState('guest'); // 'guest' | 'staff' | 'board' | 'setup'
  const [myTicket, setMyTicket] = useState('#100');
  const [guestNameInput, setGuestNameInput] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState(null);
  const [currentTimeStr, setCurrentTimeStr] = useState(formatTimeNow());

  // --- Staff PIN Lock State ---
  const [isStaffUnlocked, setIsStaffUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // --- Built-in QR Code Modal State ---
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrTargetUrl, setQrTargetUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.href : 'https://your-digicam-pager.vercel.app'
  );
  const [urlCopied, setUrlCopied] = useState(false);

  const prevCalledRef = useRef(null);

  // --- Toast Helper ---
  const showToast = (msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  // --- Push Simulated Telegram Bot Message ---
  const pushBotMessage = (ticket, text, type = 'info') => {
    const msgObj = {
      id: `m-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      ticket,
      text,
      type,
      timestamp: formatTimeNow(),
    };
    setMessages((prev) => [msgObj, ...prev].slice(0, 30));
  };

  // --- 1-Second Live Countdown Tick ---
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTimeStr(formatTimeNow());
      setCameras((prev) =>
        prev.map((cam) => {
          if (cam.status !== 'in_use') return cam;
          return { ...cam, secondsLeft: cam.secondsLeft - 1 };
        })
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- Derived Lists ---
  const waitingQueue = useMemo(() => queue.filter((g) => g.status === 'waiting'), [queue]);
  const calledGuests = useMemo(() => queue.filter((g) => g.status === 'called'), [queue]);
  const availableCams = useMemo(() => cameras.filter((c) => c.status === 'available'), [cameras]);
  const overdueCount = useMemo(
    () => cameras.filter((c) => c.status === 'in_use' && c.secondsLeft < 0).length,
    [cameras]
  );

  // --- Derived Guest Pager State ---
  const myQueueEntry = useMemo(
    () => queue.find((g) => g.ticket === myTicket) || null,
    [queue, myTicket]
  );
  const myCamera = useMemo(
    () => cameras.find((c) => c.ticket === myTicket && (c.status === 'in_use' || c.status === 'called')) || null,
    [cameras, myTicket]
  );
  const myPosition = useMemo(() => {
    if (!myQueueEntry || myQueueEntry.status !== 'waiting') return null;
    const idx = waitingQueue.findIndex((g) => g.ticket === myTicket);
    return idx >= 0 ? idx + 1 : null;
  }, [waitingQueue, myQueueEntry, myTicket]);

  const estimatedWaitMins = useMemo(() => {
    if (!myPosition) return 0;
    if (myPosition <= availableCams.length) return 0;
    return Math.ceil(((myPosition - availableCams.length) * turnDuration) / 10);
  }, [myPosition, availableCams.length, turnDuration]);

  // --- Trigger Pager Chime / Vibration when Guest is Called ---
  useEffect(() => {
    if (myQueueEntry?.status === 'called' && prevCalledRef.current !== myTicket) {
      if (soundEnabled) playPagerChime();
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate([250, 100, 250, 100, 400]);
      }
      prevCalledRef.current = myTicket;
    } else if (myQueueEntry?.status !== 'called' && prevCalledRef.current === myTicket) {
      prevCalledRef.current = null;
    }
  }, [myQueueEntry, myTicket, soundEnabled]);

  // --- PIN Keypad Handlers ---
  const handlePinDigit = (digit) => {
    if (pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    setPinError(false);
    if (next.length === 4) {
      if (next === STAFF_PIN) {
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

  const handlePinBackspace = () => {
    setPinInput((p) => p.slice(0, -1));
    setPinError(false);
  };

  const handleLockStaff = () => {
    setIsStaffUnlocked(false);
    setPinInput('');
    showToast('Staff Booth locked');
  };

  // --- Queue & Camera Actions ---
  const handleJoinQueue = (e) => {
    e.preventDefault();
    const trimmed = guestNameInput.trim();
    if (!trimmed) return;
    const ticketNum = nextTicketNum;
    const newTicket = `#${String(ticketNum).padStart(3, '0')}`;
    const entry = {
      id: `q-${ticketNum}`,
      ticket: newTicket,
      name: trimmed,
      order: ticketNum,
      status: 'waiting',
      assignedCam: null,
      telegramLinked: false,
    };
    setQueue((prev) => [...prev, entry]);
    setMyTicket(newTicket);
    setNextTicketNum((n) => n + 1);
    setGuestNameInput('');
    showToast(`Ticket ${newTicket} issued! Link Telegram for pocket alerts.`, 'success');
  };

  const handleToggleTelegramLink = (ticketToToggle) => {
    const entry = queue.find((g) => g.ticket === ticketToToggle);
    if (!entry) return;
    const newState = !entry.telegramLinked;

    setQueue((prev) =>
      prev.map((g) => (g.ticket === ticketToToggle ? { ...g, telegramLinked: newState } : g))
    );

    if (newState) {
      pushBotMessage(
        ticketToToggle,
        `✅ Linked! Ticket ${ticketToToggle} (${entry.name}) is now connected to @YourEventCamBot. You'll get a buzz when it's your turn!`,
        'linked'
      );
      showToast(`Telegram linked for ${ticketToToggle}!`, 'success');
    } else {
      showToast(`Telegram unlinked for ${ticketToToggle}`);
    }
  };

  const handleAddTestGuest = () => {
    const name = TEST_NAMES[Math.floor(Math.random() * TEST_NAMES.length)];
    const ticketNum = nextTicketNum;
    const newTicket = `#${String(ticketNum).padStart(3, '0')}`;
    const entry = {
      id: `q-${ticketNum}`,
      ticket: newTicket,
      name,
      order: ticketNum,
      status: 'waiting',
      assignedCam: null,
      telegramLinked: Math.random() > 0.35,
    };
    setQueue((prev) => [...prev, entry]);
    setNextTicketNum((n) => n + 1);
    showToast(`Added ${newTicket} (${name})`);
  };

  const handleCallNext = (camId) => {
    const nextGuest = waitingQueue[0];
    if (!nextGuest) {
      showToast('No guests waiting in queue!', 'warn');
      return;
    }
    const cam = cameras.find((c) => c.id === camId);

    setQueue((prev) =>
      prev.map((g) =>
        g.id === nextGuest.id ? { ...g, status: 'called', assignedCam: camId } : g
      )
    );

    setCameras((prev) =>
      prev.map((c) =>
        c.id === camId
          ? {
              ...c,
              status: 'called',
              ticket: nextGuest.ticket,
              borrower: nextGuest.name,
              secondsLeft: turnDuration * 60,
              durationMins: turnDuration,
              telegramLinked: nextGuest.telegramLinked,
              nudgeSent: false,
            }
          : c
      )
    );

    if (nextGuest.telegramLinked) {
      pushBotMessage(
        nextGuest.ticket,
        `📸 Ticket ${nextGuest.ticket} (${nextGuest.name}) — It's your turn! Grab ${cam?.label || camId} (${cam?.model}) at the Digicam Booth within 3 mins.`,
        'called'
      );
    }

    if (soundEnabled) playPagerChime();
    showToast(`Calling ${nextGuest.ticket} → ${cam?.label || camId}`, 'success');
  };

  const handleStartTimer = (camId) => {
    const cam = cameras.find((c) => c.id === camId);
    if (!cam) return;

    setCameras((prev) =>
      prev.map((c) =>
        c.id === camId
          ? {
              ...c,
              status: 'in_use',
              secondsLeft: turnDuration * 60,
              durationMins: turnDuration,
              nudgeSent: false,
            }
          : c
      )
    );

    if (cam.ticket) {
      setQueue((prev) =>
        prev.map((g) => (g.ticket === cam.ticket ? { ...g, status: 'active' } : g))
      );
      showToast(`Started ${turnDuration}m timer for ${cam.label} (${cam.ticket})`, 'success');
    }
  };

  const handleSend2mNudge = (camId) => {
    const cam = cameras.find((c) => c.id === camId);
    if (!cam || !cam.ticket) return;
    setCameras((prev) => prev.map((c) => (c.id === camId ? { ...c, nudgeSent: true } : c)));
    pushBotMessage(
      cam.ticket,
      `⏳ 2 mins left on ${cam.label} (${cam.model})! Please start heading back to the Digicam Booth.`,
      'warning'
    );
    showToast(`Sent 2m Telegram nudge to ${cam.ticket}`, 'info');
  };

  const handleExtendTime = (camId, extraMins = 2) => {
    const cam = cameras.find((c) => c.id === camId);
    if (!cam) return;
    setCameras((prev) =>
      prev.map((c) =>
        c.id === camId
          ? {
              ...c,
              secondsLeft: c.secondsLeft + extraMins * 60,
              durationMins: (c.durationMins || turnDuration) + extraMins,
            }
          : c
      )
    );
    showToast(`Extended ${cam.label} by +${extraMins} min`);
  };

  const handleMarkReturned = (camId) => {
    const cam = cameras.find((c) => c.id === camId);
    setCameras((prev) =>
      prev.map((c) =>
        c.id === camId
          ? {
              ...c,
              status: 'available',
              ticket: null,
              borrower: null,
              secondsLeft: 0,
              telegramLinked: false,
              nudgeSent: false,
            }
          : c
      )
    );

    if (cam?.ticket) {
      setQueue((prev) => prev.filter((g) => g.ticket !== cam.ticket));
      setTotalServed((n) => n + 1);
      showToast(`${cam.label} returned by ${cam.ticket}. Ready for next!`, 'success');
    }
  };

  const handleSkipGuest = (entry) => {
    setQueue((prev) => prev.filter((g) => g.id !== entry.id));
    showToast(`Removed ${entry.ticket} (Skipped)`, 'warn');
  };

  const handleMoveUp = (ticket) => {
    const idx = queue.findIndex((g) => g.ticket === ticket);
    if (idx <= 0) return;
    const prevItem = queue[idx - 1];
    if (prevItem.status !== 'waiting') return;
    const currItem = queue[idx];
    const updated = [...queue];
    updated[idx - 1] = currItem;
    updated[idx] = prevItem;
    setQueue(updated);
  };

  const handleResetDemo = () => {
    setCameras(INITIAL_CAMERAS);
    setQueue(INITIAL_QUEUE);
    setMessages(INITIAL_MESSAGES);
    setNextTicketNum(106);
    setTotalServed(96);
    setMyTicket('#100');
    showToast('Demo data reset!');
  };

  const handleCopyQrUrl = () => {
    try {
      navigator.clipboard.writeText(qrTargetUrl);
      setUrlCopied(true);
      setTimeout(() => setUrlCopied(false), 2000);
    } catch {
      setUrlCopied(false);
    }
  };

  const ticketClean = (myTicket || '000').replace('#', '');
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&bgcolor=ffffff&color=0f0f11&margin=12&data=${encodeURIComponent(
    qrTargetUrl || 'https://your-digicam-pager.vercel.app'
  )}`;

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

      {/* ==================== BUILT-IN GUEST QR CODE MODAL ==================== */}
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
                  <h3 className="text-sm font-bold text-white">Guest Queue QR Code</h3>
                  <p className="text-[11px] text-zinc-400">Scan to join the Digicam Pager</p>
                </div>
              </div>
              <button
                onClick={() => setShowQrModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col items-center text-center space-y-5">
              {/* Scannable QR Display */}
              <div className="p-3 bg-white rounded-2xl shadow-[0_0_40px_rgba(245,158,11,0.15)] border-4 border-[#f59e0b]">
                <img
                  src={qrImageUrl}
                  alt="Guest Queue QR Code"
                  className="w-56 h-56 sm:w-64 sm:h-64 rounded-lg block"
                />
              </div>

              <div className="w-full space-y-2 text-left">
                <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 block">
                  Target URL (Paste your live Vercel link anytime)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={qrTargetUrl}
                    onChange={(e) => setQrTargetUrl(e.target.value)}
                    placeholder="https://your-digicam-pager.vercel.app"
                    className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 focus:border-[#f59e0b] outline-none text-xs font-mono text-zinc-100"
                  />
                  <button
                    onClick={handleCopyQrUrl}
                    className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-mono flex items-center gap-1 shrink-0"
                  >
                    {urlCopied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {urlCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Tip: Print this QR or keep it up on a booth iPad. Guests scan to get a ticket instantly.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HEADER & 4-TAB NAVIGATION ==================== */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#0f0f11]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-lg bg-[#f59e0b] text-zinc-950 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)]">
              <Camera className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="hidden md:block leading-tight">
              <h1 className="font-bold tracking-tight text-sm text-white flex items-center gap-1.5">
                DIGICAM <span className="text-[#f59e0b]">PAGER</span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-amber-400 border border-zinc-700">
                  HYBRID
                </span>
              </h1>
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                10 Units • Live Queue
              </p>
            </div>
          </div>

          {/* 4 Navigation Tabs */}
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

          {/* Utility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setSoundEnabled((s) => !s)}
              title="Toggle Pager Chime"
              className={`p-2 rounded-lg border transition-colors ${
                soundEnabled
                  ? 'bg-zinc-900 border-zinc-700 text-[#f59e0b]'
                  : 'bg-zinc-900/50 border-zinc-800 text-zinc-500'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={handleResetDemo}
              title="Reset Demo Data"
              className="hidden lg:flex items-center gap-1 px-2.5 py-2 rounded-lg border border-zinc-800 bg-zinc-900/70 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* ==================== MAIN CONTENT ==================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6">
        {/* ==================== TAB 1: GUEST PAGER ==================== */}
        {activeTab === 'guest' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start justify-center">
            {/* Mobile-Framed Pager */}
            <div className="lg:col-span-7 flex flex-col items-center">
              {/* Quick Ticket Switcher */}
              <div className="mb-4 flex flex-wrap items-center justify-center gap-1.5 text-xs">
                <span className="text-zinc-500 font-mono uppercase tracking-wider mr-1">Preview Ticket:</span>
                {queue.slice(0, 4).map((g) => (
                  <button
                    key={g.ticket}
                    onClick={() => setMyTicket(g.ticket)}
                    className={`px-2.5 py-1 rounded-md font-mono border transition-all ${
                      myTicket === g.ticket
                        ? 'bg-amber-500/20 border-[#f59e0b] text-amber-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600'
                    }`}
                  >
                    {g.ticket} {g.status === 'called' ? '🔔' : g.telegramLinked ? '✈️' : ''}
                  </button>
                ))}
                {cameras
                  .filter((c) => c.status === 'in_use')
                  .slice(0, 2)
                  .map((c) => (
                    <button
                      key={c.ticket}
                      onClick={() => setMyTicket(c.ticket)}
                      className={`px-2.5 py-1 rounded-md font-mono border transition-all ${
                        myTicket === c.ticket
                          ? 'bg-amber-500/20 border-[#f59e0b] text-amber-300'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {c.ticket} ({c.label})
                    </button>
                  ))}
              </div>

              {/* Phone Mockup Frame */}
              <div
                className={`w-full max-w-[390px] rounded-[2.5rem] border-[6px] shadow-2xl overflow-hidden transition-all duration-500 ${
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

                <div className="px-6 pb-8 pt-2 min-h-[560px] flex flex-col justify-between">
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

                      <div className="w-full space-y-2">
                        <button
                          onClick={() => handleStartTimer(myQueueEntry.assignedCam)}
                          className="w-full py-3.5 rounded-xl bg-zinc-950 hover:bg-zinc-900 text-[#f59e0b] font-bold text-sm tracking-wide shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          I'm at the Booth (Start {turnDuration}m Timer)
                        </button>
                        <button
                          onClick={() => {
                            playPagerChime();
                            if (typeof navigator !== 'undefined' && navigator.vibrate) {
                              navigator.vibrate([200, 100, 200]);
                            }
                          }}
                          className="w-full py-2 rounded-xl bg-zinc-950/15 hover:bg-zinc-950/25 font-semibold text-xs flex items-center justify-center gap-1.5"
                        >
                          <Vibrate className="w-3.5 h-3.5" />
                          Test Chime / Vibrate
                        </button>
                      </div>
                    </div>
                  ) : myCamera && myCamera.status === 'in_use' ? (
                    /* STATE 2: ACTIVE LOAN COUNTDOWN */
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
                        <div
                          className={`w-56 h-56 rounded-full border-4 flex flex-col items-center justify-center transition-colors ${
                            myCamera.secondsLeft < 0
                              ? 'border-red-500 bg-red-950/30 shadow-[0_0_40px_rgba(239,68,68,0.25)]'
                              : myCamera.secondsLeft < 120
                              ? 'border-[#f59e0b] bg-amber-950/25 shadow-[0_0_40px_rgba(245,158,11,0.2)]'
                              : 'border-emerald-500 bg-zinc-900/80'
                          }`}
                        >
                          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 mb-1">
                            {myCamera.secondsLeft < 0 ? 'OVERDUE BY' : 'TIME LEFT'}
                          </p>
                          <span
                            className={`text-5xl font-mono font-black tracking-tight tabular-nums ${
                              myCamera.secondsLeft < 0
                                ? 'text-red-400 animate-pulse'
                                : myCamera.secondsLeft < 120
                                ? 'text-[#f59e0b]'
                                : 'text-white'
                            }`}
                          >
                            {formatTimer(myCamera.secondsLeft)}
                          </span>
                          <span className="mt-2 text-xs text-zinc-500 font-mono">
                            {myCamera.durationMins} min turn
                          </span>
                        </div>
                      </div>

                      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center text-xs text-zinc-400">
                        {myCamera.secondsLeft < 0
                          ? 'Please return the camera to the booth ASAP!'
                          : 'Return before 00:00 so the next guest can shoot.'}
                      </div>
                    </div>
                  ) : myQueueEntry ? (
                    /* STATE 3: WAITING IN QUEUE + TELEGRAM LINK */
                    <div className="flex-1 flex flex-col justify-between py-2">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                            Queue Live
                          </span>
                        </div>
                        <button
                          onClick={() => setMyTicket(null)}
                          className="text-xs text-zinc-500 hover:text-zinc-300 underline"
                        >
                          New Ticket
                        </button>
                      </div>

                      <div className="text-center my-3">
                        <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500">
                          Your Digital Ticket
                        </p>
                        <div className="text-6xl font-mono font-black tracking-tight text-[#f59e0b] drop-shadow-[0_0_24px_rgba(245,158,11,0.2)]">
                          {myQueueEntry.ticket}
                        </div>
                        <p className="text-sm font-medium text-zinc-300">{myQueueEntry.name}</p>
                      </div>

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
                          <p className="text-[10px] text-zinc-500">{availableCams.length}/10 free</p>
                        </div>
                      </div>

                      {/* Link Telegram Alerts Card */}
                      <div
                        className={`mt-3 rounded-2xl border p-3.5 transition-all ${
                          myQueueEntry.telegramLinked
                            ? 'bg-sky-950/30 border-sky-500/40'
                            : 'bg-zinc-900 border-amber-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <Send className="w-4 h-4 text-sky-400" />
                            <span className="text-xs font-bold text-white">Telegram Pocket Pager</span>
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

                        <p className="text-[11px] font-mono text-sky-300 bg-zinc-950/70 rounded-lg px-2.5 py-1.5 border border-zinc-800 truncate mb-2.5">
                          t.me/YourEventCamBot?start=TICKET_{ticketClean}
                        </p>

                        <button
                          onClick={() => handleToggleTelegramLink(myQueueEntry.ticket)}
                          className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                            myQueueEntry.telegramLinked
                              ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700'
                              : 'bg-sky-500 hover:bg-sky-400 text-zinc-950 shadow-lg'
                          }`}
                        >
                          <Send className="w-3.5 h-3.5" />
                          {myQueueEntry.telegramLinked
                            ? 'Unlink Telegram (Simulate)'
                            : 'Link Telegram Alerts (Simulate)'}
                        </button>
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
                          10 cameras • {turnDuration} min turns • Optional Telegram pager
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
                          className="w-full py-3.5 rounded-xl bg-[#f59e0b] hover:bg-amber-400 text-zinc-950 font-bold text-sm shadow-[0_0_20px_rgba(245,158,11,0.25)] transition-all active:scale-95"
                        >
                          Get My Pager Ticket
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

            {/* Right: Live Telegram Alert Preview Drawer */}
            <div className="lg:col-span-5 bg-[#151518] border border-zinc-800 rounded-2xl overflow-hidden flex flex-col">
              <div className="p-4 border-b border-zinc-800 bg-zinc-900/60 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-400 flex items-center justify-center">
                    <Send className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      @YourEventCamBot
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">
                        BOT PREVIEW
                      </span>
                    </h3>
                    <p className="text-[11px] text-zinc-500">
                      Automated messages sent to guest's locked phone
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-3 max-h-[520px] overflow-y-auto bg-[#0c1017]">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl rounded-tl-sm p-3.5 border text-xs leading-relaxed shadow-sm ${
                      m.type === 'called'
                        ? 'bg-amber-950/40 border-amber-500/40 text-amber-100'
                        : m.type === 'overdue'
                        ? 'bg-red-950/40 border-red-500/40 text-red-100'
                        : m.type === 'warning'
                        ? 'bg-amber-950/25 border-amber-500/30 text-amber-200'
                        : m.type === 'linked'
                        ? 'bg-sky-950/40 border-sky-500/40 text-sky-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-[10px] uppercase tracking-wider opacity-80">
                        To: Ticket {m.ticket}
                      </span>
                      <span className="font-mono text-[10px] opacity-60">{m.timestamp}</span>
                    </div>
                    <p>{m.text}</p>
                  </div>
                ))}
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

              {/* PIN Dots */}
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

              {/* Numeric Keypad */}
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
                  className="h-14 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 font-mono text-xs uppercase font-semibold transition-all active:scale-95"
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
                  onClick={handlePinBackspace}
                  className="h-14 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 flex items-center justify-center transition-all active:scale-95"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              <p className="mt-6 text-[11px] font-mono text-zinc-500 bg-zinc-900/70 border border-zinc-800/80 rounded-lg py-1.5 px-3 inline-block">
                Demo PIN: <span className="text-[#f59e0b] font-bold">1234</span>
              </p>
            </div>
          </div>
        )}

        {activeTab === 'staff' && isStaffUnlocked && (
          <div className="space-y-6">
            {/* Staff Header Controls */}
            <div className="bg-[#151518] border border-zinc-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="grid grid-cols-3 sm:flex items-center gap-4 sm:gap-7">
                <div>
                  <p className="text-[10px] font-mono uppercase text-zinc-500">Available</p>
                  <p className="text-2xl font-mono font-bold text-emerald-400">
                    {availableCams.length}<span className="text-zinc-500 text-sm">/10</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase text-zinc-500">Waiting</p>
                  <p className="text-2xl font-mono font-bold text-[#f59e0b]">{waitingQueue.length}</p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase text-zinc-500">Served Today</p>
                  <p className="text-2xl font-mono font-bold text-white">{totalServed}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-zinc-800">
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 mr-1">
                  Turn:
                </span>
                {[10, 12, 15].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => setTurnDuration(mins)}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-all ${
                      turnDuration === mins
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
                  className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-[#f59e0b] font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  Show QR
                </button>

                <button
                  onClick={handleLockStaff}
                  className="px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-red-950/40 border border-zinc-700 hover:border-red-500/50 text-zinc-300 hover:text-red-300 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Lock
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
                    const isOverdue = cam.status === 'in_use' && cam.secondsLeft < 0;
                    const isWarning = cam.status === 'in_use' && cam.secondsLeft >= 0 && cam.secondsLeft < 120;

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
                                {formatTimer(cam.secondsLeft)}
                              </p>
                              <p className="text-[10px] font-mono text-zinc-500 mt-1">
                                {isCalled ? 'WAITING PICKUP' : isOverdue ? 'OVERDUE' : 'REMAINING'}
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
                              Loan Next in Queue
                            </button>
                          </div>
                        ) : (
                          <div className="pt-2.5 border-t border-zinc-800 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono font-bold text-[#f59e0b]">{cam.ticket}</span>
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
                                    className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-semibold flex items-center gap-1"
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

              {/* Queue Management List */}
              <div className="xl:col-span-4 bg-[#151518] border border-zinc-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-zinc-800 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-mono uppercase tracking-wider text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#f59e0b]" />
                    Queue ({waitingQueue.length})
                  </h2>
                  <button
                    onClick={handleAddTestGuest}
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-semibold text-[#f59e0b] flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Test Guest
                  </button>
                </div>

                <div className="divide-y divide-zinc-800/80 max-h-[580px] overflow-y-auto">
                  {waitingQueue.length === 0 ? (
                    <div className="p-8 text-center text-xs text-zinc-500">Queue is empty.</div>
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
                              <p className="text-sm font-semibold text-white truncate">{guest.name}</p>
                              {guest.telegramLinked && (
                                <span className="shrink-0 text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
                                  TG ✓
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-mono text-zinc-500">
                              Pos #{idx + 1} • ~{Math.max(0, Math.ceil(((idx + 1 - availableCams.length) * turnDuration) / 10))}m wait
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {idx > 0 && (
                            <button
                              onClick={() => handleMoveUp(guest.ticket)}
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
                    {availableCams.length}<span className="text-zinc-600 text-2xl">/10</span>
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
                    {calledGuests.map((g) => (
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
                          → {cameras.find((c) => c.id === g.assignedCam)?.label || g.assignedCam}
                        </div>
                      </div>
                    ))}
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

        {/* ==================== TAB 4: BOT SETUP GUIDE ==================== */}
        {activeTab === 'setup' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-[#151518] border border-zinc-800 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-500/40 text-sky-400 flex items-center justify-center">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Telegram Hybrid Bot Setup Guide</h2>
                  <p className="text-xs text-zinc-400">
                    Connect your free @BotFather bot to this web app in under 5 minutes.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-mono uppercase tracking-wider text-[#f59e0b]">
                Step 1: Create your bot via @BotFather
              </h3>
              <p className="text-xs text-zinc-400">
                Open Telegram, search for <span className="text-white font-mono">@BotFather</span>, and send:
              </p>
              <CodeSnippet
                title="Telegram Chat with @BotFather"
                language="text"
                code={`/newbot
Digicam Event Pager
YourEventCamBot

# Copy the HTTP API Token given to you and save it as:
# TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz`}
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-mono uppercase tracking-wider text-[#f59e0b]">
                Step 2: Webhook to link /start TICKET_XX → chat_id
              </h3>
              <p className="text-xs text-zinc-400">
                Deploy this serverless function (e.g. Vercel <span className="font-mono text-zinc-200">/api/telegram-webhook.js</span>):
              </p>
              <CodeSnippet
                title="api/telegram-webhook.js"
                language="javascript"
                code={`export default async function handler(req, res) {
  const message = req.body?.message;
  if (!message?.text?.startsWith('/start TICKET_')) {
    return res.status(200).json({ ok: true });
  }

  const ticketNumber = message.text.replace('/start TICKET_', '').trim();
  const chatId = message.chat.id;

  // Save chatId to your database for this ticket number
  // await db.collection('queue').doc('q-' + ticketNumber).update({ telegramChatId: chatId, telegramLinked: true });

  await fetch(\`https://api.telegram.org/bot\${process.env.TELEGRAM_BOT_TOKEN}/sendMessage\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: \`✅ Linked! Ticket #\${ticketNumber} is now connected. We will buzz you when it's your turn!\`,
    }),
  });

  res.status(200).json({ ok: true });
}`}
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-mono uppercase tracking-wider text-[#f59e0b]">
                Step 3: Send push alerts from the Staff Booth
              </h3>
              <CodeSnippet
                title="api/notify-guest.js"
                language="javascript"
                code={`export async function sendTelegramAlert(chatId, text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const res = await fetch(\`https://api.telegram.org/bot\${token}/sendMessage\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: text,
      parse_mode: 'HTML',
    }),
  });
  return res.json();
}

// Example: await sendTelegramAlert(guest.telegramChatId, "📸 <b>It's your turn!</b> Head to the booth for Cam #04.");`}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
