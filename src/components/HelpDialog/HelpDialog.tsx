import { Button } from '@/ui/Button/Button';
import { Modal, ModalClose } from '@/ui/Modal/Modal';

export interface IHelpDialogProps {
  /** Whether it is open. */
  open: boolean;
  /** Called when it opens or closes. */
  onOpenChange: (open: boolean) => void;
}

/**
 * Explains in four steps how the app works, from import to backup.
 */
export function HelpDialog({ open, onOpenChange }: IHelpDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="How Mainline works"
      className="max-w-140"
      footer={
        <ModalClose>
          <Button>Got it</Button>
        </ModalClose>
      }
    >
      <div className="flex flex-col gap-4.5">
        <div className="flex flex-col gap-1">
          <p className="text-title">1. Import a PGN</p>
          <p className="text-body text-muted">
            Paste or drop one game with your repertoire. Each line becomes a drill. Name the chapter
            and pick the side you play.
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-title">2. Train</p>
          <p className="text-body text-muted">
            Select chapters and press Train. Play your side’s moves; the app answers. A wrong move
            turns red: try again. Hint shows the piece, then the move.
          </p>
          <p className="text-body text-muted">
            <strong className="text-text">Order.</strong> In sequence plays the drills one by one,
            in chapter order. Shuffled picks them at random; if your moves fit another drill that
            starts the same way, that drill counts instead. Either way, each drill is completed once
            per session (once per side if you train Both).
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-title">3. Learn new lines</p>
          <p className="text-body text-muted">
            Learn shows every move first, then you practice the line from memory 3 times.
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-title">4. Keep a backup</p>
          <p className="text-body text-muted">
            Your chapters stay in this browser only. Export a backup now and then, and import it on
            another device.
          </p>
        </div>
      </div>
    </Modal>
  );
}
