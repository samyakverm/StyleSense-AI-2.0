import React, { useState } from 'react';
import { UserPreferences } from '../types';

interface QuestionnaireProps {
  onSubmit: (prefs: UserPreferences) => void;
  isProcessing?: boolean;
  hasSubmitted?: boolean;
}

const Questionnaire: React.FC<QuestionnaireProps> = ({ onSubmit, isProcessing, hasSubmitted }) => {
  const [formData, setFormData] = useState<UserPreferences>({
    event: '',
    budget: 'None', // Default to 'None' (0 on slider)
    mood: '',
    presentation: '',
    weather: '',
    colorPreference: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Helper to convert string budget back to slider number
  const getBudgetSliderValue = (budgetStr: string): number => {
    if (!budgetStr || budgetStr === 'None') return 0;
    if (budgetStr === '£200+') return 200;
    const match = budgetStr.match(/£(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  };

  const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    let budgetText = '';
    
    if (val === 0) {
      budgetText = 'None';
    } else if (val >= 200) {
      budgetText = '£200+';
    } else {
      budgetText = `Up to £${val}`;
    }

    setFormData(prev => ({ ...prev, budget: budgetText }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-4xl bg-white p-10 rounded-3xl shadow-sm border border-gray-100 transition-all">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Event */}
        <div className="space-y-3">
          <label className="text-base font-semibold text-gray-700">What is the event?</label>
          <input
            type="text"
            name="event"
            required
            disabled={isProcessing}
            placeholder="e.g. Wedding, Job Interview, Date Night"
            className="w-full p-4 text-base border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition disabled:bg-gray-50 disabled:text-gray-500"
            value={formData.event}
            onChange={handleChange}
          />
        </div>

        {/* Presentation */}
        <div className="space-y-3">
          <label className="text-base font-semibold text-gray-700">How do you want to be perceived?</label>
          <select
            name="presentation"
            required
            disabled={isProcessing}
            className="w-full p-4 text-base border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition bg-white disabled:bg-gray-50 disabled:text-gray-500"
            value={formData.presentation}
            onChange={handleChange}
          >
            <option value="">Select a vibe</option>
            <option value="Confident & Professional">Confident & Professional</option>
            <option value="Friendly & Approachable">Friendly & Approachable</option>
            <option value="Elegant & Sophisticated">Elegant & Sophisticated</option>
            <option value="Creative & Bold">Creative & Bold</option>
            <option value="Relaxed & Effortless">Relaxed & Effortless</option>
          </select>
        </div>

        {/* Mood */}
        <div className="space-y-3">
          <label className="text-base font-semibold text-gray-700">Current Mood</label>
          <input
            type="text"
            name="mood"
            disabled={isProcessing}
            placeholder="e.g. Excited, Nervous, Chill"
            className="w-full p-4 text-base border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition disabled:bg-gray-50 disabled:text-gray-500"
            value={formData.mood}
            onChange={handleChange}
          />
        </div>

        {/* Weather */}
        <div className="space-y-3">
          <label className="text-base font-semibold text-gray-700">Weather Forecast</label>
          <input
            type="text"
            name="weather"
            disabled={isProcessing}
            placeholder="e.g. Sunny and 25°C"
            className="w-full p-4 text-base border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition disabled:bg-gray-50 disabled:text-gray-500"
            value={formData.weather}
            onChange={handleChange}
          />
        </div>

        {/* Budget Slider */}
        <div className="space-y-4">
          <div className="flex justify-between items-end">
             <label className="text-base font-semibold text-gray-700">Budget for new items</label>
             <span className="text-primary font-bold text-lg bg-primary/10 px-3 py-1 rounded-lg">
               {formData.budget === 'None' || formData.budget === '' ? 'Use what I have' : formData.budget}
             </span>
          </div>
          <div className="relative pt-1">
            <input
              type="range"
              min="0"
              max="200"
              step="25"
              disabled={isProcessing}
              value={getBudgetSliderValue(formData.budget)}
              onChange={handleBudgetChange}
              className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-2 font-medium">
              <span>None</span>
              <span>£50</span>
              <span>£100</span>
              <span>£150</span>
              <span>£200+</span>
            </div>
          </div>
        </div>

        {/* Colors */}
        <div className="space-y-3">
          <label className="text-base font-semibold text-gray-700">Color Preferences</label>
          <input
            type="text"
            name="colorPreference"
            disabled={isProcessing}
            placeholder="e.g. Earth tones, No black"
            className="w-full p-4 text-base border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition disabled:bg-gray-50 disabled:text-gray-500"
            value={formData.colorPreference}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="mt-10 flex justify-end">
        <button
          type="submit"
          disabled={isProcessing}
          className={`
            bg-secondary text-white font-medium py-4 px-10 rounded-xl hover:bg-gray-800 transition-all shadow-lg shadow-gray-200 flex items-center justify-center gap-2 text-lg
            ${isProcessing ? 'opacity-70 cursor-wait' : ''}
          `}
        >
          {isProcessing ? (
            <span>Processing...</span>
          ) : hasSubmitted ? (
             <>
               <span>Update & Regenerate</span>
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
               </svg>
             </>
          ) : (
             <>
               <span>Generate My Look</span>
               <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                 <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
               </svg>
             </>
          )}
        </button>
      </div>
    </form>
  );
};

export default Questionnaire;