import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

export type PromotionPiece = Extract<PieceSymbol, 'q' | 'r' | 'b' | 'n'>;

export type MoveRequest = {
  from: Square;
  to: Square;
  promotion?: PromotionPiece;
};

export type MoveResult =
  | { ok: true; fen: string; move: Move }
  | { ok: false; reason: 'illegal' | 'promotion-required' };

export type GameStatus = {
  label: string;
  detail: string;
  isGameOver: boolean;
  turn: Color;
};

export const createInitialFen = () => new Chess().fen();

export const createChess = (fen: string) => new Chess(fen);

export const getLegalTargets = (fen: string, square: Square) => {
  const chess = createChess(fen);
  return chess.moves({ square, verbose: true }).map((move) => move.to);
};

export const requiresPromotion = (fen: string, request: MoveRequest) => {
  const chess = createChess(fen);
  const piece = chess.get(request.from);

  if (!piece || piece.type !== 'p') {
    return false;
  }

  const promotionRank = piece.color === 'w' ? '8' : '1';
  const isPromotionRank = request.to.endsWith(promotionRank);
  const hasPromotionMove = chess
    .moves({ square: request.from, verbose: true })
    .some((move) => move.to === request.to && move.promotion);

  return isPromotionRank && hasPromotionMove && !request.promotion;
};

export const tryMove = (fen: string, request: MoveRequest): MoveResult => {
  if (requiresPromotion(fen, request)) {
    return { ok: false, reason: 'promotion-required' };
  }

  const chess = createChess(fen);

  try {
    const move = chess.move(request);
    return move ? { ok: true, fen: chess.fen(), move } : { ok: false, reason: 'illegal' };
  } catch {
    return { ok: false, reason: 'illegal' };
  }
};

export const getGameStatus = (fen: string): GameStatus => {
  const chess = createChess(fen);
  const turn = chess.turn();
  const side = turn === 'w' ? 'White' : 'Black';

  if (chess.isCheckmate()) {
    const winner = turn === 'w' ? 'Black' : 'White';
    return {
      label: 'Checkmate',
      detail: `${winner} wins.`,
      isGameOver: true,
      turn
    };
  }

  if (chess.isStalemate()) {
    return {
      label: 'Stalemate',
      detail: 'No legal moves remain.',
      isGameOver: true,
      turn
    };
  }

  if (chess.isDraw()) {
    return {
      label: 'Draw',
      detail: 'The game is drawn.',
      isGameOver: true,
      turn
    };
  }

  if (chess.inCheck()) {
    return {
      label: `${side} is in check`,
      detail: 'Find a safe move.',
      isGameOver: false,
      turn
    };
  }

  return {
    label: `${side} to move`,
    detail: 'Local two-player game.',
    isGameOver: false,
    turn
  };
};

export const getCapturedPieces = (moves: Move[]) => {
  const captured: Record<Color, PieceSymbol[]> = { w: [], b: [] };

  moves.forEach((move) => {
    if (move.captured) {
      const capturedColor = move.color === 'w' ? 'b' : 'w';
      captured[capturedColor].push(move.captured);
    }
  });

  return captured;
};

export const getKingSquareInCheck = (fen: string): Square | null => {
  const chess = createChess(fen);

  if (!chess.inCheck()) {
    return null;
  }

  const checkedColor = chess.turn();
  const board = chess.board();

  for (let rankIndex = 0; rankIndex < board.length; rankIndex += 1) {
    for (let fileIndex = 0; fileIndex < board[rankIndex].length; fileIndex += 1) {
      const piece = board[rankIndex][fileIndex];
      if (piece?.type === 'k' && piece.color === checkedColor) {
        const file = String.fromCharCode(97 + fileIndex);
        const rank = 8 - rankIndex;
        return `${file}${rank}` as Square;
      }
    }
  }

  return null;
};
