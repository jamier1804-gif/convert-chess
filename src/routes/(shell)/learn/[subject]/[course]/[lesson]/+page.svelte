<script lang="ts">
  import PuzzleLesson from '$lib/components/tactics/PuzzleLesson.svelte';

  let { data } = $props();
</script>

<PuzzleLesson course={data.course} lesson={data.lesson} />
