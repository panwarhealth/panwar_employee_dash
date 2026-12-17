import { useQuery } from '@tanstack/react-query';
import { getDeletedCards, restoreCard } from '@/api/jobBoard';
import { errorText, jbKeys, useJbMutation } from '@/hooks/useJobBoard';
import { whenLabel } from '@/lib/jobBoard';

export function DeletedCards() {
  const cards = useQuery({ queryKey: [...jbKeys.all, 'deleted-cards'], queryFn: getDeletedCards });
  const restore = useJbMutation((id: string) => restoreCard(id));

  return (
    <section className="mt-3.5 rounded-[12px] border border-[#e7e6eb] bg-white px-[22px] py-5">
      <h2 className="text-[15px] font-semibold text-[#1f2020]">Deleted cards</h2>
      <p className="mb-3 text-[13px] text-[#6a6b6d]">
        A restored card returns to the bottom of the list it was deleted from, with its comments, checklist and links.
      </p>
      {cards.isLoading && <p className="text-[13px] text-[#6a6b6d]">Loading deleted cards…</p>}
      {cards.error && <p className="text-[13px] text-[#a32117]">{errorText(cards.error)}</p>}
      {restore.error && <p className="mb-2 text-[13px] text-[#a32117]">{errorText(restore.error)}</p>}
      {cards.data?.length === 0 && <p className="text-[13px] text-[#6a6b6d]">No cards have been deleted.</p>}
      {cards.data?.map((c) => (
        <div key={c.id} className="flex items-center gap-3 border-t border-[#f0eff3] py-2 text-[13px]">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[#1f2020]">{c.code ? `${c.code} | ${c.title}` : c.title}</span>
            <span className="block truncate text-xs text-[#6a6b6d]">
              {c.listName}. Deleted {whenLabel(c.deletedAt)}
              {c.deletedBy ? ` by ${c.deletedBy}` : ''}.
            </span>
          </span>
          <button
            type="button"
            disabled={restore.isPending}
            onClick={() => restore.mutate(c.id)}
            className="h-8 flex-none rounded-full border border-[#d6d5db] px-3.5 font-medium text-[#1f2020] hover:border-ph-purple hover:text-ph-purple disabled:opacity-50"
          >
            Restore
          </button>
        </div>
      ))}
    </section>
  );
}
