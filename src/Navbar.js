import { useEffect, useState, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Settings as SettingsIcon,
  Sun,
  X,
} from "lucide-react";
import { useAppearance } from "./context/AppearanceContext";

import Logo from "./Images/snplogo-removebg-preview.png";
import { Avatar, AvatarFallback, AvatarImage } from "./components/ui/avatar";
import { Skeleton } from "./components/ui/skeleton";
import { getMenuIcon } from "./lib/icons";
import { cn } from "./lib/utils";
// ✅ Your existing API

import { sidebarAPI, accountsAPI } from "./services/api";
import { useContactAuth } from "./context/Context"; // adjust path if needed
import logger from "./lib/logger";

// Look of the top bar follows the new client design (pms-client-design/src/components/Header.jsx).
// What it shows and does is unchanged: the same menu API, account API, account
// switch, Settings and Logout.

const iconButton =
  "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const menuItemClass =
  "relative flex w-full cursor-pointer select-none items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

// First letter of the account name, as before
const initialOf = (name) => name?.charAt(0)?.toUpperCase() || "U";

export default function Navbar() {
  const [menuItems, setMenuItems] = useState([]);
  const [menusLoading, setMenusLoading] = useState(true);
  const [accountInfo, setAccountInfo] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const appearance = useAppearance();
  const isDark = appearance?.resolvedTheme === "dark";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { logout, accounts, setSelectedAccount } = useContactAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const accountId = sessionStorage.getItem("accountId");
  const email = sessionStorage.getItem("email");

  const handleSwitchAccount = (id) => {
    if (id === accountId) return;

    setSelectedAccount(id);

    // refetch account info
    navigate("/home"); // or current route
  };

  // ================= FETCH MENU =================
  useEffect(() => {
    const fetchSidebar = async () => {
      try {
        const res = await sidebarAPI.getSidebar();
        setMenuItems(res.data);
      } catch (err) {
        logger.error("Failed to fetch menu:", err);
      } finally {
        setMenusLoading(false);
      }
    };
    fetchSidebar();
  }, []);

  // ================= FETCH ACCOUNT =================
  useEffect(() => {
    const fetchAccount = async () => {
      if (!accountId) return;
      try {
        const res = await accountsAPI.getAccountById(accountId);
        setAccountInfo(res.data);
        logger.log("accountinfo", res.data);
      } catch (err) {
        logger.error(err);
      }
    };
    fetchAccount();
  }, [accountId]);

  // ================= LOGOUT =================
  const handleLogout = () => {
    logout();
  };
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close the phone/tablet menu after moving to another page
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Escape closes whichever menu is open
  useEffect(() => {
    if (!dropdownOpen && !mobileMenuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dropdownOpen, mobileMenuOpen]);

  const isActivePath = (path) =>
    location.pathname === path || location.pathname.startsWith(path + "/");

  const profileSrc = accountInfo?.profilePicture
    ? `${process.env.REACT_APP_ACCOUNT_CONTACT}/${accountInfo.profilePicture}`
    : undefined;

  const renderMenuLink = (item, large = false) => {
    const Icon = getMenuIcon(item.icon);
    const isActive = isActivePath(item.path);
    return (
      <NavLink
        to={item.path}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "group relative flex items-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          large ? "h-12 px-3 text-base" : "h-9 px-3 text-sm",
          isActive
            ? "bg-accent text-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
        )}
      >
        <Icon
          className={cn("h-4 w-4", isActive && "text-primary")}
          aria-hidden="true"
        />
        <span>{item.label}</span>
      </NavLink>
    );
  };

  return (
    <div className="relative print:hidden">
      <header className="h-16 border-b border-border bg-card/85 text-card-foreground backdrop-blur-md supports-[backdrop-filter]:bg-card/75">
        <div className="flex h-full w-full items-center gap-3 px-3 sm:gap-4 sm:px-6">
          {/* Phone / tablet / small laptop: menu button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className={cn(iconButton, "xl:hidden")}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          {/* Logo - navigates home */}
          <NavLink
            to="/home"
            className="min-w-0 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <img
              src={Logo}
              alt="SNP Tax & Financials - go to Home"
              className="h-9 object-contain"
            />
          </NavLink>

          <span className="hidden h-6 w-px bg-border xl:block" aria-hidden="true" />

          {/* Desktop menu (1280px and wider) */}
          <nav
            aria-label="Main"
            className="no-scrollbar relative hidden min-w-0 flex-1 overflow-x-auto xl:block"
          >
            <ul className="flex items-center gap-0.5">
              {menusLoading &&
                menuItems.length === 0 &&
                [88, 104, 120, 96, 128, 76].map((w, i) => (
                  <li key={i} className="px-1">
                    <Skeleton className="h-5 rounded-md" style={{ width: w }} />
                  </li>
                ))}
              {menuItems.map((item) => (
                <li key={item._id}>{renderMenuLink(item)}</li>
              ))}
            </ul>
          </nav>

          {/* LIGHT / DARK */}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {appearance && (
            <button
              type="button"
              onClick={() => appearance.setTheme(isDark ? "light" : "dark")}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Light mode" : "Dark mode"}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isDark ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
            </button>
          )}
          <span className="hidden h-6 w-px bg-border sm:block" aria-hidden="true" />

          {/* PROFILE */}
          <div className="relative flex min-w-0 shrink-0 items-center" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              aria-haspopup="menu"
              aria-expanded={dropdownOpen}
              aria-label={`Account menu for ${accountInfo?.accountName || "User"}`}
              className={cn(
                "group flex items-center gap-2 rounded-full p-0.5 pr-1 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-2",
                dropdownOpen && "bg-accent"
              )}
            >
              <Avatar className="h-8 w-8">
                {profileSrc && <AvatarImage src={profileSrc} alt="profile" />}
                <AvatarFallback className="bg-primary/10 text-xs text-primary">
                  {initialOf(accountInfo?.accountName)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden max-w-[180px] flex-col text-left leading-tight lg:flex">
                <span className="truncate text-sm font-medium">
                  {accountInfo?.accountName || "User"}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {email}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  "hidden h-4 w-4 text-muted-foreground transition-transform sm:block",
                  dropdownOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>

            {/* DROPDOWN */}
            {dropdownOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-pop animate-in fade-in-0 zoom-in-95 slide-in-from-top-1"
              >
                {/* USER INFO */}
                <div className="flex items-center gap-3 px-2.5 py-2 text-sm">
                  <Avatar className="h-9 w-9">
                    {profileSrc && <AvatarImage src={profileSrc} alt="profile" />}
                    <AvatarFallback className="bg-primary/10 text-xs text-primary">
                      {initialOf(accountInfo?.accountName)}
                    </AvatarFallback>
                  </Avatar>

                  {/* min-w-0 + truncate keep a long email inside the dropdown
                      instead of forcing it wider and being clipped */}
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate font-semibold"
                      title={accountInfo?.accountName || "User"}
                    >
                      {accountInfo?.accountName || "User"}
                    </span>
                    <span
                      className="block truncate text-xs font-normal text-muted-foreground"
                      title={email || ""}
                    >
                      {email}
                    </span>
                  </span>
                </div>

                {/* SWITCH ACCOUNT */}
                {accounts.length > 1 && (
                  <>
                    <div className="-mx-1.5 my-1.5 h-px bg-border" />
                    <p className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-muted-foreground">
                      <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                      Switch Account
                    </p>

                    {accounts.map((acc) => {
                      const active = acc._id === accountId;
                      return (
                        <button
                          key={acc._id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            handleSwitchAccount(acc._id);
                            setDropdownOpen(false); // ✅ close
                          }}
                          className={cn(
                            menuItemClass,
                            "gap-2.5",
                            active && "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary"
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-muted text-[11px] font-semibold text-muted-foreground"
                          >
                            {initialOf(acc.accountName)}
                          </span>
                          <span className="min-w-0 flex-1 truncate">{acc.accountName}</span>
                          {active && (
                            <span className="flex items-center gap-1 text-xs font-medium">
                              <Check className="!text-primary" aria-hidden="true" />
                              Active
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </>
                )}

                <div className="-mx-1.5 my-1.5 h-px bg-border" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    navigate("/settings");
                    setDropdownOpen(false);
                  }}
                  className={menuItemClass}
                >
                  <SettingsIcon aria-hidden="true" />
                  Settings
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className={cn(
                    menuItemClass,
                    "text-destructive hover:text-destructive [&_svg]:text-current"
                  )}
                >
                  <LogOut aria-hidden="true" />
                  Logout
                </button>
              </div>
            )}
          </div>
          </div>
        </div>
      </header>

      {/* Phone / tablet menu panel. Kept outside <header>: its backdrop blur
          would otherwise pin the fixed overlay to the 64px bar. */}
      {mobileMenuOpen && (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 top-16 z-30 cursor-default bg-slate-950/30 backdrop-blur-[2px] animate-in fade-in-0 xl:hidden"
          />
          <nav
            id="mobile-menu"
            aria-label="Main"
            className="absolute inset-x-0 top-16 z-40 border-b bg-card px-3 pb-4 pt-3 shadow-pop animate-in fade-in-0 slide-in-from-top-2 sm:px-6 xl:hidden"
          >
            <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2 md:grid-cols-3">
              {menuItems.map((item) => (
                <li key={item._id}>{renderMenuLink(item, true)}</li>
              ))}
            </ul>
            <p className="mt-3 border-t px-3 pt-3 text-sm text-muted-foreground sm:hidden">
              Signed in as{" "}
              <span className="font-medium text-foreground">
                {accountInfo?.accountName || "User"}
              </span>
              {email ? ` · ${email}` : ""}
            </p>
          </nav>
        </>
      )}
    </div>
  );
}
