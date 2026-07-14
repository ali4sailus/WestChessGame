import { Chess } from 'chess.js';
import {
  createInitialFen,
  getGameStatus,
  getLegalTargets,
  requiresPromotion,
  tryMove
} from './chessLogic.js';
import { getBestMove, getEasyMove } from './chessAi.js';

const assert = (condition: unknown, message: string) => {
  if (!condition) {
    throw new Error(message);
  }
};

const assertEqual = (actual: unknown, expected: unknown, message: string) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${message}\nExpected: ${JSON.stringify(expected)}\nActual: ${JSON.stringify(actual)}`);
  }
};

const tests: Record<string, () => void> = {
  'allows legal moves and rejects illegal moves': () => {
    const start = createInitialFen();
    const legal = tryMove(start, { from: 'e2', to: 'e4' });
    const illegal = tryMove(start, { from: 'e2', to: 'e5' });

    assert(legal.ok, 'Expected e2-e4 to be legal.');
    assertEqual(illegal, { ok: false, reason: 'illegal' }, 'Expected e2-e5 to be illegal.');
  },
  'returns legal move targets for a selected piece': () => {
    assertEqual(getLegalTargets(createInitialFen(), 'g1').sort(), ['f3', 'h3'], 'Expected knight targets.');
  },
  'detects checkmate': () => {
    const chess = new Chess();
    chess.move('f3');
    chess.move('e5');
    chess.move('g4');
    chess.move('Qh4#');
    const status = getGameStatus(chess.fen());

    assertEqual(
      { label: status.label, detail: status.detail, isGameOver: status.isGameOver },
      { label: 'Checkmate', detail: 'Black wins.', isGameOver: true },
      'Expected fool mate checkmate.'
    );
  },
  'detects stalemate': () => {
    const status = getGameStatus('7k/5K2/6Q1/8/8/8/8/8 b - - 0 1');

    assertEqual(
      { label: status.label, isGameOver: status.isGameOver },
      { label: 'Stalemate', isGameOver: true },
      'Expected stalemate.'
    );
  },
  'supports castling': () => {
    const chess = new Chess();
    chess.move('e4');
    chess.move('e5');
    chess.move('Nf3');
    chess.move('Nc6');
    chess.move('Bc4');
    chess.move('Nf6');
    const result = tryMove(chess.fen(), { from: 'e1', to: 'g1' });

    assert(result.ok, 'Expected castling to be legal.');
    if (result.ok) {
      assertEqual(result.move.san, 'O-O', 'Expected kingside castle notation.');
    }
  },
  'supports en passant captures': () => {
    const chess = new Chess();
    chess.move('e4');
    chess.move('a6');
    chess.move('e5');
    chess.move('d5');
    const result = tryMove(chess.fen(), { from: 'e5', to: 'd6' });

    assert(result.ok, 'Expected en passant to be legal.');
    if (result.ok) {
      assert(result.move.flags.includes('e'), 'Expected en passant flag.');
    }
  },
  'requires and applies promotion': () => {
    const fen = '8/P7/8/8/8/8/8/k6K w - - 0 1';
    const result = tryMove(fen, { from: 'a7', to: 'a8', promotion: 'q' });

    assert(requiresPromotion(fen, { from: 'a7', to: 'a8' }), 'Expected promotion to be required.');
    assert(result.ok, 'Expected promotion move to be legal.');
    if (result.ok) {
      assertEqual(result.move.promotion, 'q', 'Expected queen promotion.');
    }
  },
  'AI finds 1-move checkmate': () => {
    const mateFen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    const bestMove = getBestMove(mateFen, 3);
    assert(bestMove !== null, 'Expected AI to find a move.');
    assertEqual(bestMove?.san, 'Qxf7#', 'Expected Scholar\'s Mate checkmate move Qxf7#');
  },
  'AI makes a legal move from initial position': () => {
    const fen = createInitialFen();
    const move = getEasyMove(fen);
    assert(move !== null, 'Expected AI to return a move.');
  }
};

Object.entries(tests).forEach(([name, test]) => {
  test();
  console.log(`✓ ${name}`);
});
