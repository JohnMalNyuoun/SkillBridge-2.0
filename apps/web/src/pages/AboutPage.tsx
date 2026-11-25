import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import { SectionHeading } from "../components/SectionHeading";

export function AboutPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container narrow">
          <p className="eyebrow">About SkillBridge</p>
          <h1>Learning access designed for a connected world.</h1>
          <p>
            SkillBridge brings independent instructors and approved training
            institutions together in one learning platform for learners everywhere.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container two-column">
          <SectionHeading
            eyebrow="Our purpose"
            title="Remove barriers between people and knowledge"
            description="The platform is designed around free learning access, flexible delivery and trusted participation."
          />
          <div className="principle-list">
            <article>
              <Icon name="online" />
              <div>
                <h3>Accessible</h3>
                <p>Learning experiences can reach people regardless of location.</p>
              </div>
            </article>
            <article>
              <Icon name="institution" />
              <div>
                <h3>Community-led</h3>
                <p>Instructors and institutions play an active role in education.</p>
              </div>
            </article>
            <article>
              <Icon name="hybrid" />
              <div>
                <h3>Flexible</h3>
                <p>Online, physical and hybrid formats support different needs.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--tinted">
        <div className="container narrow about-copy">
          <SectionHeading
            eyebrow="Platform responsibilities"
            title="Clear roles support quality learning"
          />
          <p>
            Learners discover and participate in learning. Independent instructors
            create and manage their courses. Approved institutions coordinate
            instructors and programs. Platform administrators review applications
            and protect the integrity of published learning.
          </p>
          <Link className="text-link" to="/learning-opportunities">
            See learning formats <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </>
  );
}
