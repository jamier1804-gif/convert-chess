<script lang="ts">
  import { goto } from '$app/navigation';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import { isPremium } from '$lib/stores/tier';
  import { isCourseLocked } from '$lib/data/courses';
  import { showFeaturePaywall } from '$lib/stores/paywall';

  export let course: any;

  // Locked = Premium-only course AND user isn't Premium. Recomputed when the
  // tier store flips so an upgrade clears the lock without a hard reload.
  $: locked = isCourseLocked(course.id, $isPremium);

  // Lichess cburnett data URIs (extracted from chessground.cburnett.css)
  const cburnettUris: Record<string, string> = {
    wP: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PHBhdGggZD0iTTIyLjUgOWMtMi4yMSAwLTQgMS43OS00IDQgMCAuODkuMjkgMS43MS43OCAyLjM4QzE3LjMzIDE2LjUgMTYgMTguNTkgMTYgMjFjMCAyLjAzLjk0IDMuODQgMi40MSA1LjAzLTMgMS4wNi03LjQxIDUuNTUtNy40MSAxMy40N2gyM2MwLTcuOTItNC40MS0xMi40MS03LjQxLTEzLjQ3IDEuNDctMS4xOSAyLjQxLTMgMi40MS01LjAzIDAtMi40MS0xLjMzLTQuNS0zLjI4LTUuNjIuNDktLjY3Ljc4LTEuNDkuNzgtMi4zOCAwLTIuMjEtMS43OS00LTQtNHoiIGZpbGw9IiNmZmYiIHN0cm9rZT0iIzAwMCIgc3Ryb2tlLXdpZHRoPSIxLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvc3ZnPg==',
    wB: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxnIGZpbGw9IiNmZmYiIHN0cm9rZS1saW5lY2FwPSJidXR0Ij48cGF0aCBkPSJNOSAzNmMzLjM5LS45NyAxMC4xMS40MyAxMy41LTIgMy4zOSAyLjQzIDEwLjExIDEuMDMgMTMuNSAyIDAgMCAxLjY1LjU0IDMgMi0uNjguOTctMS42NS45OS0zIC41LTMuMzktLjk3LTEwLjExLjQ2LTEzLjUtMS0zLjM5IDEuNDYtMTAuMTEuMDMtMTMuNSAxLTEuMzU0LjQ5LTIuMzIzLjQ3LTMtLjUgMS4zNTQtMS45NCAzLTIgMy0yeiIvPjxwYXRoIGQ9Ik0xNSAzMmMyLjUgMi41IDEyLjUgMi41IDE1IDAgLjUtMS41IDAtMiAwLTIgMC0yLjUtMi41LTQtMi41LTQgNS41LTEuNSA2LTExLjUtNS0xNS41LTExIDQtMTAuNSAxNC01IDE1LjUgMCAwLTIuNSAxLjUtMi41IDQgMCAwLS41LjUgMCAyeiIvPjxwYXRoIGQ9Ik0yNSA4YTIuNSAyLjUgMCAxIDEtNSAwIDIuNSAyLjUgMCAxIDEgNSAweiIvPjwvZz48cGF0aCBkPSJNMTcuNSAyNmgxME0xNSAzMGgxNW0tNy41LTE0LjV2NU0yMCAxOGg1IiBzdHJva2UtbGluZWpvaW49Im1pdGVyIi8+PC9nPjwvc3ZnPg==',
    wN: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yMiAxMGMxMC41IDEgMTYuNSA4IDE2IDI5SDE1YzAtOSAxMC02LjUgOC0yMSIgZmlsbD0iI2ZmZiIvPjxwYXRoIGQ9Ik0yNCAxOGMuMzggMi45MS01LjU1IDcuMzctOCA5LTMgMi0yLjgyIDQuMzQtNSA0LTEuMDQyLS45NCAxLjQxLTMuMDQgMC0zLTEgMCAuMTkgMS4yMy0xIDItMSAwLTQuMDAzIDEtNC00IDAtMiA2LTEyIDYtMTJzMS44OS0xLjkgMi0zLjVjLS43My0uOTk0LS41LTItLjUtMyAxLTEgMyAyLjUgMyAyLjVoMnMuNzgtMS45OTIgMi41LTNjMSAwIDEgMyAxIDMiIGZpbGw9IiNmZmYiLz48cGF0aCBkPSJNOS41IDI1LjVhLjUuNSAwIDEgMS0xIDAgLjUuNSAwIDEgMSAxIDB6bTUuNDMzLTkuNzVhLjUgMS41IDMwIDEgMS0uODY2LS41LjUgMS41IDMwIDEgMSAuODY2LjV6IiBmaWxsPSIjMDAwIi8+PC9nPjwvc3ZnPg==',
    wR: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0iI2ZmZiIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik05IDM5aDI3di0zSDl2M3ptMy0zdi00aDIxdjRIMTJ6bS0xLTIyVjloNHYyaDVWOWg1djJoNVY5aDR2NSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiLz48cGF0aCBkPSJNMzQgMTRsLTMgM0gxNGwtMy0zIi8+PHBhdGggZD0iTTMxIDE3djEyLjVIMTRWMTciIHN0cm9rZS1saW5lY2FwPSJidXR0IiBzdHJva2UtbGluZWpvaW49Im1pdGVyIi8+PHBhdGggZD0iTTMxIDI5LjVsMS41IDIuNWgtMjBsMS41LTIuNSIvPjxwYXRoIGQ9Ik0xMSAxNGgyMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVqb2luPSJtaXRlciIvPjwvZz48L3N2Zz4=',
    wQ: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0iI2ZmZiIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik04IDEyYTIgMiAwIDEgMS00IDAgMiAyIDAgMSAxIDQgMHptMTYuNS00LjVhMiAyIDAgMSAxLTQgMCAyIDIgMCAxIDEgNCAwek00MSAxMmEyIDIgMCAxIDEtNCAwIDIgMiAwIDEgMSA0IDB6TTE2IDguNWEyIDIgMCAxIDEtNCAwIDIgMiAwIDEgMSA0IDB6TTMzIDlhMiAyIDAgMSAxLTQgMCAyIDIgMCAxIDEgNCAweiIvPjxwYXRoIGQ9Ik05IDI2YzguNS0xLjUgMjEtMS41IDI3IDBsMi0xMi03IDExVjExbC01LjUgMTMuNS0zLTE1LTMgMTUtNS41LTE0VjI1TDcgMTRsMiAxMnoiIHN0cm9rZS1saW5lY2FwPSJidXR0Ii8+PHBhdGggZD0iTTkgMjZjMCAyIDEuNSAyIDIuNSA0IDEgMS41IDEgMSAuNSAzLjUtMS41IDEtMS41IDIuNS0xLjUgMi41LTEuNSAxLjUuNSAyLjUuNSAyLjUgNi41IDEgMTYuNSAxIDIzIDAgMCAwIDEuNS0xIDAtMi41IDAgMCAuNS0xLjUtMS0yLjUtLjUtMi41LS41LTIgLjUtMy41IDEtMiAyLjUtMiAyLjUtNC04LjUtMS41LTE4LjUtMS41LTI3IDB6IiBzdHJva2UtbGluZWNhcD0iYnV0dCIvPjxwYXRoIGQ9Ik0xMS41IDMwYzMuNS0xIDE4LjUtMSAyMiAwTTEyIDMzLjVjNi0xIDE1LTEgMjEgMCIgZmlsbD0ibm9uZSIvPjwvZz48L3N2Zz4=',
    wK: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yMi41IDExLjYzVjZNMjAgOGg1IiBzdHJva2UtbGluZWpvaW49Im1pdGVyIi8+PHBhdGggZD0iTTIyLjUgMjVzNC41LTcuNSAzLTEwLjVjMCAwLTEtMi41LTMtMi41cy0zIDIuNS0zIDIuNWMtMS41IDMgMyAxMC41IDMgMTAuNSIgZmlsbD0iI2ZmZiIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0ibWl0ZXIiLz48cGF0aCBkPSJNMTEuNSAzN2M1LjUgMy41IDE1LjUgMy41IDIxIDB2LTdzOS00LjUgNi0xMC41Yy00LTYuNS0xMy41LTMuNS0xNiA0VjI3di0zLjVjLTMuNS03LjUtMTMtMTAuNS0xNi00LTMgNiA1IDEwIDUgMTBWMzd6IiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTExLjUgMzBjNS41LTMgMTUuNS0zIDIxIDBtLTIxIDMuNWM1LjUtMyAxNS41LTMgMjEgMG0tMjEgMy41YzUuNS0zIDE1LjUtMyAyMSAwIi8+PC9nPjwvc3ZnPg==',
    bP: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PHBhdGggZD0iTTIyLjUgOWMtMi4yMSAwLTQgMS43OS00IDQgMCAuODkuMjkgMS43MS43OCAyLjM4QzE3LjMzIDE2LjUgMTYgMTguNTkgMTYgMjFjMCAyLjAzLjk0IDMuODQgMi40MSA1LjAzLTMgMS4wNi03LjQxIDUuNTUtNy40MSAxMy40N2gyM2MwLTcuOTItNC40MS0xMi40MS03LjQxLTEzLjQ3IDEuNDctMS4xOSAyLjQxLTMgMi40MS01LjAzIDAtMi40MS0xLjMzLTQuNS0zLjI4LTUuNjIuNDktLjY3Ljc4LTEuNDkuNzgtMi4zOCAwLTIuMjEtMS43OS00LTQtNHoiIHN0cm9rZT0iIzAwMCIgc3Ryb2tlLXdpZHRoPSIxLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvc3ZnPg==',
    bB: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxnIGZpbGw9IiMwMDAiIHN0cm9rZS1saW5lY2FwPSJidXR0Ij48cGF0aCBkPSJNOSAzNmMzLjM5LS45NyAxMC4xMS40MyAxMy41LTIgMy4zOSAyLjQzIDEwLjExIDEuMDMgMTMuNSAyIDAgMCAxLjY1LjU0IDMgMi0uNjguOTctMS42NS45OS0zIC41LTMuMzktLjk3LTEwLjExLjQ2LTEzLjUtMS0zLjM5IDEuNDYtMTAuMTEuMDMtMTMuNSAxLTEuMzU0LjQ5LTIuMzIzLjQ3LTMtLjUgMS4zNTQtMS45NCAzLTIgMy0yeiIvPjxwYXRoIGQ9Ik0xNSAzMmMyLjUgMi41IDEyLjUgMi41IDE1IDAgLjUtMS41IDAtMiAwLTIgMC0yLjUtMi41LTQtMi41LTQgNS41LTEuNSA2LTExLjUtNS0xNS41LTExIDQtMTAuNSAxNC01IDE1LjUgMCAwLTIuNSAxLjUtMi41IDQgMCAwLS41LjUgMCAyeiIvPjxwYXRoIGQ9Ik0yNSA4YTIuNSAyLjUgMCAxIDEtNSAwIDIuNSAyLjUgMCAxIDEgNSAweiIvPjwvZz48cGF0aCBkPSJNMTcuNSAyNmgxME0xNSAzMGgxNW0tNy41LTE0LjV2NU0yMCAxOGg1IiBzdHJva2U9IiNlY2VjZWMiIHN0cm9rZS1saW5lam9pbj0ibWl0ZXIiLz48L2c+PC9zdmc+',
    bN: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yMiAxMGMxMC41IDEgMTYuNSA4IDE2IDI5SDE1YzAtOSAxMC02LjUgOC0yMSIgZmlsbD0iIzAwMCIvPjxwYXRoIGQ9Ik0yNCAxOGMuMzggMi45MS01LjU1IDcuMzctOCA5LTMgMi0yLjgyIDQuMzQtNSA0LTEuMDQyLS45NCAxLjQxLTMuMDQgMC0zLTEgMCAuMTkgMS4yMy0xIDItMSAwLTQuMDAzIDEtNC00IDAtMiA2LTEyIDYtMTJzMS44OS0xLjkgMi0zLjVjLS43My0uOTk0LS41LTItLjUtMyAxLTEgMyAyLjUgMyAyLjVoMnMuNzgtMS45OTIgMi41LTNjMSAwIDEgMyAxIDMiIGZpbGw9IiMwMDAiLz48cGF0aCBkPSJNOS41IDI1LjVhLjUuNSAwIDEgMS0xIDAgLjUuNSAwIDEgMSAxIDB6bTUuNDMzLTkuNzVhLjUgMS41IDMwIDEgMS0uODY2LS41LjUgMS41IDMwIDEgMSAuODY2LjV6IiBmaWxsPSIjZWNlY2VjIiBzdHJva2U9IiNlY2VjZWMiLz48cGF0aCBkPSJNMjQuNTUgMTAuNGwtLjQ1IDEuNDUuNS4xNWMzLjE1IDEgNS42NSAyLjQ5IDcuOSA2Ljc1UzM1Ljc1IDI5LjA2IDM1LjI1IDM5bC0uMDUuNWgyLjI1bC4wNS0uNWMuNS0xMC4wNi0uODgtMTYuODUtMy4yNS0yMS4zNC0yLjM3LTQuNDktNS43OS02LjY0LTkuMTktNy4xNmwtLjUxLS4xeiIgZmlsbD0iI2VjZWNlYyIgc3Ryb2tlPSJub25lIi8+PC9nPjwvc3ZnPg==',
    bR: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik05IDM5aDI3di0zSDl2M3ptMy41LTdsMS41LTIuNWgxN2wxLjUgMi41aC0yMHptLS41IDR2LTRoMjF2NEgxMnoiIHN0cm9rZS1saW5lY2FwPSJidXR0Ii8+PHBhdGggZD0iTTE0IDI5LjV2LTEzaDE3djEzSDE0eiIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiIHN0cm9rZS1saW5lam9pbj0ibWl0ZXIiLz48cGF0aCBkPSJNMTQgMTYuNUwxMSAxNGgyM2wtMyAyLjVIMTR6TTExIDE0VjloNHYyaDVWOWg1djJoNVY5aDR2NUgxMXoiIHN0cm9rZS1saW5lY2FwPSJidXR0Ii8+PHBhdGggZD0iTTEyIDM1LjVoMjFtLTIwLTRoMTltLTE4LTJoMTdtLTE3LTEzaDE3TTExIDE0aDIzIiBmaWxsPSJub25lIiBzdHJva2U9IiNlY2VjZWMiIHN0cm9rZS13aWR0aD0iMSIgc3Ryb2tlLWxpbmVqb2luPSJtaXRlciIvPjwvZz48L3N2Zz4=',
    bQ: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxnIHN0cm9rZT0ibm9uZSI+PGNpcmNsZSBjeD0iNiIgY3k9IjEyIiByPSIyLjc1Ii8+PGNpcmNsZSBjeD0iMTQiIGN5PSI5IiByPSIyLjc1Ii8+PGNpcmNsZSBjeD0iMjIuNSIgY3k9IjgiIHI9IjIuNzUiLz48Y2lyY2xlIGN4PSIzMSIgY3k9IjkiIHI9IjIuNzUiLz48Y2lyY2xlIGN4PSIzOSIgY3k9IjEyIiByPSIyLjc1Ii8+PC9nPjxwYXRoIGQ9Ik05IDI2YzguNS0xLjUgMjEtMS41IDI3IDBsMi41LTEyLjVMMzEgMjVsLS4zLTE0LjEtNS4yIDEzLjYtMy0xNC41LTMgMTQuNS01LjItMTMuNkwxNCAyNSA2LjUgMTMuNSA5IDI2eiIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiLz48cGF0aCBkPSJNOSAyNmMwIDIgMS41IDIgMi41IDQgMSAxLjUgMSAxIC41IDMuNS0xLjUgMS0xLjUgMi41LTEuNSAyLjUtMS41IDEuNS41IDIuNS41IDIuNSA2LjUgMSAxNi41IDEgMjMgMCAwIDAgMS41LTEgMC0yLjUgMCAwIC41LTEuNS0xLTIuNS0uNS0yLjUtLjUtMiAuNS0zLjUgMS0yIDIuNS0yIDIuNS00LTguNS0xLjUtMTguNS0xLjUtMjcgMHoiIHN0cm9rZS1saW5lY2FwPSJidXR0Ii8+PHBhdGggZD0iTTExIDM4LjVhMzUgMzUgMSAwIDAgMjMgMCIgZmlsbD0ibm9uZSIgc3Ryb2tlLWxpbmVjYXA9ImJ1dHQiLz48cGF0aCBkPSJNMTEgMjlhMzUgMzUgMSAwIDEgMjMgMG0tMjEuNSAyLjVoMjBtLTIxIDNhMzUgMzUgMSAwIDAgMjIgMG0tMjMgM2EzNSAzNSAxIDAgMCAyNCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiNlY2VjZWMiLz48L2c+PC9zdmc+',
    bK: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NSIgaGVpZ2h0PSI0NSI+PGcgZmlsbD0ibm9uZSIgZmlsbC1ydWxlPSJldmVub2RkIiBzdHJva2U9IiMwMDAiIHN0cm9rZS13aWR0aD0iMS41IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Ik0yMi41IDExLjYzVjYiIHN0cm9rZS1saW5lam9pbj0ibWl0ZXIiLz48cGF0aCBkPSJNMjIuNSAyNXM0LjUtNy41IDMtMTAuNWMwIDAtMS0yLjUtMy0yLjVzLTMgMi41LTMgMi41Yy0xLjUgMyAzIDEwLjUgMyAxMC41IiBmaWxsPSIjMDAwIiBzdHJva2UtbGluZWNhcD0iYnV0dCIgc3Ryb2tlLWxpbmVqb2luPSJtaXRlciIvPjxwYXRoIGQ9Ik0xMS41IDM3YzUuNSAzLjUgMTUuNSAzLjUgMjEgMHYtN3M5LTQuNSA2LTEwLjVjLTQtNi41LTEzLjUtMy41LTE2IDRWMjd2LTMuNWMtMy41LTcuNS0xMy0xMC41LTE2LTQtMyA2IDUgMTAgNSAxMFYzN3oiIGZpbGw9IiMwMDAiLz48cGF0aCBkPSJNMjAgOGg1IiBzdHJva2UtbGluZWpvaW49Im1pdGVyIi8+PHBhdGggZD0iTTMyIDI5LjVzOC41LTQgNi4wMy05LjY1QzM0LjE1IDE0IDI1IDE4IDIyLjUgMjQuNWwuMDEgMi4xLS4wMS0yLjFDMjAgMTggOS45MDYgMTQgNi45OTcgMTkuODVjLTIuNDk3IDUuNjUgNC44NTMgOSA0Ljg1MyA5IiBzdHJva2U9IiNlY2VjZWMiLz48cGF0aCBkPSJNMTEuNSAzMGM1LjUtMyAxNS41LTMgMjEgMG0tMjEgMy41YzUuNS0zIDE1LjUtMyAyMSAwbS0yMSAzLjVjNS41LTMgMTUuNS0zIDIxIDAiIHN0cm9rZT0iI2VjZWNlYyIvPjwvZz48L3N2Zz4=',
  };

  const themeColors: Record<string, { light: string; dark: string }> = {
    green: { light: '#eeeed2', dark: '#769656' },
    brown: { light: '#f0d9b5', dark: '#b58863' },
    blue:  { light: '#dee3e6', dark: '#8ca2ad' },
    pink:  { light: '#fbd7e3', dark: '#d5689c' },
  };
  $: colors = themeColors[$boardTheme] ?? themeColors.green;
  $: progress = course.progress || 0;
  $: progressPct = course.totalLines ? Math.round((progress / course.totalLines) * 100) : 0;
  $: allLearnComplete = course.totalLines > 0 && progress >= course.totalLines;
  $: firstLearnLevelId = (course.levels ?? []).find((l: any) => !l.id.endsWith('-practice'))?.id ?? '';
  $: practiceHref = `/train/${course.id}/${firstLearnLevelId}?mode=practice`;

  // --- 1. CONFIGURATION: Real 8x8 Chess Positions ---
  // Coordinates: x (0-7), y (0-7). 0,0 is Top-Left (a8).
  function getPreviewPieces(title: string) {
    const t = title.toLowerCase();

    // Smothered Mate — knight on f7 delivers check, black pieces smother their own king
    if (t.includes('smothered')) {
      return [
        { role: 'bK', x: 7, y: 0 }, // h8 — king trapped in corner
        { role: 'bR', x: 6, y: 0 }, // g8 — rook smothering its own king
        { role: 'bP', x: 6, y: 1 }, // g7
        { role: 'bP', x: 7, y: 2 }, // h6
        { role: 'bQ', x: 3, y: 3 }, // d5 — queen helpless
        { role: 'bP', x: 5, y: 3 }, // f5
        { role: 'wN', x: 5, y: 1 }, // f7 — the smothering knight!
        { role: 'wQ', x: 3, y: 5 }, // d3
        { role: 'wR', x: 0, y: 7 }, // a1
        { role: 'wK', x: 6, y: 7 }, // g1
      ];
    }
    // Backrank Checkmates — rook crashes through on the 8th
    if (t.includes('backrank')) {
      return [
        { role: 'bK', x: 6, y: 0 }, // g8
        { role: 'bB', x: 5, y: 0 }, // f8 — blocking its own king's escape
        { role: 'bP', x: 5, y: 1 }, // f7
        { role: 'bP', x: 6, y: 1 }, // g7
        { role: 'bP', x: 7, y: 1 }, // h7
        { role: 'bQ', x: 4, y: 3 }, // e5
        { role: 'wR', x: 3, y: 0 }, // d8 — rook crashes in!
        { role: 'wR', x: 0, y: 7 }, // a1
        { role: 'wQ', x: 4, y: 6 }, // e2
        { role: 'wP', x: 4, y: 4 }, // e4
        { role: 'wK', x: 6, y: 7 }, // g1
      ];
    }
    // King & Pawn — opposition battle with a pawn majority
    if (t.includes('king') && t.includes('pawn')) {
      return [
        { role: 'bK', x: 4, y: 1 }, // e7
        { role: 'bP', x: 3, y: 2 }, // d6
        { role: 'bP', x: 5, y: 2 }, // f6
        { role: 'wP', x: 4, y: 3 }, // e5
        { role: 'wP', x: 3, y: 4 }, // d4
        { role: 'wP', x: 5, y: 4 }, // f4
        { role: 'wK', x: 4, y: 5 }, // e3
      ];
    }
    // Rook Endgame — Lucena position with the pawn on 7th
    if (t.includes('rook')) {
      return [
        { role: 'bK', x: 3, y: 0 }, // d8 — cut off from pawn
        { role: 'bR', x: 0, y: 5 }, // a3 — Philidor-style defense
        { role: 'bP', x: 0, y: 2 }, // a6
        { role: 'bP', x: 1, y: 1 }, // b7
        { role: 'wK', x: 5, y: 0 }, // f8 — in front of pawn
        { role: 'wP', x: 5, y: 1 }, // f7
        { role: 'wR', x: 4, y: 7 }, // e1
        { role: 'wP', x: 7, y: 4 }, // h4
      ];
    }
    // Queen vs Pawn — queen chasing a dangerous passed pawn
    if (t.includes('queen')) {
      return [
        { role: 'bK', x: 3, y: 1 }, // d7
        { role: 'bP', x: 2, y: 1 }, // c7 — dangerous passer
        { role: 'bP', x: 4, y: 2 }, // e6
        { role: 'bP', x: 1, y: 2 }, // b6
        { role: 'wQ', x: 2, y: 3 }, // c5 — queen trying to stop it
        { role: 'wP', x: 5, y: 4 }, // f4
        { role: 'wP', x: 6, y: 4 }, // g4
        { role: 'wK', x: 5, y: 6 }, // f2
      ];
    }
    // Bishop Endgames — same-colour battle with pawns
    if (t.includes('bishop') || t.includes('knight')) {
      return [
        { role: 'bK', x: 0, y: 0 }, // a8
        { role: 'bB', x: 3, y: 3 }, // d5 — opposing bishop
        { role: 'bP', x: 1, y: 2 }, // b6
        { role: 'bP', x: 3, y: 2 }, // d6
        { role: 'wB', x: 2, y: 2 }, // c6
        { role: 'wN', x: 1, y: 3 }, // b5
        { role: 'wP', x: 3, y: 4 }, // d4
        { role: 'wP', x: 5, y: 4 }, // f4
        { role: 'wK', x: 2, y: 4 }, // c4
      ];
    }

    // Greek Gift — bishop on d3 aiming at h7, black king castled on g8
    if (t.includes('greek')) {
      return [
        { role: 'bK', x: 6, y: 0 }, // g8 — just castled, the target
        { role: 'bN', x: 3, y: 1 }, // d7
        { role: 'bP', x: 5, y: 1 }, // f7 — blocks king's escape
        { role: 'bP', x: 6, y: 1 }, // g7 — blocks king's escape
        { role: 'bP', x: 7, y: 1 }, // h7 — the sacrifice square!
        { role: 'bP', x: 4, y: 2 }, // e6
        { role: 'wB', x: 3, y: 5 }, // d3 — the Greek Gift bishop!
        { role: 'wN', x: 5, y: 5 }, // f3 — knight ready for Ng5
        { role: 'wQ', x: 3, y: 7 }, // d1 — queen coming to h5
        { role: 'wK', x: 6, y: 7 }, // g1 — safely castled
      ];
    }

    // Pins — classic Ruy Lopez bishop pin. White Bb5 pins the black knight
    // on c6 to the king on e8.
    if (t.includes('pin')) {
      return [
        { role: 'bR', x: 0, y: 0 }, // a8
        { role: 'bK', x: 4, y: 0 }, // e8 — king behind the pinned piece
        { role: 'bR', x: 7, y: 0 }, // h8
        { role: 'bP', x: 0, y: 1 }, // a7
        { role: 'bP', x: 1, y: 1 }, // b7
        { role: 'bP', x: 3, y: 1 }, // d7
        { role: 'bP', x: 5, y: 1 }, // f7
        { role: 'bP', x: 6, y: 1 }, // g7
        { role: 'bP', x: 7, y: 1 }, // h7
        { role: 'bN', x: 2, y: 2 }, // c6 — the pinned knight!
        { role: 'bP', x: 4, y: 3 }, // e5
        { role: 'wB', x: 1, y: 3 }, // b5 — the pinning bishop
        { role: 'wP', x: 4, y: 4 }, // e4
        { role: 'wN', x: 5, y: 5 }, // f3
        { role: 'wP', x: 2, y: 6 }, // c2
        { role: 'wP', x: 3, y: 6 }, // d2
        { role: 'wP', x: 5, y: 6 }, // f2
        { role: 'wP', x: 6, y: 6 }, // g2
        { role: 'wP', x: 7, y: 6 }, // h2
        { role: 'wR', x: 5, y: 7 }, // f1
        { role: 'wK', x: 6, y: 7 }, // g1
      ];
    }

    // Arabian Mate — knight + rook mate the king in the corner.
    // Rg7 gives the check, Nf6 covers h7 escape and defends the rook.
    if (t.includes('arabian')) {
      return [
        { role: 'bK', x: 7, y: 0 }, // h8 — trapped in the corner
        { role: 'bP', x: 7, y: 2 }, // h6 — blocking escape
        { role: 'bP', x: 0, y: 2 }, // a6
        { role: 'bP', x: 1, y: 1 }, // b7
        { role: 'wR', x: 6, y: 1 }, // g7 — the mating rook!
        { role: 'wN', x: 5, y: 2 }, // f6 — defends rook, blocks h7 escape
        { role: 'wP', x: 4, y: 4 }, // e4
        { role: 'wP', x: 0, y: 5 }, // a3
        { role: 'wK', x: 6, y: 7 }, // g1
      ];
    }

    // Forks — classic knight family fork. Knight on f6 hits both the king
    // on g8 and the queen on e8.
    if (t.includes('fork')) {
      return [
        { role: 'bK', x: 6, y: 0 }, // g8 — king under check
        { role: 'bQ', x: 4, y: 0 }, // e8 — queen forked
        { role: 'bR', x: 0, y: 0 }, // a8
        { role: 'bP', x: 5, y: 1 }, // f7
        { role: 'bP', x: 6, y: 1 }, // g7
        { role: 'bP', x: 7, y: 1 }, // h7
        { role: 'wN', x: 5, y: 2 }, // f6 — the forking knight!
        { role: 'wP', x: 4, y: 4 }, // e4
        { role: 'wP', x: 6, y: 6 }, // g2
        { role: 'wP', x: 7, y: 6 }, // h2
        { role: 'wK', x: 6, y: 7 }, // g1
      ];
    }

    // Discovered Attacks — rook on a5 behind bishop on c5, black queen on f5
    if (t.includes('discovered')) {
      return [
        { role: 'bK', x: 7, y: 2 }, // h6 — exposed king
        { role: 'bQ', x: 5, y: 3 }, // f5 — queen in the line of fire
        { role: 'bP', x: 2, y: 2 }, // c6
        { role: 'bP', x: 6, y: 4 }, // g4
        { role: 'wR', x: 0, y: 3 }, // a5 — the hidden attacker
        { role: 'wB', x: 2, y: 3 }, // c5 — blocking piece, about to move
        { role: 'wP', x: 6, y: 5 }, // g3
        { role: 'wK', x: 6, y: 6 }, // g2
        { role: 'wP', x: 7, y: 6 }, // h2
      ];
    }

    // Fallback
    return [{ role: 'wK', x: 4, y: 7 }];
  }

  $: pieces = getPreviewPieces(course.title || '');

  function handleClick() {
    if (locked) {
      showFeaturePaywall('curriculum');
      return;
    }
    // ✅ FIX: Go to the Course Menu (Level Selection)
    // Old code was forcing "/train/${course.id}/${firstLevelId}"
    goto(`/train/${course.id}`);
  }
</script>

<div class="card" class:locked on:click={handleClick} role="button" tabindex="0" on:keypress={handleClick}>

  {#if locked}
    <div class="lock-badge" aria-label="Premium-only">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
        <rect x="3" y="11" width="18" height="11" rx="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
      Premium
    </div>
  {/if}

  <div class="board-preview">
    <div class="css-checkerboard" style="--sq-light: {colors.light}; --sq-dark: {colors.dark};">
      {#each pieces as p}
        <img
          src={$pieceSet === 'cburnett' ? (cburnettUris[p.role] ?? '') : `/pieces/cburnett/${p.role}.svg`}
          alt={p.role}
          class="preview-piece"
          style="left: {p.x * 12.5}%; top: {p.y * 12.5}%;"
        />
      {/each}
    </div>
  </div>

  <div class="info">
    <div class="header-row">
      <h3>{course.title}</h3>
      {#if course.isNew}
        <span class="new-tag">NEW</span>
      {/if}
    </div>
    
    <p>{course.description}</p>

    <div class="card-footer">
      <div class="progress-container">
        <div class="progress-label">
          <span>{course.totalLines || '0'} drills total</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width: {progressPct}%"></div>
        </div>
      </div>

      <button class="btn-continue" class:btn-locked={locked} on:click|stopPropagation={handleClick}>
        {#if locked}Unlock with Premium →{:else}{progress > 0 ? 'Continue' : 'Start Learning'} →{/if}
      </button>
    </div>

  </div>
</div>

<style>
  /* --- LAYOUT --- */
  .card {
    background: linear-gradient(145deg, #1a1917, #121110);
    border: 1px solid #333;
    border-radius: 24px;
    padding: 28px;
    display: flex;
    gap: 28px;
    transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    cursor: pointer;
    position: relative;
    overflow: hidden;
  }

  .card:hover {
    border-color: #44cc44;
    transform: translateY(-8px);
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6),
                0 0 20px rgba(68, 204, 68, 0.15);
  }

  /* Locked card — desaturated, dimmer board, no hover lift */
  .card.locked .board-preview { filter: grayscale(0.7) brightness(0.65); }
  .card.locked h3 { color: #b8b8b0; }
  .card.locked p  { color: #6a6a64; }
  .card.locked:hover .preview-piece { transform: none; }
  .card.locked:hover {
    border-color: #44cc44;
    transform: translateY(-4px);
    box-shadow: 0 12px 24px rgba(0,0,0,0.6), 0 0 18px rgba(68,204,68,0.12);
  }

  .lock-badge {
    position: absolute;
    top: 16px; right: 16px;
    z-index: 5;
    display: inline-flex; align-items: center; gap: 5px;
    background: linear-gradient(135deg, #44cc44, #5ad95a);
    color: #0a0a09;
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    box-shadow: 0 4px 12px rgba(68, 204, 68, 0.3);
  }
  .btn-locked {
    background: linear-gradient(135deg, #44cc44, #5ad95a) !important;
    color: #0a0a09 !important;
    border-color: #5ad95a !important;
  }

  /* --- BOARD & PIECES --- */
  .board-preview {
    width: 200px;
    height: 200px;
    border-radius: 8px; /* Sharper corners look more like a board */
    overflow: hidden;
    flex-shrink: 0;
    border: 3px solid #222; /* Thicker frame */
    background: #000;
    position: relative; 
  }

  .css-checkerboard {
    width: 100%;
    height: 100%;
    position: relative;
    background-image: repeating-conic-gradient(
      var(--sq-light) 0 25%,
      var(--sq-dark) 0 50%
    );
    background-size: 25% 25%;
    box-shadow: inset 0 0 15px rgba(0,0,0,0.6);
  }

  .preview-piece {
    position: absolute;
    width: 12.5%;
    height: 12.5%; /* board is square, so 12.5% height = 12.5% width = one square */
    object-fit: contain;
    filter: drop-shadow(0 2px 3px rgba(0,0,0,0.5)); 
    transition: transform 0.3s ease;
    pointer-events: none; 
  }

  .card:hover .preview-piece {
    transform: scale(1.15); /* Subtle pop on hover */
  }

  /* --- INFO & LAYOUT (Unchanged) --- */
  .info { display: flex; flex-direction: column; flex-grow: 1; }
  .header-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
  h3 { font-size: 1.6rem; font-weight: 900; margin: 0; color: #fff; letter-spacing: -0.5px; }
  .new-tag { background: #44cc44; color: #000; font-size: 0.7rem; font-weight: 900; padding: 4px 8px; border-radius: 6px; }
  p { color: #999; font-size: 1rem; line-height: 1.6; margin: 0 0 24px 0; max-width: 320px; }
  .card-footer { margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; }
  .progress-container { flex-grow: 1; margin-right: 30px; }
  .progress-label { font-size: 0.8rem; color: #555; font-weight: 700; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 1px; }
  .progress-track { height: 6px; background: #222; border-radius: 10px; overflow: hidden; }
  .progress-fill { height: 100%; background: #44cc44; box-shadow: 0 0 10px rgba(68, 204, 68, 0.4); transition: width 1s ease-out; }
  
  .btn-continue {
    background: rgba(255,255,255,0.03); border: 1px solid #333; color: #fff;
    padding: 12px 28px; border-radius: 10px; font-weight: 800; font-size: 0.95rem;
    cursor: pointer; transition: all 0.2s; white-space: nowrap;
  }
  .card:hover .btn-continue { background: #44cc44; color: #000; border-color: #44cc44; transform: scale(1.05); }

  @media (max-width: 640px) {
    .card {
      padding: 14px 16px;
      gap: 14px;
      border-radius: 16px;
    }
    .board-preview {
      width: 88px;
      height: 88px;
      flex-shrink: 0;
    }
    h3 { font-size: 1.1rem; letter-spacing: -0.3px; }
    p { font-size: 0.82rem; margin-bottom: 12px; line-height: 1.5; }
    .card-footer {
      flex-direction: column;
      align-items: stretch;
      gap: 10px;
    }
    .progress-container { margin-right: 0; }
    .btn-continue {
      padding: 10px 16px;
      font-size: 0.85rem;
      text-align: center;
      border-radius: 8px;
    }
  }

</style>