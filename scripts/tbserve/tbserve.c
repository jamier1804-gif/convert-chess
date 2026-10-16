/*
 * Fast local Syzygy prober for level exams, built on Fathom
 * (https://github.com/jdart1/Fathom, MIT; fetched and compiled by
 * scripts/fetch-syzygy.sh). Speaks the same protocol as scripts/tbserver.py:
 *
 *   stdin:  {"id": 1, "fen": "..."}            one request per line
 *   stdout: {"id": 1, "category": "win", "dtz": 21,
 *            "moves": [{"uci": "a2a4", "category": "loss", "dtz": -20}, ...]}
 *
 * Root category/dtz are from the side to move's point of view; each move's
 * are from the point of view of the side to move AFTER it (as Lichess does).
 * One tb_probe_root call yields every legal move's result, so a lookup is a
 * single native probe instead of a probe per move in Python.
 */
#include <ctype.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "tbprobe.h"

struct pos {
  uint64_t white, black, kings, queens, rooks, bishops, knights, pawns;
  unsigned castling, ep;
  bool turn; /* true = white to move */
};

static const char *CATEGORY[5] = {"loss", "blessed-loss", "draw", "cursed-win", "win"};

static bool parse_fen(const char *fen, struct pos *p) {
  memset(p, 0, sizeof *p);
  int rank = 7, file = 0;
  const char *s = fen;
  for (; *s && *s != ' '; s++) {
    char c = *s;
    if (c == '/') { rank--; file = 0; continue; }
    if (c >= '1' && c <= '8') { file += c - '0'; continue; }
    if (rank < 0 || file > 7) return false;
    uint64_t bit = 1ULL << (rank * 8 + file);
    if (isupper((unsigned char)c)) p->white |= bit; else p->black |= bit;
    switch (tolower((unsigned char)c)) {
      case 'k': p->kings |= bit; break;
      case 'q': p->queens |= bit; break;
      case 'r': p->rooks |= bit; break;
      case 'b': p->bishops |= bit; break;
      case 'n': p->knights |= bit; break;
      case 'p': p->pawns |= bit; break;
      default: return false;
    }
    file++;
  }
  if (rank != 0 || *s != ' ') return false;
  s++;
  if (*s == 'w') p->turn = true; else if (*s == 'b') p->turn = false; else return false;
  s++;
  while (*s == ' ') s++;
  if (*s != '-') p->castling = 1; /* any castling right: not in the tablebase */
  while (*s && *s != ' ') s++;
  while (*s == ' ') s++;
  if (*s && *s != '-') {
    if (s[0] < 'a' || s[0] > 'h' || s[1] < '1' || s[1] > '8') return false;
    p->ep = (unsigned)((s[1] - '1') * 8 + (s[0] - 'a'));
  }
  return true;
}

/* Signed DTZ for whoever the category belongs to: + winning, - losing. */
static int signed_dtz(unsigned wdl, unsigned dtz) {
  if (wdl == TB_WIN || wdl == TB_CURSED_WIN) return (int)dtz;
  if (wdl == TB_LOSS || wdl == TB_BLESSED_LOSS) return -(int)dtz;
  return 0;
}

static void square(unsigned sq, char *out) { out[0] = (char)('a' + sq % 8); out[1] = (char)('1' + sq / 8); }

/* Play a tablebase root move (no castling in tablebase positions). */
#define MOVE_BB(b, from, to) (((b) & ~(1ULL << (to)) & ~(1ULL << (from))) | ((((b) >> (from)) & 1ULL) << (to)))
static struct pos play(const struct pos *p, unsigned r) {
  unsigned from = TB_GET_FROM(r), to = TB_GET_TO(r), promotes = TB_GET_PROMOTES(r);
  struct pos c = *p;
  c.white = MOVE_BB(p->white, from, to);
  c.black = MOVE_BB(p->black, from, to);
  c.kings = MOVE_BB(p->kings, from, to);
  c.queens = MOVE_BB(p->queens, from, to);
  c.rooks = MOVE_BB(p->rooks, from, to);
  c.bishops = MOVE_BB(p->bishops, from, to);
  c.knights = MOVE_BB(p->knights, from, to);
  c.pawns = MOVE_BB(p->pawns, from, to);
  c.ep = 0;
  c.turn = !p->turn;
  uint64_t tobit = 1ULL << to;
  if (promotes) {
    c.pawns &= ~tobit;
    if (promotes == TB_PROMOTES_QUEEN) c.queens |= tobit;
    else if (promotes == TB_PROMOTES_ROOK) c.rooks |= tobit;
    else if (promotes == TB_PROMOTES_BISHOP) c.bishops |= tobit;
    else if (promotes == TB_PROMOTES_KNIGHT) c.knights |= tobit;
  } else if (p->pawns & (1ULL << from)) {
    if (TB_GET_EP(r)) {
      uint64_t captured = ~(1ULL << (p->turn ? to - 8 : to + 8));
      c.white &= captured; c.black &= captured; c.pawns &= captured;
    } else if ((to > from ? to - from : from - to) == 16) {
      unsigned skipped = (from + to) / 2; /* only matters if a pawn can take en passant */
      uint64_t takers = tb_pawn_attacks(skipped, p->turn) & c.pawns & (p->turn ? c.black : c.white);
      if (takers) c.ep = skipped;
    }
  }
  return c;
}

/* Category and signed DTZ for the side to move in `c` (what Lichess reports per move). */
static bool probe(const struct pos *c, const char **category, int *dtz) {
  unsigned res = tb_probe_root(c->white, c->black, c->kings, c->queens, c->rooks, c->bishops, c->knights, c->pawns,
                               0, 0, c->ep, c->turn, NULL);
  if (res == TB_RESULT_CHECKMATE) { *category = "loss"; *dtz = 0; return true; }
  if (res == TB_RESULT_STALEMATE) { *category = "draw"; *dtz = 0; return true; }
  if (res == TB_RESULT_FAILED) return false;
  unsigned wdl = TB_GET_WDL(res);
  *category = CATEGORY[wdl];
  *dtz = signed_dtz(wdl, TB_GET_DTZ(res));
  return true;
}

static void answer(long id, const char *fen) {
  struct pos p;
  if (!parse_fen(fen, &p)) { printf("{\"id\": %ld, \"error\": \"invalid fen\"}\n", id); return; }
  if (p.castling) { printf("{\"id\": %ld, \"error\": \"castling rights\"}\n", id); return; }
  if ((unsigned)__builtin_popcountll(p.white | p.black) > TB_LARGEST) {
    printf("{\"id\": %ld, \"error\": \"too many pieces\"}\n", id);
    return;
  }
  unsigned results[TB_MAX_MOVES];
  unsigned res = tb_probe_root(p.white, p.black, p.kings, p.queens, p.rooks, p.bishops, p.knights, p.pawns,
                               0, 0, p.ep, p.turn, results);
  if (res == TB_RESULT_CHECKMATE) { printf("{\"id\": %ld, \"category\": \"loss\", \"dtz\": 0, \"moves\": []}\n", id); return; }
  if (res == TB_RESULT_STALEMATE) { printf("{\"id\": %ld, \"category\": \"draw\", \"dtz\": 0, \"moves\": []}\n", id); return; }
  if (res == TB_RESULT_FAILED) { printf("{\"id\": %ld, \"error\": \"probe failed\"}\n", id); return; }

  unsigned wdl = TB_GET_WDL(res);
  printf("{\"id\": %ld, \"category\": \"%s\", \"dtz\": %d, \"moves\": [", id, CATEGORY[wdl], signed_dtz(wdl, TB_GET_DTZ(res)));
  static const char PROMO[5] = {0, 'q', 'r', 'b', 'n'};
  for (unsigned i = 0; results[i] != TB_RESULT_FAILED; i++) {
    unsigned r = results[i];
    /* Probe the position after the move: its DTZ is what Lichess reports per
     * move (the root result's per-move DTZ counts captures/pawn moves as 1). */
    struct pos child = play(&p, r);
    const char *category;
    int dtz;
    if (!probe(&child, &category, &dtz)) {
      unsigned next = 4 - TB_GET_WDL(r);
      category = CATEGORY[next];
      dtz = signed_dtz(next, TB_GET_DTZ(r));
    }
    char uci[6] = {0};
    square(TB_GET_FROM(r), uci);
    square(TB_GET_TO(r), uci + 2);
    unsigned promotes = TB_GET_PROMOTES(r);
    if (promotes >= 1 && promotes <= 4) uci[4] = PROMO[promotes];
    printf("%s{\"uci\": \"%s\", \"category\": \"%s\", \"dtz\": %d}", i ? ", " : "", uci, category, dtz);
  }
  printf("]}\n");
}

int main(int argc, char **argv) {
  const char *path = NULL;
  for (int i = 1; i < argc; i++) if (!strcmp(argv[i], "--path") && i + 1 < argc) path = argv[++i];
  if (!path || !tb_init(path) || TB_LARGEST == 0) {
    fprintf(stderr, "tbserve: no tablebase files at %s\n", path ? path : "(none)");
    return 1;
  }
  char line[1024];
  while (fgets(line, sizeof line, stdin)) {
    long id = -1;
    char fen[128] = {0};
    const char *idp = strstr(line, "\"id\"");
    if (idp && (idp = strchr(idp, ':'))) id = strtol(idp + 1, NULL, 10);
    const char *fp = strstr(line, "\"fen\"");
    if (fp && (fp = strchr(fp, ':')) && (fp = strchr(fp, '"'))) {
      fp++;
      size_t n = strcspn(fp, "\"");
      if (n < sizeof fen) memcpy(fen, fp, n);
    }
    if (!fen[0]) printf("{\"id\": %ld, \"error\": \"no fen\"}\n", id); else answer(id, fen);
    fflush(stdout);
  }
  return 0;
}
