import React, { useState } from 'react';
import { WordPair } from '../types';
import { Search, Plus, Trash2, Edit2, Check, X, ToggleLeft, ToggleRight, Info, Download } from 'lucide-react';

interface WordListProps {
  words: WordPair[];
  onAddWord: (word: string, translation: string, category: string) => void;
  onToggleWord: (id: string) => void;
  onToggleAll: (active: boolean) => void;
  onDeleteWord: (id: string) => void;
  onEditWord: (id: string, updatedWord: string, updatedTranslation: string, updatedCategory: string) => void;
  onClearAll: () => void;
  existingCategories: string[];
  onDownloadAudios?: () => void;
}

export default function WordList({
  words,
  onAddWord,
  onToggleWord,
  onToggleAll,
  onDeleteWord,
  onEditWord,
  onClearAll,
  existingCategories,
  onDownloadAudios,
}: WordListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [newWord, setNewWord] = useState('');
  const [newTranslation, setNewTranslation] = useState('');
  const [newCategoryOpt, setNewCategoryOpt] = useState('existing');
  const [chosenCategory, setChosenCategory] = useState('عمومی');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  
  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editWordText, setEditWordText] = useState('');
  const [editTranslationText, setEditTranslationText] = useState('');
  const [editCategoryText, setEditCategoryText] = useState('');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWord.trim() || !newTranslation.trim()) return;

    const finalCategory = newCategoryOpt === 'new' && customCategoryInput.trim()
      ? customCategoryInput.trim()
      : chosenCategory;

    onAddWord(newWord.trim(), newTranslation.trim(), finalCategory || 'عمومی');
    setNewWord('');
    setNewTranslation('');
    setCustomCategoryInput('');
    setNewCategoryOpt('existing');
  };

  const startEditing = (pair: WordPair) => {
    setEditingId(pair.id);
    setEditWordText(pair.word);
    setEditTranslationText(pair.translation);
    setEditCategoryText(pair.category || 'عمومی');
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const saveEditing = (id: string) => {
    if (!editWordText.trim() || !editTranslationText.trim()) return;
    onEditWord(id, editWordText.trim(), editTranslationText.trim(), editCategoryText.trim() || 'عمومی');
    setEditingId(null);
  };

  // Filter words based on search
  const filteredWords = words.filter(
    (w) =>
      w.word.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.translation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeCount = words.filter((w) => w.active).length;

  return (
    <div className="bg-slate-900/40 backdrop-blur-md rounded-2xl p-5 border border-slate-800" id="word-list-manager">
      <h3 className="text-md font-bold text-slate-200 mb-4 pb-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span>بانک کلمات و مدیریت کارت‌ها</span>
          <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">
            {activeCount} از {words.length} فعال
          </span>
        </div>
        <div className="flex items-center gap-3">
          {words.length > 0 && onDownloadAudios && (
            <button
              type="button"
              onClick={onDownloadAudios}
              className="text-xs text-amber-400 hover:text-amber-300 transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
              title="دانلود فایل‌های صوتی آلمانی برای تمام واژه‌های فعال"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود صوتی لیست</span>
            </button>
          )}
          {words.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>پاک‌سازی کامل</span>
            </button>
          )}
        </div>
      </h3>

      {/* Add Single Word Inline Form */}
      <form onSubmit={handleAddSubmit} className="bg-slate-950/40 p-4 rounded-xl border border-slate-800/80 mb-5 space-y-3.5" id="add-single-word-form">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 block">واژه آلمانی (اصلی)</span>
            <input
              type="text"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="کلمه اصلی (مثلاً: Hallo)"
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-mono"
              id="add-word-input"
            />
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500 block">معنی فارسی (ترجمه)</span>
            <input
              type="text"
              value={newTranslation}
              onChange={(e) => setNewTranslation(e.target.value)}
              placeholder="معنی فارسی (مثلاً: سلام)"
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-right"
              id="add-translation-input"
            />
          </div>
        </div>

        {/* Micro-tip for examples */}
        <div className="text-[10px] text-slate-500 leading-relaxed bg-slate-950/30 p-2 rounded-xl border border-slate-900/40 flex items-start gap-1.5" dir="rtl">
          <span>💡</span>
          <span>
            می‌توانید برای هر کلمه یک مثال یا جمله کاربردی ثبت کنید! کافیست علامت <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-400 font-bold font-mono">&gt;</code> را بنویسید و بعد از آن جمله مثال را تایپ کنید. (مثال آلمانی: <code className="font-mono text-slate-400 text-[10px]">haben &gt; Ich habe ein Buch.</code> | مثال فارسی: <code className="text-slate-400 text-[10px]">داشتن &gt; من یک کتاب دارم.</code>)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-end gap-3 pt-1">
          {/* Category Selector inside add word */}
          <div className="flex-1 w-full space-y-1.5 text-right">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-500">دسته‌بندی (گروه‌بندی واژه)</span>
              <div className="flex gap-3 text-[10px] text-slate-400">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="singleCategoryOpt"
                    checked={newCategoryOpt === 'existing'}
                    onChange={() => setNewCategoryOpt('existing')}
                    className="accent-emerald-400 cursor-pointer w-3 h-3"
                  />
                  <span>دسته موجود</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="singleCategoryOpt"
                    checked={newCategoryOpt === 'new'}
                    onChange={() => setNewCategoryOpt('new')}
                    className="accent-emerald-400 cursor-pointer w-3 h-3"
                  />
                  <span>➕ دسته جدید</span>
                </label>
              </div>
            </div>

            {newCategoryOpt === 'existing' ? (
              <select
                value={chosenCategory}
                onChange={(e) => setChosenCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                {existingCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={customCategoryInput}
                onChange={(e) => setCustomCategoryInput(e.target.value)}
                placeholder="اسم این دسته را چی بذارم؟ (مثلاً: افعال حرکتی)"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                id="add-custom-category-input"
              />
            )}
          </div>

          <button
            type="submit"
            disabled={!newWord.trim() || !newTranslation.trim()}
            className={`w-full sm:w-auto px-6 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 py-2.5 transition-all h-9 ${
              newWord.trim() && newTranslation.trim()
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
            id="add-word-submit-btn"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن واژه</span>
          </button>
        </div>
      </form>

      {/* Search and Toggle Row */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4" id="search-and-toggle-row">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="جستجو در بین کلمات..."
            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl pl-3 pr-10 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-slate-700"
            id="search-words-input"
          />
        </div>

        {/* Global toggles */}
        {words.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleAll(true)}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-xl border border-slate-800 transition-colors"
            >
              فعال‌سازی همه
            </button>
            <button
              type="button"
              onClick={() => onToggleAll(false)}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-xl border border-slate-800 transition-colors"
            >
              غیرفعال کردن همه
            </button>
          </div>
        )}
      </div>

      {/* List Container */}
      <div className="bg-slate-950/40 rounded-xl border border-slate-800/80 overflow-hidden max-h-72 overflow-y-auto">
        {filteredWords.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2">
            <Info className="w-5 h-5 text-slate-600 animate-pulse" />
            {words.length === 0 ? (
              <span>لیست کلمات خالی است. کلمات خود را به صورت تکی یا دسته‌جمعی اضافه کنید.</span>
            ) : (
              <span>کلمه‌ای مطابق با جستجوی شما یافت نشد.</span>
            )}
          </div>
        ) : (
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-950/90 border-b border-slate-800 text-slate-500 font-medium sticky top-0 z-10">
                <th className="py-2.5 px-3 w-10 text-center">فعال</th>
                <th className="py-2.5 px-3">کلمه اصلی</th>
                <th className="py-2.5 px-3 text-left">معنی / ترجمه</th>
                <th className="py-2.5 px-3 text-center">دسته‌بندی</th>
                <th className="py-2.5 px-3 w-20 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {filteredWords.map((pair) => (
                <tr
                  key={pair.id}
                  className={`transition-colors duration-150 hover:bg-slate-900/40 ${
                    pair.active ? 'text-slate-200' : 'text-slate-500 bg-slate-950/20'
                  }`}
                  id={`word-row-${pair.id}`}
                >
                  {/* Active Toggle Checkbox */}
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => onToggleWord(pair.id)}
                      className="inline-flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                    >
                      {pair.active ? (
                        <ToggleRight className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <ToggleLeft className="w-6 h-6 text-slate-600" />
                      )}
                    </button>
                  </td>

                  {/* Inline Editing/Rendering Word */}
                  <td className="py-3 px-3 font-mono break-all max-w-[120px] sm:max-w-[160px]">
                    {editingId === pair.id ? (
                      <input
                        type="text"
                        value={editWordText}
                        onChange={(e) => setEditWordText(e.target.value)}
                        className="bg-slate-950 border border-emerald-500/50 rounded px-2 py-1 text-slate-100 font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500 w-full"
                        id={`edit-word-text-${pair.id}`}
                      />
                    ) : (
                      <span className={pair.active ? '' : 'line-through opacity-60'}>{pair.word}</span>
                    )}
                  </td>

                  {/* Inline Editing/Rendering Translation */}
                  <td className="py-3 px-3 text-left break-all max-w-[120px] sm:max-w-[160px] dir-auto">
                    {editingId === pair.id ? (
                      <input
                        type="text"
                        value={editTranslationText}
                        onChange={(e) => setEditTranslationText(e.target.value)}
                        className="bg-slate-950 border border-emerald-500/50 rounded px-2 py-1 text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-left w-full"
                        id={`edit-translation-text-${pair.id}`}
                      />
                    ) : (
                      <span className={pair.active ? '' : 'line-through opacity-60'}>{pair.translation}</span>
                    )}
                  </td>

                  {/* Inline Editing/Rendering Category */}
                  <td className="py-3 px-3 text-center">
                    {editingId === pair.id ? (
                      <input
                        type="text"
                        value={editCategoryText}
                        onChange={(e) => setEditCategoryText(e.target.value)}
                        className="bg-slate-950 border border-emerald-500/55 rounded px-2 py-1 text-slate-100 text-center focus:outline-none focus:ring-1 focus:ring-emerald-500 w-24 mx-auto"
                        id={`edit-category-text-${pair.id}`}
                      />
                    ) : (
                      <span className="inline-block bg-slate-900 border border-slate-800 text-amber-400 font-medium px-2 py-0.5 rounded text-[10px] shadow-sm">
                        {pair.category || 'عمومی'}
                      </span>
                    )}
                  </td>

                  {/* Action Buttons */}
                  <td className="py-3 px-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {editingId === pair.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => saveEditing(pair.id)}
                            className="p-1 hover:bg-emerald-500/10 rounded text-emerald-400 transition-colors"
                            title="ذخیره"
                            id={`save-edit-btn-${pair.id}`}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEditing}
                            className="p-1 hover:bg-rose-500/10 rounded text-rose-400 transition-colors"
                            title="انصراف"
                            id={`cancel-edit-btn-${pair.id}`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEditing(pair)}
                            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition-colors"
                            title="ویرایش"
                            id={`edit-btn-${pair.id}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteWord(pair.id)}
                            className="p-1 hover:bg-rose-500/10 rounded text-rose-400 hover:text-rose-300 transition-colors"
                            title="حذف"
                            id={`delete-btn-${pair.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      
      {words.length > 0 && activeCount === 0 && (
        <div className="mt-3 flex items-center gap-2 text-[11px] text-amber-400 bg-amber-500/5 p-2.5 rounded-lg border border-amber-500/10">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>هشدار: هیچ کلمه‌ای فعال نیست. برای چرخاندن استوانه‌ها حداقل باید یک کلمه فعال وجود داشته باشد.</span>
        </div>
      )}
    </div>
  );
}

interface AlertCircleProps {
  className?: string;
}

function AlertCircle({ className }: AlertCircleProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}
