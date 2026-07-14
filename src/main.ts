import { type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  createChess,
  createInitialFen,
  getCapturedPieces,
  getGameStatus,
  getKingSquareInCheck,
  getLegalTargets,
  tryMove,
  type PromotionPiece
} from './chessLogic.js';
import { getEasyMove, getNormalMove, getHardMove } from './chessAi.js';

type PendingPromotion = {
  from: Square;
  to: Square;
};

type GameState = {
  fen: string;
  positions: string[];
  moves: Move[];
};

type GameMode = 'local' | 'ai-easy' | 'ai-normal' | 'ai-hard';

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const ranks = [8, 7, 6, 5, 4, 3, 2, 1];
const promotionPieces: PromotionPiece[] = ['q', 'r', 'b', 'n'];
const initialFen = createInitialFen();
const root = document.querySelector<HTMLDivElement>('#root');

const pieceGlyphs: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};

const pieceNames: Record<PieceSymbol, string> = {
  k: 'King',
  q: 'Queen',
  r: 'Rook',
  b: 'Bishop',
  n: 'Knight',
  p: 'Pawn'
};

let game: GameState = {
  fen: initialFen,
  positions: [initialFen],
  moves: []
};
let selectedSquare: Square | null = null;
let pendingPromotion: PendingPromotion | null = null;
let isFlipped = false;

let gameMode: GameMode = 'local';
let selectedPlayerColor: 'w' | 'b' | 'random' = 'w';
let currentPlayerColor: Color = 'w';
let isAiThinking = false;

if (!root) {
  throw new Error('Missing root element.');
}

const setGame = (nextGame: GameState) => {
  game = nextGame;
  render();
};

const triggerAiMoveIfNecessary = () => {
  const chess = createChess(game.fen);
  const status = getGameStatus(game.fen);

  if (status.isGameOver || gameMode === 'local' || isAiThinking) {
    return;
  }

  const currentTurn = chess.turn();
  if (currentTurn !== currentPlayerColor) {
    isAiThinking = true;
    render();

    setTimeout(() => {
      let aiMove: Move | null = null;
      if (gameMode === 'ai-easy') {
        aiMove = getEasyMove(game.fen);
      } else if (gameMode === 'ai-normal') {
        aiMove = getNormalMove(game.fen);
      } else if (gameMode === 'ai-hard') {
        aiMove = getHardMove(game.fen);
      }

      if (aiMove) {
        const result = tryMove(game.fen, { from: aiMove.from, to: aiMove.to, promotion: aiMove.promotion as PromotionPiece });
        if (result.ok) {
          selectedSquare = null;
          pendingPromotion = null;
          setGame({
            fen: result.fen,
            positions: [...game.positions, result.fen],
            moves: [...game.moves, result.move]
          });
        }
      }
      isAiThinking = false;
      render();
    }, 450);
  }
};

const makeMove = (from: Square, to: Square, promotion?: PromotionPiece) => {
  if (isAiThinking) return;

  const result = tryMove(game.fen, { from, to, promotion });

  if (!result.ok) {
    if (result.reason === 'promotion-required') {
      pendingPromotion = { from, to };
      render();
    }
    return;
  }

  selectedSquare = null;
  pendingPromotion = null;
  setGame({
    fen: result.fen,
    positions: [...game.positions, result.fen],
    moves: [...game.moves, result.move]
  });

  triggerAiMoveIfNecessary();
};

const resetGame = () => {
  selectedSquare = null;
  pendingPromotion = null;
  isAiThinking = false;

  if (selectedPlayerColor === 'random') {
    currentPlayerColor = Math.random() < 0.5 ? 'w' : 'b';
  } else {
    currentPlayerColor = selectedPlayerColor;
  }

  isFlipped = currentPlayerColor === 'b';

  setGame({ fen: initialFen, positions: [initialFen], moves: [] });
  triggerAiMoveIfNecessary();
};

const undoMove = () => {
  if (game.moves.length === 0 || isAiThinking) {
    return;
  }

  let popCount = 1;
  if (gameMode !== 'local') {
    if (game.moves.length >= 2) {
      popCount = 2;
    } else {
      popCount = 1;
    }
  }

  const positions = game.positions.slice(0, -popCount);
  selectedSquare = null;
  pendingPromotion = null;
  setGame({
    fen: positions.at(-1) ?? initialFen,
    positions,
    moves: game.moves.slice(0, -popCount)
  });

  triggerAiMoveIfNecessary();
};

const createElement = <TagName extends keyof HTMLElementTagNameMap>(
  tagName: TagName,
  className?: string,
  text?: string
) => {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
};

const createButton = (label: string, onClick: () => void, className?: string) => {
  const button = createElement('button', className, label);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
};

const render = () => {
  const chess = createChess(game.fen);
  const status = getGameStatus(game.fen);
  const legalTargets = selectedSquare ? getLegalTargets(game.fen, selectedSquare) : [];
  const capturedPieces = getCapturedPieces(game.moves);
  const checkedKingSquare = getKingSquareInCheck(game.fen);
  const lastMove = game.moves.at(-1);
  const displayedRanks = isFlipped ? [...ranks].reverse() : ranks;
  const displayedFiles = isFlipped ? [...files].reverse() : files;

  root.replaceChildren();

  const appShell = createElement('main', 'app-shell');
  const gameSurface = createElement('section', 'game-surface');
  gameSurface.setAttribute('aria-label', 'Western chess game');

  const boardWrap = createElement('div', 'board-wrap');
  const boardHeader = createElement('div', 'board-header');
  const headerCopy = createElement('div');

  const displayedLabel = isAiThinking ? 'AI is thinking...' : status.label;
  const displayedDetail = isAiThinking ? 'Calculating best move...' : status.detail;

  headerCopy.append(
    createElement('p', 'eyebrow', 'Western Chess'),
    createElement('h1', undefined, displayedLabel),
    createElement('p', undefined, displayedDetail)
  );

  const turnBadgeClass = `turn-badge ${status.turn === 'w' ? 'white-turn' : 'black-turn'} ${isAiThinking ? 'thinking' : ''}`;
  const turnBadge = createElement('div', turnBadgeClass);
  turnBadge.textContent = isAiThinking ? 'Thinking...' : (status.turn === 'w' ? 'White' : 'Black');
  boardHeader.append(headerCopy, turnBadge);

  const board = createElement('div', 'chessboard');
  board.setAttribute('aria-label', 'Chessboard');

  displayedRanks.forEach((rank) => {
    displayedFiles.forEach((file) => {
      const square = `${file}${rank}` as Square;
      const piece = chess.get(square);
      const isLight = (files.indexOf(file) + rank) % 2 === 1;
      const classes = [
        'square',
        isLight ? 'light-square' : 'dark-square',
        selectedSquare === square ? 'selected-square' : '',
        legalTargets.includes(square) ? 'legal-target' : '',
        lastMove?.from === square || lastMove?.to === square ? 'last-move' : '',
        checkedKingSquare === square ? 'checked-king' : ''
      ].filter(Boolean);

      const squareButton = createButton('', () => {
        if (pendingPromotion || status.isGameOver || isAiThinking) {
          return;
        }

        const clickedPiece = chess.get(square);

        if (selectedSquare && legalTargets.includes(square)) {
          makeMove(selectedSquare, square);
          return;
        }

        if (clickedPiece?.color === chess.turn()) {
          selectedSquare = square;
          render();
          return;
        }

        selectedSquare = null;
        render();
      }, classes.join(' '));

      squareButton.setAttribute(
        'aria-label',
        `${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${pieceNames[piece.type]}` : ''}`
      );
      squareButton.draggable = Boolean(piece && piece.color === chess.turn() && !isAiThinking);
      squareButton.addEventListener('dragstart', (event) => {
        if (!piece || piece.color !== chess.turn() || pendingPromotion || status.isGameOver || isAiThinking) {
          event.preventDefault();
          return;
        }

        event.dataTransfer?.setData('text/plain', square);
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = 'move';
        }
        selectedSquare = square;
        render();
      });
      squareButton.addEventListener('dragover', (event) => event.preventDefault());
      squareButton.addEventListener('drop', (event) => {
        event.preventDefault();
        if (isAiThinking) return;
        const from = event.dataTransfer?.getData('text/plain') as Square;
        if (from) {
          makeMove(from, square);
        }
      });

      const fileCoordinate = createElement('span', 'coordinate file-coordinate');
      fileCoordinate.textContent = rank === (isFlipped ? 1 : 8) ? file : '';
      const rankCoordinate = createElement('span', 'coordinate rank-coordinate');
      rankCoordinate.textContent = file === (isFlipped ? 'h' : 'a') ? String(rank) : '';
      squareButton.append(fileCoordinate, rankCoordinate);

      if (piece) {
        const pieceNode = createElement('span', `piece ${piece.color === 'w' ? 'white-piece' : 'black-piece'}`);
        pieceNode.textContent = pieceGlyphs[piece.color][piece.type];
        squareButton.append(pieceNode);
      }

      if (legalTargets.includes(square)) {
        squareButton.append(createElement('span', 'target-dot'));
      }

      board.append(squareButton);
    });
  });

  boardWrap.append(boardHeader, board);

  const sidePanel = createElement('aside', 'side-panel');
  sidePanel.setAttribute('aria-label', 'Game controls and history');

  // Game Settings Panel
  const settingsPanel = createElement('div', 'panel-section settings');
  settingsPanel.append(createElement('h2', undefined, 'Game Settings'));

  const modeGroup = createElement('div', 'settings-group');
  const modeLabel = createElement('label', undefined, 'Opponent');
  modeLabel.setAttribute('for', 'settings-mode');
  const modeSelect = createElement('select');
  modeSelect.id = 'settings-mode';
  
  const modes = [
    { value: 'local', label: 'Local 2-Player' },
    { value: 'ai-easy', label: 'AI - Easy' },
    { value: 'ai-normal', label: 'AI - Normal' },
    { value: 'ai-hard', label: 'AI - Hard' }
  ];
  modes.forEach((m) => {
    const opt = createElement('option');
    opt.value = m.value;
    opt.textContent = m.label;
    opt.selected = gameMode === m.value;
    modeSelect.append(opt);
  });
  modeSelect.addEventListener('change', (e) => {
    gameMode = (e.target as HTMLSelectElement).value as GameMode;
    resetGame();
  });
  modeGroup.append(modeLabel, modeSelect);

  const colorGroup = createElement('div', 'settings-group');
  const colorLabel = createElement('label', undefined, 'Play As');
  colorLabel.setAttribute('for', 'settings-color');
  const colorSelect = createElement('select');
  colorSelect.id = 'settings-color';
  
  const colors = [
    { value: 'w', label: 'White' },
    { value: 'b', label: 'Black' },
    { value: 'random', label: 'Random' }
  ];
  colors.forEach((c) => {
    const opt = createElement('option');
    opt.value = c.value;
    opt.textContent = c.label;
    opt.selected = selectedPlayerColor === c.value;
    colorSelect.append(opt);
  });
  colorSelect.addEventListener('change', (e) => {
    selectedPlayerColor = (e.target as HTMLSelectElement).value as 'w' | 'b' | 'random';
    resetGame();
  });
  colorSelect.disabled = gameMode === 'local';
  colorGroup.append(colorLabel, colorSelect);

  settingsPanel.append(modeGroup, colorGroup);

  const controls = createElement('div', 'panel-section controls');
  controls.append(
    createButton('Restart', resetGame),
    createButton('Undo', undoMove),
    createButton('Flip', () => {
      isFlipped = !isFlipped;
      render();
    })
  );
  controls.querySelectorAll('button')[1].toggleAttribute('disabled', game.moves.length === 0 || isAiThinking);
  controls.querySelectorAll('button')[0].toggleAttribute('disabled', isAiThinking);

  const capturedGrid = createElement('div', 'panel-section captured-grid');
  capturedGrid.append(
    renderCapturedPieces('White captured', 'b', capturedPieces.b),
    renderCapturedPieces('Black captured', 'w', capturedPieces.w)
  );

  const movePanel = createElement('div', 'panel-section move-panel');
  movePanel.append(createElement('h2', undefined, 'Moves'));
  if (game.moves.length === 0) {
    movePanel.append(createElement('p', 'empty-state', 'No moves yet.'));
  } else {
    const moveList = createElement('ol', 'move-list');
    for (let index = 0; index < Math.ceil(game.moves.length / 2); index += 1) {
      const item = createElement('li');
      item.append(
        createElement('span', undefined, `${index + 1}.`),
        createElement('span', undefined, game.moves[index * 2]?.san ?? ''),
        createElement('span', undefined, game.moves[index * 2 + 1]?.san ?? '')
      );
      moveList.append(item);
    }
    movePanel.append(moveList);
  }

  sidePanel.append(settingsPanel, controls, capturedGrid, movePanel);
  gameSurface.append(boardWrap, sidePanel);
  appShell.append(gameSurface);

  if (pendingPromotion) {
    appShell.append(renderPromotionDialog(status.turn));
  }

  root.append(appShell);
};

const renderCapturedPieces = (title: string, color: Color, pieces: PieceSymbol[]) => {
  const capturedBox = createElement('div', 'captured-box');
  capturedBox.append(createElement('h2', undefined, title));
  const captured = createElement('div', 'captured-pieces');
  captured.setAttribute('aria-label', title);

  if (pieces.length === 0) {
    captured.append(createElement('span', 'empty-state', 'None'));
  } else {
    pieces.forEach((piece) => {
      captured.append(createElement('span', color === 'w' ? 'white-piece' : 'black-piece', pieceGlyphs[color][piece]));
    });
  }

  capturedBox.append(captured);
  return capturedBox;
};

const renderPromotionDialog = (turn: Color) => {
  const backdrop = createElement('div', 'promotion-backdrop');
  const dialog = createElement('div', 'promotion-dialog');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Choose promotion piece');
  dialog.append(createElement('h2', undefined, 'Promote pawn'));

  const options = createElement('div', 'promotion-options');
  promotionPieces.forEach((piece) => {
    const button = createButton(pieceGlyphs[turn][piece], () => {
      if (pendingPromotion) {
        makeMove(pendingPromotion.from, pendingPromotion.to, piece);
      }
    });
    button.setAttribute('aria-label', `Promote to ${pieceNames[piece]}`);
    options.append(button);
  });
  dialog.append(options);
  backdrop.append(dialog);

  return backdrop;
};

render();
