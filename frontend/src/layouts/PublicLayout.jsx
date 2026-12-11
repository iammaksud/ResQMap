import { Outlet } from "react-router-dom";
import Navbar from "../components/navigation/Navbar.jsx";
import Footer from "../components/navigation/Footer.jsx";

// Layout for public pages: the top bar, the page, then the dark footer.
// <Outlet /> is where React Router places the current page.
// Each public page picks its own composition inside (editorial pages, the map canvas,
// the sign-in screens); this layout only provides the frame.
// Class names (site, site-main, ...) are defined in styles/navigation.css.
function PublicLayout() {
  return (
    <div className="site">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default PublicLayout;