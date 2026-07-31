import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import RoleGuard from '../../components/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { fetchUsers, createUser, deleteUser, fetchBookings, subscribeToTable } from '../../supabase';

export const AdminDashboard = () => {
    const { token, user } = useAuth();
    const location = useLocation();
    const [usersList, setUsersList] = useState([]);
    const [bookingsCount, setBookingsCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [examMode, setExamMode] = useState(false);

    // Modal state for creating user
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newName, setNewName] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [newPass, setNewPass] = useState('password123');
    const [newRole, setNewRole] = useState('TEACHER');
    const [newDept, setNewDept] = useState('Computer Science');

    const loadAdminData = async () => {
        try {
            const usersData = await fetchUsers();
            const bookingsData = await fetchBookings(null, 'ADMIN');
            setUsersList(usersData);
            setBookingsCount(bookingsData.length);
        } catch (err) {
            console.error('Failed to load admin data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAdminData();

        // Subscribe to real-time changes on users table
        const unsubscribe = subscribeToTable('users', () => {
            loadAdminData();
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (location.pathname.includes('/users')) {
            document.getElementById('users-section')?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [location.pathname]);

    const handleDeleteUser = async (userId, name) => {
        if (!window.confirm(`Admin Security Override: Delete user ${name}?`)) return;

        try {
            await deleteUser(userId);
            loadAdminData();
        } catch (err) {
            alert('Failed to delete user: ' + (err.message || err));
        }
    };

    const handleCreateUserSubmit = async (e) => {
        e.preventDefault();
        try {
            await createUser({
                name: newName,
                email: newEmail.toLowerCase(),
                role: newRole.toUpperCase(),
                department: newDept,
                reputation_score: 100,
                no_shows: 0
            });
            setShowCreateModal(false);
            setNewName('');
            setNewEmail('');
            loadAdminData();
        } catch (err) {
            alert('Error creating user: ' + (err.message || err));
        }
    };

    const teachersCount = usersList.filter(u => u.role === 'TEACHER').length;
    const studentsCount = usersList.filter(u => u.role === 'STUDENT').length;

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div style={{ display: 'flex', flex: 1 }}>
                <Sidebar />
                <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>

                    {/* Header Banner */}
                    <div style={{
                        background: 'linear-gradient(135deg, rgba(251,191,36,0.12), rgba(248,113,113,0.1))',
                        border: '1px solid rgba(251,191,36,0.35)',
                        borderRadius: 'var(--radius)',
                        padding: '20px 24px',
                        marginBottom: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                    }}>
                        <div>
                            <h2 style={{ color: 'var(--gold)', fontSize: '1.4rem' }}>🛡️ Admin Governance & Supabase Management</h2>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                                Manage faculty & student database records, monitor reputation scores, and toggle campus exam modes.
                            </p>
                        </div>

                        <RoleGuard roles={['ADMIN']}>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button onClick={() => setExamMode(!examMode)} className={examMode ? 'btn-danger' : 'btn-secondary'}>
                                    {examMode ? '🚨 Disable Exam Mode' : '📝 Enable Exam Mode'}
                                </button>
                                <button onClick={() => setShowCreateModal(true)} className="btn-admin">
                                    ➕ Add New User
                                </button>
                            </div>
                        </RoleGuard>
                    </div>

                    {/* Analytics Row */}
                    <div id="analytics-section" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
                        <div className="glass-card">
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Total Faculty</div>
                            <div style={{ fontSize: '1.8rem', fontWeight: 700, marginTop: '4px', color: 'var(--purple)' }}>{teachersCount}</div>
                        </div>
                        <div className="glass-card">
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Total Students</div>
                            <div style={{ fontSize: '1.8rem', fontWeight: 700, marginTop: '4px', color: 'var(--cyan)' }}>{studentsCount}</div>
                        </div>
                        <div className="glass-card">
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Registered Users</div>
                            <div style={{ fontSize: '1.8rem', fontWeight: 700, marginTop: '4px' }}>{usersList.length}</div>
                        </div>
                        <div className="glass-card">
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Total Bookings</div>
                            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--gold)', marginTop: '4px' }}>{bookingsCount}</div>
                        </div>
                    </div>

                    {/* User Directory Section */}
                    <div id="users-section" className="glass-card" style={{ marginBottom: '28px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3>👥 Supabase Users Directory ({usersList.length} Accounts)</h3>
                            <button onClick={loadAdminData} className="btn-secondary" style={{ fontSize: '0.78rem' }}>
                                🔄 Refresh
                            </button>
                        </div>

                        <div style={{ overflowX: 'auto' }}>
                            <table className="custom-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Role</th>
                                        <th>Department</th>
                                        <th>Reputation</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {usersList.map(u => (
                                        <tr key={u.id}>
                                            <td style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{u.id.substring(0, 8)}...</td>
                                            <td style={{ fontWeight: 600 }}>{u.name}</td>
                                            <td>{u.email}</td>
                                            <td>
                                                <span className={`badge ${u.role === 'ADMIN' ? 'badge-admin' : (u.role === 'TEACHER' ? 'badge-teacher' : 'badge-student')}`}>
                                                    {u.role}
                                                </span>
                                            </td>
                                            <td>{u.department}</td>
                                            <td><span style={{ color: 'var(--gold)', fontWeight: 600 }}>⭐ {u.reputation_score || 100}</span></td>
                                            <td>
                                                <RoleGuard roles={['ADMIN']}>
                                                    {u.role !== 'ADMIN' && (
                                                        <button onClick={() => handleDeleteUser(u.id, u.name)} className="btn-danger">
                                                            Delete
                                                        </button>
                                                    )}
                                                </RoleGuard>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                </main>
            </div>

            {/* Create User Modal */}
            {showCreateModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,7,20,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '28px' }}>
                        <h3 style={{ marginBottom: '16px' }}>➕ Create User in Supabase</h3>
                        <form onSubmit={handleCreateUserSubmit}>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Full Name</label>
                                <input type="text" className="input-field" value={newName} onChange={e => setNewName(e.target.value)} required />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Email</label>
                                <input type="email" className="input-field" value={newEmail} onChange={e => setNewEmail(e.target.value)} required />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Password</label>
                                <input type="password" className="input-field" value={newPass} onChange={e => setNewPass(e.target.value)} required />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Role</label>
                                <select className="select-field" value={newRole} onChange={e => setNewRole(e.target.value)}>
                                    <option value="TEACHER">Teacher</option>
                                    <option value="STUDENT">Student</option>
                                    <option value="ADMIN">Admin</option>
                                </select>
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Department</label>
                                <select className="select-field" value={newDept} onChange={e => setNewDept(e.target.value)}>
                                    <option value="Computer Science">Computer Science</option>
                                    <option value="Electronics">Electronics</option>
                                    <option value="Physics & Math">Physics & Math</option>
                                    <option value="Mechanical Eng">Mechanical Eng</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button type="submit" className="btn-admin" style={{ flex: 1 }}>Save to Supabase</button>
                                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
