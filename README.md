# Western Chess Browser Game

A beautiful, lightweight, zero-dependency browser chess game built with vanilla HTML, CSS, and TypeScript. The application uses `chess.js` for robust chess rules and state validation, and features a responsive design, board controls, captured pieces tracking, and move history.

## Features

- **Local Two-Player Game**: Play chess locally with a friend on the same screen.
- **Drag-and-Drop / Click-to-Move**: Drag pieces to move them or click a piece and then click a legal target square.
- **Move Validation**: Highlights legal moves for the selected piece and shows check, checkmate, stalemate, and draw alerts.
- **Game Controls**:
  - **Restart**: Start a fresh game.
  - **Undo**: Revert the last move.
  - **Flip**: Rotate the board to view it from the other player's perspective.
- **Pawn Promotion**: Prompts with an overlay dialog to select Queen, Rook, Bishop, or Knight when a pawn reaches the eighth rank.
- **Move Log**: Chronological list of moves in algebraic notation (e.g., `e4`, `Nf3`).
- **Captured Pieces Counter**: Displays captured pieces for both sides.

## Project Structure

```
├── .agents/                 # Workspace agent customizations
├── dist/                    # Compiled JavaScript files
├── node_modules/            # Installed dependencies
├── scripts/
│   └── dev-server.mjs       # Custom development HTTP server
├── src/
│   ├── chessLogic.ts        # Game status, moves, captured pieces, and promotion logic
│   ├── chessLogic.test.ts   # Unit tests for the chess logic wrapper
│   ├── main.ts              # UI rendering and event loop
│   └── styles.css           # Modern styles for the board and layout
├── index.html               # Game host page
├── package.json             # NPM package scripts and dependencies
├── tsconfig.json            # Base TypeScript configuration
└── tsconfig.app.json        # Frontend TypeScript compiler configuration
```

## Getting Started

### Prerequisites

You will need [Node.js](https://nodejs.org/) installed, and ideally [pnpm](https://pnpm.io/) (though `npm` or `yarn` work too).

### Installation

Install the project dependencies:

```bash
pnpm install
# or
npm install
```

### Running the Development Server

To build the TypeScript files and start the lightweight local development server:

```bash
pnpm dev
# or
npm run dev
```

The application will compile the TypeScript source files and start a server at:
**[http://127.0.0.1:5173](http://127.0.0.1:5173)**

### Building the Project

To build the TypeScript files to the `dist` directory:

```bash
pnpm build
# or
npm run build
```

### Running Tests

To run the unit tests for the chess logic:

```bash
pnpm test
# or
npm run test
```
