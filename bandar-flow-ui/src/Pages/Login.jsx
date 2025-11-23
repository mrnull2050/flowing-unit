// ./Pages/Login.jsx
import { useState } from 'react';
import axios from 'axios';


export default function Login({ setToken }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:3009/auth/login', { username, password });
      setToken(res.data.token);
      localStorage.setItem('token', res.data.token);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#f0f0f0' }}>
      <form onSubmit={handleSubmit} style={{ background: '#fff', padding: 24, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.2)', width: 320 }}>
        <h2 style={{ textAlign: 'center', marginBottom: 16 }}>Login</h2>
        {error && <p style={{ color: 'red', marginBottom: 12 }}>{error}</p>}
        <input
          type="text" placeholder="Username"
          value={username} onChange={e => setUsername(e.target.value)}
          style={{ width: '100%', padding: 8, marginBottom: 12, borderRadius: 4, border: '1px solid #ccc' }}
        />
        <input
          type="password" placeholder="Password"
          value={password} onChange={e => setPassword(e.target.value)}
          style={{ width: '100%', padding: 8, marginBottom: 12, borderRadius: 4, border: '1px solid #ccc' }}
        />
        <button type="submit" style={{ width: '100%', padding: 8, background: '#007bff', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer' }}>
          Login
        </button>
      </form>
    </div>
  );
}
