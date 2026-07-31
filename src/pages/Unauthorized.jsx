import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Unauthorized = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    const handleRedirect = () => {
        if (!user) return navigate('/login');
        if (user.role === 'ADMIN') navigate('/admin/dashboard');
        else if (user.role === 'TEACHER') navigate('/teacher/dashboard');
        else navigate('/student/dashboard');
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: '20px' }}>
            <div style={{ textAlign: 'center', maxWidth: '460px' }} className="glass-card">
                <div style={{ fontSize: '3.5rem', marginBottom: '14px' }}>🛡️</div>
                <h1 style={{ fontSize: '1.8rem', color: 'var(--danger)', marginBottom: '8px' }}>403 — Access Forbidden</h1>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '24px', lineHeight: 1.5 }}>
                    You do not have permission to view this page. Your role is <strong style={{ color: 'var(--cyan)' }}>{user?.role || 'Guest'}</strong>.
                </p>
                <button onClick={handleRedirect} className="btn-primary">
                    Return to Authorized Dashboard
                </button>
            </div>
        </div>
    );
};

export default Unauthorized;
