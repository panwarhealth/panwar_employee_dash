import { BOARD_SHELL_THEME } from '@/lib/jobBoard';
import { useEffect, useState } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/client';
import { LOOK, setLook, type JbBoard, type JbLook } from '@/api/jobBoard';
import { errorText, jbKeys, useBoard, useSearch, useTags } from '@/hooks/useJobBoard';
import { BoardHeader } from '@/components/board/BoardHeader';
import { BoardLists } from '@/components/board/BoardLists';
import { CardModal } from '@/components/board/CardModal';
import { MeView } from '@/components/board/MeView';

interface BoardSearch {
  card?: string;
  comment?: string;
  q?: string;
  view?: 'me';
}

const text = (v: unknown) => (typeof v === 'string' && v.length > 0 ? v : undefined);

export const Route = createFileRoute('/app/board')({
  staticData: { shellTheme: BOARD_SHELL_THEME },
  validateSearch: (search: Record<string, unknown>): BoardSearch => ({
    card: text(search.card),
    comment: text(search.comment),
    q: text(search.q),
    view: search.view === 'me' ? 'me' : undefined,
  }),
  component: BoardPage,
});

function BoardPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const queryClient = useQueryClient();
  const board = useBoard();
  const tags = useTags();
  const q = search.q ?? '';
  const results = useSearch(q);
  const [searchText, setSearchText] = useState(q);
  const saveLook = useMutation({ mutationFn: setLook });

  useEffect(() => {
    const next = searchText.trim();
    if (next === q) return;
    const t = setTimeout(
      () => void navigate({ search: (s) => ({ ...s, q: next || undefined, view: next ? undefined : s.view }), replace: true }),
      250,
    );
    return () => clearTimeout(t);
  }, [searchText, q, navigate]);

  const openCard = (id: string) => void navigate({ search: (s) => ({ ...s, card: id, comment: undefined }) });
  const [created, setCreated] = useState<string | null>(null);
  const openCreated = (id: string) => {
    setCreated(id);
    openCard(id);
  };
  const closeCard = () => void navigate({ search: (s) => ({ ...s, card: undefined, comment: undefined }) });
  const showTag = (tag: string) => {
    setSearchText(tag);
    void navigate({ search: { q: tag } });
  };

  const changeLook = (look: JbLook) => {
    queryClient.setQueryData<JbBoard>(jbKeys.board, (old) => (old ? { ...old, look } : old));
    saveLook.mutate(look);
  };

  const data = board.data;
  const look = data?.look ?? LOOK.Colour;
  const quiet = look === LOOK.Quiet;
  const tag = q ? tags.data?.find((t) => t.name.toLowerCase() === q.toLowerCase()) : undefined;
  const found = results.data ?? [];

  return (
    <div className={`-m-4 flex h-[calc(100%+2rem)] flex-col text-sm text-[#454646] md:-m-6 md:h-[calc(100%+3rem)] ${quiet ? 'bg-[#f7f7f8]' : 'bg-ph-purple'}`}>
      <BoardHeader
        look={look}
        onLook={changeLook}
        me={search.view === 'me'}
        onMe={(me) => {
          setSearchText('');
          void navigate({ search: (s) => ({ ...s, q: undefined, view: me ? 'me' : undefined }) });
        }}
        searchText={searchText}
        onSearchText={setSearchText}
        isAdmin={data?.isAdmin ?? false}
      />
      {board.isError && (
        <p className="px-7 text-sm text-[#a32117]">
          {board.error instanceof ApiError && board.error.status === 403
            ? "You don't have access to the job board yet. Ask an admin to give you the Staff role in Users & Roles."
            : errorText(board.error)}
        </p>
      )}
      {!data && board.isLoading && <p className="px-7 text-sm text-[#6a6b6d]">Loading the board…</p>}
      {data && q && (
        <div className={`-mt-2 mb-3.5 flex items-center gap-2.5 px-7 text-sm ${quiet ? 'text-[#2f3030]' : 'text-white'}`}>
          {results.isLoading ? (
            <span>Searching…</span>
          ) : tag ? (
            <>
              <span>
                Showing {found.length} {found.length === 1 ? 'card' : 'cards'} tagged
              </span>
              <span className="rounded-full bg-[#f3ecf8] px-2.5 py-0.5 text-[13px] font-semibold text-ph-purple">{tag.name}</span>
            </>
          ) : (
            <span>
              Showing {found.length} {found.length === 1 ? 'card' : 'cards'} matching "{q}"
            </span>
          )}
          <button type="button" onClick={() => setSearchText('')} className={`text-[13px] font-medium underline ${quiet ? 'text-ph-purple' : 'text-white'}`}>
            Clear search
          </button>
        </div>
      )}
      {data &&
        (search.view === 'me' && !q ? (
          <div className="min-h-0 flex-1 overflow-auto">
            <MeView board={data} look={look} onOpen={openCard} />
          </div>
        ) : (
          <BoardLists
            board={data}
            tiles={q ? found : data.cards}
            look={look}
            search={q ? { text: tag?.name ?? q, isTag: !!tag } : null}
            onOpen={openCard}
            onCreated={openCreated}
          />
        ))}
      {search.card && <CardModal key={search.card} cardId={search.card} commentId={search.comment} isNew={search.card === created} onClose={closeCard} onTag={showTag} />}
    </div>
  );
}
