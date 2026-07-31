import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import RoleGuard from '../../components/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { fetchAnnouncements, createAnnouncement, togglePinAnnouncement, deleteAnnouncement, subscribeToTable } from '../../supabase';

export const AnnouncementsPage = () => {
    const { user } = useAuth();
    const [announcements, setAnnouncements] = useState([]);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [pinned, setPinned] = useState(false);

    const loadAnnouncements = async () => {
        try {
            const data = await fetchAnnouncements();
            setAnnouncements(data);
        } catch (err) {
            console.error('Error loading announcements:', err);
        }
    };

    useEffect(() => {
        loadAnnouncements();
        const unsub = subscribeToTable('announcements', () => loadAnnouncements());
        return () => unsub();
    }, []);

    const handleCreateAnnouncement = async (e) => {
        e.preventDefault();
        if (!title || !content) return;

        try {
            await createAnnouncement({
                posted_by: user?.id,
                title,
                content,
                pinned
            });
            setTitle('');
            setContent('');
            setPinned(false);
            loadAnnouncements();
        } catch (err) {
            alert('Failed creating announcement: ' + (err.message || err));
        }
    };

    const handleTogglePin = async (annId, currentPinned) => {
        try {
            await togglePinAnnouncement(annId, !currentPinned);
            loadAnnouncements();
        } catch (err) {
            alert('Failed toggling pin: ' + (err.message || err));
        }
    };

    const handleDelete = async (annId) => {
        if (!window.confirm('Delete this announcement?')) return;
        try {
            await deleteAnnouncement(annId);
            loadAnnouncements();
        } catch (err) {
            alert('Failed deleting announcement: ' + (err.message || err));
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div style={{ display: 'flex', flex: 1 }}>
                <Sidebar />
                <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>

                    <div style={{
                        background: 'linear-gradient(135deg, rgba(251,191,36,0.1), rgba(168,85,247,0.08))',
                        border: '1px solid var(--glass-border)',
                        borderRadius: 'var(--radius)',
                        padding: '20px 24px',
                        marginBottom: '28px'
                    }}>
                        <h2 style={{ color: 'var(--gold)', fontSize: '1.4rem' }}>📢 Campus Official Announcements & Bulletin Board</h2>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                            Broadcast official notices to faculty & students in real-time with Supabase (`announcements`).
                        </p>
                    </div>

                    {/* Faculty/Admin Create Announcement Card */}
                    <RoleGuard roles={['ADMIN', 'TEACHER']}>
                        <div className="glass-card" style={{ marginBottom: '28px' }}>
                            <h3 style={{ marginBottom: '14px' }}>📌 Post Official Announcement</h3>
                            <form onSubmit={handleCreateAnnouncement}>
                                <div style={{ marginBottom: '12px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '4px', display: 'block' }}>Title</label>
                                    <input type="text" className="input-field" value={title} onChange={e => setTitle(e.target.value)} required placeholder="e.g. Campus Exam Mode Schedule" />
                                </div>

                                <div style={{ marginBottom: '14px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '4px', display: 'block' }}>Announcement Content</label>
                                    <textarea className="input-field" rows="3" value={content} onChange={e => setContent(e.target.value)} required placeholder="Details of the announcement..." />
                                </div>

                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem' }}>
                                        <input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)} />
                                        Pin to Top of Bulletin Board 📌
                                    </label>
                                </div>

                                <button type="submit" className="btn-primary">
                                    Publish Notice to Supabase
                                </button>
                            </form>
                        </div>
                    </RoleGuard>

                    {/* Announcement Stream */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {announcements.map(a => (
                            <div key={a.id} className="glass-card" style={{ border: a.pinned ? '1px solid rgba(251,191,36,0.4)' : '1px solid var(--glass-border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <div>
                                        {a.pinned && (
                                            <span className="badge badge-admin" style={{ marginBottom: '6px' }}>📌 PINNED NOTICE</span>
                                        )}
                                        <h3 style={{ fontSize: '1.1rem', marginTop: '4px' }}>{a.title}</h3>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                            Posted on {new Date(a.created_at || Date.now()).toLocaleDateString()}
                                        </div>
                                    </div>

                                    <RoleGuard roles={['ADMIN', 'TEACHER']}>
                                        <div style={{ display: 'flex', gap: '6px' }}>
                                            <button onClick={() => handleTogglePin(a.id, a.pinned)} className="btn-secondary" style={{ fontSize: '0.76rem', padding: '4px 8px' }}>
                                                {a.pinned ? 'Unpin' : 'Pin'}
                                            </button>
                                            <button onClick={() => handleDelete(a.id)} className="btn-danger">
                                                Delete
                                            </button>
                                        </div>
                                    </RoleGuard>
                                </div>

                                <p style={{ fontSize: '0.9rem', color: 'var(--text-dim)', marginTop: '12px', lineHeight: 1.5 }}>
                                    {a.content}
                                </p>
                            </div>
                        ))}
                    </div>

                </main>
            </div>
        </div>
    );
};

export default AnnouncementsPage;
