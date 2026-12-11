import { useEffect, useId, useRef, useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom"; // RouterLink = React Router's Link
import useAuth from "../../hooks/useAuth.js";
import { PATHS } from "../../routes/paths.js";
import Icon from "../common/Icon.jsx";

// Account menu: a button with the user's initial and name that opens a small dropdown
// with their pages and Log out. Used in the public Navbar and in the app top bar.
//
// Keyboard: Enter / Space / Arrow Down opens it and moves to the first item,
// Arrow Up / Down move between items, Escape closes it and returns to the button,
// Tab closes it. A click outside also closes it, and so does moving to another page.
//
// Props:
//   showName - true shows the name next to the initial on wide screens (default true)
function UserMenu({ showName = true }) {
  const { user, isAdmin, signOut } = useAuth();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const focusFirstRef = useRef(false);
  const menuId = useId();

  const displayName = user?.full_name || "Account";
  const roleLabel = isAdmin ? "Administrator" : "Registered user";

  // Close after moving to another page.
  useEffect(() => {
    setOpen(false);
  }, [pathname, search]);

  // While open: close on a click outside, move focus into the menu if it was opened by keyboard.
  useEffect(() => {
    if (!open) return undefined;

    if (focusFirstRef.current) {
      menuRef.current?.querySelector('[role="menuitem"]')?.focus();
      focusFirstRef.current = false;
    }

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [open]);

  const openWithKeyboard = () => {
    focusFirstRef.current = true;
    setOpen(true);
  };

  const handleButtonKeyDown = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openWithKeyboard();
    }
  };

  const handleButtonClick = (event) => {
    // event.detail is 0 when the button was "clicked" with Enter or Space.
    if (!open && event.detail === 0) {
      openWithKeyboard();
      return;
    }
    setOpen((value) => !value);
  };

  const handleMenuKeyDown = (event) => {
    const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]') || [])];
    const index = items.indexOf(document.activeElement);

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  };

  // Revoke the backend session before returning to the public home page.
  const handleLogout = async () => {
    try { await signOut(); } catch { window.alert("Logout failed. Please try again."); return; }
    window.location.assign(PATHS.HOME);
  };

  const links = [
    { to: PATHS.DASHBOARD, label: "My dashboard", icon: "dashboard" },
    { to: PATHS.MY_REPORTS, label: "My reports", icon: "reports" },
    { to: PATHS.PROFILE, label: "Profile", icon: "user" },
  ];
  if (isAdmin) links.push({ to: PATHS.ADMIN_DASHBOARD, label: "Admin console", icon: "shield-check" });

  return (
    <div className="user-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`user-menu-button ${open ? "is-open" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${displayName}`}
        onClick={handleButtonClick}
        onKeyDown={handleButtonKeyDown}
      >
        <span className="avatar avatar-sm" aria-hidden="true">
          {displayName.charAt(0).toUpperCase()}
        </span>
        {showName && (
          <span className="user-menu-name" aria-hidden="true">
            {displayName}
          </span>
        )}
        <Icon name="chevron-down" size="xs" className="user-menu-chevron" />
      </button>

      {open && (
        <div
          id={menuId}
          ref={menuRef}
          className="dropdown user-menu-dropdown"
          role="menu"
          aria-label="Account"
          onKeyDown={handleMenuKeyDown}
        >
          <div className="dropdown-header">
            <span className="avatar" aria-hidden="true">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <span className="dropdown-header-text">
              <span className="dropdown-header-name">{displayName}</span>
              <span className="dropdown-header-meta">{roleLabel}</span>
            </span>
          </div>

          <div className="dropdown-group" role="none">
            {links.map((link) => {
              const current = pathname === link.to;
              return (
                <RouterLink
                  key={link.to}
                  to={link.to}
                  role="menuitem"
                  tabIndex={-1}
                  className={`dropdown-item ${current ? "is-current" : ""}`}
                  aria-current={current ? "page" : undefined}
                >
                  <Icon name={link.icon} />
                  {link.label}
                </RouterLink>
              );
            })}
          </div>

          <div className="dropdown-group" role="none">
            <button type="button" role="menuitem" tabIndex={-1} className="dropdown-item" onClick={handleLogout}>
              <Icon name="logout" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserMenu;