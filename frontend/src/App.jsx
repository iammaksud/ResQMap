import { AuthProvider } from "./context/AuthContext.jsx";
import AppRoutes from "./routes/AppRoutes.jsx";

// Kept small on purpose: the whole route table lives in routes/AppRoutes.jsx.
function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}

export default App;