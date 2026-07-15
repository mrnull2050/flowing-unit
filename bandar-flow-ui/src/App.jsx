// App.jsx - نسخه درست و نهایی
import { useState } from 'react';
import Login from './Pages/Login';
import Panel from './Pages/panel';  // اینو اضافه کن

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  if (!token) return <Login setToken={setToken} />;

  return <Panel token={token} setToken={setToken} />;
}

export default App;