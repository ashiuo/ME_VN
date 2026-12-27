import React, { useEffect, useState } from 'react';
import { X, Trash2, RotateCcw } from 'lucide-react';
import { SaveSlot } from '../types/campaign';
import { deleteSlot, getSlotList } from '../engine/saveManager';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLoadSlot: (slotId: string) => void;
}

export const LoadGameModal: React.FC<Props> = ({ isOpen, onClose, onLoadSlot }) => {
  const [slots, setSlots] = useState<SaveSlot[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSlots(getSlotList());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDelete = (slotId: string) => {
    deleteSlot(slotId);
    setSlots(getSlotList());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4">
      <button
        type="button"
        aria-label="Close load game backdrop"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-[#0a101b] border-t sm:border border-slate-800 rounded-t-2xl sm:rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[85dvh]">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-slate-100 tracking-wide">Load Game</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close load game"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-slate-400 hover:text-white rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-2.5 overflow-y-auto">
          {slots.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No saved games found yet. Start a new campaign to create your first save.
            </p>
          ) : (
            slots.map(slot => (
              <div
                key={slot.slotId}
                className="p-3.5 bg-slate-900/70 border border-slate-800/80 rounded-md flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-100 truncate">
                    {slot.isAutosave ? 'Autosave' : slot.slotId.replace('slot_', 'Slot ')} · {slot.campaignTitle}
                  </div>
                  <div className="text-xs text-slate-400 truncate mt-0.5">
                    {slot.locationName} · HP {slot.health}% · ₵{slot.credits}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {new Date(slot.timestamp).toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!slot.isAutosave && (
                    <button
                      type="button"
                      onClick={() => handleDelete(slot.slotId)}
                      aria-label={`Delete ${slot.slotId}`}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-rose-400 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onLoadSlot(slot.slotId);
                      onClose();
                    }}
                    className="min-h-[40px] px-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-semibold text-xs rounded-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Load
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
