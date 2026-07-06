import React from 'react';
import { AppSettings, CylinderTheme } from '../types';
import { Sliders, Volume2, VolumeX, Eye, Type, Palette, Play, Square, Info } from 'lucide-react';

interface SettingsPanelProps {
  settings: AppSettings;
  onUpdateSettings: (settings: Partial<AppSettings>) => void;
}

export default function SettingsPanel({ settings, onUpdateSettings }: SettingsPanelProps) {
  // Predefined beautiful fonts
  const fontFamilies = [
    { name: 'وزیرمتن (فارسی/لاتین)', value: '"Vazirmatn", sans-serif' },
    { name: 'تاجوال (فارسی/عربی)', value: '"Tajawal", sans-serif' },
    { name: 'لاله‌زار (ضخیم و فانتزی)', value: '"Lalezar", sans-serif' },
    { name: 'یکان‌باکس (فارسی مدرن)', value: '"Yekan Bakh", sans-serif' },
    { name: 'Inter (Sans-Serif)', value: '"Inter", sans-serif' },
    { name: 'Space Grotesk (Tech)', value: '"Space Grotesk", sans-serif' },
    { name: 'JetBrains Mono (کدنویسی)', value: '"JetBrains Mono", monospace' },
  ];

  // Presets themes
  const themes: { name: string; value: CylinderTheme; description: string }[] = [
    { name: 'کلاسیک (قرمز و سبز)', value: 'classic', description: 'مانند پیش‌فرض کاربر' },
    { name: 'نئون (صورتی و فیروزه‌ای)', value: 'neon', description: 'درخشان و مدرن' },
    { name: 'غروب آفتاب (نارنجی و بنفش)', value: 'sunset', description: 'گرم و چشم‌نواز' },
    { name: 'طلایی و زغالی', value: 'gold', description: 'حس لوکس کازینو' },
    { name: 'اقیانوس عمیق', value: 'ocean', description: 'ملایم و متمرکزکننده' },
    { name: 'رنگ دلخواه (سفارشی)', value: 'custom', description: 'رنگ‌های خود را انتخاب کنید' },
  ];

  return (
    <div className="bg-slate-900/40 backdrop-blur-md rounded-2xl p-5 border border-slate-800 space-y-6" id="settings-panel-container">
      <h3 className="text-md font-bold text-slate-200 pb-3 border-b border-slate-800 flex items-center gap-2">
        <Sliders className="w-5 h-5 text-indigo-400" />
        <span>تنظیمات و شخصی‌سازی استوانه‌ها</span>
      </h3>

      {/* AutoPlay & Display Speed */}
      <div className="space-y-3.5" id="settings-speed-section">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
            <Eye className="w-4 h-4 text-emerald-400" />
            <span>چرخش خودکار وجه‌ها (Auto Rotate)</span>
          </label>
          <button
            type="button"
            onClick={() => onUpdateSettings({ autoPlay: !settings.autoPlay })}
            className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              settings.autoPlay
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/10'
                : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-slate-200'
            }`}
          >
            {settings.autoPlay ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>در حال چرخش خودکار</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>فعال‌سازی چرخش خودکار</span>
              </>
            )}
          </button>
        </div>

        {/* Speed Slider */}
        <div className="space-y-1 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">سرعت تغییر چهره استوانه:</span>
            <span className="font-mono text-emerald-400 font-bold">{settings.displaySpeedMs} میلی‌ثانیه</span>
          </div>
          <input
            type="range"
            min="200"
            max="4000"
            step="50"
            value={settings.displaySpeedMs}
            onChange={(e) => onUpdateSettings({ displaySpeedMs: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400 focus:outline-none"
            id="display-speed-slider"
          />
          <div className="flex justify-between text-[10px] text-slate-600">
            <span>سریع‌تر (۲۰۰ms)</span>
            <span>ملایم‌تر (۴s)</span>
          </div>
        </div>
      </div>

      {/* Typography settings */}
      <div className="space-y-4" id="settings-font-section">
        <h4 className="text-xs font-bold text-slate-300 flex items-center gap-2">
          <Type className="w-4 h-4 text-cyan-400" />
          <span>تنظیم فونت و اندازه متن</span>
        </h4>

        {/* Font Family Selection */}
        <div className="space-y-1.5">
          <label className="text-[11px] text-slate-400">قلم / خانواده فونت:</label>
          <select
            value={settings.fontFamily}
            onChange={(e) => onUpdateSettings({ fontFamily: e.target.value })}
            className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-slate-700"
            id="font-family-select"
          >
            {fontFamilies.map((font) => (
              <option key={font.value} value={font.value}>
                {font.name}
              </option>
            ))}
          </select>
        </div>

        {/* Font Size Slider */}
        <div className="space-y-1 bg-slate-950/40 p-3 rounded-xl border border-slate-900">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">اندازه قلم کلمات داخل استوانه‌ها:</span>
            <span className="font-mono text-cyan-400 font-bold">{settings.fontSize}px</span>
          </div>
          <input
            type="range"
            min="18"
            max="48"
            step="1"
            value={settings.fontSize}
            onChange={(e) => onUpdateSettings({ fontSize: parseInt(e.target.value) })}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400 focus:outline-none"
            id="font-size-slider"
          />
          <div className="flex justify-between text-[10px] text-slate-600">
            <span>کوچک (۱۸px)</span>
            <span>بزرگ (۴۸px)</span>
          </div>
        </div>
      </div>

      {/* Sound Options */}
      <div className="space-y-3" id="settings-sound-section">
        <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/40 border border-slate-900">
          <div className="space-y-0.5">
            <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-indigo-400 animate-bounce" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              <span>صدای کلیک‌های مکانیکی</span>
            </label>
            <p className="text-[10px] text-slate-500 leading-relaxed">تولید صدای تیک چرخ‌دنده در هنگام چرخیدن استوانه‌ها</p>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none cursor-pointer ${
              settings.soundEnabled ? 'bg-indigo-500' : 'bg-slate-800'
            }`}
            id="sound-toggle-btn"
          >
            <div
              className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                settings.soundEnabled ? 'right-1' : 'right-6'
              }`}
            />
          </button>
        </div>

        {/* Auto Pronounce (Real TTS) Toggle */}
        <div className="space-y-2.5 p-3 rounded-xl bg-slate-950/40 border border-slate-900">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Volume2 className={`w-4 h-4 ${settings.autoPronounce ? 'text-rose-400 animate-pulse' : 'text-slate-500'}`} />
                <span>تلفظ صوتی هوشمند خودکار (Real TTS)</span>
              </label>
              <p className="text-[10px] text-slate-500 leading-relaxed">تلفظ خودکار کلمه اصلی (آلمانی) به صورت همگام در زمان چرخش استوانه</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ autoPronounce: !settings.autoPronounce })}
              className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none cursor-pointer ${
                settings.autoPronounce ? 'bg-rose-500' : 'bg-slate-800'
              }`}
              id="auto-pronounce-toggle-btn"
            >
              <div
                className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${
                  settings.autoPronounce ? 'right-1' : 'right-6'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Theme Selection */}
      <div className="space-y-3.5" id="settings-theme-section">
        <h4 className="text-xs font-bold text-slate-300 flex items-center gap-2">
          <Palette className="w-4 h-4 text-amber-400" />
          <span>پوسته و رنگ‌بندی چرخ‌ها</span>
        </h4>

        {/* Theme List Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          {themes.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => onUpdateSettings({ cylinderTheme: t.value })}
              className={`p-2.5 rounded-xl text-right transition-all border ${
                settings.cylinderTheme === t.value
                  ? 'bg-gradient-to-br from-indigo-950/80 to-indigo-900/60 border-indigo-500 text-indigo-200'
                  : 'bg-slate-950/30 border-slate-900 hover:border-slate-800 text-slate-400 hover:text-slate-300'
              }`}
              title={t.description}
            >
              <div className="font-bold">{t.name}</div>
              <div className="text-[9px] text-slate-500 mt-0.5 line-clamp-1">{t.description}</div>
            </button>
          ))}
        </div>

        {/* Custom Color Pickers */}
        {settings.cylinderTheme === 'custom' && (
          <div className="grid grid-cols-2 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-900 text-xs animate-fadeIn">
            <div className="space-y-1.5">
              <label className="text-[11px] text-slate-400 block">رنگ استوانه اول (کلمات):</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.customColor1}
                  onChange={(e) => onUpdateSettings({ customColor1: e.target.value })}
                  className="w-8 h-8 rounded border border-slate-800 bg-transparent cursor-pointer"
                  id="custom-color1-picker"
                />
                <span className="font-mono text-[10px] text-slate-400">{settings.customColor1}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-slate-400 block">رنگ استوانه دوم (معنی):</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={settings.customColor2}
                  onChange={(e) => onUpdateSettings({ customColor2: e.target.value })}
                  className="w-8 h-8 rounded border border-slate-800 bg-transparent cursor-pointer"
                  id="custom-color2-picker"
                />
                <span className="font-mono text-[10px] text-slate-400">{settings.customColor2}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="text-[10px] text-slate-500 leading-relaxed bg-slate-950/20 p-3 rounded-xl border border-slate-900 flex gap-2">
        <Info className="w-4 h-4 text-indigo-400 flex-shrink-0" />
        <span>قالب کاربری دوجهته (RTL/LTR) و ریسپانسیو کاملاً برای بهینه‌ترین تجربه آموزش لغات پیاده‌سازی شده است.</span>
      </div>
    </div>
  );
}
