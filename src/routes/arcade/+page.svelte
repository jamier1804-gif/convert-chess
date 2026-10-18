<script lang="ts">
  import Arcade from '../practice/+page.svelte';
  import type { PracticeLevel } from '../practice/+page.server';

  export let data: { levels: PracticeLevel[] };
</script>

<Arcade {data} />
