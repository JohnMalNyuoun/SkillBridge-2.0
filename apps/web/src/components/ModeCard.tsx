import type { LearningMode } from "../types";
import { Icon } from "./Icon";

interface ModeCardProps {
  mode: LearningMode;
}

export function ModeCard({ mode }: ModeCardProps) {
  return (
    <article className="mode-card">
      <div className="mode-icon">
        <Icon name={mode.icon} size={28} />
      </div>
      <h3>{mode.title}</h3>
      <p>{mode.description}</p>
    </article>
  );
}
