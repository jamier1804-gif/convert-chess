<script lang="ts">
  import type { GameKey } from '$lib/data/skills';
  export let game: GameKey;
</script>

<!-- Decorative illustrations: the adjacent card title supplies the name. -->
<svg viewBox="0 0 64 64" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  {#if game === 'daily'}
    <rect x="8" y="13" width="39" height="41" rx="7" fill="#EDE5FF" stroke="#7461AF" stroke-width="2" />
    <path d="M8 23h39v-3a7 7 0 0 0-7-7H15a7 7 0 0 0-7 7z" fill="#A78BFA" />
    <path d="M18 9v9M37 9v9" stroke="#6C559D" stroke-width="3" stroke-linecap="round" />
    <path d="m27 27 2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z" fill="#A78BFA" />
    <circle cx="46" cy="46" r="12" fill="#F7F2E6" stroke="#665880" stroke-width="2" />
    <circle cx="46" cy="42" r="3" fill="#BCA7F3" /><path d="M42 50c0-2 1-4 4-4s4 2 4 4z" fill="#BCA7F3" />
  {:else if game === 'safe-or-blunder'}
    <path d="M12 48h40M32 12v36M17 18h30M17 18l-8 17h16zm30 0-8 17h16z" stroke="#D19A2E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M9 35h16c-1 5-4 7-8 7s-7-2-8-7ZM39 35h16c-1 5-4 7-8 7s-7-2-8-7Z" fill="#F9C452" stroke="#AE7822" stroke-width="2" />
    <circle cx="32" cy="12" r="6" fill="#FFF0C4" stroke="#C99435" stroke-width="2" />
    <path d="m13 33 3 3 5-7" stroke="#4B8D60" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" /><path d="m44 29 6 6m0-6-6 6" stroke="#C85C50" stroke-width="2.5" stroke-linecap="round" />
  {:else if game === 'convert-it'}
    <path d="M36 16h15v8c0 8-4 12-9 12s-9-4-9-12v-8z" fill="#FFBB55" stroke="#AE6D2C" stroke-width="2" /><path d="M34 20h-6c0 7 3 10 7 10m15-10h6c0 7-3 10-7 10M42 36v7m-6 0h12" stroke="#D28A34" stroke-width="3" stroke-linecap="round" />
    <path d="M11 48h24l-2-7-4-5 2-12-5 3-3-7-3 7-5-3 2 12-4 5z" fill="#F6E9D2" stroke="#9F795A" stroke-width="2" stroke-linejoin="round" /><path d="M15 43h16" stroke="#D4AD82" stroke-width="2" /><circle cx="20" cy="33" r="1.3" fill="#594535" /><circle cx="27" cy="33" r="1.3" fill="#594535" /><path d="M21 37q3 2 5 0" stroke="#594535" stroke-width="1.5" stroke-linecap="round" />
  {:else if game === 'mate-rush'}
    <circle cx="37" cy="34" r="20" fill="#FFE3D9" stroke="#DB655B" stroke-width="2" /><path d="M37 19v15l9 5" stroke="#B94C46" stroke-width="3" stroke-linecap="round" /><path d="M31 10h12M37 10v4" stroke="#DB655B" stroke-width="3" stroke-linecap="round" />
    <path d="m8 23 5 4 3-8 4 8 5-4-2 13H10z" fill="#FFCD65" stroke="#C77D3F" stroke-width="2" stroke-linejoin="round" /><path d="M11 39h12" stroke="#C77D3F" stroke-width="2" stroke-linecap="round" />
  {:else if game === 'countdown'}
    <path d="M7 25h15M4 32h15M9 39h12" stroke="#75D77B" stroke-width="3" stroke-linecap="round" />
    <circle cx="43" cy="37" r="17" fill="#DDF4D4" stroke="#439C55" stroke-width="2" /><path d="M43 26v11l7 4M38 16h10M43 16v4" stroke="#398548" stroke-width="3" stroke-linecap="round" />
    <path d="M18 45h15l-2-5-3-3a6 6 0 1 0-6 0l-3 3z" fill="#F7F2DC" stroke="#70885D" stroke-width="2" stroke-linejoin="round" /><path d="M19 48h14" stroke="#70885D" stroke-width="2" stroke-linecap="round" />
  {:else if game === 'hold-the-draw'}
    <path d="M31 11 51 18v15c0 11-8 18-20 23C19 51 11 44 11 33V18z" fill="#B6D9FF" stroke="#548AC7" stroke-width="2.5" stroke-linejoin="round" />
    <path d="M31 16v34c9-4 15-10 15-18V21z" fill="#85BDFC" /><path d="M20 43h22l-2-5-4-4 2-11-4 2-3-6-3 6-4-2 2 11-4 4z" fill="#F5F3E8" stroke="#6485A5" stroke-width="2" stroke-linejoin="round" /><circle cx="28" cy="30" r="1.2" fill="#526579" /><circle cx="34" cy="30" r="1.2" fill="#526579" />
  {/if}
</svg>
