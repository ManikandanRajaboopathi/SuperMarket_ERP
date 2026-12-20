import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import logoImg from '../../assets/images/logo.png';
import logo1 from '../../assets/images/logo-1.png';
import { useFeatureConfig } from '../../services/featureConfigService';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: 'bi-speedometer2' },
  { to: '/billing', label: 'POS Billing', icon: 'bi-receipt-cutoff' },
  { to: '/products', label: 'Products', icon: 'bi-box-seam' },
  { to: '/inventory', label: 'Inventory', icon: 'bi-boxes' },
  { to: '/sales', label: 'Sales', icon: 'bi-graph-up-arrow' },
  { to: '/returns', label: 'Sales Returns', icon: 'bi-arrow-return-left' },
  { to: '/customers', label: 'Customers', icon: 'bi-person-lines-fill' },
  { to: '/purchases', label: 'Purchases', icon: 'bi-cart-check' },
  { to: '/suppliers', label: 'Suppliers', icon: 'bi-truck' },
  { to: '/reports', label: 'Reports', icon: 'bi-file-earmark-bar-graph' },
  { to: '/users', label: 'Users', icon: 'bi-people' },
  { to: '/backup', label: 'Backup', icon: 'bi-cloud-arrow-up' },
  { to: '/settings', label: 'Settings', icon: 'bi-gear' },
];

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const navigate = useNavigate();
  const config = useFeatureConfig();
  const userInitial = (localStorage.getItem('yaazhi_user') || 'Y').trim().charAt(0).toUpperCase();

  const isVisible = (item: { to: string }) =>
    item.to !== '/billing' || config.posBillingEnabled;
  const mainMenu = NAV_ITEMS.slice(0, 4).filter(isVisible);
  const operations = NAV_ITEMS.slice(4, 8).filter(isVisible);
  const general = NAV_ITEMS.slice(8).filter(isVisible);

  const matchesSearch = (label: string) =>
    !navSearch.trim() || label.toLowerCase().includes(navSearch.toLowerCase());

  return (
    <div className="bis-app-shell">
      {/* Desktop & Tablet Sidebar (OripioFin style) */}
      <aside
        className={`bis-sidebar bis-sidebar-desktop d-none d-lg-flex flex-column p-3 ${
          collapsed ? 'is-collapsed' : ''
        }`}
      >
        <div className="d-flex align-items-center justify-content-center mb-3">
          <img
            src={collapsed ? logoImg : logo1}
            alt="Yaazhi Super Store"
            style={{
              width: collapsed ? 44 : 220,
              height: 'auto',
              objectFit: 'contain',
            }}
          />
        </div>

        {!collapsed && (
          <div className="bis-glow-search mb-3">
            <div className="bis-glow-search-inner">
              <i className="bi bi-search text-secondary small" />
              <input
                type="search"
                placeholder="Search menu..."
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
              />
            </div>
          </div>
        )}

        <nav className="d-flex flex-column gap-1">
          {!collapsed && <div className="bis-sidebar-section">Main Menu</div>}
          {mainMenu
            .filter((item) => matchesSearch(item.label))
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `bis-nav-link ${isActive ? 'active' : ''}`}
                title={item.label}
              >
                <i className={`bi ${item.icon} fs-5`} />
                {!collapsed && <span className="text-truncate">{item.label}</span>}
              </NavLink>
            ))}

          {!collapsed && <div className="bis-sidebar-section mt-2">Operations</div>}
          {operations
            .filter((item) => matchesSearch(item.label))
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `bis-nav-link ${isActive ? 'active' : ''}`}
                title={item.label}
              >
                <i className={`bi ${item.icon} fs-5`} />
                {!collapsed && <span className="text-truncate">{item.label}</span>}
              </NavLink>
            ))}

          {!collapsed && <div className="bis-sidebar-section mt-2">General</div>}
          {general
            .filter((item) => matchesSearch(item.label))
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `bis-nav-link ${isActive ? 'active' : ''}`}
                title={item.label}
              >
                <i className={`bi ${item.icon} fs-5`} />
                {!collapsed && <span className="text-truncate">{item.label}</span>}
              </NavLink>
            ))}
        </nav>
      </aside>

      {/* Mobile Offcanvas Sidebar */}
      <div
        className="offcanvas offcanvas-start d-lg-none"
        tabIndex={-1}
        id="mobileSidebar"
        aria-labelledby="mobileSidebarLabel"
      >
        <div className="offcanvas-header border-bottom">
          <img
            src={logoImg}
            alt="Yaazhi Super Store"
            style={{ width: 120, height: 'auto', objectFit: 'contain' }}
          />
          <button
            type="button"
            className="btn-close"
            data-bs-dismiss="offcanvas"
            aria-label="Close"
          />
        </div>
        <div className="offcanvas-body">
          <nav className="d-flex flex-column gap-1">
            {NAV_ITEMS.filter(isVisible).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `bis-nav-link ${isActive ? 'active' : ''}`}
                data-bs-dismiss="offcanvas"
              >
                <i className={`bi ${item.icon} fs-5`} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bis-main-wrapper">
        <header className="bis-topbar d-flex align-items-center justify-content-between px-3 px-lg-4">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="btn btn-outline-secondary d-lg-none bis-touch-btn"
              data-bs-toggle="offcanvas"
              data-bs-target="#mobileSidebar"
              aria-controls="mobileSidebar"
              aria-label="Open navigation"
            >
              <i className="bi bi-list fs-5" />
            </button>
            <div className="d-none d-lg-inline-flex align-items-center gap-1 me-2">
              <button
                type="button"
                className={`btn btn-sm border ${collapsed ? 'btn-primary' : 'btn-light text-secondary'}`}
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <i className="bi bi-arrow-left" />
              </button>
              <button
                type="button"
                className={`btn btn-sm border ${!collapsed ? 'btn-primary' : 'btn-light text-secondary'}`}
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <i className="bi bi-arrow-right" />
              </button>
            </div>
            <span className="small text-secondary d-none d-sm-inline">
              Yaazhi Super Store &rsaquo; <strong className="text-dark">Dashboard</strong>
            </span>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span
              className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold text-white"
              style={{
                width: 34,
                height: 34,
                background: 'linear-gradient(135deg, #02311F 0%, #023E24 100%)',
                fontSize: '0.85rem',
              }}
              title="User"
            >
              {userInitial}
            </span>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm d-flex align-items-center gap-1"
              onClick={() => navigate('/login')}
            >
              <i className="bi bi-box-arrow-right" />
              <span className="d-none d-sm-inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="bis-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
