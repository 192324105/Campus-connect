import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../supabase';

export const Navbar = () => {
    const { user, logout } = useAuth();
    const [timeStr, setTimeStr] = useState('');
    const supabaseActive = isSupabaseConfigured();

    useEffect(() => {
        const update = () => {
            setTimeStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        };
        update();
        const timer = setInterval(update, 10000);
        return () => clearInterval(timer);
    }, []);

    const roleBadgeClass = user?.role === 'ADMIN' ? 'badge-admin' : (user?.role === 'TEACHER' ? 'badge-teacher' : 'badge-student');

    return (
        <header style={{
            height: '70px',
            background: 'rgba(13, 13, 36, 0.85)',
            borderBottom: '1px solid var(--glass-border)',
            backdropFilter: 'blur(16px)',
            padding: '0 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 40
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--cyan)', boxShadow: '0 0 10px var(--cyan)' }}></div>
                <span style={{ fontSize: '1.2rem', fontWeight: 700, fontFamily: 'Space Grotesk' }}>CampusConnect</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {/* Supabase Connection Status Badge */}
                <div style={{
                    fontSize: '0.78rem',
                    color: supabaseActive ? 'var(--green)' : 'var(--gold)',
                    background: supabaseActive ? 'rgba(52, 211, 153, 0.1)' : 'rgba(251, 191, 36, 0.1)',
                    padding: '5px 12px',
                    borderRadius: '20px',
                    border: `1px solid ${supabaseActive ? 'rgba(52, 211, 153, 0.3)' : 'rgba(251, 191, 36, 0.3)'}`,
                    fontWeight: 600
                }}>
                    {supabaseActive ? '⚡ Supabase Live' : '🟡 Preview Mode'}
                </div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', background: 'rgba(255,255,255,0.03)', padding: '5px 12px', borderRadius: '20px', border: '1px solid var(--glass-border)' }}>
                    🟢 {timeStr}
                </div>

                <span className={`badge ${roleBadgeClass}`}>
                    {user?.role} VIEW
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        background: user?.role === 'ADMIN' ? 'linear-gradient(135deg, var(--gold), var(--danger))' : 'linear-gradient(135deg, var(--cyan), var(--purple))',
                        color: '#070714',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.85rem'
                    }}>
                        {user?.name ? user.name.substring(0, 2).toUpperCase() : 'CC'}
                    </div>
                    <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{user?.department}</div>
                    </div>
                </div>

                <button onClick={logout} className="btn-secondary" style={{ fontSize: '0.78rem', padding: '6px 12px' }}>
                    Sign Out
                </button>
            </div>
        </header>
    );
};

export default Navbar;
