#!/usr/bin/env python3
"""Verify the mastery drills against the local Syzygy tables.

Run with PYTHONPATH=bin/pylib python3 scripts/drills/verify-triangulation-mastery.py.
"""
import json
from pathlib import Path
import chess
import chess.syzygy

positions = json.loads(Path('scripts/drills/triangulation-mastery.json').read_text())
assert len({row['fen'] for row in positions}) == len(positions)
with chess.syzygy.open_tablebase('bin/syzygy') as tablebase:
    for row in positions:
        board = chess.Board(row['fen'])
        assert board.is_valid() and board.turn == chess.WHITE, row['id']
        assert tablebase.probe_wdl(board) == 2, row['id']
        start = board.board_fen()
        winning_moves = []
        for move in list(board.legal_moves):
            piece = board.piece_at(move.from_square)
            board.push(move)
            result = -tablebase.probe_wdl(board)
            board.pop()
            if result == 2:
                winning_moves.append(move)
                assert piece.piece_type == chess.KING, (row['id'], move)
        assert winning_moves and len(winning_moves) < board.legal_moves.count(), row['id']
        king_squares = [board.king(chess.WHITE)]
        for index, uci in enumerate(row['triangle']):
            move = chess.Move.from_uci(uci)
            assert move in board.legal_moves, (row['id'], uci)
            assert board.piece_at(move.from_square).piece_type == chess.KING, (row['id'], uci)
            board.push(move)
            assert tablebase.probe_wdl(board) * (1 if board.turn == chess.WHITE else -1) == 2, (row['id'], uci)
            if index in (0, 2):
                king_squares.append(board.king(chess.WHITE))
        assert len(set(king_squares)) == 3 and board.board_fen() == start and board.turn == chess.BLACK, row['id']
        print(row['id'], 'verified:', len(winning_moves), 'winning king moves and a complete triangle')
