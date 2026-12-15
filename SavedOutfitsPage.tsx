import { Bookmark, Columns, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../layouts/AppShell';
import { deleteSavedOutfit } from '../services/firestoreService';

export default function SavedOutfitsPage() {
  const { savedOutfits, refreshUserData } = useAuth();
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const handleDelete = async (id: string) => {
    await deleteSavedOutfit(id);
    setCompareIds((prev) => prev.filter((x) => x !== id));
    await refreshUserData();
  };

  const compared = savedOutfits.filter((o) => compareIds.includes(o.id));

  return (
    <AppShell
      title="Saved Outfits"
      subtitle="Your curated personal lookbook saved privately to Firestore"
      actions={
        <Link
          to="/outfits"
          className="px-4 py-2 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg hover:bg-[#332E2A] whitespace-nowrap"
        >
          Generate New Outfits
        </Link>
      }
    >
      <div className="space-y-6">
        {compared.length === 2 && (
          <div className="bg-[#F5EFE6] border border-[#D8CBB8] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-[#1C1917]">Compare Saved Outfits</h2>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs underline text-[#57534E]"
              >
                Clear
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {compared.map((o) => (
                <div key={o.id} className="bg-white border border-[#E4DACB] rounded-lg p-5 space-y-2">
                  <p className="text-xs text-[#8B5E4B]">{o.occasion}</p>
                  <h3 className="font-serif text-xl text-[#1C1917]">{o.title}</h3>
                  <ul className="text-xs text-[#44403C] space-y-1">
                    {o.items.map((it, idx) => (
                      <li key={idx}>
                        <span className="font-medium">{it.slot}:</span> {it.name} ({it.color})
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-[#57534E] pt-1">{o.whyItWorks}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {savedOutfits.length === 0 ? (
          <div className="bg-white border border-[#E4DACB] rounded-xl p-10 text-center space-y-3">
            <Bookmark className="w-6 h-6 text-[#8B5E4B] mx-auto" />
            <h2 className="font-serif text-2xl text-[#1C1917]">No saved outfits yet</h2>
            <p className="text-sm text-[#57534E]">
              Generate complete Western or Indian looks in the Outfit Generator and save your
              favorites here.
            </p>
            <Link
              to="/outfits"
              className="inline-block px-5 py-2.5 bg-[#1C1917] text-[#FAF7F2] text-xs font-medium rounded-lg"
            >
              Open Outfit Generator
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {savedOutfits.map((outfit) => {
              const isComparing = compareIds.includes(outfit.id);
              return (
                <div
                  key={outfit.id}
                  className="bg-white border border-[#E4DACB] rounded-xl p-6 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <p className="text-xs text-[#8B5E4B]">
                      {outfit.occasion} · {outfit.aesthetic || outfit.fashionCategory}
                    </p>
                    <h3 className="font-serif text-2xl text-[#1C1917]">{outfit.title}</h3>
                    <div className="divide-y divide-[#EFE8DC] border-y border-[#EFE8DC]">
                      {outfit.items.map((item, idx) => (
                        <div key={idx} className="py-2 flex justify-between text-xs gap-2">
                          <span className="text-[#78716C]">{item.slot}</span>
                          <span className="font-medium text-[#1C1917] text-right">
                            {item.name} · {item.color}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">{outfit.whyItWorks}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCompareIds((prev) =>
                          prev.includes(outfit.id)
                            ? prev.filter((x) => x !== outfit.id)
                            : prev.length < 2
                              ? [...prev, outfit.id]
                              : [prev[1], outfit.id]
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
                        isComparing
                          ? 'bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]'
                          : 'bg-[#FAF7F2] text-[#44403C] border-[#DED2C1]'
                      }`}
                    >
                      <Columns className="w-3.5 h-3.5" />
                      <span>{isComparing ? 'Comparing' : 'Compare'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDelete(outfit.id)}
                      className="inline-flex items-center gap-1 text-xs text-[#8C2D2D] hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
