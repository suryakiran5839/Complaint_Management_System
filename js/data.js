/* ===== DATA LAYER – Database with localStorage + Firebase Sync ===== */
/* Multi-college support, admin-controlled user creation, anonymous complaints */
const DataStore = (() => {
    const KEYS = {
        users: 'cms_users',
        admins: 'cms_admins',
        colleges: 'cms_colleges',
        complaints: 'cms_complaints',
        comments: 'cms_comments',
        notifications: 'cms_notifications',
        session: 'cms_session',
        counter: 'cms_counter'
    };

    function get(key) { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } }
    function set(key, val) {
        localStorage.setItem(key, JSON.stringify(val));
        // Sync to Firebase in background (non-blocking)
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushToFirestore(key).catch(() => {});
        }
    }

    /* --- Colleges --- */
    function getColleges() { return get(KEYS.colleges) || []; }
    function addCollege(name, shortCode) {
        const colleges = getColleges();
        if (colleges.find(c => c.shortCode === shortCode.toLowerCase())) return { success: false, message: 'College short code already exists!' };
        const college = { id: 'CLG-' + Date.now(), name, shortCode: shortCode.toLowerCase(), createdAt: new Date().toISOString() };
        colleges.push(college);
        set(KEYS.colleges, colleges);
        // Also push individual document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('colleges', college.id, college).catch(() => {});
        }
        return { success: true, college };
    }
    function getCollegeById(id) { return getColleges().find(c => c.id === id); }
    function getCollegeByShortCode(code) { return getColleges().find(c => c.shortCode === code.toLowerCase()); }

    /* --- Admins --- */
    function getAdmins() { return get(KEYS.admins) || []; }
    function registerAdmin(data) {
        const admins = getAdmins();
        if (admins.find(a => a.email === data.email)) return { success: false, message: 'Admin email already registered!' };
        // Use email prefix as shortCode (works with any email domain)
        const shortCode = data.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
        let college = getCollegeByShortCode(shortCode);
        if (!college) {
            const res = addCollege(data.collegeName || shortCode.toUpperCase() + ' College', shortCode);
            if (res.success) college = res.college;
        }
        const admin = { id: 'ADM-' + Date.now(), name: data.name, email: data.email, password: data.password, collegeName: data.collegeName, collegeId: college ? college.id : null, shortCode, role: 'admin', createdAt: new Date().toISOString() };
        admins.push(admin);
        set(KEYS.admins, admins);
        // Also push individual document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('admins', admin.id, admin).catch(() => {});
        }
        return { success: true, admin };
    }
    function loginAdmin(email, password) {
        const admins = getAdmins();
        const admin = admins.find(a => a.email === email);
        if (!admin) return { success: false, message: 'Admin account not found! Please register first.' };
        if (admin.password !== password) return { success: false, message: 'Invalid password!' };
        const session = { userId: admin.id, email: admin.email, name: admin.name, role: 'admin', collegeId: admin.collegeId, collegeName: admin.collegeName, shortCode: admin.shortCode, token: 'JWT-ADMIN-' + Date.now() };
        localStorage.setItem(KEYS.session, JSON.stringify(session)); // Session stays local only
        return { success: true, session };
    }

    /* --- Users (Students) – Admin-controlled creation --- */
    function getUsers() { return get(KEYS.users) || []; }
    function saveUsers(u) { set(KEYS.users, u); }
    function findUserByEmail(email) { return getUsers().find(u => u.email === email); }

    function createStudent(data, adminSession) {
        if (!adminSession || adminSession.role !== 'admin') return { success: false, message: 'Only admins can create student accounts!' };
        const users = getUsers();
        if (users.find(u => u.email === data.email)) return { success: false, message: 'Email already registered!' };
        if (users.find(u => u.rollNumber === data.rollNumber && u.collegeId === adminSession.collegeId)) return { success: false, message: 'Roll number already exists in this college!' };
        const user = {
            id: 'USR-' + Date.now(),
            name: data.name,
            rollNumber: data.rollNumber,
            department: data.department,
            email: data.email,
            password: data.password,
            role: 'student',
            collegeId: adminSession.collegeId,
            collegeName: adminSession.collegeName,
            createdAt: new Date().toISOString()
        };
        users.push(user);
        saveUsers(users);
        // Also push individual document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('users', user.id, user).catch(() => {});
        }
        return { success: true, user };
    }

    function getStudentsByCollege(collegeId) {
        return getUsers().filter(u => u.collegeId === collegeId);
    }

    function updateStudent(studentId, data, adminSession) {
        if (!adminSession || adminSession.role !== 'admin') return { success: false, message: 'Only admins can update student accounts!' };
        const users = getUsers();
        const idx = users.findIndex(u => u.id === studentId && u.collegeId === adminSession.collegeId);
        if (idx === -1) return { success: false, message: 'Student not found!' };
        // Check email uniqueness (excluding current student)
        if (data.email && data.email !== users[idx].email && users.find(u => u.email === data.email)) return { success: false, message: 'Email already registered!' };
        // Check roll number uniqueness (excluding current student)
        if (data.rollNumber && data.rollNumber !== users[idx].rollNumber && users.find(u => u.rollNumber === data.rollNumber && u.collegeId === adminSession.collegeId)) return { success: false, message: 'Roll number already exists in this college!' };
        if (data.name) users[idx].name = data.name;
        if (data.rollNumber) users[idx].rollNumber = data.rollNumber;
        if (data.department) users[idx].department = data.department;
        if (data.email) users[idx].email = data.email;
        if (data.password && data.password.length >= 6) users[idx].password = data.password;
        saveUsers(users);
        // Also push updated document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('users', users[idx].id, users[idx]).catch(() => {});
        }
        return { success: true, user: users[idx] };
    }

    function deleteStudent(studentId, adminSession) {
        if (!adminSession || adminSession.role !== 'admin') return { success: false, message: 'Only admins can delete student accounts!' };
        const users = getUsers();
        const idx = users.findIndex(u => u.id === studentId && u.collegeId === adminSession.collegeId);
        if (idx === -1) return { success: false, message: 'Student not found!' };
        const deletedUser = users[idx];
        users.splice(idx, 1);
        saveUsers(users);
        // Also delete from Firestore
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.deleteDocument('users', deletedUser.id).catch(() => {});
        }
        return { success: true };
    }

    function loginUser(email, password) {
        const user = findUserByEmail(email);
        if (!user) return { success: false, message: 'User not found! Contact your admin for credentials.' };
        if (user.password !== password) return { success: false, message: 'Invalid password!' };
        const session = { userId: user.id, email: user.email, name: user.name, role: user.role, department: user.department, rollNumber: user.rollNumber, collegeId: user.collegeId, collegeName: user.collegeName, token: 'JWT-' + btoa(user.id + ':' + Date.now()) };
        localStorage.setItem(KEYS.session, JSON.stringify(session)); // Session stays local only
        return { success: true, session };
    }

    function getSession() { return get(KEYS.session); }
    function logout() { localStorage.removeItem(KEYS.session); }

    /* --- Complaints --- */
    function getComplaints() { return get(KEYS.complaints) || []; }
    function saveComplaints(c) { set(KEYS.complaints, c); }
    function getNextId() {
        let counter = get(KEYS.counter) || 0;
        counter++;
        set(KEYS.counter, counter);
        // Also update counter in Firestore
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.updateCounter(counter).catch(() => {});
        }
        return 'CMP-2026-' + String(counter).padStart(4, '0');
    }
    function createComplaint(data) {
        const complaints = getComplaints();
        const id = getNextId();
        const complaint = {
            id, ...data,
            status: 'Pending',
            priority: data.priority || 'Medium',
            category: data.category || 'Other',
            assignedTo: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            statusHistory: [{ status: 'Pending', date: new Date().toISOString(), by: 'System' }]
        };
        complaints.unshift(complaint);
        saveComplaints(complaints);
        if (!data.anonymous) addNotification(data.userId, `Complaint ${id} submitted successfully!`, 'success');
        // Also push individual document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('complaints', complaint.id, complaint).catch(() => {});
        }
        return { success: true, complaint };
    }
    function getComplaintById(id) { return getComplaints().find(c => c.id === id); }
    function getComplaintsByUser(userId) { return getComplaints().filter(c => c.userId === userId); }
    function getComplaintsByCollege(collegeId) { return getComplaints().filter(c => c.collegeId === collegeId); }

    function updateComplaintStatus(id, status, comment, by) {
        const complaints = getComplaints();
        const idx = complaints.findIndex(c => c.id === id);
        if (idx === -1) return { success: false, message: 'Complaint not found!' };
        complaints[idx].status = status;
        complaints[idx].updatedAt = new Date().toISOString();
        complaints[idx].statusHistory.push({ status, date: new Date().toISOString(), by: by || 'Admin', comment });
        if (comment) addComment(id, by || 'Admin', comment);
        saveComplaints(complaints);
        if (complaints[idx].userId && !complaints[idx].anonymous) {
            addNotification(complaints[idx].userId, `Complaint ${id} status updated to ${status}`, 'info');
        }
        // Also push updated document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('complaints', complaints[idx].id, complaints[idx]).catch(() => {});
        }
        return { success: true, complaint: complaints[idx] };
    }
    function assignStaff(id, staffName) {
        const complaints = getComplaints();
        const idx = complaints.findIndex(c => c.id === id);
        if (idx === -1) return false;
        complaints[idx].assignedTo = staffName;
        complaints[idx].updatedAt = new Date().toISOString();
        saveComplaints(complaints);
        // Also push updated document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('complaints', complaints[idx].id, complaints[idx]).catch(() => {});
        }
        return true;
    }
    function filterComplaints(filters, collegeId) {
        let list = getComplaints();
        if (collegeId) list = list.filter(c => c.collegeId === collegeId);
        if (filters.status && filters.status !== 'all') list = list.filter(c => c.status === filters.status);
        if (filters.category && filters.category !== 'all') list = list.filter(c => c.category === filters.category);
        if (filters.department && filters.department !== 'all') list = list.filter(c => c.department === filters.department);
        if (filters.priority && filters.priority !== 'all') list = list.filter(c => c.priority === filters.priority);
        if (filters.search) { const s = filters.search.toLowerCase(); list = list.filter(c => c.id.toLowerCase().includes(s) || c.title.toLowerCase().includes(s) || c.description.toLowerCase().includes(s)); }
        return list;
    }
    function getStats(collegeId) {
        let all = getComplaints();
        if (collegeId) all = all.filter(c => c.collegeId === collegeId);
        return {
            total: all.length,
            pending: all.filter(c => c.status === 'Pending').length,
            inProgress: all.filter(c => c.status === 'In Progress').length,
            resolved: all.filter(c => c.status === 'Resolved').length,
            rejected: all.filter(c => c.status === 'Rejected').length,
            highPriority: all.filter(c => c.priority === 'High').length,
            byCategory: getCategoryStats(all),
            byDepartment: getDeptStats(all),
            byLocation: getLocationStats(all),
            trend: getTrendData(all)
        };
    }
    function getCategoryStats(all) {
        const cats = {};
        all.forEach(c => { cats[c.category] = (cats[c.category] || 0) + 1; });
        return cats;
    }
    function getDeptStats(all) {
        const depts = {};
        all.forEach(c => { if (c.department) depts[c.department] = (depts[c.department] || 0) + 1; });
        return depts;
    }
    function getLocationStats(all) {
        const locs = {};
        all.forEach(c => {
            const desc = c.description || '';
            const locMatch = desc.match(/(?:block|hostel|lab|room|building|gate|library|canteen|floor)\s*\w*/gi);
            if (locMatch) locMatch.forEach(l => { locs[l.trim()] = (locs[l.trim()] || 0) + 1; });
        });
        return locs;
    }
    function getTrendData(all) {
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const key = d.toISOString().split('T')[0];
            const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
            days.push({ label: dayLabel, count: all.filter(c => c.createdAt.startsWith(key)).length });
        }
        return days;
    }

    /* --- Comments --- */
    function getComments() { return get(KEYS.comments) || []; }
    function addComment(complaintId, author, text) {
        const comments = getComments();
        const comment = { id: 'CMT-' + Date.now(), complaintId, author, text, createdAt: new Date().toISOString() };
        comments.push(comment);
        set(KEYS.comments, comments);
        // Also push individual document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('comments', comment.id, comment).catch(() => {});
        }
    }
    function getCommentsByComplaint(complaintId) { return getComments().filter(c => c.complaintId === complaintId); }

    /* --- Notifications --- */
    function getNotifications(userId) { return (get(KEYS.notifications) || []).filter(n => n.userId === userId); }
    function addNotification(userId, message, type) {
        const notifs = get(KEYS.notifications) || [];
        const notif = { id: 'NOT-' + Date.now(), userId, message, type, read: false, createdAt: new Date().toISOString() };
        notifs.unshift(notif);
        set(KEYS.notifications, notifs);
        // Also push individual document
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            FirebaseSync.pushDocument('notifications', notif.id, notif).catch(() => {});
        }
    }

    /* --- Seed Data --- */
    function seed() {
        const admins = getAdmins();
        if (admins.length === 0) {
            registerAdmin({ name: 'Abhiram D Sai', email: 'abhiramdsai@gmail.com', password: 'Abhiram@0806', collegeName: 'GVP College of Engineering' });
        }
        const demoAdmin = getAdmins()[0];
        if (!demoAdmin) return;

        const users = getUsers();
        if (users.length === 0) {
            createStudent({
                name: 'Ravi Kumar', rollNumber: '21A91A0501', department: 'CSE',
                email: 'ravi@student.gvp.in', password: 'student123'
            }, { role: 'admin', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName });
        }

        if (get(KEYS.complaints) && get(KEYS.complaints).length > 0) return;
        const demoUser = getUsers()[0];
        if (!demoUser) return;

        const sampleComplaints = [
            { id: 'CMP-2026-0001', userId: demoUser.id, userName: 'Anonymous', anonymous: true, department: 'CSE', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName, title: 'Water Leaking in Hostel Bathroom', description: 'There is continuous water leaking from the tap in hostel Block B, room 204 bathroom. The floor is always wet and slippery, causing safety concerns.', category: 'Water Issue', priority: 'High', status: 'In Progress', image: null, assignedTo: 'Maintenance Team A', createdAt: '2026-03-08T09:30:00.000Z', updatedAt: '2026-03-09T14:00:00.000Z', statusHistory: [{status:'Pending',date:'2026-03-08T09:30:00.000Z',by:'System'},{status:'In Progress',date:'2026-03-09T14:00:00.000Z',by:'Admin',comment:'Maintenance team dispatched'}] },
            { id: 'CMP-2026-0002', userId: demoUser.id, userName: 'Anonymous', anonymous: true, department: 'CSE', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName, title: 'Electrical Spark in Lab 3 Plug Point', description: 'There is a dangerous electrical spark coming from the plug point near workstation 12 in Computer Lab 3. Immediate attention required before someone gets hurt.', category: 'Electrical', priority: 'High', status: 'Pending', image: null, assignedTo: null, createdAt: '2026-03-09T11:00:00.000Z', updatedAt: '2026-03-09T11:00:00.000Z', statusHistory: [{status:'Pending',date:'2026-03-09T11:00:00.000Z',by:'System'}] },
            { id: 'CMP-2026-0003', userId: demoUser.id, userName: 'Ravi Kumar', anonymous: false, department: 'CSE', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName, title: 'Broken Window in Classroom C-201', description: 'The window glass in classroom C-201, Block C is broken. Wind and rain enter the classroom during bad weather, disrupting classes.', category: 'Infrastructure', priority: 'Medium', status: 'Resolved', image: null, assignedTo: 'Civil Works Team', createdAt: '2026-03-05T08:15:00.000Z', updatedAt: '2026-03-07T16:30:00.000Z', statusHistory: [{status:'Pending',date:'2026-03-05T08:15:00.000Z',by:'System'},{status:'In Progress',date:'2026-03-06T10:00:00.000Z',by:'Admin',comment:'Civil team assigned'},{status:'Resolved',date:'2026-03-07T16:30:00.000Z',by:'Admin',comment:'Window replaced successfully'}] },
            { id: 'CMP-2026-0004', userId: demoUser.id, userName: 'Anonymous', anonymous: true, department: 'CSE', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName, title: 'Dirty Washrooms in Block A', description: 'The washrooms on the 2nd floor of Block A are extremely dirty and unhygienic. They have not been cleaned for several days.', category: 'Cleanliness', priority: 'Medium', status: 'Pending', image: null, assignedTo: null, createdAt: '2026-03-10T06:00:00.000Z', updatedAt: '2026-03-10T06:00:00.000Z', statusHistory: [{status:'Pending',date:'2026-03-10T06:00:00.000Z',by:'System'}] },
            { id: 'CMP-2026-0005', userId: demoUser.id, userName: 'Ravi Kumar', anonymous: false, department: 'CSE', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName, title: 'Fan Not Working in Classroom B-105', description: 'Two ceiling fans in classroom B-105, Block B are not working. Students are finding it very uncomfortable especially during afternoon sessions.', category: 'Electrical', priority: 'Low', status: 'Resolved', image: null, assignedTo: 'Electrician - Suresh', createdAt: '2026-03-01T07:45:00.000Z', updatedAt: '2026-03-03T12:00:00.000Z', statusHistory: [{status:'Pending',date:'2026-03-01T07:45:00.000Z',by:'System'},{status:'In Progress',date:'2026-03-02T09:00:00.000Z',by:'Admin'},{status:'Resolved',date:'2026-03-03T12:00:00.000Z',by:'Admin',comment:'Fans repaired and working'}] },
            { id: 'CMP-2026-0006', userId: demoUser.id, userName: 'Anonymous', anonymous: true, department: 'CSE', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName, title: 'Damaged Lab Equipment in Physics Lab', description: 'Several oscilloscopes and multimeters in the Physics Lab are damaged and not giving accurate readings. Students cannot perform experiments properly.', category: 'Equipment', priority: 'Medium', status: 'In Progress', image: null, assignedTo: 'Lab Technician', createdAt: '2026-03-07T13:20:00.000Z', updatedAt: '2026-03-09T10:00:00.000Z', statusHistory: [{status:'Pending',date:'2026-03-07T13:20:00.000Z',by:'System'},{status:'In Progress',date:'2026-03-09T10:00:00.000Z',by:'Admin',comment:'Replacement equipment ordered'}] },
            { id: 'CMP-2026-0007', userId: demoUser.id, userName: 'Anonymous', anonymous: true, department: 'CSE', collegeId: demoAdmin.collegeId, collegeName: demoAdmin.collegeName, title: 'Security Concern Near Back Gate', description: 'The street light near the back gate area is not working for the past week. Students feel unsafe walking through that area at night.', category: 'Security', priority: 'High', status: 'Pending', image: null, assignedTo: null, createdAt: '2026-03-10T08:00:00.000Z', updatedAt: '2026-03-10T08:00:00.000Z', statusHistory: [{status:'Pending',date:'2026-03-10T08:00:00.000Z',by:'System'}] }
        ];
        set(KEYS.counter, 7);
        saveComplaints(sampleComplaints);
        addComment('CMP-2026-0001', 'Admin', 'Maintenance team has been dispatched to inspect the issue.');
        addComment('CMP-2026-0003', 'Admin', 'Civil works team has replaced the broken window glass.');
        addComment('CMP-2026-0003', 'Admin', 'Issue verified and resolved. Closing complaint.');

        // Push seed data to Firebase after seeding
        if (typeof FirebaseSync !== 'undefined' && FirebaseSync.isEnabled()) {
            console.log('🔄 Pushing seed data to Firebase...');
            FirebaseSync.pushAllToFirestore().catch(() => {});
        }
    }

    return {
        getColleges, addCollege, getCollegeById, getCollegeByShortCode,
        getAdmins, registerAdmin, loginAdmin,
        getUsers, createStudent, updateStudent, deleteStudent, getStudentsByCollege, loginUser, findUserByEmail,
        getSession, logout,
        getComplaints, createComplaint, getComplaintById, getComplaintsByUser, getComplaintsByCollege,
        updateComplaintStatus, assignStaff, filterComplaints, getStats,
        getCommentsByComplaint, addComment, getNotifications, seed
    };
})();
