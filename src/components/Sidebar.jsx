import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const Sidebar = () => {
    const { user } = useAuth();

    return (
        <aside style={{
            width: '240px',
            background: 'rgba(13, 13, 36, 0.65)',
            borderRight: '1px solid var(--glass-border)',
            backdropFilter: 'blur(14px)',
            padding: '24px 16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flexShrink: 0,
            minHeight: 'calc(100vh - 70px)'
        }}>
            <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0 8px', marginBottom: '12px' }}>
                    Navigation Scope
                </div>

                <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {user?.role === 'ADMIN' && (
                        <>
                            <NavLink to="/admin/dashboard" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                                🛡️ Admin Governance
                            </NavLink>
                            <NavLink to="/admin/users" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                                👥 User Management
                            </NavLink>
                        </>
                    )}

                    {user?.role === 'TEACHER' && (
                        <>
                            <NavLink to="/teacher/dashboard" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                                👨‍🏫 Teacher Workspace
                            </NavLink>
                            <NavLink to="/teacher/bookings" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                                📥 Student Queue
                            </NavLink>
                        </>
                    )}

                    {user?.role === 'STUDENT' && (
                        <>
                            <NavLink to="/student/dashboard" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                                🎓 Student Workspace
                            </NavLink>
                            <NavLink to="/student/my-bookings" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                                📋 My Consultations
                            </NavLink>
                        </>
                    )}

                    <div style={{ margin: '12px 0 6px 0', borderTop: '1px solid var(--glass-border)', paddingTop: '12px', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', paddingLeft: '8px' }}>
                        Campus Features
                    </div>

                    <NavLink to="/community" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                        💬 Community Q&A
                    </NavLink>

                    <NavLink to="/announcements" className={({ isActive }) => `btn-secondary ${isActive ? 'btn-primary' : ''}`} style={{ textDecoration: 'none', textAlign: 'left' }}>
                        📢 Announcements
                    </NavLink>
                </nav>
            </div>

            <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '16px', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                <div>Role: <strong>{user?.role}</strong></div>
                <div>Reputation: <span style={{ color: 'var(--gold)', fontWeight: 600 }}>⭐ {user?.reputation_score || 100}</span></div>
            </div>
        </aside>
    );
};

export default Sidebar;
