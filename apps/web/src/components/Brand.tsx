import { Link } from "react-router-dom";

export function Brand() {
  return (
    <Link className="brand" to="/" aria-label="SkillBridge home">
      <img
        className="brand-logo"
        src="/skillbridge-logo-transparent.png"
        alt="SkillBridge"
      />
    </Link>
  );
}
