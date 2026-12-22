import { BrowserRouter, HashRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';

// Deployment-specific router: the GitHub Pages build sets VITE_ROUTER_MODE=hash
// so deep links survive a refresh on static hosting. Local development, preview
// and the permanent regression suites leave it unset and keep BrowserRouter.
const Router = import.meta.env.VITE_ROUTER_MODE === 'hash' ? HashRouter : BrowserRouter;

export function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}

export default App;
