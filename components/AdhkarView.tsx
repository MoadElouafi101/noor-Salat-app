import React, { useState, useEffect } from 'react';
import { AdhkarItem } from '../types';
import { RefreshCw, CheckCircle2, ChevronRight, Search, Plus, X } from 'lucide-react';
import { triggerHaptic } from '../utils';

const initialDefaultAdhkar: AdhkarItem[] = [
  { id: 1, text: "سبحان الله", count: 0, target: 33, category: "بعد الصلاة" },
  { id: 2, text: "الحمد لله", count: 0, target: 33, category: "بعد الصلاة" },
  { id: 3, text: "الله أكبر", count: 0, target: 33, category: "بعد الصلاة" },
  { id: 4, text: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", count: 0, target: 1, category: "بعد الصلاة" },
  { id: 5, text: "أستغفر الله وأتوب إليه", count: 0, target: 100, category: "أذكار الصباح" },
  { id: 6, text: "اللهم صلِّ وسلم على نبينا محمد", count: 0, target: 10, category: "عام" },
];

export const AdhkarView: React.FC = () => {
  // Load from local storage or use default
  const [adhkar, setAdhkar] = useState<AdhkarItem[]>(() => {
    const saved = localStorage.getItem('adhkar_list');
    return saved ? JSON.parse(saved) : initialDefaultAdhkar;
  });

  const [activeDhikrId, setActiveDhikrId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [ripple, setRipple] = useState(false);

  // New Dhikr Form State
  const [newDhikrText, setNewDhikrText] = useState("");
  const [newDhikrTarget, setNewDhikrTarget] = useState("33");
  const [newDhikrCategory, setNewDhikrCategory] = useState("أذكاري");

  useEffect(() => {
    localStorage.setItem('adhkar_list', JSON.stringify(adhkar));
  }, [adhkar]);

  const handleIncrement = (id: number) => {
    setRipple(true);
    setTimeout(() => setRipple(false), 300); // Reset ripple animation

    triggerHaptic(8); // Lighter, crisper haptic
    setAdhkar(prev => prev.map(item => {
      if (item.id === id) {
        const newCount = item.count + 1;
        // Stronger haptic on completion
        if (newCount === item.target) triggerHaptic([50, 50, 50]); 
        return { ...item, count: newCount };
      }
      return item;
    }));
  };

  const handleReset = (id: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    triggerHaptic(20);
    setAdhkar(prev => prev.map(item => (item.id === id ? { ...item, count: 0 } : item)));
  };

  const handleBack = () => {
    triggerHaptic(10);
    setActiveDhikrId(null);
  };

  const handleSelect = (id: number) => {
    triggerHaptic(10);
    setActiveDhikrId(id);
  };

  const handleAddDhikr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDhikrText.trim()) return;

    triggerHaptic(10);
    const newId = Math.max(...adhkar.map(a => a.id), 0) + 1;
    const newItem: AdhkarItem = {
      id: newId,
      text: newDhikrText,
      count: 0,
      target: parseInt(newDhikrTarget) || 33,
      category: newDhikrCategory
    };

    setAdhkar(prev => [newItem, ...prev]); // Add to top
    setShowAddModal(false);
    setNewDhikrText("");
    setNewDhikrTarget("33");
    // Select the newly created item immediately
    setActiveDhikrId(newId);
  };

  const filteredAdhkar = adhkar.filter(item => 
    item.text.includes(searchQuery) || item.category.includes(searchQuery)
  );

  const activeItem = adhkar.find(item => item.id === activeDhikrId);

  // Detail View (Active Tasbeeh Mode)
  if (activeItem) {
    const progress = Math.min((activeItem.count / activeItem.target) * 100, 100);
    const isComplete = activeItem.count >= activeItem.target;

    return (
      <div className="h-full flex flex-col pt-4 animate-fade-in">
        <button 
          onClick={handleBack}
          className="flex items-center text-gray-500 mb-6 hover:text-emerald-600 transition-colors self-start px-2"
        >
          <ChevronRight className="w-5 h-5 ml-1" />
          رجوع للقائمة
        </button>

        <div className="flex-1 flex flex-col items-center">
          
          {/* Main Interaction Circle */}
          <div className="relative">
            {/* Pulse Effect background */}
            <div className={`absolute inset-0 rounded-full bg-emerald-100 opacity-0 scale-50 transition-all duration-500 ${ripple ? 'animate-ping-once' : ''}`}></div>

            <div 
              className={`w-72 h-72 rounded-full flex flex-col items-center justify-center shadow-2xl cursor-pointer transition-all duration-200 select-none border-[8px] relative overflow-hidden z-10
              ${ripple ? 'scale-95' : 'scale-100'}
              ${isComplete ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-gray-50'}`}
              onClick={() => handleIncrement(activeItem.id)}
            >
              {/* Circular Progress SVG */}
              <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 100 100">
                {/* Track */}
                <circle 
                    cx="50" cy="50" r="44" 
                    fill="none" 
                    stroke={isComplete ? "#d1fae5" : "#f3f4f6"} 
                    strokeWidth="4" 
                  />
                {/* Indicator */}
                <circle 
                    cx="50" cy="50" r="44" 
                    fill="none" 
                    stroke={isComplete ? "#059669" : "#10b981"} 
                    strokeWidth="4" 
                    strokeLinecap="round"
                    strokeDasharray="276" // 2 * PI * 44
                    strokeDashoffset={276 - (276 * progress) / 100}
                    className="transition-all duration-300 ease-out"
                />
              </svg>

              <div className="z-10 text-center px-8 w-full flex flex-col items-center pointer-events-none">
                  <h2 className="text-lg font-medium text-gray-800 mb-3 leading-relaxed line-clamp-4">{activeItem.text}</h2>
                  <div className={`text-6xl font-bold font-mono mt-2 transition-colors ${isComplete ? 'text-emerald-600' : 'text-gray-800'}`}>
                    {activeItem.count}
                  </div>
                  <div className="text-xs text-gray-400 mt-2 font-medium tracking-wide bg-gray-100 px-3 py-1 rounded-full">
                    الهدف: {activeItem.target}
                  </div>
              </div>

              {/* Touch Feedback Overlay */}
              <div className={`absolute inset-0 bg-emerald-500/10 pointer-events-none transition-opacity duration-200 ${ripple ? 'opacity-100' : 'opacity-0'}`}></div>
            </div>
          </div>

          <div className="mt-12 flex gap-6">
             <button 
              onClick={(e) => handleReset(activeItem.id, e)}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors font-medium"
            >
              <RefreshCw className="w-5 h-5" />
              <span>تصفير</span>
            </button>
          </div>
          
          <p className="mt-auto mb-4 text-gray-400 text-sm animate-pulse">اضغط في أي مكان داخل الدائرة للتسبيح</p>
        </div>
        
        <style>{`
          @keyframes ping-once {
            0% { transform: scale(1); opacity: 0.5; }
            100% { transform: scale(1.3); opacity: 0; }
          }
          .animate-ping-once {
            animation: ping-once 0.4s cubic-bezier(0, 0, 0.2, 1) forwards;
          }
        `}</style>
      </div>
    );
  }

  // List View
  return (
    <div className="pt-2 animate-fade-in pb-20 relative min-h-full flex flex-col">
      
      <div className="sticky top-0 bg-white/95 backdrop-blur-sm z-20 py-2 px-1 mb-2">
         <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-2xl font-bold text-gray-800">أذكاري</h2>
            <button 
              onClick={() => setShowAddModal(true)}
              className="bg-emerald-600 text-white p-2 rounded-xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-transform active:scale-95 flex items-center gap-2 text-sm font-bold px-4"
            >
              <Plus size={20} />
              <span>ذكر جديد</span>
            </button>
         </div>

         {/* Search Bar */}
         <div className="relative">
            <input 
              type="text" 
              placeholder="بحث في الأذكار..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-100 border-none rounded-xl py-3 pr-10 pl-4 text-right focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
            />
            <Search className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
         </div>
      </div>

      <div className="grid gap-3 px-1">
        {filteredAdhkar.length > 0 ? (
           filteredAdhkar.map((item) => {
              const isDone = item.count >= item.target;
              const progress = Math.min((item.count / item.target) * 100, 100);
              
              return (
               <div 
                 key={item.id}
                 onClick={() => handleSelect(item.id)}
                 className={`group relative p-4 bg-white rounded-2xl border transition-all cursor-pointer overflow-hidden
                 ${isDone ? 'border-emerald-500 shadow-sm' : 'border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-200'}`}
               >
                 {/* Progress Bar Background */}
                 <div 
                    className="absolute bottom-0 right-0 h-1 bg-emerald-500 transition-all duration-500 ease-out"
                    style={{ width: `${progress}%`, opacity: isDone ? 0 : 1 }}
                 ></div>

                 <div className="flex justify-between items-center relative z-10">
                   <div className="flex-1 ml-4">
                     <p className="text-lg text-gray-800 font-medium line-clamp-2 group-hover:text-emerald-700 transition-colors">{item.text}</p>
                     <span className="text-xs text-gray-400 mt-1 inline-block bg-gray-50 px-2 py-0.5 rounded border border-gray-100">{item.category}</span>
                   </div>
                   
                   <div className="flex flex-col items-end gap-2 shrink-0">
                      <div className={`text-lg font-bold font-mono ${isDone ? 'text-emerald-600' : 'text-gray-400'}`}>
                         {item.count}/{item.target}
                      </div>
                      {isDone ? (
                         <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                         <div className="w-5 h-5 rounded-full border-2 border-gray-200"></div>
                      )}
                   </div>
                 </div>
               </div>
             );
           })
        ) : (
           <div className="text-center py-12 text-gray-400">
              <p>لا توجد أذكار مطابقة للبحث.</p>
           </div>
        )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-slide-up">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="font-bold text-lg text-gray-800">إضافة ذكر جديد</h3>
              <button onClick={() => setShowAddModal(false)} className="p-2 bg-gray-200 rounded-full hover:bg-gray-300 transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>
            
            <form onSubmit={handleAddDhikr} className="p-6 space-y-4">
               <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">نص الذكر</label>
                 <textarea 
                   value={newDhikrText}
                   onChange={(e) => setNewDhikrText(e.target.value)}
                   className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none min-h-[80px]"
                   placeholder="اكتب الذكر هنا..."
                   required
                 />
               </div>

               <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">العدد المستهدف</label>
                    <input 
                      type="number" 
                      value={newDhikrTarget}
                      onChange={(e) => setNewDhikrTarget(e.target.value)}
                      className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      min="1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">التصنيف</label>
                    <input 
                      type="text" 
                      value={newDhikrCategory}
                      onChange={(e) => setNewDhikrCategory(e.target.value)}
                      className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
               </div>

               <button 
                 type="submit"
                 className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 mt-4"
               >
                 حفظ
               </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};