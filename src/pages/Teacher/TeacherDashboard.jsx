import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import RoleGuard from '../../components/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { fetchTeacherTags, saveTeacherTag, fetchSlots, createSlot, fetchBookings, updateBookingStatus, subscribeToTable } from '../../supabase';

export const TeacherDashboard = () => {
    const { user } = useAuth();
    const locationRoute = useLocation();

    // Teacher Tag Form State
    const [status, setStatus] = useState('Available');
    const [location, setLocation] = useState('Block C - Room 304');
    const [block, setBlock] = useState('Block C');
    const [room, setRoom] = useState('304');
    const [freeTill, setFreeTill] = useState('02:00 PM');
    const [signature, setSignature] = useState(true);
    const [subjectInput, setSubjectInput] = useState('Data Structures, Algorithms');

    // Slots & Bookings State
    const [slotsList, setSlotsList] = useState([]);
    const [bookingsList, setBookingsList] = useState([]);
    const [savedNotice, setSavedNotice] = useState('');

    // Slot Creation Form State
    const [showSlotModal, setShowSlotModal] = useState(false);
    const [slotSubject, setSlotSubject] = useState('Algorithms');
    const [slotTopic, setSlotTopic] = useState('Graph Traversal Doubts');
    const [slotTime, setSlotTime] = useState('02:30 PM - 03:00 PM');

    const loadTeacherData = async () => {
        if (!user) return;
        try {
            // Load tags
            const tags = await fetchTeacherTags();
            const myTag = tags.find(t => t.teacher_id === user.id);
            if (myTag) {
                if (myTag.status) setStatus(myTag.status);
                if (myTag.location) setLocation(myTag.location);
                if (myTag.block) setBlock(myTag.block);
                if (myTag.room) setRoom(myTag.room);
                if (myTag.free_till) setFreeTill(myTag.free_till);
                if (myTag.signature_available !== undefined) setSignature(myTag.signature_available);
                if (myTag.subjects && Array.isArray(myTag.subjects)) setSubjectInput(myTag.subjects.join(', '));
            }

            // Load slots
            const slots = await fetchSlots(user.id);
            setSlotsList(slots);

            // Load bookings
            const bookings = await fetchBookings(user.id, user.role);
            setBookingsList(bookings);
        } catch (err) {
            console.error('Failed loading teacher data:', err);
        }
    };

    useEffect(() => {
        loadTeacherData();

        // Real-time subscriptions for slots and bookings
        const unsubBookings = subscribeToTable('bookings', () => loadTeacherData());
        const unsubSlots = subscribeToTable('slots', () => loadTeacherData());
        return () => {
            unsubBookings();
            unsubSlots();
        };
    }, [user]);

    useEffect(() => {
        if (locationRoute.pathname.includes('/bookings')) {
            document.getElementById('bookings-section')?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [locationRoute.pathname]);

    // Save Daily Tag to Supabase teacher_tags table
    const handleSaveTag = async (e) => {
        e.preventDefault();
        try {
            const subjectsArray = subjectInput.split(',').map(s => s.trim()).filter(Boolean);
            await saveTeacherTag({
                teacher_id: user.id,
                location,
                block,
                room,
                status,
                free_till: freeTill,
                signature_available: signature,
                subjects: subjectsArray
            });
            setSavedNotice('✅ Live availability tag saved to Supabase!');
            setTimeout(() => setSavedNotice(''), 4000);
        } catch (err) {
            alert('Failed saving tag to Supabase: ' + (err.message || err));
        }
    };

    // Create consultation slot in Supabase slots table
    const handleCreateSlotSubmit = async (e) => {
        e.preventDefault();
        try {
            await createSlot({
                teacher_id: user.id,
                subject: slotSubject,
                topic: slotTopic,
                duration: 30,
                type: '1-on-1 Consultation',
                date: new Date().toISOString().split('T')[0],
                time: slotTime,
                is_booked: false
            });
            setShowSlotModal(false);
            setSlotTopic('');
            loadTeacherData();
        } catch (err) {
            alert('Failed creating slot: ' + (err.message || err));
        }
    };

    // Respond to student booking (Accept / Decline / No Show)
    const handleBookingResponse = async (bookingId, responseStatus) => {
        try {
            const isNoShow = responseStatus === 'NO_SHOW';
            await updateBookingStatus(bookingId, responseStatus, isNoShow);
            loadTeacherData();
        } catch (err) {
            alert('Failed updating booking status: ' + (err.message || err));
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div style={{ display: 'flex', flex: 1 }}>
                <Sidebar />
                <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>

                    {/* Header Banner */}
                    <div style={{
                        background: 'linear-gradient(135deg, rgba(168,85,247,0.12), rgba(34,211,238,0.08))',
                        border: '1px solid rgba(168,85,247,0.3)',
                        borderRadius: 'var(--radius)',
                        padding: '20px 24px',
                        marginBottom: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                    }}>
                        <div>
                            <h2 style={{ color: 'var(--purple)', fontSize: '1.4rem' }}>👨‍🏫 Faculty Workspace — {user?.name}</h2>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                                Broadcast your live cabin location, issue digital signatures, and manage student consultation slots in Supabase.
                            </p>
                        </div>

                        <RoleGuard roles={['TEACHER', 'ADMIN']}>
                            <button onClick={() => setShowSlotModal(true)} className="btn-primary">
                                ⚡ Create Consultation Slot
                            </button>
                        </RoleGuard>
                    </div>

                    {savedNotice && (
                        <div style={{ padding: '12px 18px', borderRadius: '10px', background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.4)', color: 'var(--green)', fontSize: '0.88rem', marginBottom: '22px' }}>
                            {savedNotice}
                        </div>
                    )}

                    {/* Live Availability Tag Form (Saves to teacher_tags table) */}
                    <div className="glass-card" style={{ marginBottom: '28px' }}>
                        <h3 style={{ marginBottom: '16px' }}>📍 Daily Campus Tag & Cabin Location (Supabase `teacher_tags`)</h3>

                        <form onSubmit={handleSaveTag}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '16px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Status</label>
                                    <select className="select-field" value={status} onChange={e => setStatus(e.target.value)}>
                                        <option value="Available">🟢 Available in Cabin</option>
                                        <option value="Busy">🟣 Busy in Office Hours</option>
                                        <option value="In Class">🟡 In Class / Lecture</option>
                                        <option value="Offline">⚪ Offline / Out of Campus</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Location Text</label>
                                    <input type="text" className="input-field" value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Block C - Room 304" required />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Block & Room</label>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <input type="text" className="input-field" value={block} onChange={e => setBlock(e.target.value)} placeholder="Block C" />
                                        <input type="text" className="input-field" value={room} onChange={e => setRoom(e.target.value)} placeholder="Room 304" />
                                    </div>
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Free Until</label>
                                    <input type="text" className="input-field" value={freeTill} onChange={e => setFreeTill(e.target.value)} placeholder="02:00 PM" />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '20px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Subjects (Comma separated)</label>
                                    <input type="text" className="input-field" value={subjectInput} onChange={e => setSubjectInput(e.target.value)} placeholder="Data Structures, Algorithms" />
                                </div>

                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Signature Available</label>
                                    <button
                                        type="button"
                                        onClick={() => setSignature(!signature)}
                                        className={signature ? 'btn-primary' : 'btn-secondary'}
                                        style={{ width: '100%', justifyContent: 'center' }}
                                    >
                                        {signature ? '✍️ Signature Available' : '🚫 No Signature Today'}
                                    </button>
                                </div>
                            </div>

                            <button type="submit" className="btn-primary">
                                Broadcast Tag to Supabase
                            </button>
                        </form>
                    </div>

                    {/* Student Booking Requests Queue (Supabase `bookings` table) */}
                    <div id="bookings-section" className="glass-card" style={{ marginBottom: '28px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3>📥 Student Requests Queue (Supabase `bookings`) ({bookingsList.length})</h3>
                            <button onClick={loadTeacherData} className="btn-secondary" style={{ fontSize: '0.78rem' }}>
                                🔄 Refresh
                            </button>
                        </div>

                        {bookingsList.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-dim)' }}>
                                No active student consultation requests.
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {bookingsList.map(b => (
                                    <div key={b.id} style={{ padding: '16px 20px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>🎓 Student ID: {b.student_id ? b.student_id.substring(0, 8) : 'Student'}</div>
                                            <div style={{ fontSize: '0.82rem', color: 'var(--cyan)', marginTop: '2px' }}>Status: {b.status}</div>
                                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>Booking Reference: {b.id}</div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span className={`badge ${b.status === 'ACCEPTED' ? 'badge-student' : (b.status === 'DECLINED' ? 'badge-admin' : '')}`}>
                                                {b.status}
                                            </span>

                                            {b.status === 'PENDING' && (
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    <button onClick={() => handleBookingResponse(b.id, 'ACCEPTED')} className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.78rem' }}>
                                                        Accept
                                                    </button>
                                                    <button onClick={() => handleBookingResponse(b.id, 'DECLINED')} className="btn-danger">
                                                        Decline
                                                    </button>
                                                    <button onClick={() => handleBookingResponse(b.id, 'NO_SHOW')} className="btn-secondary" style={{ fontSize: '0.78rem' }}>
                                                        No Show
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Consultation Slots List */}
                    <div className="glass-card">
                        <h3 style={{ marginBottom: '14px' }}>⏰ Published Consultation Slots ({slotsList.length})</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '12px' }}>
                            {slotsList.map(s => (
                                <div key={s.id} style={{ padding: '12px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', border: '1px solid var(--glass-border)' }}>
                                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{s.subject}</div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--cyan)' }}>{s.topic}</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>🕒 {s.time} • {s.date}</div>
                                    <div style={{ marginTop: '8px' }}>
                                        <span className={`badge ${s.is_booked ? 'badge-admin' : 'badge-student'}`}>
                                            {s.is_booked ? 'Booked' : 'Open'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                </main>
            </div>

            {/* Create Slot Modal */}
            {showSlotModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,7,20,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '28px' }}>
                        <h3 style={{ marginBottom: '16px' }}>⚡ Create Slot in Supabase (`slots`)</h3>
                        <form onSubmit={handleCreateSlotSubmit}>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Subject</label>
                                <input type="text" className="input-field" value={slotSubject} onChange={e => setSlotSubject(e.target.value)} required />
                            </div>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Topic</label>
                                <input type="text" className="input-field" value={slotTopic} onChange={e => setSlotTopic(e.target.value)} required />
                            </div>
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Time Slot</label>
                                <input type="text" className="input-field" value={slotTime} onChange={e => setSlotTime(e.target.value)} required />
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Save Slot</button>
                                <button type="button" onClick={() => setShowSlotModal(false)} className="btn-secondary">Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TeacherDashboard;
