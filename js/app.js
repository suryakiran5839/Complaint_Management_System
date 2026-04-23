/* ===== APP – Router, Auth, Init ===== */
const App = (() => {
    const routes = {
        'home': Pages.home,
        'about': Pages.about,
        'admin-register': Pages.adminRegister,
        'student-login': Pages.studentLogin,
        'submit-complaint': Pages.submitComplaint,
        'track-complaint': Pages.trackComplaint,
        'student-dashboard': Pages.studentDashboard,
        'admin-login': Pages.adminLogin,
        'admin-dashboard': Pages.adminDashboard,
        'complaint-management': Pages.complaintManagement,
        'manage-students': Pages.manageStudents,
        'analytics': Pages.analytics
    };

    function navigate() {
        const rawHash = window.location.hash.slice(1) || 'home';
        const page = rawHash.split('?')[0];
        DashboardCharts.destroyAll();
        Heatmap.destroy();
        const renderFn = routes[page];
        if (renderFn) renderFn();
        else Pages.home();
        Components.highlightActiveNav();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function logout() {
        DataStore.logout();
        Components.renderNavbar();
        Components.showToast('Logged out successfully!', 'info');
        window.location.hash = '#home';
    }

    async function init() {
        // Initialize Firebase (if configured)
        const firebaseOk = initFirebase();

        // Sync data from Firestore → localStorage (if Firebase is connected)
        if (firebaseOk) {
            try {
                await FirebaseSync.init();
                console.log('✅ Firebase database connected and synced');
            } catch (err) {
                console.warn('⚠️ Firebase sync failed, using localStorage:', err);
            }
        }

        // Seed demo data (only if localStorage is empty)
        DataStore.seed();

        // Render navbar
        Components.renderNavbar();
        Components.setupMobileNav();
        Components.setupLightbox();

        // Router
        window.addEventListener('hashchange', navigate);
        navigate();

        // Navbar scroll effect
        window.addEventListener('scroll', () => {
            document.getElementById('mainNavbar').classList.toggle('scrolled', window.scrollY > 20);
        });

        // Init AOS animations
        if (typeof AOS !== 'undefined') {
            AOS.init({ duration: 600, easing: 'ease-out', once: true, offset: 50 });
        }

        // Footer visibility - hide on auth pages
        window.addEventListener('hashchange', updateFooter);
        updateFooter();

        // Show connection status
        if (firebaseOk) {
            Components.showToast('🔥 Connected to Firebase database!', 'success');
        } else {
            console.log('ℹ️ Running with localStorage (offline mode). Configure firebase-config.js to enable cloud database.');
        }
    }

    function updateFooter() {
        const hash = window.location.hash || '#home';
        const hideOn = ['student-login', 'admin-login', 'admin-register'];
        const footer = document.getElementById('mainFooter');
        if (footer) footer.style.display = hideOn.some(p => hash.includes(p)) ? 'none' : 'block';
    }

    // Boot
    document.addEventListener('DOMContentLoaded', init);

    return { navigate, logout, init };
})();
