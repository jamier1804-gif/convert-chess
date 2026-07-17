<script lang="ts">
  import TimeTrial from '$lib/components/TimeTrial.svelte';
  import { getCourse } from '$lib/data/drills';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  const practiceMap = [
    { courseId: 'king-pawn',      levelId: 'kp-practice'           },
    { courseId: 'rook-endgames',  levelId: 'rook-practice'         },
    { courseId: 'queen-vs-pawn',  levelId: 'queen-pawn-practice'   },
    { courseId: 'bishop-endgames',levelId: 'bishop-practice'       },
  ];

  const drills = practiceMap.flatMap(({ courseId, levelId }) => {
    const course = getCourse(courseId);
    const level = course?.levels?.find(l => l.id === levelId);
    return level?.drills ?? [];
  });
</script>

<TimeTrial {drills} courseId="mixed" levelId="mixed" backHref="/" />
