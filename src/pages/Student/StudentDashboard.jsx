import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import RoleGuard from '../../components/RoleGuard';
import { useAuth } from '../../context/AuthContext';
import { fetchUsers, fetchTeacherTags, fetchSlots, fetchBookings, createBooking, deleteBooking, addRating, fetchRatings, subscribeToTable } from '../../supabase';

export const StudentDashboard = () => {
    const { user } = useAuth();
    const location = useLocation();

    const [teachersList, setTeachersList] = useState([]);
    const [myBookings, setMyBookings] = useState([]);
    const [search, setSearch] = useState('');
    const [department, setDepartment] = useState('ALL');
    const [availableOnly, setAvailableOnly] = useState(false);

    // Booking modal state
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [availableSlots, setAvailableSlots] = useState([]);
    const [selectedSlotId, setSelectedSlotId] = useState('');
    const [topic, setTopic] = useState('');
    const [subject, setSubject] = useState('Computer Science');
    const [submitting, setSubmitting] = useState(false);

    // Rating modal state
    const [ratingTeacher, setRatingTeacher] = useState(null);
    const [stars, setStars] = useState(5);
    const [reviewText, setReviewText] = useState('');

    const loadStudentData = async () => {
        if (!user) return;
        try {
            const [usersData, tagsData, bookingsData] = await Promise.all([
                fetchUsers(),
                fetchTeacherTags(),
                fetchBookings(user.id, user.role)
            ]);

            // Combine faculty user accounts with their live tags
            const facultyUsers = usersData.filter(u => u.role === 'TEACHER');
            const mergedFaculty = facultyUsers.map(t => {
                const tag = tagsData.find(tg => tg.teacher_id === t.id);
                return {
                    ...t,
                    status: tag?.status || 'Available',
                    location: tag?.location || 'Faculty Room',
                    free_till: tag?.free_till || 'Open',
                    signature_available: tag?.signature_available ?? true,
                    subjects: tag?.subjects || ['General Consultation']
                };
            });

            setTeachersList(mergedFaculty);
            setMyBookings(bookingsData);
        } catch (err) {
            console.error('Failed loading student data:', err);
        }
    };

    useEffect(() => {
        loadStudentData();

        const unsubBookings = subscribeToTable('bookings', () => loadStudentData());
        const unsubTags = subscribeToTable('teacher_tags', () => loadStudentData());
        return () => {
            unsubBookings();
            unsubTags();
        };
    }, [user]);

    useEffect(() => {
        if (location.pathname.includes('/my-bookings')) {
            document.getElementById('my-bookings-section')?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [location.pathname]);

    // Open booking modal
    const handleOpenBookingModal = async (teacher) => {
        setSelectedTeacher(teacher);
        setSubject(teacher.subjects ? teacher.subjects[0] : 'General');
        setTopic('');

        try {
            const slots = await fetchSlots(teacher.id);
            const openSlots = slots.filter(s => !s.is_booked);
            setAvailableSlots(openSlots);
            if (openSlots.length > 0) setSelectedSlotId(openSlots[0].id);
        } catch (err) {
            console.error('Error fetching slots:', err);
        }
    };

    // Submit booking request to Supabase bookings table
    const handleBookSubmit = async (e) => {
        e.preventDefault();
        if (!selectedTeacher) return;

        setSubmitting(true);
        try {
            await createBooking({
                student_id: user.id,
                teacher_id: selectedTeacher.id,
                slot_id: selectedSlotId || undefined,
                status: 'PENDING',
                no_show: false
            });

            alert(`Booking request submitted to ${selectedTeacher.name}!`);
            setSelectedTeacher(null);
            loadStudentData();
        } catch (err) {
            alert('Failed creating booking in Supabase: ' + (err.message || err));
        } finally {
            setSubmitting(false);
        }
    };

    // Cancel booking in Supabase
    const handleCancelBooking = async (bookingId) => {
        if (!window.confirm('Are you sure you want to cancel this booking?')) return;
        try {
            await deleteBooking(bookingId);
            loadStudentData();
        } catch (err) {
            alert('Failed to cancel booking');
        }
    };

    // Submit teacher rating to Supabase ratings table
    const handleRatingSubmit = async (e) => {
        e.preventDefault();
        if (!ratingTeacher) return;

        try {
            await addRating({
                student_id: user.id,
                teacher_id: ratingTeacher.id,
                stars: Number(stars),
                review: reviewText,
                sentiment: stars >= 4 ? 'Positive' : 'Neutral'
            });

            alert(`Rating submitted for ${ratingTeacher.name}!`);
            setRatingTeacher(null);
            setReviewText('');
        } catch (err) {
            alert('Failed to submit rating: ' + (err.message || err));
        }
    };

    // Search and Department filtering
    const filteredTeachers = teachersList.filter(t => {
        const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase()) ||
            t.department.toLowerCase().includes(search.toLowerCase());
        const matchesDept = department === 'ALL' || t.department === department;
        const matchesAvail = !availableOnly || t.status === 'Available';
        return matchesSearch && matchesDept && matchesAvail;
    });

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div style={{ display: 'flex', flex: 1 }}>
                <Sidebar />
                <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>

                    {/* Header Banner */}
                    <div style={{
                        background: 'linear-gradient(135deg, rgba(34,211,238,0.12), rgba(168,85,247,0.08))',
                        border: '1px solid rgba(34,211,238,0.3)',
                        borderRadius: 'var(--radius)',
                        padding: '20px 24px',
                        marginBottom: '28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                    }}>
                        <div>
                            <h2 style={{ color: 'var(--cyan)', fontSize: '1.4rem' }}>🎓 Student Workspace — {user?.name}</h2>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                                Find live faculty availability, book 1-on-1 consultations in Supabase, and leave ratings.
                            </p>
                        </div>
                    </div>

                    {/* Search & Filter Bar */}
                    <div className="glass-card" style={{ marginBottom: '28px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', alignItems: 'center' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Search Faculty / Department</label>
                                <input
                                    type="text"
                                    className="input-field"
                                    placeholder="Search by name, subject..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: '4px' }}>Filter Department</label>
                                <select className="select-field" value={department} onChange={e => setDepartment(e.target.value)}>
                                    <option value="ALL">All Departments</option>
                                    <option value="Computer Science">Computer Science</option>
                                    <option value="Electronics">Electronics</option>
                                    <option value="Physics & Math">Physics & Math</option>
                                    <option value="Mechanical Eng">Mechanical Eng</option>
                                </select>
                            </div>

                            <div style={{ paddingTop: '20px' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem' }}>
                                    <input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)} />
                                    Show Available Only 🟢
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Faculty Directory Grid */}
                    <div style={{ marginBottom: '36px' }}>
                        <h3 style={{ marginBottom: '16px' }}>👨‍🏫 Live Faculty Directory ({filteredTeachers.length} Professors)</h3>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '18px' }}>
                            {filteredTeachers.map(t => (
                                <div key={t.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                            <div>
                                                <h4 style={{ fontSize: '1rem' }}>{t.name}</h4>
                                                <div style={{ fontSize: '0.78rem', color: 'var(--cyan)', fontWeight: 500 }}>{t.department}</div>
                                            </div>
                                            <span style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: '8px', background: t.status === 'Available' ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.05)', color: t.status === 'Available' ? 'var(--green)' : 'var(--text-dim)' }}>
                                                {t.status === 'Available' ? '🟢 Available' : t.status}
                                            </span>
                                        </div>

                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '8px' }}>
                                            📍 {t.location || 'Faculty Room'}
                                        </div>

                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                                            ✍️ Signature: {t.signature_available ? 'Available' : 'Unavailable'}
                                        </div>

                                        {t.subjects && (
                                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '14px' }}>
                                                {t.subjects.map(s => (
                                                    <span key={s} style={{ fontSize: '0.72rem', background: 'rgba(255,255,255,0.05)', padding: '2px 7px', borderRadius: '4px' }}>{s}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button onClick={() => handleOpenBookingModal(t)} className="btn-primary" style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem' }}>
                                            ⚡ Book Slot
                                        </button>
                                        <button onClick={() => setRatingTeacher(t)} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
                                            ⭐ Rate
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* My Bookings Section */}
                    <div id="my-bookings-section" className="glass-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3>📋 My Consultation Bookings (Supabase `bookings`) ({myBookings.length})</h3>
                            <button onClick={loadStudentData} className="btn-secondary" style={{ fontSize: '0.78rem' }}>
                                🔄 Refresh
                            </button>
                        </div>

                        {myBookings.length === 0 ? (
                            <div style={{ padding: '20px', color: 'var(--text-dim)' }}>No active consultation bookings yet.</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {myBookings.map(b => (
                                    <div key={b.id} style={{ padding: '14px 18px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', border: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>👨‍🏫 Faculty ID: {b.teacher_id ? b.teacher_id.substring(0, 8) : 'Faculty'}</div>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--cyan)' }}>Booking Ref: {b.id}</div>
                                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Created: {new Date(b.created_at || Date.now()).toLocaleDateString()}</div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <span className={`badge ${b.status === 'ACCEPTED' ? 'badge-student' : 'badge-teacher'}`}>
                                                {b.status}
                                            </span>

                                            <button onClick={() => handleCancelBooking(b.id)} className="btn-danger">
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                </main>
            </div>

            {/* Book Slot Modal */}
            {selectedTeacher && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,7,20,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '28px' }}>
                        <h3 style={{ marginBottom: '6px' }}>⚡ Book Consultation Slot</h3>
                        <p style={{ fontSize: '0.84rem', color: 'var(--text-dim)', marginBottom: '18px' }}>
                            Booking slot with <strong>{selectedTeacher.name}</strong> ({selectedTeacher.location})
                        </p>

                        <form onSubmit={handleBookSubmit}>
                            {availableSlots.length > 0 ? (
                                <div style={{ marginBottom: '14px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '4px', display: 'block' }}>Select Open Slot</label>
                                    <select className="select-field" value={selectedSlotId} onChange={e => setSelectedSlotId(e.target.value)}>
                                        {availableSlots.map(s => (
                                            <option key={s.id} value={s.id}>{s.subject} — {s.topic} ({s.time})</option>
                                        ))}
                                    </select>
                                </div>
                            ) : (
                                <div style={{ fontSize: '0.8rem', color: 'var(--gold)', marginBottom: '14px' }}>
                                    Notice: Teacher has no specific slot published. Proceeding with instant request.
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} disabled={submitting}>
                                    {submitting ? 'Submitting...' : 'Confirm Request to Supabase'}
                                </button>
                                <button type="button" onClick={() => setSelectedTeacher(null)} className="btn-secondary">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Rating Modal */}
            {ratingTeacher && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(7,7,20,0.8)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '420px', padding: '28px' }}>
                        <h3 style={{ marginBottom: '6px' }}>⭐ Rate Faculty Consultation</h3>
                        <p style={{ fontSize: '0.84rem', color: 'var(--text-dim)', marginBottom: '18px' }}>
                            Reviewing <strong>{ratingTeacher.name}</strong>
                        </p>

                        <form onSubmit={handleRatingSubmit}>
                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '4px', display: 'block' }}>Stars Rating</label>
                                <select className="select-field" value={stars} onChange={e => setStars(e.target.value)}>
                                    <option value="5">⭐⭐⭐⭐⭐ 5 - Excellent</option>
                                    <option value="4">⭐⭐⭐⭐ 4 - Good</option>
                                    <option value="3">⭐⭐⭐ 3 - Average</option>
                                    <option value="2">⭐⭐ 2 - Needs Improvement</option>
                                    <option value="1">⭐ 1 - Poor</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '4px', display: 'block' }}>Review Feedback</label>
                                <textarea className="input-field" rows="3" value={reviewText} onChange={e => setReviewText(e.target.value)} placeholder="Share your experience..." required />
                            </div>

                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                                    Submit Rating to Supabase
                                </button>
                                <button type="button" onClick={() => setRatingTeacher(null)} className="btn-secondary">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentDashboard;
