import type { Drill } from '$lib/types';

export function createCoach() {

  function clearVisuals(engine: { clearShapes: () => void }) {
    engine.clearShapes();
  }

  function getArrows(params: { drill: Drill; drillMoveIndex: number; practiceMode?: boolean }) {
    const { drill, drillMoveIndex, practiceMode } = params;
    if (practiceMode) return [];
    const firstUserStepIndex = drill.steps.findIndex(s => !s.auto);
    if (drillMoveIndex <= firstUserStepIndex) return drill.arrows ?? [];
    const step = drill.steps[drillMoveIndex];
    return step?.arrows ?? [];
  }

  function getSquares(params: { drill: Drill; drillMoveIndex: number; practiceMode?: boolean }) {
    const { drill, drillMoveIndex, practiceMode } = params;
    if (practiceMode) return [];
    const firstUserStepIndex = drill.steps.findIndex(s => !s.auto);
    if (drillMoveIndex <= firstUserStepIndex) return drill.squares ?? [];
    const step = drill.steps[drillMoveIndex];
    return step?.squares ?? [];
  }

  function renderHint(params: {
    drill: Drill;
    drillMoveIndex: number;
    engine: any;
    practiceMode?: boolean;
  }) {
    const { drill, drillMoveIndex, engine, practiceMode } = params;
    if (practiceMode) return;
    const step = drill.steps[drillMoveIndex];
    if (!step) return;
    if (step.arrows && step.arrows.length > 0) {
      return;
    }
    const resolved = engine.resolveStepMove(step);
    if (resolved) {
      engine.drawArrow(resolved.from, resolved.to);
    }
  }

  function renderText(text: string): string {
    return text
      .replace(/\n\n/g, '<br><br>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function getStatus(params: {
    drill: Drill;
    isSuccess: boolean;
    drillMoveIndex: number;
    practiceMode?: boolean;
  }) {
    const { drill, isSuccess, drillMoveIndex, practiceMode } = params;
    if (isSuccess) {
      return 'Excellent work! Drill Complete. 🏆';
    }
    if (practiceMode) {
      return 'Find the best move.';
    }
    const step = drill.steps[drillMoveIndex];
    if (!step) return 'Loading...';
    if (drillMoveIndex === 0) {
      const text = Array.isArray(drill.concept)
        ? drill.concept.join('<br><br>')
        : drill.concept;
      return renderText(text);
    }
    const text = step.text || 'Find the best move.';
    return renderText(text);
  }

  return { clearVisuals, renderHint, getStatus, getArrows, getSquares };
}