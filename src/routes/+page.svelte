<script lang="ts">
  import JourneyCatalog from './journey/+page.svelte';
  import type { LessonInfo } from './+page.server';

  export let data: { lessonInfo: LessonInfo };
</script>

<JourneyCatalog {data} />
