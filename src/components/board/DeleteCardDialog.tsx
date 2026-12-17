import { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { deleteCard, type JbTile } from '@/api/jobBoard';
import { errorText, useJbMutation } from '@/hooks/useJobBoard';
import { GhostButton } from './bits';

const WORD = 'DELETE';

export function DeleteCardDialog({ tile, onClose }: { tile: JbTile; onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const remove = useJbMutation(() => deleteCard(tile.id));
  const ready = typed.trim().toUpperCase() === WORD;
  const label = tile.code ? `${tile.code} | ${tile.title}` : tile.title;

  const submit = () => {
    if (ready && !remove.isPending) remove.mutate(undefined, { onSuccess: onClose });
  };

  return createPortal(
    <div data-jb-prompt className="fixed inset-0 z-[60] flex items-start justify-center bg-[rgba(31,24,38,0.42)] p-6 pt-[60px]">
      <div role="dialog" aria-modal="true" className="w-[520px] max-w-full overflow-hidden rounded-[14px] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e7e6eb] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#1f2020]">Delete card</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded p-1 text-[#6a6b6d] hover:text-[#1f2020]">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-6 py-[18px] text-sm text-[#1f2020]">
          <p className="font-medium">{label}</p>
          <p className="mt-2.5 text-[#4a4b4d]">
            This card will be removed from the board, the lists and search for everyone. Its comments, checklist and links
            are kept, and a job board admin can restore the card from the board settings. The Justin job and the
            SharePoint folder are not affected.
          </p>
          <label className="mt-4 block text-[13px] font-medium text-[#1f2020]">
            Type {WORD} to confirm
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submit();
                if (e.key === 'Escape') onClose();
              }}
              className="mt-1.5 block h-10 w-full rounded-[8px] border border-[#d6d5db] px-3 text-sm outline-none focus:border-[#a32117]"
            />
          </label>
          {remove.error && <p className="mt-2 text-[13px] text-[#a32117]">{errorText(remove.error)}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-[#e7e6eb] px-6 py-3.5">
          <GhostButton onClick={onClose}>Cancel</GhostButton>
          <button
            type="button"
            disabled={!ready || remove.isPending}
            onClick={submit}
            className="h-8 rounded-full bg-[#a32117] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
          >
            {remove.isPending ? 'Deleting…' : 'Delete card'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
