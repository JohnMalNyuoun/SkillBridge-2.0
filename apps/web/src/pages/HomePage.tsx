import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import { ModeCard } from "../components/ModeCard";
import { SectionHeading } from "../components/SectionHeading";
import type { LearningMode, PlatformParticipant } from "../types";

const learningModes: LearningMode[] = [
  {
    title: "Online learning",
    description:
      "Learn through structured lessons and digital resources from wherever you are.",
    icon: "online"
  },
  {
    title: "Physical classrooms",
    description:
      "Participate in scheduled, in-person learning led by instructors and institutions.",
    icon: "classroom"
  },
  {
    title: "Hybrid learning",
    description:
      "Combine flexible online study with classroom sessions and practical activities.",
    icon: "hybrid"
  }
];

const participants: PlatformParticipant[] = [
  {
    title: "Independent instructors",
    description: "Share knowledge through courses and learning pathways."
  },
  {
    title: "Training institutions",
    description: "Coordinate instructors, classrooms and learning programs."
  },
  {
    title: "Learners",
    description: "Discover learning opportunities that fit your goals and location."
  }
];

export function HomePage() {
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Free global learning</p>
            <h1>Knowledge should be within everyone&apos;s reach.</h1>
            <p className="hero-description">
              SkillBridge connects learners with free online, classroom and hybrid
              learning led by independent instructors and approved training institutions.
            </p>
            <div className="hero-actions">
              <Link className="button button--primary" to="/learning-opportunities">
                Explore learning opportunities
                <Icon name="arrow" size={20} />
              </Link>
              <Link className="button button--secondary" to="/about">
                Learn about SkillBridge
              </Link>
            </div>
            <div className="hero-learning-tags" aria-label="Available learning formats">
              <span>Online</span>
              <span>In class</span>
              <span>Hybrid</span>
              <span>Global access</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Learning modes"
            title="Choose how you learn"
            description="SkillBridge supports flexible learning experiences, from independent study to guided classroom programs."
            align="center"
          />
          <div className="learning-mode-layout">
            <div className="learning-mode-list">
              {learningModes.map((mode, index) => (
                <div
                  className={`learning-mode-item learning-mode-item--${index + 1}`}
                  key={mode.title}
                >
                  <ModeCard mode={mode} />
                </div>
              ))}
            </div>
            <div className="learning-mode-logo" aria-label="SkillBridge">
              <span className="learning-logo-ring" aria-hidden="true" />
              <img
                src="/skillbridge-logo-transparent.png"
                alt=""
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tinted">
        <div className="container two-column">
          <div>
            <SectionHeading
              eyebrow="A platform for people"
              title="Built for learners and learning communities"
            />
          </div>
          <div className="participant-list">
            {participants.map((participant, index) => (
              <article className="participant-row" key={participant.title}>
                <span className="participant-number">0{index + 1}</span>
                <div>
                  <h3>{participant.title}</h3>
                  <p>{participant.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="How it works"
            title="A clear path from discovery to learning"
            align="center"
          />
          <div className="steps-grid">
            <article>
              <span className="step-number">1</span>
              <h3>Discover</h3>
              <p>Explore learning opportunities across delivery formats and subjects.</p>
            </article>
            <article>
              <span className="step-number">2</span>
              <h3>Choose</h3>
              <p>Find a format that matches your goals, schedule and location.</p>
            </article>
            <article>
              <span className="step-number">3</span>
              <h3>Learn</h3>
              <p>Study with instructors and learning communities through SkillBridge.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-panel">
          <div>
            <p className="eyebrow">Start with discovery</p>
            <h2>Find learning that moves you forward.</h2>
          </div>
          <Link className="button button--light" to="/learning-opportunities">
            View opportunities
            <Icon name="arrow" size={20} />
          </Link>
        </div>
      </section>
    </>
  );
}
