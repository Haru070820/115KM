/**
 * app.js — SPA Router & Global Utilities for 115KM
 */

const App = (() => {
    const pages = {
        calendar: document.getElementById('page-calendar'),
        film: document.getElementById('page-film'),
        share: document.getElementById('page-share'),
    };

    const navItems = document.querySelectorAll('.nav__item');
    let currentPage = 'calendar';

    /** Navigate to a page */
    function navigateTo(pageName) {
        if (!pages[pageName]) return;

        // Hide all pages
        Object.values(pages).forEach(p => p.classList.remove('active'));

        // Deactivate all nav items
        navItems.forEach(n => n.classList.remove('active'));

        // Show target page
        pages[pageName].classList.add('active');

        // Activate nav item
        const activeNav = document.querySelector(`.nav__item[data-page="${pageName}"]`);
        if (activeNav) activeNav.classList.add('active');

        currentPage = pageName;

        // Trigger page-specific renders
        if (pageName === 'film' && typeof Film !== 'undefined') {
            Film.render();
        }
        if (pageName === 'share' && typeof Share !== 'undefined') {
            Share.render();
        }
    }

    /** Show a toast notification */
    function showToast(message, duration = 2000) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('active');

        setTimeout(() => {
            toast.classList.remove('active');
        }, duration);
    }

    /** Format date key (YYYY-MM-DD) to display string */
    function formatDate(dateKey) {
        const [y, m, d] = dateKey.split('-');
        return `${y}년 ${parseInt(m)}월 ${parseInt(d)}일`;
    }

    /** Format date key to short display */
    function formatDateShort(dateKey) {
        const [y, m, d] = dateKey.split('-');
        return `${m}.${d}`;
    }

    /** Initialize */
    function init() {
        // Navigation click handlers
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                navigateTo(item.dataset.page);
            });
        });

        // Start on calendar page
        navigateTo('calendar');
    }

    return { init, navigateTo, showToast, formatDate, formatDateShort };
})();

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
    Calendar.init();
    Entry.init();
    Progress.update();
    Film.init();
    FilmRoll.init();
    Share.init();
});
