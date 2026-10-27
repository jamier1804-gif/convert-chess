<script lang="ts">
  import JourneyCatalog from './journey/+page.svelte';
  import type { HomePageData } from './+page.server';

  export let data: HomePageData;
</script>

<JourneyCatalog {data} />
