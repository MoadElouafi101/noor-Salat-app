import React, { useState } from 'react';
import { generateIslamicWisdom } from '../services/geminiService';
import { Sparkles, Quote, Share2 } from 'lucide-react';
import { triggerHaptic } from '../utils';

export const AiDuaView: React.FC = () => {
  const [dua, setDua] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    triggerHaptic(20);
    setLoading(true);
    const now = new Date();
    const timeString = now.toLocaleTimeString('ar-EG');
    const text = await generateIslamicWisdom(timeString);
    setDua(text);
    setLoading(false);
    triggerHaptic(10); // Success feedback
  };

  const copyToClipboard = () => {
    triggerHaptic(10);
    if (dua) {
      navigator.clipboard.writeText(dua);
      // Could add toast notification here
    }
  };

  return (
    <div className="pt-6 px-2 animate-fade-in flex flex-col h-full pb-24">
      <div className="text-center mb-8">
        <div className="inline-block p-3 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-2xl mb-4">
            <Sparkles className="w-8 h-8 text-indigo-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">مساعد الدعاء الذكي</h2>
        <p className="text-gray-500 mt-2 text-sm">احصل على دعاء أو حكمة مخصصة لوقتك الحالي باستخدام الذكاء الاصطناعي.</p>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center">
        {dua ? (
          <div className="relative w-full">
            <div className="bg-gradient-to-br from-emerald-900 to-emerald-800 rounded-3xl p-8 text-white shadow-2xl relative overflow-hidden min-h-[200px] flex items-center justify-center text-center">
               <Quote className="absolute top-6 right-6 text-emerald-400/20 w-16 h-16" />
               
               <div className="relative z-10">
                 <p className="text-xl md:text-2xl leading-loose font-medium font-sans">{dua}</p>
               </div>
            </div>
            
            <div className="flex justify-center gap-4 mt-6">
                <button 
                  onClick={copyToClipboard}
                  className="flex items-center gap-2 px-6 py-3 bg-gray-100 rounded-full text-gray-700 hover:bg-gray-200 font-medium transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  نسخ النص
                </button>
                <button 
                  onClick={handleGenerate}
                  className="flex items-center gap-2 px-6 py-3 bg-indigo-600 rounded-full text-white hover:bg-indigo-700 font-medium transition-colors shadow-lg shadow-indigo-200"
                >
                   <Sparkles className="w-4 h-4" />
                   دعاء آخر
                </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-sm">
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full group relative overflow-hidden rounded-2xl bg-white p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-all text-center"
            >
              {loading ? (
                 <div className="flex flex-col items-center">
                    <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                    <span className="text-indigo-600 font-medium animate-pulse">جاري التحضير...</span>
                 </div>
              ) : (
                <>
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 group-hover:opacity-100 opacity-0 transition-opacity"></div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">اضغط هنا</h3>
                  <p className="text-gray-500 text-sm">للحصول على دعاء اليوم</p>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};