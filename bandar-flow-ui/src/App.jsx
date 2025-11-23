// App.jsx
import { useState } from 'react';
import Login from './Pages/Login';
import Dashboard from './Pages/Dashboard';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  if (!token) return <Login setToken={setToken} />;

  return <Dashboard token={token} setToken={setToken} />;
}

export default App;
