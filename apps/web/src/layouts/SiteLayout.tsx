import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Brand } from "../components/Brand";
import { Icon } from "../components/Icon";

const navigation = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Learning opportunities", to: "/learning-opportunities" }
] as const;

const currentYear = new Date().getFullYear();

export function SiteLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="container nav-container">
          <Brand />
          <button
            className="menu-button"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
          <nav
            id="primary-navigation"
            className={menuOpen ? "primary-nav primary-nav--open" : "primary-nav"}
            aria-label="Primary navigation"
          >
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  isActive ? "nav-link nav-link--active" : "nav-link"
                }
                onClick={closeMenu}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="main-content">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div>
            <Brand />
            <p className="footer-description">
              Free learning opportunities for a global community.
            </p>
          </div>
          <nav aria-label="Footer navigation">
            <p className="footer-heading">Explore</p>
            <Link to="/about">About SkillBridge</Link>
            <Link to="/learning-opportunities">Learning opportunities</Link>
          </nav>
          <div>
            <p className="footer-heading">Learning without borders</p>
            <p className="footer-description">
              Online, physical classroom and hybrid learning.
            </p>
          </div>
        </div>
        <div className="container footer-bottom">
          <p>&copy; {currentYear} SkillBridge</p>
        </div>
      </footer>
    </div>
  );
}
