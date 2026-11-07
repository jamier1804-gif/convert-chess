<script lang="ts">
  import emojiRegex from 'emoji-regex';
  import emojiAssets from '$lib/data/emojiAssets.json';

  export let text: string | null | undefined = '';
  const available = new Set(emojiAssets);
  type Part = { text: string; image?: string };
  function partsOf(value: string): Part[] {
    const parts: Part[] = [];
    let last = 0;
    for (const match of value.matchAll(emojiRegex())) {
      const index = match.index;
      // A space before an emoji becomes a non-breaking one, so the emoji stays
      // with the word before it instead of wrapping onto a line of its own.
      if (index > last) parts.push({ text: value.slice(last, index).replace(/(\S)[ \t]+$/, '$1\u00A0') });
      const emoji = match[0];
      const code = [...emoji].map((c) => c.codePointAt(0)!.toString(16)).join('-');
      const plain = code.split('-').filter((c) => c !== 'fe0f').join('-');
      const name = available.has(code) ? code : available.has(plain) ? plain : null;
      parts.push(name ? { text: emoji, image: `/emoji/${name}.png` } : { text: emoji });
      last = index + emoji.length;
    }
    if (last < value.length) parts.push({ text: value.slice(last) });
    return parts;
  }
  $: parts = partsOf(text ?? '');
</script>

{#each parts as part}{#if part.image}<img class="emoji" src={part.image} alt={part.text} draggable="false" />{:else}{part.text}{/if}{/each}

<style>
  .emoji { display:inline-block; width:1.15em; height:1.15em; vertical-align:-0.2em; object-fit:contain; }
</style>
