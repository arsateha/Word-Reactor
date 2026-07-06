import React, { useState, useEffect } from 'react';
import { WordPair } from '../types';
import { Plus, Check, AlertCircle, RefreshCw, Trash2, HelpCircle, Info, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';

interface BulkImportProps {
  onImport: (newPairs: Omit<WordPair, 'id' | 'active'>[], append: boolean) => void;
  currentCount: number;
  existingCategories: string[];
}

export default function BulkImport({ onImport, currentCount, existingCategories }: BulkImportProps) {
  const [inputText, setInputText] = useState('');
  const [parsedPairs, setParsedPairs] = useState<{ word: string; translation: string }[]>([]);
  const [delimiter, setDelimiter] = useState<'auto' | ':' | '-' | '=' | 'tab'>('auto');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(true);

  // Category selection states
  const [categoryOption, setCategoryOption] = useState<'existing' | 'new'>('existing');
  const [chosenExistingCategory, setChosenExistingCategory] = useState('عمومی');
  const [newCategoryName, setNewCategoryName] = useState('');

  const sampleData = `Hallo > Hallo! Wie geht es dir? : سلام > سلام! چطور هستی؟
Tschüss > Tschüss, bis morgen! : خداحافظ > خداحافظ، تا فردا!
Danke > Vielen Dank für Ihre Hilfe : سپاسگزارم > بسیار سپاسگزارم برای کمک شما
haben > Ich habe zwei Katzen : داشتن > من دو تا گربه دارم
Freundschaft > Eine wahre Freundschaft ist selten : دوستی > یک دوستی واقعی کمیاب است`;

  // Parse input text in real time
  useEffect(() => {
    if (!inputText.trim()) {
      setParsedPairs([]);
      setError(null);
      return;
    }

    const lines = inputText.split('\n');
    const pairs: { word: string; translation: string }[] = [];
    let hasInvalidLine = false;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return; // skip empty lines

      // Determine delimiter
      let splitChar = ':';
      if (delimiter === 'auto') {
        if (trimmed.includes(':')) splitChar = ':';
        else if (trimmed.includes('-')) splitChar = '-';
        else if (trimmed.includes('=')) splitChar = '=';
        else if (trimmed.includes('\t')) splitChar = '\t';
      } else {
        splitChar = delimiter === 'tab' ? '\t' : delimiter;
      }

      const parts = trimmed.split(splitChar);
      if (parts.length >= 2) {
        const word = parts[0].trim();
        const translation = parts.slice(1).join(splitChar).trim();
        if (word && translation) {
          pairs.push({ word, translation });
        } else {
          hasInvalidLine = true;
        }
      } else {
        hasInvalidLine = true;
      }
    });

    setParsedPairs(pairs);
    if (hasInvalidLine && pairs.length === 0) {
      setError('فرمت وارد شده صحیح نیست. لطفاً هر کلمه و معنی را با دونقطه (:) یا خط فاصله (-) جدا کنید.');
    } else {
      setError(null);
    }
  }, [inputText, delimiter]);

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedPairs.length === 0) return;

    const finalCategory = categoryOption === 'new' && newCategoryName.trim()
      ? newCategoryName.trim()
      : chosenExistingCategory;

    const withCategory = parsedPairs.map(p => ({
      ...p,
      category: finalCategory || 'عمومی'
    }));

    onImport(withCategory, importMode === 'append');
    setInputText('');
    setParsedPairs([]);
    setNewCategoryName('');
  };

  const loadSample = () => {
    setInputText(sampleData);
  };

  return (
    <div className="bg-slate-900/40 backdrop-blur-md rounded-2xl p-5 border border-slate-800" id="bulk-import-container">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
        <h3 className="text-md font-bold text-slate-200 flex items-center gap-2">
          <Plus className="w-5 h-5 text-emerald-400" />
          <span>افزودن دسته‌جمعی کلمات (Bulk Import)</span>
        </h3>
        <button
          type="button"
          onClick={loadSample}
          className="text-xs text-amber-400 hover:text-amber-300 transition-colors py-1 px-2.5 rounded bg-amber-500/10 border border-amber-500/20"
        >
          بارگذاری نمونه آزمایشی
        </button>
      </div>

      <form onSubmit={handleImportSubmit} className="space-y-4">
        {/* Interactive Step-by-Step Guide Accordion */}
        <div className="bg-slate-950/60 rounded-xl border border-slate-900/80 overflow-hidden mb-3">
          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-slate-300 hover:text-white transition-all text-xs font-bold cursor-pointer select-none bg-slate-950/90"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>📚 راهنمای گام‌به‌گام و نمونه‌های ورود جملات و مثال</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-500">
              <span>{showHelp ? 'بستن راهنما' : 'مشاهده راهنما'}</span>
              {showHelp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </div>
          </button>

          {showHelp && (
            <div className="p-3.5 border-t border-slate-900/80 space-y-3 text-right text-xs leading-relaxed text-slate-300" dir="rtl">
              <p className="text-[11px] text-slate-400">
                شما می‌توانید در این بخش کلمات خود را به همراه <strong>جملات نمونه و ترجمه فارسی مثال‌ها</strong> وارد کنید تا در کارت‌ها نمایش داده شوند.
              </p>
              
              <div className="space-y-2 bg-slate-900/40 p-2.5 rounded-lg border border-slate-900">
                <span className="text-[11px] font-bold text-amber-400 block">⚡ فرمول طلایی درج کلمه + جمله نمونه:</span>
                <code className="block bg-slate-950 p-2 rounded text-center text-[10px] text-rose-300 font-mono" dir="ltr">
                  کلمه آلمانی &gt; مثال آلمانی : معنی فارسی &gt; معنی فارسی مثال
                </code>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-400 block">📌 ۳ نمونه استاندارد و کاربردی برای کپی کردن:</span>
                
                <div className="space-y-1 text-[10px] font-mono text-left bg-slate-950/80 p-2.5 rounded-lg border border-slate-900/60" dir="ltr">
                  <div className="text-slate-400 border-b border-slate-900/60 pb-1.5 mb-1.5 flex justify-between items-center" dir="rtl">
                    <span className="text-rose-400">مثال ۱ (فعل داشتن):</span>
                    <button
                      type="button"
                      onClick={() => {
                        setInputText(prev => prev + (prev ? '\n' : '') + 'haben > Ich habe ein Buch : داشتن > من یک کتاب دارم');
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[9px] text-slate-300 cursor-pointer"
                    >
                      ➕ افزودن به کادر بالا
                    </button>
                  </div>
                  haben &gt; Ich habe ein Buch : داشتن &gt; من یک کتاب دارم
                </div>

                <div className="space-y-1 text-[10px] font-mono text-left bg-slate-950/80 p-2.5 rounded-lg border border-slate-900/60" dir="ltr">
                  <div className="text-slate-400 border-b border-slate-900/60 pb-1.5 mb-1.5 flex justify-between items-center" dir="rtl">
                    <span className="text-rose-400">مثال ۲ (جمله احوال‌پرسی):</span>
                    <button
                      type="button"
                      onClick={() => {
                        setInputText(prev => prev + (prev ? '\n' : '') + 'Wie geht es dir? > Wie geht es dir heute? : چطوری؟ > امروز چطوری؟');
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[9px] text-slate-300 cursor-pointer"
                    >
                      ➕ افزودن به کادر بالا
                    </button>
                  </div>
                  Wie geht es dir? &gt; Wie geht es dir heute? : چطوری؟ &gt; امروز چطوری؟
                </div>

                <div className="space-y-1 text-[10px] font-mono text-left bg-slate-950/80 p-2.5 rounded-lg border border-slate-900/60" dir="ltr">
                  <div className="text-slate-400 border-b border-slate-900/60 pb-1.5 mb-1.5 flex justify-between items-center" dir="rtl">
                    <span className="text-rose-400">مثال ۳ (بدون مثال، فقط کلمه ساده):</span>
                    <button
                      type="button"
                      onClick={() => {
                        setInputText(prev => prev + (prev ? '\n' : '') + 'Arbeit : کار (شغل)');
                      }}
                      className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[9px] text-slate-300 cursor-pointer"
                    >
                      ➕ افزودن به کادر بالا
                    </button>
                  </div>
                  Arbeit : کار (شغل)
                </div>
              </div>

              <div className="text-[10px] text-slate-400 flex items-start gap-1.5 pt-1">
                <span>💡</span>
                <span>
                  <strong>نکته:</strong> برای آزمایش سریع کلیک بر روی دکمه <span className="text-amber-400 font-bold">«بارگذاری نمونه آزمایشی»</span> بالا نمونه کاملی از جملات همراه با مثال‌ها را در کادر متنی درج خواهد کرد.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Text Input */}
        <div className="relative">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="مثال:&#10;Hallo : سلام&#10;Tschüss : خداحافظ"
            className="w-full h-36 bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono resize-y leading-relaxed dir-auto"
            id="bulk-import-textarea"
          />
        </div>

        {/* Category Selector Block */}
        <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/60 space-y-3">
          <label className="text-xs font-bold text-slate-300 block">دسته‌بندی لغات وارد شده (گروه‌بندی):</label>
          <div className="flex items-center gap-5 text-xs">
            <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
              <input
                type="radio"
                name="bulkCategoryOpt"
                checked={categoryOption === 'existing'}
                onChange={() => setCategoryOption('existing')}
                className="accent-emerald-400 w-3.5 h-3.5 cursor-pointer"
              />
              <span>دسته موجود</span>
            </label>
            <label className="flex items-center gap-2 text-slate-400 cursor-pointer">
              <input
                type="radio"
                name="bulkCategoryOpt"
                checked={categoryOption === 'new'}
                onChange={() => setCategoryOption('new')}
                className="accent-emerald-400 w-3.5 h-3.5 cursor-pointer"
              />
              <span>➕ ایجاد دسته جدید</span>
            </label>
          </div>

          {categoryOption === 'existing' ? (
            <select
              value={chosenExistingCategory}
              onChange={(e) => setChosenExistingCategory(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              {existingCategories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="مثال: واژگان درس ۳، اصطلاحات سفر و..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
          )}
        </div>

        {/* Settings row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {/* Delimiter Selection */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">جداکننده کلمات:</label>
            <div className="grid grid-cols-5 gap-1 bg-slate-950/60 p-1 rounded-lg border border-slate-800">
              {(['auto', ':', '-', '=', 'tab'] as const).map((delim) => (
                <button
                  key={delim}
                  type="button"
                  onClick={() => setDelimiter(delim)}
                  className={`py-1 rounded text-center transition-all ${
                    delimiter === delim
                      ? 'bg-slate-800 text-emerald-400 font-bold'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {delim === 'auto' ? 'خودکار' : delim === 'tab' ? 'تب' : delim}
                </button>
              ))}
            </div>
          </div>

          {/* Import Mode Selection */}
          <div className="space-y-1.5">
            <label className="text-slate-400 font-medium">نحوه افزودن به بانک کلمات:</label>
            <div className="grid grid-cols-2 gap-1 bg-slate-950/60 p-1 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setImportMode('append')}
                className={`py-1 rounded text-center transition-all ${
                  importMode === 'append'
                    ? 'bg-emerald-600 text-white font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                اضافه شدن به لیست ({currentCount})
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`py-1 rounded text-center transition-all ${
                  importMode === 'replace'
                    ? 'bg-red-950/60 text-red-400 border border-red-900/30 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                جایگزینی کل لیست
              </button>
            </div>
          </div>
        </div>

        {/* Errors or Previews */}
        {error && (
          <div className="flex items-start gap-2 text-xs text-rose-400 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {parsedPairs.length > 0 && (
          <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800 max-h-40 overflow-y-auto">
            <div className="text-[11px] font-bold text-emerald-400 mb-2 flex items-center justify-between sticky top-0 bg-slate-950/90 py-1 border-b border-slate-800/60">
              <span>پیش‌نمایش کلمات شناسایی شده ({parsedPairs.length} جفت):</span>
              <span className="text-slate-500 font-mono">آماده وارد کردن</span>
            </div>
            <table className="w-full text-xs text-right">
              <thead>
                <tr className="text-slate-500 border-b border-slate-800/40">
                  <th className="pb-1 font-medium pl-2">کلمه اصلی</th>
                  <th className="pb-1 font-medium text-left pr-2">معنی / ترجمه</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/20">
                {parsedPairs.slice(0, 20).map((pair, idx) => (
                  <tr key={idx} className="text-slate-300">
                    <td className="py-1.5 pl-2 font-mono break-all">{pair.word}</td>
                    <td className="py-1.5 text-left pr-2 break-all dir-auto">{pair.translation}</td>
                  </tr>
                ))}
                {parsedPairs.length > 20 && (
                  <tr>
                    <td colSpan={2} className="py-2 text-center text-[10px] text-slate-500 italic">
                      و {parsedPairs.length - 20} کلمه دیگر...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={parsedPairs.length === 0}
          className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
            parsedPairs.length > 0
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-slate-950 hover:from-emerald-400 hover:to-teal-500 cursor-pointer shadow-lg shadow-emerald-500/10 active:scale-[0.98]'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
          id="bulk-import-submit-btn"
        >
          <Check className="w-5 h-5" />
          <span>تایید و وارد کردن {parsedPairs.length > 0 ? `${parsedPairs.length} کلمه` : 'کلمات'}</span>
        </button>
      </form>
    </div>
  );
}
