import React, { useState, useEffect } from "react";
import "./App.css";

const initialBoard = [
  ["r", "n", "b", "q", "k", "b", "n", "r"],
  ["p", "p", "p", "p", "p", "p", "p", "p"],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  ["P", "P", "P", "P", "P", "P", "P", "P"],
  ["R", "N", "B", "Q", "K", "B", "N", "R"],
];

const symbols = {
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
};

const initialRights = {
  K: true,
  Q: true,
  k: true,
  q: true,
};

const clone = (value) => JSON.parse(JSON.stringify(value));

const isWhite = (piece) => piece && piece === piece.toUpperCase();

const inside = (r, c) =>
  r >= 0 && r < 8 && c >= 0 && c < 8;

const squareName = ([r, c]) =>
  "abcdefgh"[c] + (8 - r);

function findKing(board, white) {
  const king = white ? "K" : "k";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === king) return [r, c];
    }
  }

  return null;
}

// Check whether a square is attacked by the opponent.

function isAttacked(board, r, c, byWhite) {
  const pawnDirection = byWhite ? 1 : -1;
  const pawn = byWhite ? "P" : "p";

  for (const dc of [-1, 1]) {
    const pr = r + pawnDirection;
    const pc = c + dc;

    if (inside(pr, pc) && board[pr][pc] === pawn) {
      return true;
    }
  }

  const knight = byWhite ? "N" : "n";

  const knightMoves = [
    [-2, -1], [-2, 1],
    [-1, -2], [-1, 2],
    [1, -2], [1, 2],
    [2, -1], [2, 1],
  ];

  for (const [dr, dc] of knightMoves) {
    const nr = r + dr;
    const nc = c + dc;

    if (inside(nr, nc) && board[nr][nc] === knight) {
      return true;
    }
  }

  const directions = [
    [-1, 0], [1, 0],
    [0, -1], [0, 1],
    [-1, -1], [-1, 1],
    [1, -1], [1, 1],
  ];

  for (const [dr, dc] of directions) {
    let nr = r + dr;
    let nc = c + dc;
    let distance = 1;

    while (inside(nr, nc)) {
      const piece = board[nr][nc];

      if (piece) {
        if (isWhite(piece) === byWhite) {
          const type = piece.toLowerCase();

          if (
            distance === 1 &&
            type === "k"
          ) return true;

          if (
            (dr === 0 || dc === 0) &&
            (type === "q" || type === "r")
          ) return true;

          if (
            dr !== 0 && dc !== 0 &&
            (type === "q" || type === "b")
          ) return true;
        }

        break;
      }

      nr += dr;
      nc += dc;
      distance++;
    }
  }

  return false;
}

function inCheck(board, white) {
  const king = findKing(board, white);

  if (!king) return true;

  return isAttacked(
    board,
    king[0],
    king[1],
    !white
  );
}

// Generate possible moves for individual pieces.

function pseudoMoves(board, r, c, rights, ep) {
  const piece = board[r][c];

  if (!piece) return [];

  const white = isWhite(piece);
  const type = piece.toLowerCase();

  const moves = [];

  const add = (nr, nc, extra = {}) => {
    if (!inside(nr, nc)) return;

    const target = board[nr][nc];

    if (
      target &&
      (isWhite(target) === white || target.toLowerCase() === "k")
    ) return;

    moves.push({
      from: [r, c],
      to: [nr, nc],
      ...extra,
    });
  };

  if (type === "p") {
    const dir = white ? -1 : 1;
    const startRow = white ? 6 : 1;

    if (
      inside(r + dir, c) &&
      !board[r + dir][c]
    ) {
      add(r + dir, c);

      if (
        r === startRow &&
        !board[r + 2 * dir][c]
      ) {
        add(r + 2 * dir, c, {
          doublePawn: true,
        });
      }
    }

    for (const dc of [-1, 1]) {
      const nr = r + dir;
      const nc = c + dc;

      if (!inside(nr, nc)) continue;

      if (
        board[nr][nc] &&
        isWhite(board[nr][nc]) !== white &&
        board[nr][nc].toLowerCase() !== "k"
      ) {
        add(nr, nc);
      }

      if (ep && ep[0] === nr && ep[1] === nc) {
        add(nr, nc, {
          enPassant: true,
        });
      }
    }
  }

  if (type === "n") {
    const jumps = [
      [-2, -1], [-2, 1],
      [-1, -2], [-1, 2],
      [1, -2], [1, 2],
      [2, -1], [2, 1],
    ];

    jumps.forEach(([dr, dc]) =>
      add(r + dr, c + dc)
    );
  }

  if (["b", "r", "q"].includes(type)) {
    const directions = [
      [-1, 0], [1, 0],
      [0, -1], [0, 1],
      [-1, -1], [-1, 1],
      [1, -1], [1, 1],
    ];

    directions.forEach(([dr, dc]) => {
      const diagonal = dr !== 0 && dc !== 0;

      if (
        (type === "b" && !diagonal) ||
        (type === "r" && diagonal)
      ) return;

      let nr = r + dr;
      let nc = c + dc;

      while (inside(nr, nc)) {
        const target = board[nr][nc];

        if (!target) {
          add(nr, nc);
        } else {
          if (
            isWhite(target) !== white &&
            target.toLowerCase() !== "k"
          ) {
            add(nr, nc);
          }

          break;
        }

        nr += dr;
        nc += dc;
      }
    });
  }

  if (type === "k") {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr || dc) {
          add(r + dr, c + dc);
        }
      }
    }

    // Castling

    const homeRow = white ? 7 : 0;
    const enemy = !white;

    if (
      r === homeRow &&
      c === 4 &&
      !inCheck(board, white)
    ) {
      const kingSide = white ? "K" : "k";
      const queenSide = white ? "Q" : "q";

      if (
        rights[kingSide] &&
        board[homeRow][7] === (white ? "R" : "r") &&
        !board[homeRow][5] &&
        !board[homeRow][6] &&
        !isAttacked(board, homeRow, 5, enemy) &&
        !isAttacked(board, homeRow, 6, enemy)
      ) {
        add(homeRow, 6, {
          castle: "king",
        });
      }

      if (
        rights[queenSide] &&
        board[homeRow][0] === (white ? "R" : "r") &&
        !board[homeRow][1] &&
        !board[homeRow][2] &&
        !board[homeRow][3] &&
        !isAttacked(board, homeRow, 2, enemy) &&
        !isAttacked(board, homeRow, 3, enemy)
      ) {
        add(homeRow, 2, {
          castle: "queen",
        });
      }
    }
  }

  return moves;
}

// Apply a move to a board.

function applyMove(board, move, promotion = "q") {
  const next = clone(board);

  const [[fr, fc], [tr, tc]] = [
    move.from,
    move.to,
  ];

  let piece = next[fr][fc];

  next[fr][fc] = null;

  if (move.enPassant) {
    next[fr][tc] = null;
  }

  if (move.castle === "king") {
    next[tr][5] = next[tr][7];
    next[tr][7] = null;
  }

  if (move.castle === "queen") {
    next[tr][3] = next[tr][0];
    next[tr][0] = null;
  }

  if (
    piece.toLowerCase() === "p" &&
    (tr === 0 || tr === 7)
  ) {
    piece = isWhite(piece)
      ? promotion.toUpperCase()
      : promotion.toLowerCase();
  }

  next[tr][tc] = piece;

  return next;
}

// Update castling rights.

function updateRights(rights, move, piece) {
  const next = { ...rights };

  const [[fr, fc], [tr, tc]] = [
    move.from,
    move.to,
  ];

  if (piece === "K") {
    next.K = false;
    next.Q = false;
  }

  if (piece === "k") {
    next.k = false;
    next.q = false;
  }

  if (fr === 7 && fc === 0) next.Q = false;
  if (fr === 7 && fc === 7) next.K = false;
  if (fr === 0 && fc === 0) next.q = false;
  if (fr === 0 && fc === 7) next.k = false;

  if (tr === 7 && tc === 0) next.Q = false;
  if (tr === 7 && tc === 7) next.K = false;
  if (tr === 0 && tc === 0) next.q = false;
  if (tr === 0 && tc === 7) next.k = false;

  return next;
}

// Get all legal moves for a player.

function allLegalMoves(board, white, rights, ep) {
  const result = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];

      if (!piece || isWhite(piece) !== white) {
        continue;
      }

      const moves = pseudoMoves(
        board, r, c, rights, ep
      );

      moves.forEach(move => {
        const next = applyMove(board, move);

        if (!inCheck(next, white)) {
          result.push(move);
        }
      });
    }
  }

  return result;
}

// Convert a move into standard chess notation.

function getNotation(board, move, legalMoves, rights, ep) {
  const [[fr, fc], [tr, tc]] = [
    move.from,
    move.to,
  ];

  const piece = board[fr][fc];
  const type = piece.toLowerCase();

  if (move.castle === "king") return "O-O";
  if (move.castle === "queen") return "O-O-O";

  const capture = board[tr][tc] || move.enPassant;

  let notation = "";

  if (type !== "p") {
    notation += piece.toUpperCase();

    const alternatives = legalMoves.filter(m =>
      m.to[0] === tr &&
      m.to[1] === tc &&
      (
        m.from[0] !== fr ||
        m.from[1] !== fc
      ) &&
      board[m.from[0]][m.from[1]] === piece
    );

    if (alternatives.length) {
      const sameFile = alternatives.some(
        m => m.from[1] === fc
      );

      const sameRank = alternatives.some(
        m => m.from[0] === fr
      );

      if (!sameFile) notation += "abcdefgh"[fc];
      else if (!sameRank) notation += 8 - fr;
      else notation += squareName([fr, fc]);
    }
  } else if (capture) {
    notation += "abcdefgh"[fc];
  }

  if (capture) notation += "x";

  notation += squareName([tr, tc]);

  if (
    type === "p" &&
    (tr === 0 || tr === 7)
  ) {
    notation += "=Q";
  }

  return notation;
}

function App() {
  const [board, setBoard] = useState(clone(initialBoard));

  const [whiteTurn, setWhiteTurn] = useState(true);

  const [selected, setSelected] = useState(null);

  const [legalMoves, setLegalMoves] = useState([]);

  const [history, setHistory] = useState([]);

  const [moveList, setMoveList] = useState([]);

  const [rights, setRights] = useState(initialRights);

  const [ep, setEp] = useState(null);

  const [whiteTime, setWhiteTime] = useState(600);
  const [blackTime, setBlackTime] = useState(600);

  const [gameOver, setGameOver] = useState(false);

  const [message, setMessage] = useState(
    "White's turn"
  );

  const [capturedWhite, setCapturedWhite] = useState([]);
  const [capturedBlack, setCapturedBlack] = useState([]);

  const [check, setCheck] = useState(false);

  // Calculate legal moves.

  const availableMoves = allLegalMoves(
    board,
    whiteTurn,
    rights,
    ep
  );

  // Timer

  useEffect(() => {
    if (gameOver) return;

    const timer = setInterval(() => {
      if (whiteTurn) {
        setWhiteTime(t => Math.max(0, t - 1));
      } else {
        setBlackTime(t => Math.max(0, t - 1));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [whiteTurn, gameOver]);

  useEffect(() => {
    if (whiteTime === 0 && !gameOver) {
      setGameOver(true);
      setMessage("Black wins on time!");
    }

    if (blackTime === 0 && !gameOver) {
      setGameOver(true);
      setMessage("White wins on time!");
    }
  }, [whiteTime, blackTime, gameOver]);

  // Select piece and highlight moves.

  function handleSquareClick(r, c) {
    if (gameOver) return;

    const piece = board[r][c];

    if (selected) {
      const move = availableMoves.find(m =>
        m.from[0] === selected[0] &&
        m.from[1] === selected[1] &&
        m.to[0] === r &&
        m.to[1] === c
      );

      if (move) {
        makeMove(move);
        return;
      }
    }

    if (
      piece &&
      isWhite(piece) === whiteTurn
    ) {
      setSelected([r, c]);

      setLegalMoves(
        availableMoves.filter(m =>
          m.from[0] === r &&
          m.from[1] === c
        )
      );
    } else {
      setSelected(null);
      setLegalMoves([]);
    }
  }

  // Make a move.

  function makeMove(move) {
    const [[fr, fc], [tr, tc]] = [
      move.from,
      move.to,
    ];

    const piece = board[fr][fc];

    const captured = move.enPassant
      ? board[fr][tc]
      : board[tr][tc];

    const currentMoves = availableMoves;

    let promotion = "q";

    if (
      piece.toLowerCase() === "p" &&
      (tr === 0 || tr === 7)
    ) {
      const choice = window.prompt(
        "Promote pawn to: q, r, b, n",
        "q"
      );

      promotion = ["q", "r", "b", "n"].includes(
        (choice || "q").toLowerCase()
      )
        ? (choice || "q").toLowerCase()
        : "q";
    }

    const notation = getNotation(
      board,
      move,
      currentMoves,
      rights,
      ep
    );

    // Save previous game state for undo.

    const snapshot = {
      board: clone(board),
      whiteTurn,
      rights: { ...rights },
      ep,
      whiteTime,
      blackTime,
      moveList: [...moveList],
      capturedWhite: [...capturedWhite],
      capturedBlack: [...capturedBlack],
      message,
      gameOver,
    };

    setHistory(prev => [...prev, snapshot]);

    const nextBoard = applyMove(
      board,
      move,
      promotion
    );

    const nextRights = updateRights(
      rights,
      move,
      piece
    );

    const nextEp = move.doublePawn
      ? [(fr + tr) / 2, fc]
      : null;

    const nextTurn = !whiteTurn;

    const opponentCheck = inCheck(
      nextBoard,
      nextTurn
    );

    const opponentMoves = allLegalMoves(
      nextBoard,
      nextTurn,
      nextRights,
      nextEp
    );

    let suffix = "";

    if (opponentCheck) {
      suffix = opponentMoves.length ? "+" : "#";
    }

    const finalNotation = notation + suffix;

    const newMoveList = [
      ...moveList,
      {
        number: Math.floor(moveList.length / 2) + 1,
        color: whiteTurn ? "white" : "black",
        notation: finalNotation,
      },
    ];

    setBoard(nextBoard);
    setRights(nextRights);
    setEp(nextEp);
    setMoveList(newMoveList);

    if (captured) {
      if (whiteTurn) {
        setCapturedWhite(prev => [...prev, captured]);
      } else {
        setCapturedBlack(prev => [...prev, captured]);
      }
    }

    setCheck(opponentCheck);

    if (opponentMoves.length === 0) {
      setGameOver(true);

      if (opponentCheck) {
        setMessage(
          `${whiteTurn ? "White" : "Black"} wins by checkmate!`
        );
      } else {
        setMessage("Draw by stalemate!");
      }
    } else {
      setMessage(
        opponentCheck
          ? `${nextTurn ? "White" : "Black"} is in CHECK!`
          : `${nextTurn ? "White" : "Black"}'s turn`
      );
    }

    setWhiteTurn(nextTurn);
    setSelected(null);
    setLegalMoves([]);
  }

  // Undo previous move.

  function undoMove() {
    if (!history.length) return;

    const previous = history[history.length - 1];

    setBoard(previous.board);
    setWhiteTurn(previous.whiteTurn);
    setRights(previous.rights);
    setEp(previous.ep);

    setWhiteTime(previous.whiteTime);
    setBlackTime(previous.blackTime);

    setMoveList(previous.moveList);

    setCapturedWhite(previous.capturedWhite);
    setCapturedBlack(previous.capturedBlack);

    setMessage(previous.message);
    setGameOver(previous.gameOver);

    setHistory(prev => prev.slice(0, -1));

    setSelected(null);
    setLegalMoves([]);
    setCheck(false);
  }

  // Restart game.

  function restartGame() {
    setBoard(clone(initialBoard));

    setWhiteTurn(true);
    setSelected(null);
    setLegalMoves([]);

    setHistory([]);
    setMoveList([]);

    setRights(initialRights);
    setEp(null);

    setWhiteTime(600);
    setBlackTime(600);

    setCapturedWhite([]);
    setCapturedBlack([]);

    setCheck(false);
    setGameOver(false);

    setMessage("White's turn");
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  }

  return (
    <div className="app">

      <header className="header">
        <h1>♟ Chess Master</h1>
        <p>Two Player Offline Chess Game</p>
      </header>

      <main className="game-container">

        <section className="game-area">

          <div className="player-info">

            <div>
              <span className="player-icon">♚</span>
              <div>
                <h3>Black Player</h3>
                <p>Player 2</p>
              </div>
            </div>

            <span className={`timer ${
              !whiteTurn ? "active-timer" : ""
            }`}>
              {formatTime(blackTime)}
            </span>

          </div>

          <div className="chessboard">

            {board.map((row, r) =>
              row.map((piece, c) => {

                const isSelected =
                  selected &&
                  selected[0] === r &&
                  selected[1] === c;

                const isLegal = legalMoves.some(
                  m => m.to[0] === r && m.to[1] === c
                );

                const isCapture = isLegal && piece;

                const light = (r + c) % 2 === 0;

                return (
                  <div
                    key={`${r}-${c}`}
                    className={`square ${
                      light ? "light" : "dark"
                    } ${
                      isSelected ? "selected" : ""
                    } ${
                      isLegal ? "possible-move" : ""
                    } ${
                      isCapture ? "capture-move" : ""
                    }`}
                    onClick={() => handleSquareClick(r, c)}
                  >

                    {piece && (
                      <span className={`piece ${
                        isWhite(piece) ? "white-piece" : "black-piece"
                      }`}>
                        {symbols[piece]}
                      </span>
                    )}

                    {isLegal && !piece && (
                      <span className="move-dot"></span>
                    )}

                    {c === 0 && (
                      <span className="rank">
                        {8 - r}
                      </span>
                    )}

                    {r === 7 && (
                      <span className="file">
                        {"abcdefgh"[c]}
                      </span>
                    )}

                  </div>
                );
              })
            )}

          </div>

          <div className="player-info">

            <div>
              <span className="player-icon">♔</span>
              <div>
                <h3>White Player</h3>
                <p>Player 1</p>
              </div>
            </div>

            <span className={`timer ${
              whiteTurn ? "active-timer" : ""
            }`}>
              {formatTime(whiteTime)}
            </span>

          </div>

          <div className="game-status">
            <h3>{message}</h3>

            {check && !gameOver && (
              <span className="check-label">
                Check!
              </span>
            )}
          </div>

          <div className="game-buttons">

            <button onClick={undoMove}>
              ↶ Undo Move
            </button>

            <button onClick={restartGame}>
              ↻ Restart Game
            </button>

          </div>

        </section>

        <aside className="sidebar">

          <div className="side-card">

            <h2>Move History</h2>

            <div className="move-list">

              {moveList.length === 0 ? (
                <p className="empty-message">
                  No moves yet
                </p>
              ) : (
                <div className="move-header">
                  <span>#</span>
                  <span>White</span>
                  <span>Black</span>
                </div>
              )}

              {Array.from({
                length: Math.ceil(moveList.length / 2)
              }).map((_, index) => {

                const whiteMove = moveList[index * 2];
                const blackMove = moveList[index * 2 + 1];

                return (
                  <div className="move-row" key={index}>
                    <span>{index + 1}.</span>
                    <span>
                      {whiteMove?.notation || ""}
                    </span>
                    <span>
                      {blackMove?.notation || ""}
                    </span>
                  </div>
                );
              })}

            </div>

          </div>

          <div className="side-card">

            <h2>Captured Pieces</h2>

            <p className="captured-title">
              White captured:
            </p>

            <div className="captured-pieces">
              {capturedWhite.map((piece, i) => (
                <span key={i}>{symbols[piece]}</span>
              ))}
            </div>

            <p className="captured-title">
              Black captured:
            </p>

            <div className="captured-pieces">
              {capturedBlack.map((piece, i) => (
                <span key={i}>{symbols[piece]}</span>
              ))}
            </div>

          </div>

          <div className="side-card instructions">

            <h2>How to Play</h2>

            <p>♟ Select a piece to see its legal moves.</p>

            <p>♟ Click a highlighted square to move.</p>

            <p>♟ White plays first.</p>

            <p>♟ Each player gets 10 minutes.</p>

            <p>♟ Use Undo to revert the last move.</p>

          </div>

        </aside>

      </main>

      <footer>
        <p>Chess Master | React.js Mini Project</p>
      </footer>

    </div>
  );
}

export default App;
