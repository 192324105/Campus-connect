import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../supabase';

export const Login = () => {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [role, setRole] = useState('STUDENT');
    const [email, setEmail] = useState('ananya.rao@college.edu');
    const [password, setPassword] = useState('password123');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const supabaseActive = isSupabaseConfigured();

    const handleRoleChange = (selectedRole) => {
        setRole(selectedRole);
        setError('');
        if (selectedRole === 'STUDENT') setEmail('ananya.rao@college.edu');
        if (selectedRole === 'TEACHER') setEmail('vikram.sharma@college.edu');
        if (selectedRole === 'ADMIN') setEmail('admin@college.edu');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);

        try {
            const data = await login(email, password, role);
            navigate(data.redirectPath || '/student/dashboard');
        } catch (err) {
            setError(err.message || 'Failed to sign in');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: '20px' }}>
            <div style={{ width: '100%', maxWidth: '440px' }} className="glass-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--cyan)', boxShadow: '0 0 10px var(--cyan)' }}></div>
                        <span style={{ fontSize: '1.2rem', fontWeight: 700 }}>CampusConnect</span>
                    </div>

                    <span style={{
                        fontSize: '0.74rem',
                        color: supabaseActive ? 'var(--green)' : 'var(--gold)',
                        padding: '3px 8px',
                        borderRadius: '12px',
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid var(--glass-border)'
                    }}>
                        {supabaseActive ? '⚡ Supabase Auth' : '🟡 Preview Auth'}
                    </span>
                </div>

                <h2 style={{ fontSize: '1.5rem', marginBottom: '6px' }}>Sign in to your Account</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: '24px' }}>
                    Role-Based Access Control Platform
                </p>

                {/* 3-Role Switcher */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px', background: 'rgba(255,255,255,0.04)', padding: '4px', borderRadius: '12px', marginBottom: '24px', border: '1px solid var(--glass-border)' }}>
                    <button
                        type="button"
                        onClick={() => handleRoleChange('STUDENT')}
                        className={`btn-secondary ${role === 'STUDENT' ? 'btn-primary' : ''}`}
                        style={{ padding: '8px 0', fontSize: '0.82rem', justifyContent: 'center' }}
                    >
                        Student
                    </button>
                    <button
                        type="button"
                        onClick={() => handleRoleChange('TEACHER')}
                        className={`btn-secondary ${role === 'TEACHER' ? 'btn-primary' : ''}`}
                        style={{ padding: '8px 0', fontSize: '0.82rem', justifyContent: 'center' }}
                    >
                        Teacher
                    </button>
                    <button
                        type="button"
                        onClick={() => handleRoleChange('ADMIN')}
                        className={`btn-secondary ${role === 'ADMIN' ? 'btn-admin' : ''}`}
                        style={{ padding: '8px 0', fontSize: '0.82rem', justifyContent: 'center' }}
                    >
                        Admin
                    </button>
                </div>

                {error && (
                    <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.3)', color: 'var(--danger)', fontSize: '0.84rem', marginBottom: '18px' }}>
                        ⚠️ {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '6px' }}>College Email</label>
                        <input
                            type="email"
                            className="input-field"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '6px' }}>Password</label>
                        <input
                            type="password"
                            className="input-field"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className={role === 'ADMIN' ? 'btn-admin' : 'btn-primary'} style={{ width: '100%', justifyContent: 'center' }} disabled={submitting}>
                        {submitting ? 'Signing in...' : `Sign in as ${role}`}
                    </button>
                </form>

                <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.82rem', color: 'var(--text-dim)' }}>
                    Don't have an account? <Link to="/register" style={{ color: 'var(--cyan)' }}>Create account</Link>
                </div>
            </div>
        </div>
    );
};

export default Login;
