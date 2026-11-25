import { Link } from "react-router-dom";
import { ModeCard } from "../components/ModeCard";
import { SectionHeading } from "../components/SectionHeading";
import type { LearningMode } from "../types";

const opportunities: LearningMode[] = [
  {
    title: "Learn online",
    description:
      "Study through lessons, videos and digital learning resources on an internet-connected device.",
    icon: "online"
  },
  {
    title: "Attend a classroom",
    description:
      "Join physical sessions, follow a schedule and participate in instructor-led activities.",
    icon: "classroom"
  },
  {
    title: "Join a hybrid program",
    description:
      "Combine flexible online lessons with scheduled in-person or live learning sessions.",
    icon: "hybrid"
  }
];

export function LearningOpportunitiesPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container narrow">
          <p className="eyebrow">Learning opportunities</p>
          <h1>Choose a format that fits your world.</h1>
          <p>
            SkillBridge is designed to support free learning through online study,
            physical classrooms and hybrid programs.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Formats"
            title="One platform, different ways to learn"
            description="Course owners define the format and schedule for each approved learning opportunity."
            align="center"
          />
          <div className="mode-grid">
            {opportunities.map((opportunity) => (
              <ModeCard key={opportunity.title} mode={opportunity} />
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-panel">
          <div>
            <p className="eyebrow">Learning communities</p>
            <h2>Explore the people behind the platform.</h2>
          </div>
          <Link className="button button--light" to="/about">
            About SkillBridge
          </Link>
        </div>
      </section>
    </>
  );
}
