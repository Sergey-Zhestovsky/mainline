import { createFileRoute } from '@tanstack/react-router';

import { ChessBoard } from '@/ui/ChessBoard/ChessBoard';

export const Route = createFileRoute('/board-test')({
  component: BoardTestPage,
});

function BoardTestPage() {
  return (
    <div className="mx-auto max-w-240">
      <ChessBoard />
    </div>
  );
}
