import React, { useState } from 'react';
import { Compass, HandHeart, Bell, ArrowRight, Check, X } from 'lucide-react';
import { triggerHaptic } from '../utils';

interface OnboardingProps {
  onComplete: () => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: "مرحباً بك في نور",
      description: "رفيقك اليومي للمحافظة على الصلاة وذكر الله. دعنا نأخذ جولة سريعة في التطبيق.",
      icon: <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6 text-emerald-600"><HandHeart size={40} /></div>
    },
    {
      title: "دقة القبلة",
      description: "للحصول على أدق اتجاه للقبلة، تأكد من تفعيل خدمة الموقع (GPS) وقم بتحريك هاتفك على شكل رقم 8 في الهواء لمعايرة البوصلة.",
      icon: <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mb-6 text-amber-600"><Compass size={40} /></div>
    },
    {
      title: "تنبيهات الصلاة",
      description: "يمكنك تخصيص تنبيهات لكل صلاة واختيار صوت المؤذن المفضل لديك من الإعدادات في الصفحة الرئيسية.",
      icon: <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mb-6 text-indigo-600"><Bell size={40} /></div>
    }
  ];

  const handleNext = () => {
    triggerHaptic(10);
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-emerald-950/90 backdrop-blur-sm p-6 animate-fade-in">
      <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden flex flex-col relative">
        
        {/* Skip Button */}
        <button 
          onClick={() => { triggerHaptic(10); onComplete(); }}
          className="absolute top-4 left-4 text-gray-400 hover:text-gray-600"
        >
          <X size={24} />
        </button>

        <div className="p-8 flex flex-col items-center text-center pt-12 min-h-[320px]">
           <div key={step} className="animate-fade-in flex flex-col items-center">
              {steps[step].icon}
              <h2 className="text-2xl font-bold text-gray-800 mb-3">{steps[step].title}</h2>
              <p className="text-gray-500 leading-relaxed">{steps[step].description}</p>
           </div>
        </div>

        {/* Progress and Actions */}
        <div className="p-6 bg-gray-50 flex justify-between items-center">
          <div className="flex gap-2">
            {steps.map((_, i) => (
              <div 
                key={i} 
                className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-emerald-600' : 'w-2 bg-gray-300'}`}
              />
            ))}
          </div>

          <button 
            onClick={handleNext}
            className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 active:scale-95"
          >
            {step === steps.length - 1 ? 'ابدأ الآن' : 'التالي'}
            {step === steps.length - 1 ? <Check size={18} /> : <ArrowRight size={18} className="rtl:rotate-180" />}
          </button>
        </div>
      </div>
    </div>
  );
};