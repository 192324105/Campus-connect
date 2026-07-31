import React, { useState, useEffect } from 'react';
import Navbar from '../../components/Navbar';
import Sidebar from '../../components/Sidebar';
import { useAuth } from '../../context/AuthContext';
import { fetchCommunityPosts, createCommunityPost, addCommunityAnswer, toggleUpvoteCommunity, subscribeToTable } from '../../supabase';

export const CommunityPage = () => {
    const { user } = useAuth();
    const [posts, setPosts] = useState([]);
    const [question, setQuestion] = useState('');
    const [subject, setSubject] = useState('Computer Science');

    // Active answering state
    const [answeringPostId, setAnsweringPostId] = useState(null);
    const [answerText, setAnswerText] = useState('');

    const loadPosts = async () => {
        try {
            const data = await fetchCommunityPosts();
            setPosts(data);
        } catch (err) {
            console.error('Error loading community posts:', err);
        }
    };

    useEffect(() => {
        loadPosts();
        const unsub = subscribeToTable('community', () => loadPosts());
        return () => unsub();
    }, []);

    const handleCreatePost = async (e) => {
        e.preventDefault();
        if (!question.trim()) return;

        try {
            await createCommunityPost({
                user_id: user?.id,
                subject,
                question,
                answers: [],
                upvotes: 0,
                solved: false
            });
            setQuestion('');
            loadPosts();
        } catch (err) {
            alert('Failed creating community post: ' + (err.message || err));
        }
    };

    const handleAddAnswer = async (postId) => {
        if (!answerText.trim()) return;

        try {
            await addCommunityAnswer(postId, {
                id: `ans-${Date.now()}`,
                author: user?.name || 'Faculty / Peer',
                text: answerText,
                upvotes: 0
            });
            setAnswerText('');
            setAnsweringPostId(null);
            loadPosts();
        } catch (err) {
            alert('Failed to post answer: ' + (err.message || err));
        }
    };

    const handleUpvote = async (postId) => {
        try {
            await toggleUpvoteCommunity(postId);
            loadPosts();
        } catch (err) {
            alert('Failed to upvote: ' + (err.message || err));
        }
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Navbar />
            <div style={{ display: 'flex', flex: 1 }}>
                <Sidebar />
                <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>

                    <div style={{
                        background: 'linear-gradient(135deg, rgba(34,211,238,0.1), rgba(168,85,247,0.1))',
                        border: '1px solid var(--glass-border)',
                        borderRadius: 'var(--radius)',
                        padding: '20px 24px',
                        marginBottom: '28px'
                    }}>
                        <h2 style={{ color: 'var(--cyan)', fontSize: '1.4rem' }}>💬 Campus Peer & Faculty Q&A Community</h2>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                            Ask questions, share answers, and collaborate across departments in real-time with Supabase (`community`).
                        </p>
                    </div>

                    {/* Ask Question Card */}
                    <div className="glass-card" style={{ marginBottom: '28px' }}>
                        <h3 style={{ marginBottom: '14px' }}>❓ Ask a Question to Campus</h3>
                        <form onSubmit={handleCreatePost}>
                            <div style={{ marginBottom: '12px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '4px', display: 'block' }}>Subject Category</label>
                                <select className="select-field" value={subject} onChange={e => setSubject(e.target.value)}>
                                    <option value="Computer Science">Computer Science</option>
                                    <option value="Electronics">Electronics</option>
                                    <option value="Physics & Math">Physics & Math</option>
                                    <option value="Mechanical Eng">Mechanical Eng</option>
                                </select>
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginBottom: '4px', display: 'block' }}>Question</label>
                                <textarea className="input-field" rows="3" value={question} onChange={e => setQuestion(e.target.value)} placeholder="What is your doubt or concept question?" required />
                            </div>

                            <button type="submit" className="btn-primary">
                                Post Question to Supabase
                            </button>
                        </form>
                    </div>

                    {/* Community Posts Feed */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {posts.map(p => (
                            <div key={p.id} className="glass-card">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                    <div>
                                        <span className="badge badge-student" style={{ marginBottom: '6px' }}>{p.subject}</span>
                                        <h4 style={{ fontSize: '1.05rem', marginTop: '4px' }}>{p.question}</h4>
                                    </div>
                                    <button onClick={() => handleUpvote(p.id)} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '4px 10px' }}>
                                        ▲ Upvote ({p.upvotes || 0})
                                    </button>
                                </div>

                                {/* Answers section */}
                                <div style={{ marginTop: '14px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
                                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '8px' }}>
                                        💬 Answers ({p.answers ? p.answers.length : 0})
                                    </div>

                                    {p.answers && p.answers.map((ans, idx) => (
                                        <div key={ans.id || idx} style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', marginBottom: '6px', fontSize: '0.85rem' }}>
                                            <strong style={{ color: 'var(--cyan)' }}>{ans.author}:</strong> {ans.text}
                                        </div>
                                    ))}

                                    {answeringPostId === p.id ? (
                                        <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                                            <input type="text" className="input-field" value={answerText} onChange={e => setAnswerText(e.target.value)} placeholder="Write your answer..." />
                                            <button onClick={() => handleAddAnswer(p.id)} className="btn-primary" style={{ padding: '8px 14px' }}>Submit</button>
                                            <button onClick={() => setAnsweringPostId(null)} className="btn-secondary">Cancel</button>
                                        </div>
                                    ) : (
                                        <button onClick={() => setAnsweringPostId(p.id)} className="btn-secondary" style={{ fontSize: '0.78rem', marginTop: '8px' }}>
                                            + Reply Answer
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                </main>
            </div>
        </div>
    );
};

export default CommunityPage;
