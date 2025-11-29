import React, { useState } from 'react';
import { OutfitResult, GroundingChunk } from '../types';

interface ResultViewProps {
  outfit: OutfitResult;
  onReset: () => void;
  onRetryImage?: () => void;
  onSave: () => void;
}

interface ShoppingItem {
  category: string;
  name: string;
  price: string;
  url: string;
  title: string;
}

const ResultView: React.FC<ResultViewProps> = ({ outfit, onReset, onRetryImage, onSave }) => {
  const [isSaved, setIsSaved] = useState(false);
  
  // Parse the Recommendation Text to split Summary and Shopping List
  const [summaryText, shoppingListRaw] = outfit.recommendationText.split('---SHOPPING---');
  
  // Helper to parse the Shopping List section
  const parseShoppingList = (rawText: string, chunks: GroundingChunk[]): ShoppingItem[] => {
    if (!rawText) return [];
    
    const items: ShoppingItem[] = [];
    const lines = rawText.trim().split('\n');
    
    lines.forEach(line => {
      // Try new format first: Category | Name | Price | [CitationIndex]
      let match = line.match(/^(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*\[(\d+)\]/);
      
      if (match) {
        const category = match[1].trim();
        const name = match[2].trim();
        const price = match[3].trim();
        const citationIndex = parseInt(match[4], 10);
        
        // Citation 1 corresponds to chunks[0]
        const chunkIndex = citationIndex - 1;
        
        if (chunkIndex >= 0 && chunkIndex < chunks.length) {
          const chunk = chunks[chunkIndex];
          if (chunk.web?.uri) {
            items.push({
              category,
              name,
              price,
              url: chunk.web.uri,
              title: chunk.web.title || name
            });
          }
        }
      } else {
        // Fallback to old format: Name | Price | [CitationIndex]
        match = line.match(/^(.*?)\s*\|\s*(.*?)\s*\|\s*\[(\d+)\]/);
        if (match) {
          const name = match[1].trim();
          const price = match[2].trim();
          const citationIndex = parseInt(match[3], 10);
          
          const chunkIndex = citationIndex - 1;
          
          if (chunkIndex >= 0 && chunkIndex < chunks.length) {
            const chunk = chunks[chunkIndex];
            if (chunk.web?.uri) {
              items.push({
                category: 'Other',
                name,
                price,
                url: chunk.web.uri,
                title: chunk.web.title || name
              });
            }
          }
        }
      }
    });
    return items;
  };

  const shoppingItems = shoppingListRaw 
    ? parseShoppingList(shoppingListRaw, outfit.groundingChunks)
    : [];

  // Group items by category
  const groupedItems = shoppingItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, ShoppingItem[]>);

  // Fallback for raw chunks (no category)
  const hasParsedItems = shoppingItems.length > 0;
  const fallbackItems = !hasParsedItems 
    ? outfit.groundingChunks.slice(0, 4).map(c => ({
        category: 'Recommendations',
        name: c.web?.title || "Recommended Item",
        price: "", 
        url: c.web?.uri || "",
        title: c.web?.title || ""
      })).filter(i => i.url)
    : [];

  const handleSaveClick = () => {
    onSave();
    setIsSaved(true);
  };

  const handleShareImage = async () => {
    if (!outfit.visualImageBase64) return;

    try {
      // 1. Convert Base64 to Blob
      const byteCharacters = atob(outfit.visualImageBase64);
      const byteArrays = [];
      const sliceSize = 512;

      for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
        const slice = byteCharacters.slice(offset, offset + sliceSize);
        const byteNumbers = new Array(slice.length);
        for (let i = 0; i < slice.length; i++) {
          byteNumbers[i] = slice.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        byteArrays.push(byteArray);
      }

      const blob = new Blob(byteArrays, { type: 'image/jpeg' });
      const file = new File([blob], 'stylesense-look.jpg', { type: 'image/jpeg' });

      // 2. Try Web Share API (Mobile/Supported Browsers)
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'My StyleSense Look',
          text: 'Check out this outfit curated by StyleSense AI!',
        });
      } else {
        // 3. Fallback: Download Image
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'stylesense-look.jpg';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Sharing failed:', error);
      // Fallback in case of error (e.g., permission denied)
      alert("Could not share automatically. Please save the image manually.");
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto animate-slide-up">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Visual Column */}
        <div className="order-2 lg:order-1 space-y-6">
          <div className="bg-white p-2 rounded-2xl shadow-lg border border-gray-100 sticky top-24">
            {outfit.visualImageBase64 ? (
              <div className="relative group">
                <img 
                  src={`data:image/jpeg;base64,${outfit.visualImageBase64}`} 
                  alt="Generated Outfit" 
                  className="w-full h-auto rounded-xl object-cover aspect-[3/4]"
                />
                
                {/* Share Button Overlay */}
                <button
                  onClick={handleShareImage}
                  className="absolute top-4 right-4 p-3 bg-white/90 backdrop-blur-md rounded-full shadow-md text-gray-700 hover:text-primary hover:bg-white transition-all transform hover:scale-105 z-10"
                  title="Share Image"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                    <path fillRule="evenodd" d="M15.75 4.5a3 3 0 1 1 .825 2.066l-8.421 4.679a3.002 3.002 0 0 1 0 1.51l8.421 4.679a3 3 0 1 1-.729 1.31l-8.421-4.678a3 3 0 1 1 0-4.132l8.421-4.679a3 3 0 0 1-.096-.755Z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="w-full aspect-[3/4] bg-gray-50 rounded-xl flex flex-col items-center justify-center text-gray-400 gap-4 relative">
                <div className="w-16 h-16 border-4 border-gray-200 border-t-primary rounded-full animate-spin"></div>
                <p className="text-lg">Generating Visualization...</p>
                {onRetryImage && (
                  <button 
                    onClick={onRetryImage}
                    className="mt-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:text-primary hover:border-primary transition-colors shadow-sm z-10"
                  >
                    Retry Image Generation
                  </button>
                )}
              </div>
            )}
            <div className="mt-3 px-2 pb-2">
              <p className="text-sm text-center text-gray-400 uppercase tracking-widest font-semibold">AI Generated Visualization</p>
            </div>
          </div>
        </div>

        {/* Info Column */}
        <div className="order-1 lg:order-2 space-y-10">
          <div>
            <div className="flex items-center gap-3 mb-3">
               <span className="bg-primary/10 text-primary text-sm font-bold px-4 py-1.5 rounded-full uppercase tracking-wider">Final Recommendation</span>
            </div>
            <h2 className="text-5xl font-serif text-gray-900 mb-8 leading-tight">Your Curated Look</h2>
            <div className="prose prose-xl text-gray-600 leading-relaxed whitespace-pre-line">
              {summaryText.trim()}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
            <h3 className="font-serif text-2xl mb-6 flex items-center gap-3 text-gray-900">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
              </svg>
              Complete Your Look
            </h3>
            
            {hasParsedItems ? (
              Object.entries(groupedItems).map(([category, items]) => (
                <div key={category} className="mb-6 last:mb-0">
                  <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">{category}</h4>
                  <ul className="space-y-4">
                    {items.map((item, idx) => (
                      <li key={idx} className="group">
                        <a 
                          href={item.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center justify-center sm:justify-between p-4 rounded-xl bg-gray-50 hover:bg-white hover:shadow-md hover:shadow-gray-100 hover:ring-1 hover:ring-primary/20 transition-all"
                        >
                          <div className="flex flex-col">
                             <span className="text-gray-900 font-semibold text-lg group-hover:text-primary transition-colors line-clamp-1">
                               {item.name}
                             </span>
                             <div className="flex items-center gap-2 mt-1">
                               {item.price && (
                                 <span className="text-primary font-bold text-sm bg-primary/10 px-2 py-0.5 rounded">
                                   {item.price}
                                 </span>
                               )}
                               <span className="text-sm text-gray-400 truncate max-w-xs">{item.title}</span>
                             </div>
                          </div>
                          <div className="hidden sm:block bg-gray-100 p-2 rounded-full group-hover:bg-primary/10 transition-colors flex-shrink-0 ml-4">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-gray-400 group-hover:text-primary">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 19.5 15-15m0 0H8.25m11.25 0v11.25" />
                            </svg>
                          </div>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            ) : fallbackItems.length > 0 ? (
               <ul className="space-y-4">
                 {fallbackItems.map((item, idx) => (
                   <li key={idx}>
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="block p-4 bg-gray-50 rounded-xl hover:bg-gray-100">
                        {item.name}
                      </a>
                   </li>
                 ))}
               </ul>
            ) : (
              <p className="text-gray-500 italic p-6 bg-gray-50 rounded-xl text-lg">
                Searching for items on House of Fraser...
              </p>
            )}

            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-center gap-2">
               <span className="text-sm text-gray-400">Links provided by</span>
               <img src="https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_92x30dp.png" alt="Google" className="h-5 opacity-50" />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button 
              onClick={handleSaveClick}
              disabled={isSaved}
              className={`flex-1 py-5 px-6 border-2 border-gray-900 rounded-xl font-medium text-lg transition-all flex items-center justify-center gap-3
                ${isSaved 
                  ? 'bg-green-50 border-green-500 text-green-700' 
                  : 'text-gray-900 hover:bg-gray-50'
                }`}
            >
              {isSaved ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                    <path d="m11.645 20.91-.007-.003-.022-.012a15.247 15.247 0 0 1-.383-.218 25.18 25.18 0 0 1-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0 1 12 5.052 5.5 5.5 0 0 1 16.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 0 1-4.244 3.17 15.247 15.247 0 0 1-.383.219l-.022.012-.007.004-.003.001a.752.752 0 0 1-.704 0l-.003-.001Z" />
                  </svg>
                  Saved to Favorites
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                  </svg>
                  Save Look
                </>
              )}
            </button>
            
            <button 
              onClick={onReset}
              className="flex-1 py-5 px-6 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-medium text-lg transition-all shadow-lg shadow-gray-200"
            >
              Start New Session
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultView;