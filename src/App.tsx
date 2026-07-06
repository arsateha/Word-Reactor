import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { WordPair, AppSettings, CylinderTheme } from './types';
import JSZip from 'jszip';
import Cylinder from './components/Cylinder';
import BulkImport from './components/BulkImport';
import WordList from './components/WordList';
import SettingsPanel from './components/SettingsPanel';
import { audioSynth } from './utils/audio';
import { 
  ChevronRight, 
  ChevronLeft, 
  ListMusic, 
  SlidersHorizontal,
  Languages,
  Maximize2,
  Minimize2,
  Filter,
  Sparkles,
  Volume2,
  Trash2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Download
} from 'lucide-react';

const defaultWords: WordPair[] = [
  { id: '1', word: 'Hallo', translation: 'سلام', active: true, category: 'روزمره' },
  { id: '2', word: 'Tschüss', translation: 'خداحافظ', active: true, category: 'روزمره' },
  { id: '3', word: 'Danke', translation: 'سپاسگزارم', active: true, category: 'روزمره' },
  { id: '4', word: 'Bitte', translation: 'خواهش می‌کنم', active: true, category: 'روزمره' },
  { id: '5', word: 'Schule', translation: 'مدرسه', active: true, category: 'تحصیلی' },
  { id: '6', word: 'Buch', translation: 'کتاب', active: true, category: 'تحصیلی' },
  { id: '7', word: 'Wasser', translation: 'آب', active: true, category: 'خوردنی‌ها' },
  { id: '8', word: 'Freund', translation: 'روابط', active: true, category: 'روابط' },
  { id: '9', word: 'Glücklich', translation: 'خوشحال', active: true, category: 'احساسات' },
  { id: '10', word: 'Erfolg', translation: 'موفقیت', active: true, category: 'احساسات' },
  { id: '11', word: 'Liebe', translation: 'عشق', active: true, category: 'روابط' },
  { id: '12', word: 'Sonne', translation: 'خورشید', active: true, category: 'طبیعت' },
];

export default function App() {
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  // --- Persistent States ---
  const [words, setWords] = useState<WordPair[]>(() => {
    const saved = localStorage.getItem('lingo_spin_words');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Normalize legacy words that do not have a category field
          return parsed.map(w => ({ ...w, category: w.category || 'عمومی' }));
        }
      } catch (e) {
        console.error('Error parsing words from localStorage', e);
      }
    }
    return defaultWords;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('lingo_spin_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.displaySpeedMs !== 'number') {
          parsed.displaySpeedMs = 500;
        }
        if (parsed && parsed.autoPronounce === undefined) {
          parsed.autoPronounce = false;
        }
        if (parsed && parsed.autoPronounceDe === undefined) {
          parsed.autoPronounceDe = parsed.autoPronounce === true;
        }
        if (parsed && parsed.autoPronounceFa === undefined) {
          parsed.autoPronounceFa = parsed.autoPronounce === true;
        }
        return parsed;
      } catch (e) {
        console.error('Error parsing settings from localStorage', e);
      }
    }
    return {
      displaySpeedMs: 500, // default 500ms (0.5s) continuous flip-flop
      spinDurationMs: 2200,
      fontSize: 32,
      fontFamily: '"Vazirmatn", sans-serif',
      soundEnabled: true,
      cylinderTheme: 'classic',
      customColor1: '#dc2626',
      customColor2: '#10b981',
      autoPlay: true, // indicates auto rotation is turned on
      autoPronounce: false, // default to false
      autoPronounceDe: true, // default auto pronounce German when toggle active
      autoPronounceFa: true, // default auto pronounce Persian when toggle active
    };
  });

  // --- Dynamic Category and Fullscreen States ---
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    const saved = localStorage.getItem('lingo_spin_active_cat');
    return saved || 'همه دسته‌ها';
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [quizMode, setQuizMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('lingo_spin_quiz_mode');
    return saved === 'true';
  });

  // Sync quizMode to local storage
  useEffect(() => {
    localStorage.setItem('lingo_spin_quiz_mode', String(quizMode));
  }, [quizMode]);

  // --- UI & Interaction States ---
  const [activeTab, setActiveTab] = useState<'settings' | 'import' | 'list'>('settings');
  
  // Cylinder values states
  const [visibleWord, setVisibleWord] = useState('');
  const [visibleTranslation, setVisibleTranslation] = useState('');
  
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Derive unique categories dynamically
  const existingCategories = useMemo(() => {
    const cats = words.map(w => w.category || 'عمومی');
    const unique = Array.from(new Set(cats));
    return unique.includes('عمومی') ? unique : ['عمومی', ...unique];
  }, [words]);

  // Save selected category to localStorage for persistent offline grouping
  useEffect(() => {
    localStorage.setItem('lingo_spin_active_cat', selectedCategory);
  }, [selectedCategory]);

  // Memoized list of active words filtered by category
  const activeWords = useMemo(() => {
    return words.filter((w) => {
      const matchActive = w.active;
      const matchCategory = selectedCategory === 'همه دسته‌ها' || (w.category || 'عمومی') === selectedCategory;
      return matchActive && matchCategory;
    });
  }, [words, selectedCategory]);

  const [isExampleModalOpen, setIsExampleModalOpen] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{ current: number; total: number; active: boolean } | null>(null);
  const downloadCancelRef = useRef<boolean>(false);

  // Parse current active pair for examples
  const currentPair = activeWords[currentIndex];
  const currentExampleData = useMemo(() => {
    if (!currentPair) return null;
    
    const wordParts = currentPair.word.split('>');
    const transParts = currentPair.translation.split('>');
    
    const hasWordExample = wordParts.length > 1;
    const hasTransExample = transParts.length > 1;
    
    if (!hasWordExample && !hasTransExample) return null;
    
    return {
      wordClean: wordParts[0].trim(),
      transClean: transParts[0].trim(),
      wordExample: hasWordExample ? wordParts.slice(1).join('>').trim() : '',
      transExample: hasTransExample ? transParts.slice(1).join('>').trim() : '',
    };
  }, [currentPair]);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('lingo_spin_words', JSON.stringify(words));
  }, [words]);

  useEffect(() => {
    localStorage.setItem('lingo_spin_settings', JSON.stringify(settings));
  }, [settings]);

  // Sync active word data
  useEffect(() => {
    if (activeWords.length > 0) {
      const validIndex = currentIndex < activeWords.length ? currentIndex : 0;
      if (validIndex !== currentIndex) {
        setCurrentIndex(validIndex);
      }
      const pair = activeWords[validIndex];
      if (pair) {
        const cleanWord = pair.word.split('>')[0].trim();
        const cleanTranslation = pair.translation.split('>')[0].trim();
        setVisibleWord(cleanWord);
        setVisibleTranslation(cleanTranslation);
        setIsFlipped(false); // Always start on the front face (German) when active word changes
      }
    } else {
      setVisibleWord('لیست خالی!');
      setVisibleTranslation('یک واژه اضافه کنید');
      setIsFlipped(false);
    }
  }, [activeWords, currentIndex]);

  // --- Audio Synth Interaction Trigger ---
  const triggerTickAudio = (pitch = 1.0) => {
    if (settings.soundEnabled) {
      audioSynth.playTick(pitch);
    }
  };

  // --- Text-to-Speech Pronunciation Helper ---
  const speakWord = (text: string, lang: 'de' | 'fa', isExample: boolean = false) => {
    // 1. Stop any active HTML5 audio playback immediately to avoid overlap
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = '';
        activeAudioRef.current = null;
      } catch (err) {
        console.error('Error pausing active audio', err);
      }
    }

    // 2. Stop any native speech synthesis currently speaking
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (err) {
        console.error('Error cancelling speech synthesis', err);
      }
    }

    let cleanText = text;
    if (!isExample) {
      // Only pronounce the main word (1), strip examples and bracket notes for clean pronunciation
      cleanText = text.split('>')[0].split('(')[0].split('[')[0].trim();
    } else {
      cleanText = text.trim();
    }

    if (lang === 'fa') {
      // Farsi (Persian) fallback to Google Translate TTS since desktop/mobile browsers rarely have native Farsi voices.
      // We use client=gtx which is extremely lenient, bypasses referrer blocks, and is safe for iframe environments.
      try {
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=fa&client=gtx&q=${encodeURIComponent(cleanText)}`;
        
        const audio = new Audio();
        audio.src = ttsUrl;
        activeAudioRef.current = audio;
        
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            console.warn("Google Translate gtx TTS playback failed, trying native Farsi fallback", err);
            speakNative(cleanText, 'fa');
          });
        }
      } catch (e) {
        console.error('Persian TTS initialization error, trying native Farsi fallback', e);
        speakNative(cleanText, 'fa');
      }
    } else {
      // German is natively supported on almost all browsers/operating systems, so we use native speech synthesis.
      speakNative(cleanText, 'de');
    }
  };

  const speakNative = (text: string, lang: 'de' | 'fa') => {
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis not supported in this browser.');
      return;
    }
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === 'de' ? 'de-DE' : 'fa-IR';
      utterance.rate = 1.05; // Slightly faster for active practice cadence
      
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = voices.find(v => 
        lang === 'de' 
          ? v.lang.startsWith('de') 
          : v.lang.startsWith('fa') || v.lang.startsWith('fa_') || v.lang.includes('Persian') || v.lang.includes('Farsi')
      );
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error('Native speech synthesis error', e);
    }
  };

  // --- Auto-Pronunciation Effect ---
  useEffect(() => {
    if (!settings.autoPronounce || activeWords.length === 0) return;
    
    // Prevent speaking placeholders
    if (visibleWord === 'لیست خالی!' || visibleWord === '') return;

    if (!isFlipped) {
      speakWord(visibleWord, 'de');
    }
  }, [visibleWord, isFlipped, settings.autoPronounce, activeWords.length]);

  // --- Difficult/Forgotten Words State ---
  const [difficultWordIds, setDifficultWordIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('lingo_spin_difficult_ids');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Error parsing difficult words IDs', e);
      }
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('lingo_spin_difficult_ids', JSON.stringify(difficultWordIds));
  }, [difficultWordIds]);

  const handleMarkDifficult = useCallback(() => {
    if (activeWords.length === 0) return;
    const currentWord = activeWords[currentIndex];
    if (!currentWord) return;
    
    setDifficultWordIds((prev) => {
      if (prev.includes(currentWord.id)) return prev;
      return [...prev, currentWord.id];
    });
    triggerTickAudio(0.5);
  }, [activeWords, currentIndex]);

  const handleRemoveFromDifficult = (id: string) => {
    setDifficultWordIds((prev) => prev.filter(item => item !== id));
  };

  const handleClearDifficult = () => {
    setDifficultWordIds([]);
  };

  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCopyArea, setShowCopyArea] = useState(false);

  const handleCopyDifficultAll = useCallback(() => {
    const formatted = difficultWordIds
      .map(id => {
        const p = words.find(w => w.id === id);
        return p ? `${p.word} - ${p.translation}` : null;
      })
      .filter(Boolean)
      .join('\n');

    if (!formatted) return;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(formatted).then(() => {
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2000);
      }).catch(err => {
        console.error('Clipboard copy failed, showing fallback', err);
        setShowCopyArea(true);
      });
    } else {
      setShowCopyArea(true);
    }
    triggerTickAudio(1.3);
  }, [difficultWordIds, words]);

  const handleCopySingleDifficult = useCallback((id: string) => {
    const p = words.find(w => w.id === id);
    if (!p) return;
    const text = `${p.word} - ${p.translation}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1500);
      }).catch(err => {
        console.error('Clipboard copy failed', err);
      });
    }
    triggerTickAudio(1.1);
  }, [words]);

  // --- Continuous 3D Cylinder Flip Loop (German <-> Persian) ---
  useEffect(() => {
    if (activeWords.length === 0 || !settings.autoPlay || quizMode) return;

    const interval = setInterval(() => {
      setIsFlipped((prevFlipped) => {
        if (prevFlipped) {
          // If was flipped (showing translation), go to next word and unflip to show German face
          setCurrentIndex((prevIndex) => (prevIndex + 1) % activeWords.length);
          return false;
        } else {
          // If showing word, flip to translation
          return true;
        }
      });
      if (settings.soundEnabled) {
        triggerTickAudio(1.15);
      }
    }, settings.displaySpeedMs || 500);

    return () => clearInterval(interval);
  }, [activeWords.length, settings.displaySpeedMs, settings.soundEnabled, settings.autoPlay, quizMode]);

  // --- Manual Next/Prev Step ---
  const handleNextWord = useCallback(() => {
    if (activeWords.length === 0) return;
    triggerTickAudio(0.9);
    setCurrentIndex((prev) => (prev + 1) % activeWords.length);
    setIsFlipped(false); // start on front face (German)
  }, [activeWords, settings.soundEnabled]);

  const handlePrevWord = useCallback(() => {
    if (activeWords.length === 0) return;
    triggerTickAudio(0.9);
    setCurrentIndex((prev) => (prev - 1 + activeWords.length) % activeWords.length);
    setIsFlipped(false); // start on front face (German)
  }, [activeWords, settings.soundEnabled]);

  // --- Manual Cylinder Flip ---
  const handleManualFlip = useCallback(() => {
    if (activeWords.length === 0) return;
    setIsFlipped((prev) => !prev);
    triggerTickAudio(1.2);
  }, [activeWords.length]);

  // --- Keyboard Shortcut (Spacebar to go to Next Word, ESC to exit fullscreen, Shift to mark difficult, Alt to flip) ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.hasAttribute('contenteditable')
      );
      if (isInput) return;

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault(); // Prevent page scrolling
        handleNextWord();
      } else if (e.key === 'Escape') {
        setIsFullscreen(false);
      } else if (e.key === 'Shift') {
        e.preventDefault();
        handleMarkDifficult();
      } else if (e.key === 'Alt') {
        e.preventDefault();
        handleManualFlip();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleNextWord, handleMarkDifficult, handleManualFlip]);

  // --- Audio List Downloads handler ---
  const handleDownloadAudios = useCallback(async () => {
    if (activeWords.length === 0) return;
    downloadCancelRef.current = false;
    setDownloadProgress({ current: 0, total: activeWords.length, active: true });

    const zip = new JSZip();
    let filesAddedCount = 0;

    for (let i = 0; i < activeWords.length; i++) {
      if (downloadCancelRef.current) break;

      const pair = activeWords[i];
      // Clean word to remove brackets/notes
      const cleanWord = pair.word.split('>')[0].split('(')[0].split('[')[0].trim();
      
      setDownloadProgress({ current: i + 1, total: activeWords.length, active: true });

      try {
        // Fetch from our local fullstack Express proxy to bypass browser CORS blockages
        const url = `/api/tts?text=${encodeURIComponent(cleanWord)}&lang=de`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch audio');
        const blob = await response.blob();
        
        // Sequential index to preserve word list order
        const orderPrefix = String(i + 1).padStart(2, '0');
        const fileName = `${orderPrefix}-${cleanWord}.mp3`;
        
        // Add file to ZIP archive
        zip.file(fileName, blob);
        filesAddedCount++;
      } catch (err) {
        console.error(`Error downloading audio for "${cleanWord}":`, err);
      }

      // Small delay to be polite to the server
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    if (!downloadCancelRef.current && filesAddedCount > 0) {
      try {
        // Generate ZIP file blob
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const blobUrl = URL.createObjectURL(zipBlob);
        
        const a = document.createElement('a');
        a.href = blobUrl;
        
        const categoryLabel = selectedCategory ? `_${selectedCategory}` : '';
        a.download = `german_vocabulary_audios${categoryLabel}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      } catch (zipErr) {
        console.error('Error creating ZIP file archive:', zipErr);
      }
    }

    setDownloadProgress(null);
    triggerTickAudio(1.4);
  }, [activeWords, selectedCategory]);

  // --- Word State Management Handlers ---
  const handleAddWord = (word: string, translation: string, category: string) => {
    const newPair: WordPair = {
      id: Date.now().toString(),
      word,
      translation,
      active: true,
      category: category || 'عمومی',
    };
    setWords((prev) => [...prev, newPair]);
  };

  const handleToggleWord = (id: string) => {
    setWords((prev) =>
      prev.map((w) => (w.id === id ? { ...w, active: !w.active } : w))
    );
  };

  const handleToggleAll = (active: boolean) => {
    setWords((prev) => prev.map((w) => ({ ...w, active })));
  };

  const handleDeleteWord = (id: string) => {
    setWords((prev) => prev.filter((w) => w.id !== id));
  };

  const handleEditWord = (id: string, updatedWord: string, updatedTranslation: string, updatedCategory: string) => {
    setWords((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, word: updatedWord, translation: updatedTranslation, category: updatedCategory } : w
      )
    );
  };

  const handleClearAllWords = () => {
    if (confirm('آیا از پاک کردن کامل تمام واژه‌ها اطمینان دارید؟')) {
      setWords([]);
    }
  };

  const handleBulkImport = (newPairs: Omit<WordPair, 'id' | 'active'>[], append: boolean) => {
    const formatted: WordPair[] = newPairs.map((p, index) => ({
      id: `${Date.now()}-${index}`,
      word: p.word,
      translation: p.translation,
      active: true,
      category: p.category || 'عمومی',
    }));

    if (append) {
      setWords((prev) => [...prev, ...formatted]);
    } else {
      setWords(formatted);
    }
    setActiveTab('list'); // Switch to list tab to see results
  };

  const handleUpdateSettings = (updated: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...updated }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans" id="app-root-div">
      
      {/* GLOWING HEADER */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
              🎓
            </div>
            {/* Glowing spot */}
            <div className="absolute inset-0 bg-amber-500 rounded-xl blur-md opacity-25 -z-10" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
              <span>استوانه چرخان واژگان آلمانی</span>
              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-mono font-medium">V1.5</span>
            </h1>
            <p className="text-[10px] text-slate-400 mt-0.5">تمرین مستمر و به‌خاطرسپاری لغات با چرخش متناوب استوانه‌ای</p>
          </div>
        </div>

        {/* Global Statistics */}
        <div className="flex items-center gap-3 text-xs bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-2xl">
          <Languages className="w-4 h-4 text-emerald-400" />
          <span className="text-slate-400">بانک کلمات:</span>
          <span className="font-mono text-emerald-400 font-black">{words.length} واژه</span>
          <span className="text-slate-600">|</span>
          <span className="text-slate-400">فعال:</span>
          <span className="font-mono text-amber-400 font-black">{activeWords.length}</span>
        </div>
      </header>

      {/* MAIN TWO-COLUMN LAYOUT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: THE CYLINDER FRAME (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6" id="cylinder-gameboard-column">
          
          {/* THE 3D VOCABULARY STUDY FRAME */}
          <div className="relative bg-gradient-to-b from-slate-900/90 to-slate-950 border-4 border-slate-800 rounded-3xl p-5 sm:p-8 shadow-2xl flex flex-col gap-4 overflow-hidden">
            {/* Corner Decorative Casino Rivets */}
            <div className="absolute top-3 left-3 w-2.5 h-2.5 rounded-full bg-slate-700 shadow-inner" />
            <div className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-slate-700 shadow-inner" />
            <div className="absolute bottom-3 left-3 w-2.5 h-2.5 rounded-full bg-slate-700 shadow-inner" />
            <div className="absolute bottom-3 right-3 w-2.5 h-2.5 rounded-full bg-slate-700 shadow-inner" />

            {/* Glowing Neon Lights Borders */}
            <div className="absolute inset-0 border border-slate-800/20 rounded-2xl pointer-events-none" />

            {/* Dashboard LED Indicators & Fullscreen Toggle & Category Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-3">
              {/* Left Side: LED and Category Select */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-900/60">
                  <span className={`w-2 h-2 rounded-full ${settings.autoPlay ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse' : 'bg-slate-500'}`} />
                  <span className="text-[10px] text-slate-400 font-mono font-bold tracking-wider uppercase">
                    {settings.autoPlay ? 'AUTO' : 'PAUSED'}
                  </span>
                </div>

                {/* Category selector dropdown */}
                <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-900/60">
                  <Filter className="w-3.5 h-3.5 text-amber-500" />
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      setCurrentIndex(0);
                    }}
                    className="bg-transparent border-none text-[10.5px] text-slate-300 focus:outline-none cursor-pointer pr-1"
                    title="فیلتر دسته‌بندی استوانه"
                  >
                    <option value="همه دسته‌ها" className="bg-slate-950 text-slate-300">همه دسته‌ها ({words.length})</option>
                    {existingCategories.map((cat) => {
                      const count = words.filter(w => (w.category || 'عمومی') === cat).length;
                      return (
                        <option key={cat} value={cat} className="bg-slate-950 text-slate-300">
                          {cat} ({count})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Right Side: Progress Counter & Fullscreen button */}
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white px-3 py-1 rounded-lg text-[10px] flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  title="ورود به حالت تمام‌صفحه"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>تمام‌صفحه</span>
                </button>

                <div className="flex items-center gap-1 bg-slate-950 px-3 py-1 rounded-lg border border-slate-900 text-[10px] font-mono text-slate-400">
                  <span>واژه:</span>
                  <span className="text-amber-400 font-bold">{activeWords.length > 0 ? currentIndex + 1 : 0}</span>
                  <span>/</span>
                  <span>{activeWords.length}</span>
                </div>
              </div>
            </div>

            {/* UNIFIED 3D CYLINDER FRAME */}
            <div className="bg-slate-950/40 rounded-2xl border-2 border-slate-850/80 overflow-hidden shadow-2xl flex flex-col transition-all duration-300">
              
              {/* THE ACTIVE CYLINDER PLAY STAGE */}
              <div 
                className="relative p-4 sm:p-6 flex flex-col items-center group cursor-pointer hover:bg-slate-900/10 transition-colors"
                onClick={handleManualFlip}
                title="برای چرخاندن دستی کلیک کنید"
                id="cylinder-play-stage"
              >
                {/* Manual flip indicator */}
                <div className="absolute top-3 left-4 text-[10px] text-slate-500 group-hover:text-amber-400 font-mono flex items-center gap-1.5 transition-colors">
                  <span>چرخش دستی (کلیک یا دکمه Alt) 🔄</span>
                </div>

                {/* Speaker Pronunciation buttons with high speed switching */}
                <div className="absolute top-2.5 right-4 flex items-center gap-1.5 z-10" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => speakWord(visibleWord, 'de', false)}
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-850 text-rose-400 hover:text-rose-300 transition-all active:scale-95 text-[10px] flex items-center gap-1.5 font-mono font-bold cursor-pointer"
                    title="تلفظ صوتی واقعی آلمانی 🇩🇪"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>DE</span>
                  </button>
                </div>

                <Cylinder
                  word={visibleWord}
                  translation={visibleTranslation}
                  isFlipped={isFlipped}
                  isSpinning={false}
                  theme={settings.cylinderTheme}
                  customColor1={settings.customColor1}
                  customColor2={settings.customColor2}
                  fontSize={settings.fontSize}
                  fontFamily={settings.fontFamily}
                  spinDurationMs={200}
                />

                {/* Status Badge beneath the Cylinder */}
                <div className="mt-2 text-xs font-medium text-slate-400 flex items-center gap-2">
                  <span>نمای فعلی:</span>
                  <span className={`font-bold px-2.5 py-0.5 rounded-full transition-all duration-300 ${isFlipped ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                    {isFlipped ? 'ترجمه فارسی 🇮🇷' : 'واژه آلمانی 🇩🇪'}
                  </span>
                </div>

                {/* Dedicated button to open examples outside cylinder */}
                {currentExampleData && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation(); // Avoid triggering cylinder flip!
                      setIsExampleModalOpen(true);
                      triggerTickAudio(1.1);
                    }}
                    className="mt-4 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/30 hover:border-amber-500/50 text-amber-400 hover:text-amber-300 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                    <span>💡 مشاهده مثال‌ها و جملات نمونه</span>
                  </button>
                )}

                {/* Quiz Mode Help Banner */}
                {quizMode && (
                  <div className="w-full text-center py-2 px-3 bg-amber-500/5 border border-amber-500/10 rounded-xl mt-3 text-[11px] text-amber-400/90 flex items-center justify-center gap-1.5 animate-pulse">
                    <span>🧠</span>
                    <span>معنی را در ذهن حدس بزنید، سپس روی استوانه کلیک کنید تا پاسخ نمایان شود!</span>
                  </div>
                )}
              </div>
            </div>

            {/* INTUITIVE GERMAN PRACTICE CONTROLS */}
            <div className="flex flex-col gap-4 mt-2">
              
              {/* Quiz Mode "I don't know" quick feedback button */}
              {quizMode && activeWords.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMarkDifficult();
                  }}
                  className="w-full py-3.5 px-4 bg-rose-500/10 hover:bg-rose-500/15 border-2 border-dashed border-rose-500/30 hover:border-rose-500/50 text-rose-400 hover:text-rose-300 rounded-xl font-bold text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-rose-500/5"
                  title="نشانه‌گذاری کلمه فعلی به عنوان دشوار/فراموش شده (کلید Shift کیبورد)"
                >
                  <span className="text-sm">❌</span>
                  <span>این واژه رو بلد نبودم (کلید Shift کیبورد)</span>
                </button>
              )}
              
              {/* Core Next/Prev Actions & Space Indicator */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                
                {/* Prev Button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handlePrevWord(); }}
                  disabled={activeWords.length === 0}
                  className="w-full sm:w-auto px-5 py-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl flex items-center justify-center transition-all cursor-pointer text-slate-300 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                  title="کلمه قبلی"
                >
                  <ChevronRight className="w-5 h-5 ml-1" />
                  <span className="sm:hidden text-xs font-bold">واژه قبلی</span>
                </button>

                {/* THE GIANT NEXT WORD BUTTON WITH SPACE KEY SIGN */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleNextWord(); }}
                  disabled={activeWords.length === 0}
                  className={`flex-1 w-full py-4 px-8 rounded-xl font-black text-xs uppercase tracking-wider flex flex-col items-center justify-center gap-1 transition-all relative overflow-hidden select-none active:scale-[0.98] ${
                    activeWords.length > 0
                      ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 cursor-pointer shadow-lg shadow-amber-500/15'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                  id="giant-next-button"
                >
                  <div className="flex items-center gap-2">
                    <span>واژه بعدی</span>
                    <ChevronLeft className="w-4 h-4 mr-0.5" />
                  </div>
                  <span className="text-[9px] opacity-75 font-normal font-mono">کلید Space کیبورد</span>
                </button>

                {/* Next Button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleNextWord(); }}
                  disabled={activeWords.length === 0}
                  className="w-full sm:w-auto px-5 py-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl flex items-center justify-center transition-all cursor-pointer text-slate-300 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                  title="کلمه بعدی"
                >
                  <span className="sm:hidden text-xs font-bold">واژه بعدی</span>
                  <ChevronLeft className="w-5 h-5 mr-1" />
                </button>
              </div>

              {/* Combined Controls Directly Under Cylinder Practice: Auto Play + Quiz Mode + Auto Pronounce */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 p-3 bg-slate-950/40 rounded-2xl border border-slate-900/80">
                {/* Auto Play Toggler */}
                <button
                  type="button"
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, autoPlay: !prev.autoPlay }));
                    triggerTickAudio();
                  }}
                  className={`w-full sm:w-auto px-4 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    settings.autoPlay
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                  title="فعال/غیرفعال‌سازی چرخش خودکار واژه"
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${settings.autoPlay ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                  <span>{settings.autoPlay ? 'توقف چرخش خودکار واژه' : 'شروع چرخش خودکار واژه'}</span>
                </button>

                {/* Quiz Mode Toggler */}
                <button
                  type="button"
                  onClick={() => {
                    setQuizMode((prev) => !prev);
                    triggerTickAudio();
                  }}
                  className={`w-full sm:w-auto px-4 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    quizMode
                      ? 'bg-amber-500/15 text-amber-400 border-amber-500/40 hover:bg-amber-500/25 shadow-sm shadow-amber-500/5'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                  id="quiz-mode-toggle-btn"
                  title="فعال/غیرفعال‌سازی حالت آزمون و خودارزیابی ذهنی"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${quizMode ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`} />
                  <span>{quizMode ? 'غیرفعال‌سازی آزمون ذهنی' : 'حالت آزمون (حفظ واژه) 🧠'}</span>
                </button>

                {/* Auto Pronounce (Real TTS) Toggler */}
                <button
                  type="button"
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, autoPronounce: !prev.autoPronounce }));
                    triggerTickAudio();
                  }}
                  className={`w-full sm:w-auto px-4 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                    settings.autoPronounce
                      ? 'bg-rose-500/15 text-rose-400 border-rose-500/40 hover:bg-rose-500/25 shadow-sm shadow-rose-500/5'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                  title="تلفظ خودکار صوتی (Real TTS) همگام با چرخش استوانه"
                >
                  <Volume2 className={`w-3.5 h-3.5 ${settings.autoPronounce ? 'text-rose-400 animate-pulse' : 'text-slate-500'}`} />
                  <span>{settings.autoPronounce ? 'تلفظ خودکار: روشن 🔊' : 'تلفظ خودکار: خاموش 🔇'}</span>
                </button>

                {settings.autoPlay && !quizMode && (
                  <span className="text-[10px] text-slate-500 font-mono hidden md:inline">
                    ({settings.displaySpeedMs}ms)
                  </span>
                )}
              </div>

            </div>
          </div>

          {/* DIFFICULT / FORGOTTEN WORDS COLUMN */}
          <div className="bg-slate-900/40 p-5 rounded-3xl border border-slate-800/80 flex flex-col gap-3" id="difficult-words-column-panel">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center text-xs text-rose-400">❌</span>
                <h3 className="text-xs font-black text-rose-400">لغات نیاز به تمرین مجدد (فراموش شده)</h3>
                <span className="bg-rose-500/15 text-rose-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono">
                  {difficultWordIds.length}
                </span>
              </div>
              
              {difficultWordIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearDifficult}
                  className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 hover:text-rose-300 text-[10px] font-bold px-2.5 py-1 rounded-lg transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                  title="پاک کردن تمام لغات این ستون"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف کل ستون</span>
                </button>
              )}
            </div>

            {/* List of difficult words */}
            {difficultWordIds.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                <p className="font-bold text-slate-400">ستون لغات فراموش شده خالی است.</p>
                <p className="text-[10px] text-slate-600 mt-1.5 leading-relaxed">در حالت امتحان، اگر معنی کلمه‌ای را بلد نبودید، کلید <kbd className="bg-slate-950 px-1 py-0.5 rounded text-slate-400 text-[9px] font-mono">Shift</kbd> کیبورد را بزنید یا دکمه «این واژه رو بلد نبودم» را کلیک کنید تا به این ستون اضافه شود.</p>
              </div>
            ) : (
              <div className="max-h-56 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
                {difficultWordIds.map((id) => {
                  const pair = words.find(w => w.id === id);
                  if (!pair) return null;
                  return (
                    <div 
                      key={id} 
                      className="flex items-center justify-between p-2.5 bg-slate-950/60 hover:bg-slate-950 border border-slate-900/60 hover:border-slate-800 rounded-xl transition-all text-xs group"
                    >
                      {/* Left: Word in German & Iranian with quick speakers */}
                      <div className="flex items-center gap-3">
                        {/* Word content clickable to load onto cylinder */}
                        <div 
                          className="cursor-pointer hover:text-amber-400 transition-colors flex items-center gap-2"
                          onClick={() => {
                            // Find index of this word in activeWords
                            const activeIdx = activeWords.findIndex(w => w.id === id);
                            if (activeIdx !== -1) {
                              setCurrentIndex(activeIdx);
                              setIsFlipped(false);
                              triggerTickAudio(1.1);
                            } else {
                              // If it's not active right now or doesn't match selectedCategory, switch to 'همه دسته‌ها'
                              setSelectedCategory('همه دسته‌ها');
                              const globalIdx = words.filter(w => w.active).findIndex(w => w.id === id);
                              if (globalIdx !== -1) {
                                setCurrentIndex(globalIdx);
                                setIsFlipped(false);
                                triggerTickAudio(1.1);
                              }
                            }
                          }}
                          title="نمایش این کلمه روی استوانه اصلی جهت تمرین دوباره"
                        >
                          <span className="font-bold text-slate-200 group-hover:text-amber-400 font-mono">{pair.word}</span>
                          <span className="text-slate-600 font-mono text-[10px]">/</span>
                          <span className="text-slate-400 text-right">{pair.translation}</span>
                        </div>
                      </div>

                      {/* Right: Speaker triggers and delete */}
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => speakWord(pair.word, 'de')}
                          className="p-1 rounded bg-slate-900 border border-slate-800/80 text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                          title="تلفظ آلمانی"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopySingleDifficult(id)}
                          className={`p-1 rounded border transition-colors cursor-pointer ${
                            copiedId === id 
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                              : 'bg-slate-900 border-slate-800/80 text-amber-400 hover:text-amber-300 hover:bg-slate-800'
                          }`}
                          title="کپی این واژه"
                        >
                          {copiedId === id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFromDifficult(id)}
                          className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition-colors cursor-pointer"
                          title="حذف از این ستون"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Action Bar for Copying */}
            {difficultWordIds.length > 0 && (
              <div className="mt-2.5 pt-3 border-t border-slate-800 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handleCopyDifficultAll}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer border ${
                      copiedAll 
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400' 
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300 hover:text-slate-200'
                    }`}
                    title="کپی کردن تمام لغات این ستون به کلیپ‌بورد"
                  >
                    {copiedAll ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400 animate-bounce" />
                        <span>تمام لغات کپی شدند! ✅</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-amber-400" />
                        <span>کپی گروهی تمام لغات 📋</span>
                      </>
                    )}
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => {
                      setShowCopyArea(!showCopyArea);
                      triggerTickAudio(1.1);
                    }}
                    className={`mr-2 px-3 py-2 rounded-xl text-[11px] font-bold transition-all border cursor-pointer ${
                      showCopyArea 
                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' 
                        : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:text-slate-300'
                    }`}
                  >
                    {showCopyArea ? 'بستن باکس متن ✖' : 'نمایش متن 📄'}
                  </button>
                </div>

                {showCopyArea && (
                  <div className="mt-1 animate-fade-in space-y-1.5">
                    <label className="text-[10px] text-slate-500 font-bold block">
                      متن لغات (می‌توانید کپی کنید یا ویرایش کنید و با خود ببرید):
                    </label>
                    <textarea
                      readOnly
                      onClick={(e) => {
                        (e.target as HTMLTextAreaElement).select();
                      }}
                      className="w-full h-32 p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 font-mono focus:outline-none focus:border-amber-500/50 custom-scrollbar resize-none text-left"
                      dir="ltr"
                      value={difficultWordIds
                        .map(id => {
                          const p = words.find(w => w.id === id);
                          return p ? `${p.word} - ${p.translation}` : '';
                        })
                        .filter(Boolean)
                        .join('\n')}
                      title="کلیک کنید تا کل متن انتخاب شود"
                    />
                    <p className="text-[9px] text-slate-500 leading-relaxed text-center">
                      💡 برای انتخاب کل متن و کپی سریع، روی کادر بالا کلیک کنید. سپس می‌توانید آن را در بخش «بارگذاری دسته جمعی» همین برنامه مجدداً بارگذاری کنید!
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: MANAGEMENT TABS & OPTIONS PANEL (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6" id="management-tabs-column">
          
          {/* CONTROL TABS NAVIGATION */}
          <div className="flex bg-slate-900/50 p-1.5 rounded-2xl border border-slate-800">
            <button
              onClick={() => {
                setActiveTab('settings');
                triggerTickAudio();
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>تنظیمات و پوسته</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('import');
                triggerTickAudio();
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'import'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Languages className="w-4 h-4" />
              <span>وارد کردن گروهی</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('list');
                triggerTickAudio();
              }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ListMusic className="w-4 h-4" />
              <span>لیست کلمات</span>
            </button>
          </div>

          {/* ACTIVE TAB VIEW CONTENT */}
          <div className="transition-all duration-150">
            {activeTab === 'settings' && (
              <SettingsPanel settings={settings} onUpdateSettings={handleUpdateSettings} />
            )}
            
            {activeTab === 'import' && (
              <BulkImport 
                onImport={handleBulkImport} 
                currentCount={words.length} 
                existingCategories={existingCategories}
              />
            )}
            
            {activeTab === 'list' && (
              <WordList
                words={words}
                onAddWord={handleAddWord}
                onToggleWord={handleToggleWord}
                onToggleAll={handleToggleAll}
                onDeleteWord={handleDeleteWord}
                onEditWord={handleEditWord}
                onClearAll={handleClearAllWords}
                existingCategories={existingCategories}
                onDownloadAudios={handleDownloadAudios}
              />
            )}
          </div>
        </div>
      </main>

      {/* COMPACT POLISHED FOOTER */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 mt-auto text-center text-[10px] text-slate-500">
        <div className="max-w-7xl w-full mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <span>کازینوی واژگان © 2026 - طراحی بومی جهت یادگیری سریع و جذاب لغات زبان خارجه</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>پردازش کلاینت</span>
            </span>
            <span>•</span>
            <span>بومی‌سازی بهینه</span>
          </div>
        </div>
      </footer>

      {/* FULLSCREEN CONCENTRATED STUDY OVERLAY */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-between p-6 sm:p-12 select-none overflow-hidden" id="fullscreen-cylinder-practice">
          
          {/* Top Bar inside Fullscreen */}
          <div className="w-full max-w-4xl flex items-center justify-between border-b border-slate-900 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 text-[10px] font-bold text-emerald-400 px-3 py-1 rounded-full animate-pulse">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                <span>حالت تمام‌صفحه</span>
              </span>
              
              {/* Category selector inside Fullscreen */}
              <div className="flex items-center gap-1 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 text-xs">
                <Filter className="w-3.5 h-3.5 text-amber-500" />
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentIndex(0);
                  }}
                  className="bg-transparent border-none text-[11px] text-slate-300 focus:outline-none cursor-pointer pr-1"
                >
                  <option value="همه دسته‌ها" className="bg-slate-950 text-slate-300">همه دسته‌ها ({words.length})</option>
                  {existingCategories.map((cat) => {
                    const count = words.filter(w => (w.category || 'عمومی') === cat).length;
                    return (
                      <option key={cat} value={cat} className="bg-slate-950 text-slate-300">
                        {cat} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <button
              onClick={() => setIsFullscreen(false)}
              className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
            >
              <Minimize2 className="w-4 h-4" />
              <span>خروج از تمام‌صفحه</span>
            </button>
          </div>

          {/* Centered Large 3D Cylinder Container */}
          <div className="flex-1 flex flex-col justify-center items-center w-full max-w-4xl my-6">
            <div 
              className="relative w-full bg-slate-900/20 hover:bg-slate-900/40 p-8 sm:p-12 rounded-3xl border border-slate-900/60 flex flex-col items-center group cursor-pointer transition-all duration-300"
              onClick={handleManualFlip}
              title="برای چرخاندن دستی کلیک کنید"
            >
              {/* Info Tips inside Fullscreen */}
              <div className="absolute top-4 left-6 text-[10px] text-slate-500 group-hover:text-amber-400 font-mono tracking-wider flex items-center gap-1.5 transition-colors">
                <span>کلیک روی استوانه جهت چرخش دستی 🔄</span>
              </div>

              {/* Speaker Pronunciation buttons with high speed switching (Fullscreen) */}
              <div className="absolute top-3.5 right-6 flex items-center gap-2 z-10" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => speakWord(visibleWord, 'de')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 text-rose-400 hover:text-rose-300 transition-all active:scale-95 text-xs flex items-center gap-1.5 font-mono font-bold"
                  title="تلفظ صوتی واقعی آلمانی 🇩🇪"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>DE</span>
                </button>
              </div>

              <Cylinder
                word={visibleWord}
                translation={visibleTranslation}
                isFlipped={isFlipped}
                isSpinning={false}
                theme={settings.cylinderTheme}
                customColor1={settings.customColor1}
                customColor2={settings.customColor2}
                fontSize={Math.max(42, settings.fontSize + 12)}
                fontFamily={settings.fontFamily}
                spinDurationMs={200}
              />

              {/* View side badge */}
              <div className="mt-4 text-xs font-medium text-slate-400 flex items-center gap-2">
                <span>نمای فعلی:</span>
                <span className={`font-bold px-3 py-1 rounded-full transition-all duration-300 ${isFlipped ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                  {isFlipped ? 'ترجمه فارسی 🇮🇷' : 'واژه آلمانی 🇩🇪'}
                </span>
              </div>

              {/* Dedicated button to open examples outside cylinder */}
              {currentExampleData && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation(); // Avoid triggering cylinder flip!
                    setIsExampleModalOpen(true);
                    triggerTickAudio(1.1);
                  }}
                  className="mt-4 px-4 py-2 bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/30 hover:border-amber-500/50 text-amber-400 hover:text-amber-300 rounded-xl text-[11px] font-bold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  <span>💡 مشاهده مثال‌ها و جملات نمونه</span>
                </button>
              )}

              {/* Quiz Mode Help Banner in Fullscreen */}
              {quizMode && (
                <div className="w-full text-center py-2 px-3 bg-amber-500/5 border border-amber-500/10 rounded-xl mt-4 text-[11px] text-amber-400/90 flex items-center justify-center gap-1.5 animate-pulse">
                  <span>🧠</span>
                  <span>معنی را در ذهن حدس بزنید، سپس روی استوانه کلیک کنید تا پاسخ نمایان شود!</span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Control buttons and Space Instruction */}
          <div className="w-full max-w-2xl flex flex-col items-center gap-4 border-t border-slate-900 pt-6">
            
            {/* Quick Toggle Controls Row (Auto-play, Quiz mode, Auto Pronounce) inside Fullscreen */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full bg-slate-950/40 p-3 rounded-2xl border border-slate-900">
              {/* Auto Play Toggler inside Fullscreen */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSettings((prev) => ({ ...prev, autoPlay: !prev.autoPlay }));
                  triggerTickAudio();
                }}
                className={`w-full sm:w-auto px-4 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                  settings.autoPlay
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                }`}
                title="فعال/غیرفعال‌سازی چرخش خودکار واژه"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${settings.autoPlay ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                <span>{settings.autoPlay ? 'توقف چرخش خودکار واژه' : 'شروع چرخش خودکار واژه'}</span>
              </button>

              {/* Quiz Mode Toggler inside Fullscreen */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setQuizMode((prev) => !prev);
                  triggerTickAudio();
                }}
                className={`w-full sm:w-auto px-4 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                  quizMode
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/40 hover:bg-amber-500/25 shadow-sm shadow-amber-500/5'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                }`}
                title="فعال/غیرفعال‌سازی حالت آزمون ذهنی"
              >
                <Sparkles className={`w-3.5 h-3.5 ${quizMode ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`} />
                <span>{quizMode ? 'غیرفعال‌سازی آزمون ذهنی' : 'حالت آزمون (حفظ واژه) 🧠'}</span>
              </button>

              {/* Auto Pronounce (Real TTS) Toggler inside Fullscreen */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSettings((prev) => ({ ...prev, autoPronounce: !prev.autoPronounce }));
                  triggerTickAudio();
                }}
                className={`w-full sm:w-auto px-4 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                  settings.autoPronounce
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/40 hover:bg-rose-500/25 shadow-sm shadow-rose-500/5'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                }`}
                title="تلفظ خودکار صوتی (Real TTS) همگام با چرخش استوانه"
              >
                <Volume2 className={`w-3.5 h-3.5 ${settings.autoPronounce ? 'text-rose-400 animate-pulse' : 'text-slate-500'}`} />
                <span>{settings.autoPronounce ? 'تلفظ خودکار: روشن 🔊' : 'تلفظ خودکار: خاموش 🔇'}</span>
              </button>

              {settings.autoPlay && !quizMode && (
                <span className="text-[10px] text-slate-500 font-mono hidden md:inline">
                  ({settings.displaySpeedMs}ms)
                </span>
              )}
            </div>

            {/* Fullscreen Quiz Mode "I don't know" quick feedback button */}
            {quizMode && activeWords.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleMarkDifficult();
                }}
                className="w-full py-4 px-4 bg-rose-500/10 hover:bg-rose-500/15 border-2 border-dashed border-rose-500/30 hover:border-rose-500/50 text-rose-400 hover:text-rose-300 rounded-xl font-bold text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-rose-500/5"
                title="نشانه‌گذاری کلمه فعلی به عنوان دشوار/فراموش شده (کلید Shift کیبورد)"
              >
                <span className="text-sm">❌</span>
                <span>این واژه رو بلد نبودم (کلید Shift کیبورد)</span>
              </button>
            )}

            <div className="flex items-center gap-4 w-full">
              {/* Prev Button */}
              <button
                onClick={(e) => { e.stopPropagation(); handlePrevWord(); }}
                disabled={activeWords.length === 0}
                className="px-6 py-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl flex items-center justify-center transition-all cursor-pointer text-slate-300 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                title="کلمه قبلی"
              >
                <ChevronRight className="w-5 h-5 ml-1" />
                <span className="text-xs font-bold hidden sm:inline">واژه قبلی</span>
              </button>

              {/* The Spacebar next button */}
              <button
                onClick={(e) => { e.stopPropagation(); handleNextWord(); }}
                disabled={activeWords.length === 0}
                className={`flex-1 py-4 px-8 rounded-xl font-black text-sm uppercase tracking-wider flex flex-col items-center justify-center gap-1 transition-all relative overflow-hidden select-none active:scale-[0.98] ${
                  activeWords.length > 0
                    ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 cursor-pointer shadow-lg shadow-amber-500/15'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>واژه بعدی</span>
                  <ChevronLeft className="w-4 h-4 mr-0.5" />
                </div>
                <span className="text-[10px] opacity-80 font-normal font-mono">کلید Space کیبورد</span>
              </button>

              {/* Next Button */}
              <button
                onClick={(e) => { e.stopPropagation(); handleNextWord(); }}
                disabled={activeWords.length === 0}
                className="px-6 py-4 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl flex items-center justify-center transition-all cursor-pointer text-slate-300 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                title="کلمه بعدی"
              >
                <span className="text-xs font-bold hidden sm:inline">واژه بعدی</span>
                <ChevronLeft className="w-5 h-5 mr-1" />
              </button>
            </div>

            {/* Quick Speed Status & Esc Notification */}
            <div className="flex items-center justify-between w-full text-slate-500 text-[10px] font-mono px-2 text-right">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>دسته فعال: <b className="text-slate-300">{selectedCategory}</b></span>
              </span>
              <span>واژه {activeWords.length > 0 ? currentIndex + 1 : 0} از {activeWords.length}</span>
              <span>کلید ESC برای خروج از تمام‌صفحه</span>
            </div>
          </div>
        </div>
      )}

      {/* BEAUTIFUL EXAMPLES LIGHTBOX MODAL */}
      {isExampleModalOpen && currentExampleData && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setIsExampleModalOpen(false)}>
          <div 
            className="bg-slate-900 border-2 border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/50" dir="rtl">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-400 animate-pulse" />
                <h3 className="text-sm font-black text-slate-200">مثال‌ها و جملات نمونه</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsExampleModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 transition-colors p-1 bg-slate-800 hover:bg-slate-750 rounded-lg text-xs cursor-pointer px-2.5 py-1 font-bold"
              >
                بستن ✕
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-6 overflow-y-auto space-y-5 text-right flex-1" dir="rtl">
              {currentExampleData.wordExample && (
                <div className="space-y-2 bg-slate-950/50 p-4 rounded-2xl border border-slate-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                      <span>🇩🇪</span>
                      <span>مثال آلمانی (Beispiel):</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => speakWord(currentExampleData.wordExample, 'de', true)}
                      className="p-1.5 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-rose-400 hover:text-rose-300 transition-all active:scale-95 text-[10px] flex items-center gap-1.5 font-mono font-bold cursor-pointer"
                      title="تلفظ صوتی مثال آلمانی 🔊"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>تلفظ صوتی</span>
                    </button>
                  </div>
                  <p className="text-sm sm:text-base text-slate-200 font-mono text-left leading-relaxed break-words pt-1" dir="ltr">
                    {currentExampleData.wordExample}
                  </p>
                </div>
              )}

              {currentExampleData.transExample && (
                <div className="space-y-2 bg-slate-950/50 p-4 rounded-2xl border border-slate-800/80">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <span>🇮🇷</span>
                    <span>ترجمه مثال به فارسی:</span>
                  </span>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed break-words pt-1 font-medium" dir="rtl">
                    {currentExampleData.transExample}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-950/30 border-t border-slate-800 text-center text-[10px] text-slate-500">
              واژه فعلی: <span className="font-mono text-slate-400">{visibleWord}</span>
            </div>
          </div>
        </div>
      )}

      {/* BEAUTIFUL DOWNLOAD PROGRESS OVERLAY */}
      {downloadProgress && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border-2 border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto text-amber-400 animate-bounce">
              <Download className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black text-slate-200">در حال دریافت صوتی واژگان آلمانی</h3>
              <p className="text-xs text-slate-400">لطفاً صبر کنید، فایل‌ها یکی‌یکی دانلود خواهند شد.</p>
            </div>

            {/* Progress status */}
            <div className="flex justify-between items-center text-xs text-slate-400 font-mono px-1">
              <span>درصد: {Math.round((downloadProgress.current / downloadProgress.total) * 100)}%</span>
              <span>{downloadProgress.current} از {downloadProgress.total} واژه</span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
              <div 
                className="bg-gradient-to-r from-amber-500 to-yellow-400 h-full transition-all duration-300"
                style={{ width: `${(downloadProgress.current / downloadProgress.total) * 100}%` }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                downloadCancelRef.current = true;
                setDownloadProgress(null);
                triggerTickAudio(0.7);
              }}
              className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              لغو عملیات دانلود
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
