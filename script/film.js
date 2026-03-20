/**
 * film.js — Film viewer & slideshow for 115KM
 */

const Film = (() => {
    const filmStrip = document.getElementById('film-strip');
    const yearReview = document.getElementById('year-review');
    const yearReviewTitle = document.getElementById('year-review-title');
    const reviewCount = document.getElementById('review-count');
    const reviewDistance = document.getElementById('review-distance');
    const btnPlayReview = document.getElementById('btn-play-review');
    const filterBtns = document.querySelectorAll('.film-page__filter-btn');

    // Film scroll elements
    const filmScrollOverlay = document.getElementById('film-scroll-overlay');
    const filmScrollTrack = document.getElementById('film-scroll-track');
    const btnCloseScroll = document.getElementById('btn-close-scroll');

    let currentFilter = 'all';

    /** Create sprocket holes HTML */
    function _sprockets(count = 8) {
        let html = '<div class="film-card__sprockets">';
        for (let i = 0; i < count; i++) {
            html += '<div class="film-card__hole"></div>';
        }
        html += '</div>';
        return html;
    }

    /** Render a film card */
    function _renderCard(entry) {
        let mediaHtml = '';
        if (entry.mediaData) {
            if (entry.mediaType === 'video') {
                mediaHtml = `<div class="film-card__image-wrap"><video src="${entry.mediaData}" muted></video></div>`;
            } else {
                mediaHtml = `<div class="film-card__image-wrap"><img src="${entry.mediaData}" alt="${entry.title || ''}"></div>`;
            }
        }

        return `
            <article class="film-card" data-id="${entry.id}">
                ${_sprockets()}
                ${mediaHtml}
                <div class="film-card__info">
                    <div class="film-card__date">${entry.id}</div>
                    ${entry.title ? `<h3 class="film-card__title">${_escapeHtml(entry.title)}</h3>` : ''}
                    ${entry.description ? `<p class="film-card__desc">${_escapeHtml(entry.description)}</p>` : ''}
                </div>
                <div class="film-card__actions">
                    <button class="film-card__action-btn" data-action="view" data-id="${entry.id}">자세히 보기</button>
                    <button class="film-card__action-btn" data-action="share" data-id="${entry.id}">공유</button>
                </div>
                ${_sprockets()}
            </article>
        `;
    }

    /** Escape HTML entities */
    function _escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /** Group entries by month */
    function _groupByMonth(entries) {
        const groups = {};
        entries.forEach(entry => {
            const monthKey = entry.id.substring(0, 7); // YYYY-MM
            if (!groups[monthKey]) groups[monthKey] = [];
            groups[monthKey].push(entry);
        });
        return groups;
    }

    /** Get filtered entries */
    function _getFilteredEntries() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');

        switch (currentFilter) {
            case 'month':
                return Storage.getEntriesByMonth(`${year}-${month}`);
            case 'year':
                return Storage.getEntriesByYear(year);
            default:
                return Storage.getAllEntries();
        }
    }

    /** Render film strip */
    function render() {
        const entries = _getFilteredEntries();

        if (entries.length === 0) {
            filmStrip.innerHTML = `
                <div class="film-empty">
                    <div class="film-empty__icon">🎞️</div>
                    <p class="film-empty__text">아직 기록된 필름이 없습니다.<br>캘린더에서 첫 기록을 남겨보세요!</p>
                </div>
            `;
            yearReview.style.display = 'none';
            return;
        }

        // Group by month
        const groups = _groupByMonth(entries);
        let html = '';

        Object.keys(groups).sort((a, b) => b.localeCompare(a)).forEach(monthKey => {
            const [y, m] = monthKey.split('-');
            html += `<div class="film-strip__month">${y}년 ${parseInt(m)}월</div>`;
            groups[monthKey].forEach(entry => {
                html += _renderCard(entry);
            });
        });

        filmStrip.innerHTML = html;

        // Card action handlers
        filmStrip.querySelectorAll('.film-card__action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = btn.dataset.id;
                const action = btn.dataset.action;

                if (action === 'view') {
                    _startFilmScroll([Storage.getEntry(id)]);
                } else if (action === 'share') {
                    Share.shareEntry(id);
                }
            });
        });

        // Year review
        _renderYearReview();

        // Film roll info
        if (typeof FilmRoll !== 'undefined') {
            FilmRoll.updateInfo();
        }
    }

    /** Render year-in-review section */
    function _renderYearReview() {
        const now = new Date();
        const year = now.getFullYear();
        const yearEntries = Storage.getEntriesByYear(year);

        if (yearEntries.length < 1) {
            yearReview.style.display = 'none';
            return;
        }

        yearReview.style.display = 'block';
        yearReviewTitle.textContent = `${year}년 돌아보기`;
        reviewCount.textContent = yearEntries.length;

        const totalMeters = yearEntries.length * 40;
        reviewDistance.textContent = totalMeters >= 1000
            ? `${(totalMeters / 1000).toFixed(1)}km`
            : `${totalMeters}m`;
    }

    /** Start film scroll (Year Review or Single View) */
    function _startFilmScroll(entries) {
        const scrollEntries = entries.filter(e => e && e.mediaData);

        if (scrollEntries.length === 0) {
            App.showToast('표시할 이미지가 없습니다.');
            return;
        }

        let trackHtml = '<div class="film-scroll__strip">';

        scrollEntries.forEach(entry => {
            const dateObj = new Date(entry.id);
            // Vintage digital date stamp format: 'YY MM DD
            const stampDate = `'${String(dateObj.getFullYear()).slice(2)} ${String(dateObj.getMonth() + 1).padStart(2,'0')} ${String(dateObj.getDate()).padStart(2,'0')}`;
            
            trackHtml += `
                <div class="film-roll-frame">
                    <div class="film-roll-frame__image-wrap">
                        <div class="film-roll-noise"></div>
                        <img class="film-roll-frame__image" src="${entry.mediaData}" alt="${entry.title || ''}">
                        <div class="film-roll-frame__date-stamp">${stampDate}</div>
                    </div>
                    <div class="film-roll-frame__info">
                        ${entry.title ? `<div class="film-roll-frame__title">${_escapeHtml(entry.title)}</div>` : ''}
                        ${entry.description ? `<div class="film-roll-frame__desc">${_escapeHtml(entry.description)}</div>` : ''}
                    </div>
                </div>
            `;
        });

        trackHtml += '</div>';
        filmScrollTrack.innerHTML = trackHtml;

        filmScrollOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        // Auto-scroll to center if single image
        if (scrollEntries.length === 1) {
            setTimeout(() => {
                const wrapper = document.querySelector('.film-scroll__track-wrapper');
                wrapper.scrollLeft = (wrapper.scrollWidth - wrapper.clientWidth) / 2;
            }, 50);
        } else {
             setTimeout(() => {
                const wrapper = document.querySelector('.film-scroll__track-wrapper');
                wrapper.scrollLeft = 0; // Start at beginning
            }, 50);
        }
    }

    /** Stop film scroll */
    function _stopFilmScroll() {
        filmScrollOverlay.classList.remove('active');
        document.body.style.overflow = '';
        setTimeout(() => {
            filmScrollTrack.innerHTML = '';
        }, 300); // clear after animation
    }

    /** Initialize */
    function init() {
        // Filter button handlers
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentFilter = btn.dataset.filter;
                render();
            });
        });

        // Scroll controls
        btnCloseScroll.addEventListener('click', _stopFilmScroll);

        const scrollWrapper = document.querySelector('.film-scroll__track-wrapper');
        let isDown = false;
        let isDragging = false;
        let startX;
        let scrollLeft;

        scrollWrapper.addEventListener('mousedown', (e) => {
            isDown = true;
            isDragging = false;
            startX = e.pageX - scrollWrapper.offsetLeft;
            scrollLeft = scrollWrapper.scrollLeft;
        });

        scrollWrapper.addEventListener('mouseleave', () => {
            isDown = false;
        });

        scrollWrapper.addEventListener('mouseup', () => {
            isDown = false;
        });

        scrollWrapper.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - scrollWrapper.offsetLeft;
            const walk = (x - startX) * 2; // scroll speed multiplier
            if (Math.abs(walk) > 5) {
                isDragging = true;
            }
            scrollWrapper.scrollLeft = scrollLeft - walk;
        });

        filmScrollOverlay.addEventListener('click', (e) => {
            if (isDragging) {
                isDragging = false;
                return;
            }
            if (e.target === filmScrollOverlay || e.target.classList.contains('film-scroll__track-wrapper') || e.target.classList.contains('film-scroll__track')) {
                 _stopFilmScroll();
            }
        });

        // Year review play button
        btnPlayReview.addEventListener('click', () => {
            const now = new Date();
            const yearEntries = Storage.getEntriesByYear(now.getFullYear());
            // Sort ascending for chronological review
            yearEntries.sort((a, b) => a.id.localeCompare(b.id));
            _startFilmScroll(yearEntries);
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (!filmScrollOverlay.classList.contains('active')) return;
            if (e.key === 'Escape') _stopFilmScroll();
        });
    }

    return { init, render };
})();
