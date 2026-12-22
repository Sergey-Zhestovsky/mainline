import { expect, type Locator, type Page } from '@playwright/test';

/** A board square, such as `e4`. */
export type TSquare =
  `${'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h'}${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;

/** The Training page's object. It finds parts by role and accessible name, as a user would. */
export class TrainingPage {
  readonly board: Locator;
  readonly panel: Locator;
  readonly status: Locator;
  readonly progress: Locator;
  readonly drillCounter: Locator;
  readonly moveList: Locator;
  readonly hintButton: Locator;
  readonly retryButton: Locator;
  readonly nextDrillButton: Locator;
  readonly finishButton: Locator;
  readonly learnButton: Locator;
  readonly startPracticeButton: Locator;
  readonly showAgainButton: Locator;
  readonly skipButton: Locator;
  readonly retryDrillButton: Locator;
  readonly endButton: Locator;
  readonly endDialog: Locator;
  readonly saveError: Locator;
  readonly takenOver: Locator;

  /** The chessground board inside the Board region, whose box the squares are measured from. */
  private readonly cgBoard: Locator;

  constructor(readonly page: Page) {
    this.board = page.getByRole('region', { name: 'Board' });
    this.panel = page.getByRole('complementary', { name: 'Drill' });
    this.status = this.panel.getByRole('status');
    this.progress = page.getByRole('progressbar', { name: 'Session progress' });
    this.drillCounter = this.board.getByText(/^Drill \d+ of \d+$/);
    this.moveList = this.panel.getByRole('log', { name: 'Moves' });
    this.hintButton = this.panel.getByRole('button', { name: /^(Hint|Show the move)$/ });
    this.retryButton = this.panel.getByRole('button', { name: 'Retry', exact: true });
    this.nextDrillButton = this.panel.getByRole('button', { name: 'Next drill' });
    this.finishButton = this.panel.getByRole('button', { name: 'Finish session' });
    this.learnButton = this.panel.getByRole('button', { name: 'Learn', exact: true });
    this.startPracticeButton = this.panel.getByRole('button', {
      name: /^(Start practice|Practice again|Final practice)$/,
    });
    this.showAgainButton = this.panel.getByRole('button', { name: 'Show again' });
    this.skipButton = this.panel.getByRole('button', { name: 'Skip', exact: true });
    this.retryDrillButton = this.panel.getByRole('button', { name: 'Retry drill' });
    this.endButton = this.board.getByRole('button', { name: 'End session' });
    this.endDialog = page.getByRole('alertdialog', { name: 'End this session?' });
    this.saveError = page.getByText('The session could not be saved.');
    this.takenOver = page.getByText('Session open in another tab');
    this.cgBoard = this.board.locator('cg-board');
  }

  /** Finds the move list's cells that hold a played move, in order. */
  get playedMoves() {
    return this.moveList.locator('li > span:not(:first-child)').filter({ hasText: /^[^…]+$/ });
  }

  /**
   * Finds the board's squares marked with a class, such as `move-dest` or `hint`. chessground
   * keeps unused marks in the page, hidden, so only visible ones count.
   */
  markedSquares(mark: string) {
    return this.board.locator(`square.${mark}:visible`);
  }

  /** Waits until it is the user's turn on a drill that is being played. */
  async waitForYourMove() {
    await expect(this.status).toContainText('Your move');
  }

  /** Reads the center of a square on screen, from either side of the board. */
  async square(square: TSquare) {
    // An alert above the board can push its bottom below the screen; a user scrolls to it.
    await this.cgBoard.scrollIntoViewIfNeeded();
    const box = await this.cgBoard.boundingBox();
    if (!box) throw new Error('The board is not on screen.');

    const isBlack = await this.board
      .locator('.cg-wrap')
      .evaluate((element) => element.classList.contains('orientation-black'));
    const file = 'abcdefgh'.indexOf(square[0]!);
    const rank = Number(square[1]) - 1;
    const column = isBlack ? 7 - file : file;
    const row = isBlack ? rank : 7 - rank;
    const size = box.width / 8;

    return { x: box.x + (column + 0.5) * size, y: box.y + (row + 0.5) * size };
  }

  /** Drags a piece from one square to another, as a user does with the mouse. */
  async dragMove(from: TSquare, to: TSquare) {
    const start = await this.square(from);
    const end = await this.square(to);

    await this.page.mouse.move(start.x, start.y);
    await this.page.mouse.down();
    await this.page.mouse.move(end.x, end.y, { steps: 8 });
    await this.page.mouse.up();
  }

  /** Moves a piece by clicking its square, then the square it goes to. */
  async clickMove(from: TSquare, to: TSquare) {
    await this.clickSquare(from);
    await this.clickSquare(to);
  }

  /**
   * Presses the mouse on a square and keeps it down. A user's click lasts long enough for the app
   * to react to the press before the button comes up; release with `page.mouse.up()`.
   */
  async pressSquare(square: TSquare) {
    const point = await this.square(square);
    await this.page.mouse.move(point.x, point.y);
    await this.page.mouse.down();
  }

  /** Clicks one square. */
  async clickSquare(square: TSquare) {
    const point = await this.square(square);
    await this.page.mouse.click(point.x, point.y);
  }

  /** Ends the session through End session and its confirmation. */
  async endSession() {
    await this.endButton.click();
    await this.endDialog.getByRole('button', { name: 'End session' }).click();
  }
}
