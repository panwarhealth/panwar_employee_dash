import type { ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { LOOK } from '@/api/jobBoard';
import { useBoard } from '@/hooks/useJobBoard';
import { cn } from '@/lib/utils';
import { BoardHeader } from './BoardHeader';

export function BoardSubPage({ className, children }: { className?: string; children: ReactNode }) {
  const navigate = useNavigate();
  const board = useBoard();
  return (
    <div className="-m-4 min-h-[calc(100%+2rem)] bg-[#f4f3f7] text-sm text-[#454646] md:-m-6 md:min-h-[calc(100%+3rem)]">
      <BoardHeader
        look={LOOK.Colour}
        me={false}
        onMe={(me) => void navigate({ to: '/app/board', search: me ? { view: 'me' } : {} })}
        searchText=""
        onSearchText={(q) => void navigate({ to: '/app/board', search: { q } })}
        isAdmin={board.data?.isAdmin ?? false}
      />
      <div className={cn('px-7 pb-10', className)}>{children}</div>
    </div>
  );
}
