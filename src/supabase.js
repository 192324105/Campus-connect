import { createClient } from '@supabase/supabase-js';

// Read Environment Variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-supabase-project-id.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-supabase-anon-key-here';

export const isSupabaseConfigured = () => {
  return (
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    !supabaseUrl.includes('your-supabase-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
  );
};

// Create Supabase Client Instance
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ========================================================
// INITIAL MOCK BACKUP STATE (Used if Supabase key not yet set)
// ========================================================
let localUsers = [
  { id: '11111111-1111-1111-1111-111111111111', name: 'Admin Master', email: 'admin@college.edu', role: 'ADMIN', department: 'Administration', reputation_score: 100, no_shows: 0 },
  { id: '22222222-2222-2222-2222-222222222222', name: 'Dr. Vikram Sharma', email: 'vikram.sharma@college.edu', role: 'TEACHER', department: 'Computer Science', reputation_score: 98, no_shows: 0 },
  { id: '33333333-3333-3333-3333-333333333333', name: 'Prof. Meera Nair', email: 'meera.nair@college.edu', role: 'TEACHER', department: 'Electronics', reputation_score: 95, no_shows: 0 },
  { id: '44444444-4444-4444-4444-444444444444', name: 'Ananya Rao', email: 'ananya.rao@college.edu', role: 'STUDENT', department: 'Computer Science', reputation_score: 100, no_shows: 0 }
];

let localTeacherTags = [
  { id: 'tag-1', teacher_id: '22222222-2222-2222-2222-222222222222', location: 'Block C - Room 304', block: 'Block C', room: '304', status: 'Available', free_till: '01:30 PM', signature_available: true, subjects: ['Data Structures', 'Algorithms'] },
  { id: 'tag-2', teacher_id: '33333333-3333-3333-3333-333333333333', location: 'Block B - Lab 102', block: 'Block B', room: '102', status: 'Busy', free_till: '03:00 PM', signature_available: false, subjects: ['Digital Electronics', 'VLSI Design'] }
];

let localSlots = [
  { id: 'slot-1', teacher_id: '22222222-2222-2222-2222-222222222222', subject: 'Algorithms', topic: 'Dynamic Programming Doubts', duration: 30, type: '1-on-1 Consultation', date: '2026-07-31', time: '11:30 AM - 12:00 PM', is_booked: false }
];

let localBookings = [];
let localRatings = [
  { id: 'rat-1', student_id: '44444444-4444-4444-4444-444444444444', teacher_id: '22222222-2222-2222-2222-222222222222', stars: 5, review: 'Great explanation on graph theory!', sentiment: 'Positive', created_at: new Date().toISOString() }
];

let localCommunity = [
  { id: 'com-1', user_id: '44444444-4444-4444-4444-444444444444', subject: 'Computer Science', question: 'Difference between Dijkstra and Bellman-Ford shortest path algorithms?', answers: [{ id: 'ans-1', author: 'Dr. Vikram Sharma', text: 'Bellman-Ford handles negative edge weights, whereas Dijkstra assumes non-negative weights.', upvotes: 4 }], upvotes: 5, solved: true }
];

let localAnnouncements = [
  { id: 'ann-1', posted_by: '11111111-1111-1111-1111-111111111111', title: '📢 Mid-Term Exam Mode Activated', content: 'Library hours extended to 11 PM daily. Quiet study suites are open.', pinned: true, created_at: new Date().toISOString() },
  { id: 'ann-2', posted_by: '22222222-2222-2222-2222-222222222222', title: '⚡ Extra Doubt Clearing Session', content: 'Algorithms doubt session will be conducted today in Room 304 at 4 PM.', pinned: false, created_at: new Date().toISOString() }
];

// ========================================================
// SUPABASE CRUD API SERVICES
// ========================================================

// --- USERS ---
export const fetchUsers = async () => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
    if (error) console.error('Supabase fetchUsers error:', error);
    return data || [];
  }
  return [...localUsers];
};

export const createUser = async (userData) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('users').insert([userData]).select().single();
    if (error) throw error;
    return data;
  }
  const newUser = { id: `usr-${Date.now()}`, reputation_score: 100, no_shows: 0, ...userData };
  localUsers.unshift(newUser);
  return newUser;
};

export const deleteUser = async (userId) => {
  if (isSupabaseConfigured()) {
    const { error } = await supabase.from('users').delete().eq('id', userId);
    if (error) throw error;
    return true;
  }
  localUsers = localUsers.filter(u => u.id !== userId);
  return true;
};

// --- TEACHER TAGS ---
export const fetchTeacherTags = async () => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('teacher_tags').select('*');
    if (error) console.error('Supabase fetchTeacherTags error:', error);
    return data || [];
  }
  return [...localTeacherTags];
};

export const saveTeacherTag = async (tagData) => {
  if (isSupabaseConfigured()) {
    const { data: existing } = await supabase.from('teacher_tags').select('id').eq('teacher_id', tagData.teacher_id).maybeSingle();
    if (existing) {
      const { data, error } = await supabase.from('teacher_tags').update(tagData).eq('id', existing.id).select().single();
      if (error) throw error;
      return data;
    } else {
      const { data, error } = await supabase.from('teacher_tags').insert([tagData]).select().single();
      if (error) throw error;
      return data;
    }
  }
  const index = localTeacherTags.findIndex(t => t.teacher_id === tagData.teacher_id);
  if (index >= 0) {
    localTeacherTags[index] = { ...localTeacherTags[index], ...tagData };
    return localTeacherTags[index];
  } else {
    const newTag = { id: `tag-${Date.now()}`, ...tagData };
    localTeacherTags.push(newTag);
    return newTag;
  }
};

// --- SLOTS ---
export const fetchSlots = async (teacherId) => {
  if (isSupabaseConfigured()) {
    let query = supabase.from('slots').select('*');
    if (teacherId) query = query.eq('teacher_id', teacherId);
    const { data, error } = await query;
    if (error) console.error('Supabase fetchSlots error:', error);
    return data || [];
  }
  if (teacherId) return localSlots.filter(s => s.teacher_id === teacherId);
  return [...localSlots];
};

export const createSlot = async (slotData) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('slots').insert([slotData]).select().single();
    if (error) throw error;
    return data;
  }
  const newSlot = { id: `slot-${Date.now()}`, is_booked: false, ...slotData };
  localSlots.unshift(newSlot);
  return newSlot;
};

// --- BOOKINGS ---
export const fetchBookings = async (userId, role) => {
  if (isSupabaseConfigured()) {
    let query = supabase.from('bookings').select('*');
    if (role === 'STUDENT') query = query.eq('student_id', userId);
    if (role === 'TEACHER') query = query.eq('teacher_id', userId);
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) console.error('Supabase fetchBookings error:', error);
    return data || [];
  }
  if (role === 'STUDENT') return localBookings.filter(b => b.student_id === userId);
  if (role === 'TEACHER') return localBookings.filter(b => b.teacher_id === userId);
  return [...localBookings];
};

export const createBooking = async (bookingData) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('bookings').insert([bookingData]).select().single();
    if (error) throw error;
    // Mark slot as booked if slot_id exists
    if (bookingData.slot_id) {
      await supabase.from('slots').update({ is_booked: true }).eq('id', bookingData.slot_id);
    }
    return data;
  }
  const newBooking = { id: `bk-${Date.now()}`, status: 'PENDING', no_show: false, created_at: new Date().toISOString(), ...bookingData };
  localBookings.unshift(newBooking);
  return newBooking;
};

export const updateBookingStatus = async (bookingId, status, no_show = false) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('bookings').update({ status, no_show }).eq('id', bookingId).select().single();
    if (error) throw error;
    return data;
  }
  const booking = localBookings.find(b => b.id === bookingId);
  if (booking) {
    booking.status = status;
    booking.no_show = no_show;
  }
  return booking;
};

export const deleteBooking = async (bookingId) => {
  if (isSupabaseConfigured()) {
    const { error } = await supabase.from('bookings').delete().eq('id', bookingId);
    if (error) throw error;
    return true;
  }
  localBookings = localBookings.filter(b => b.id !== bookingId);
  return true;
};

// --- RATINGS ---
export const fetchRatings = async (teacherId) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('ratings').select('*').eq('teacher_id', teacherId);
    if (error) console.error('Supabase fetchRatings error:', error);
    return data || [];
  }
  return localRatings.filter(r => r.teacher_id === teacherId);
};

export const addRating = async (ratingData) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('ratings').insert([ratingData]).select().single();
    if (error) throw error;
    return data;
  }
  const newRating = { id: `rat-${Date.now()}`, created_at: new Date().toISOString(), ...ratingData };
  localRatings.unshift(newRating);
  return newRating;
};

// --- COMMUNITY ---
export const fetchCommunityPosts = async () => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('community').select('*').order('created_at', { ascending: false });
    if (error) console.error('Supabase fetchCommunityPosts error:', error);
    return data || [];
  }
  return [...localCommunity];
};

export const createCommunityPost = async (postData) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('community').insert([postData]).select().single();
    if (error) throw error;
    return data;
  }
  const newPost = { id: `com-${Date.now()}`, answers: [], upvotes: 0, solved: false, created_at: new Date().toISOString(), ...postData };
  localCommunity.unshift(newPost);
  return newPost;
};

export const addCommunityAnswer = async (postId, answerObj) => {
  if (isSupabaseConfigured()) {
    const { data: current } = await supabase.from('community').select('answers').eq('id', postId).single();
    const updatedAnswers = [...(current?.answers || []), answerObj];
    const { data, error } = await supabase.from('community').update({ answers: updatedAnswers }).eq('id', postId).select().single();
    if (error) throw error;
    return data;
  }
  const post = localCommunity.find(p => p.id === postId);
  if (post) {
    if (!post.answers) post.answers = [];
    post.answers.push(answerObj);
  }
  return post;
};

export const toggleUpvoteCommunity = async (postId) => {
  if (isSupabaseConfigured()) {
    const { data: current } = await supabase.from('community').select('upvotes').eq('id', postId).single();
    const newUpvotes = (current?.upvotes || 0) + 1;
    const { data, error } = await supabase.from('community').update({ upvotes: newUpvotes }).eq('id', postId).select().single();
    if (error) throw error;
    return data;
  }
  const post = localCommunity.find(p => p.id === postId);
  if (post) post.upvotes = (post.upvotes || 0) + 1;
  return post;
};

// --- ANNOUNCEMENTS ---
export const fetchAnnouncements = async () => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false });
    if (error) console.error('Supabase fetchAnnouncements error:', error);
    return data || [];
  }
  return [...localAnnouncements];
};

export const createAnnouncement = async (annData) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('announcements').insert([annData]).select().single();
    if (error) throw error;
    return data;
  }
  const newAnn = { id: `ann-${Date.now()}`, pinned: false, created_at: new Date().toISOString(), ...annData };
  localAnnouncements.unshift(newAnn);
  return newAnn;
};

export const togglePinAnnouncement = async (annId, pinned) => {
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase.from('announcements').update({ pinned }).eq('id', annId).select().single();
    if (error) throw error;
    return data;
  }
  const ann = localAnnouncements.find(a => a.id === annId);
  if (ann) ann.pinned = pinned;
  return ann;
};

export const deleteAnnouncement = async (annId) => {
  if (isSupabaseConfigured()) {
    const { error } = await supabase.from('announcements').delete().eq('id', annId);
    if (error) throw error;
    return true;
  }
  localAnnouncements = localAnnouncements.filter(a => a.id !== annId);
  return true;
};

// --- REALTIME SUBSCRIPTIONS ---
export const subscribeToTable = (tableName, callback) => {
  if (!isSupabaseConfigured()) return () => {};

  const channel = supabase
    .channel(`public:${tableName}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: tableName }, (payload) => {
      callback(payload);
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};
