<script lang="ts">
  // The way out of a course run, the same in every game mode. On phones the
  // course chrome's own bar has the back arrow, so this link is hidden there.
  let { href, label = 'Back to course' }: { href: string; label?: string } = $props();
</script>

<a class="mode-exit" {href} data-sveltekit-reload>{label}</a>

<style>
  .mode-exit { margin-left: 10px; color: #8f8b84; font-size: .78rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
  .mode-exit:hover { color: #fff; }
  @media (max-width: 640px) {
    :global(.page-container.course-chrome) .mode-exit { display: none; }
  }
</style>
