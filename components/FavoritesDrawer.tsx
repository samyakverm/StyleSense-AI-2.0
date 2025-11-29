import React, { useState } from 'react';
import { SavedOutfit } from '../types';

interface FavoritesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  savedOutfits: SavedOutfit[];
  onDelete: (id: string) => void;
}

interface ShoppingItem {
  category: string;
  name: string;
  price: string;
  url: string;
  title: string;
}

const FavoritesDrawer: React.FC<FavoritesDrawerProps> = ({ isOpen, onClose, savedOutfits, onDelete }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // Helper to parse the Shopping List section (duplicated from ResultView to keep components self-contained)
  const getDisplayItems = (outfit: SavedOutfit): Record<string, ShoppingItem[]> => {
    const [_, shoppingListRaw] = outfit.recommendationText.split('---SHOPPING---');
    if (!shoppingListRaw) return {};

    const items: ShoppingItem[] = [];
    const lines = shoppingListRaw.trim().split('\n');
    
    for (const line of lines) {
      // Try new format: Category | Name | Price | [Index]
      let match = line.match(/^(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*\[(\d+)\]/);
      
      if (match) {
        const category = match[1].trim();
        const name = match[2].trim();
        const price = match[3].trim();
        const citationIndex = parseInt(match[4], 10);
        const chunkIndex = citationIndex - 1;
        
        if (chunkIndex >= 0 && chunkIndex < outfit.groundingChunks.length) {
          const chunk = outfit.groundingChunks[chunkIndex];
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
        // Old format fallback
         match = line.match(/^(.*?)\s*\|\s*(.*?)\s*\|\s*\[(\d+)\]/);
         if (match) {
           const name = match[1].trim();
           const price = match[2].trim();
           const citationIndex = parseInt(match[3], 10);
           const chunkIndex = citationIndex - 1;
           
           if (chunkIndex >= 0 && chunkIndex < outfit.groundingChunks.length) {
             const chunk = outfit.groundingChunks[chunkIndex];
             if (chunk.web?.uri) {
               items.push({
                 category: 'Items',
                 name,
                 price,
                 url: chunk.web.uri,
                 title: chunk.web.title || name
               });
             }
           }
         }
      }
    }
    
    // Group by category
    return items.reduce((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {} as Record<string, ShoppingItem[]>);
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div 
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-white">
            <h2 className="text-2xl font-serif text-gray-900">Your Favorites</h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50">
            {savedOutfits.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center text-gray-400">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 mb-3 opacity-50">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                </svg>
                <p>No saved looks yet.</p>
                <p className="text-sm mt-1">Generate a look and click "Save Look" to see it here.</p>
              </div>
            ) : (
              savedOutfits.map((outfit) => {
                const isExpanded = expandedId === outfit.id;
                const groupedItems = getDisplayItems(outfit);
                const hasItems = Object.keys(groupedItems).length > 0;
                const summary = outfit.recommendationText.split('---SHOPPING---')[0];

                return (
                  <div key={outfit.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all duration-300">
                    <div className="relative h-48 w-full cursor-pointer group" onClick={() => toggleExpand(outfit.id)}>
                      {outfit.visualImageBase64 ? (
                        <img 
                          src={`data:image/jpeg;base64,${outfit.visualImageBase64}`} 
                          alt="Outfit" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
                          No Image
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4 text-white">
                        <h3 className="font-bold text-lg">{outfit.event}</h3>
                        <p className="text-xs opacity-80">{new Date(outfit.timestamp).toLocaleDateString()}</p>
                      </div>
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button 
                           onClick={(e) => { e.stopPropagation(); onDelete(outfit.id); }}
                           className="bg-white/90 text-red-500 p-2 rounded-full hover:bg-white shadow-sm"
                           title="Delete"
                         >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                         </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 border-t border-gray-50">
                         <p className="text-sm text-gray-600 mb-4 line-clamp-3 leading-relaxed">{summary}</p>
                         
                         {hasItems && (
                           <div className="space-y-4">
                             {Object.entries(groupedItems).map(([category, items]) => (
                               <div key={category}>
                                 <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{category}</p>
                                 <div className="space-y-2">
                                   {items.map((item, idx) => (
                                     <a 
                                       key={idx}
                                       href={item.url} 
                                       target="_blank" 
                                       rel="noopener noreferrer"
                                       className="block text-sm p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                                     >
                                       <div className="flex justify-between items-center">
                                         <span className="font-medium text-gray-800 truncate pr-2">{item.name}</span>
                                         {item.price && <span className="text-primary text-xs font-bold whitespace-nowrap">{item.price}</span>}
                                       </div>
                                     </a>
                                   ))}
                                 </div>
                               </div>
                             ))}
                           </div>
                         )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default FavoritesDrawer;