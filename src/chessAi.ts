import { Chess, type Move } from 'chess.js';

// Piece square tables to evaluate positional strength.
// Standard evaluation tables for Pawns, Knights, Bishops, Rooks, Queens, Kings.
const pawnPST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const knightPST = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

const bishopPST = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];

const rookPST = [
  [0,  0,  0,  5,  5,  0,  0,  0],
  [5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  5,  5,  0,  0,  0]
];

const queenPST = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,  0,  5,  5,  5,  5,  0, -5],
  [0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  5,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20]
];

const kingPST = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20, 20,  0,  0,  0,  0, 20, 20],
  [20, 30, 10,  0,  0, 10, 30, 20]
];

// Evaluate the board position from absolute standpoint: positive = white advantage, negative = black advantage
export const evaluateBoard = (chess: Chess): number => {
  let score = 0;
  const board = chess.board();

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (!piece) continue;

      let pieceValue = 0;
      let pstValue = 0;

      switch (piece.type) {
        case 'p':
          pieceValue = 100;
          pstValue = piece.color === 'w' ? pawnPST[r][f] : pawnPST[7 - r][f];
          break;
        case 'n':
          pieceValue = 320;
          pstValue = piece.color === 'w' ? knightPST[r][f] : knightPST[7 - r][f];
          break;
        case 'b':
          pieceValue = 330;
          pstValue = piece.color === 'w' ? bishopPST[r][f] : bishopPST[7 - r][f];
          break;
        case 'r':
          pieceValue = 500;
          pstValue = piece.color === 'w' ? rookPST[r][f] : rookPST[7 - r][f];
          break;
        case 'q':
          pieceValue = 900;
          pstValue = piece.color === 'w' ? queenPST[r][f] : queenPST[7 - r][f];
          break;
        case 'k':
          pieceValue = 20000;
          pstValue = piece.color === 'w' ? kingPST[r][f] : kingPST[7 - r][f];
          break;
      }

      const totalVal = pieceValue + pstValue;
      if (piece.color === 'w') {
        score += totalVal;
      } else {
        score -= totalVal;
      }
    }
  }
  return score;
};

// Minimax with Alpha-Beta Pruning
const minimax = (
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizingPlayer: boolean
): number => {
  if (depth === 0) {
    return evaluateBoard(chess);
  }

  if (chess.isGameOver()) {
    if (chess.isCheckmate()) {
      // The player whose turn it is has been checkmated
      return isMaximizingPlayer ? -100000 - depth : 100000 + depth;
    }
    return 0; // Stalemate, Draw, Repetition, etc.
  }

  const moves = chess.moves({ verbose: true });

  // Move ordering: sort captures and checks first to optimize alpha-beta pruning
  moves.sort((a, b) => {
    const aVal = (a.captured ? 10 : 0) + (a.san.includes('+') ? 5 : 0);
    const bVal = (b.captured ? 10 : 0) + (b.san.includes('+') ? 5 : 0);
    return bVal - aVal;
  });

  if (isMaximizingPlayer) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      maxEval = Math.max(maxEval, evaluation);
      alpha = Math.max(alpha, evaluation);
      if (beta <= alpha) {
        break;
      }
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      minEval = Math.min(minEval, evaluation);
      beta = Math.min(beta, evaluation);
      if (beta <= alpha) {
        break;
      }
    }
    return minEval;
  }
};

// Get the best move at a specified search depth
export const getBestMove = (fen: string, depth: number): Move | null => {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  const isMaximizing = chess.turn() === 'w';
  const candidates: Move[] = [];

  // Sort root moves
  moves.sort((a, b) => {
    const aVal = (a.captured ? 10 : 0) + (a.san.includes('+') ? 5 : 0);
    const bVal = (b.captured ? 10 : 0) + (b.san.includes('+') ? 5 : 0);
    return bVal - aVal;
  });

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, -Infinity, Infinity, false);
      chess.undo();
      if (evaluation > maxEval) {
        maxEval = evaluation;
        candidates.length = 0;
        candidates.push(move);
      } else if (evaluation === maxEval) {
        candidates.push(move);
      }
    }
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const evaluation = minimax(chess, depth - 1, -Infinity, Infinity, true);
      chess.undo();
      if (evaluation < minEval) {
        minEval = evaluation;
        candidates.length = 0;
        candidates.push(move);
      } else if (evaluation === minEval) {
        candidates.push(move);
      }
    }
  }

  if (candidates.length === 0) return moves[0] ?? null;
  // Choose randomly from candidates to vary gameplay
  return candidates[Math.floor(Math.random() * candidates.length)];
};

// Easy Level: 80% random, 20% Depth 1 search
export const getEasyMove = (fen: string): Move | null => {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  if (Math.random() < 0.8) {
    return moves[Math.floor(Math.random() * moves.length)];
  } else {
    return getBestMove(fen, 1);
  }
};

// Normal Level: Depth 2 search
export const getNormalMove = (fen: string): Move | null => {
  return getBestMove(fen, 2);
};

// Hard Level: Depth 3 search
export const getHardMove = (fen: string): Move | null => {
  return getBestMove(fen, 3);
};
