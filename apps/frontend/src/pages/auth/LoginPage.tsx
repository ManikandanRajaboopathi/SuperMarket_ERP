import { CSSProperties, FormEvent, useEffect, useState, WheelEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import logoImg from '../../assets/images/logo.png';
import loginVideo from '../../assets/images/gemini_generated_video_e03c416d.mp4';
import './LoginPage.css';

// BASE_URL is '/' locally and '/SuperMarket_ERP/' on GitHub Pages, so the same
// code works for both the local build and the Pages build.
const BILLING_ITEMS = [
  { name: 'Fresh Milk 1L', price: 65, image: `${import.meta.env.BASE_URL}images/products/milk.png` },
  { name: 'Whole Wheat Bread', price: 48, image: `${import.meta.env.BASE_URL}images/products/bread.png` },
  { name: 'Farm Fresh Eggs (12)', price: 96, image: `${import.meta.env.BASE_URL}images/products/eggs.png` },
  { name: 'Fresh Red Apples', price: 140, image: `${import.meta.env.BASE_URL}images/products/apples.png` },
  { name: 'Pure Cooking Oil 1L', price: 165, image: `${import.meta.env.BASE_URL}images/products/oil.png` },
];

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [billedCount, setBilledCount] = useState(1);
  const [bgScroll, setBgScroll] = useState(0);

  const handleRightWheel = (e: WheelEvent<HTMLDivElement>) => {
    setBgScroll((prev) => Math.min(1, Math.max(0, prev + e.deltaY * 0.0015)));
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setBilledCount((prev) => (prev >= BILLING_ITEMS.length ? 1 : prev + 1));
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const visibleItems = BILLING_ITEMS.slice(0, billedCount);
  const currentItem = visibleItems[visibleItems.length - 1];
  const runningTotal = visibleItems.reduce((sum, item) => sum + item.price, 0);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      return;
    }
    navigate('/');
  };

  return (
    <div className="login-split-container container-fluid p-0">
      <div className="row g-0 min-vh-100">
        {/* Mobile Top Video Banner */}
        <div className="col-12 d-lg-none login-mobile-header position-relative overflow-hidden">
          <video
            className="login-bg-video"
            src={loginVideo}
            autoPlay
            loop
            muted
            playsInline
          />
        </div>

        {/* Left Side: Logo, Username, Password, Submit */}
        <div className="col-12 col-lg-5 col-xl-4 login-left-panel">
          <div className="login-form-box my-auto">
            <div className="d-flex align-items-center justify-content-center mb-3">
              <img
                src={logoImg}
                alt="Yaazhi Super Store Logo"
                className="login-form-logo"
              />
            </div>

            <h1 className="h4 fw-bold text-dark mb-4">Sign In</h1>

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="loginUsername" className="form-label fw-medium text-secondary">
                  Username
                </label>
                <input
                  id="loginUsername"
                  type="text"
                  className="form-control form-control-lg fs-6"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>

              <div className="mb-4">
                <label htmlFor="loginPassword" className="form-label fw-medium text-secondary">
                  Password
                </label>
                <div className="input-group">
                  <input
                    id="loginPassword"
                    type={showPassword ? 'text' : 'password'}
                    className="form-control form-control-lg fs-6"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                  </button>
                </div>
              </div>

              <button type="submit" className="btn login-submit-btn w-100">
                Sign In
              </button>
            </form>
          </div>

          <div className="text-center text-secondary small pt-4">
            &copy; {new Date().getFullYear()} Yaazhi Super Store
          </div>
        </div>

        {/* Right Side: Looping Video Showcase (Desktop/Tablet) */}
        <div className="d-none d-lg-flex col-lg-7 col-xl-8 login-right-panel p-0">
          <video
            className="login-bg-video"
            src={loginVideo}
            autoPlay
            loop
            muted
            playsInline
          />
        </div>
      </div>
    </div>
  );
}
