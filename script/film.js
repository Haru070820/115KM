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

    // Slideshow elements
    const slideshowOverlay = document.getElementById('slideshow');
    const slideshowImage = document.getElementById('slideshow-image');
    const slideshowDate = document.getElementById('slideshow-date');
    const slideshowTitle = document.getElementById('slideshow-title');
    const slideshowDesc = document.getElementById('slideshow-desc');
    const slideshowCounter = document.getElementById('slideshow-counter');
    const btnCloseSlideshow = document.getElementById('btn-close-slideshow');

    let currentFilter = 'all';
    let slideshowEntries = [];
    let slideshowIndex = 0;
    let slideshowTimer = null;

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
                    _startSlideshow([Storage.getEntry(id)], 0);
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

    /** Start slideshow */
    function _startSlideshow(entries, startIndex = 0) {
        slideshowEntries = entries.filter(e => e && e.mediaData);

        if (slideshowEntries.length === 0) {
            App.showToast('표시할 이미지가 없습니다.');
            return;
        }

        slideshowIndex = startIndex;
        _showSlideshowSlide();
        slideshowOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        // Auto-advance every 3 seconds if multiple slides
        if (slideshowEntries.length > 1) {
            slideshowTimer = setInterval(() => {
                slideshowIndex = (slideshowIndex + 1) % slideshowEntries.length;
                _showSlideshowSlide();
            }, 3000);
        }
    }

    /** Show current slideshow slide */
    function _showSlideshowSlide() {
        const entry = slideshowEntries[slideshowIndex];
        if (!entry) return;

        slideshowImage.src = entry.mediaData;
        slideshowDate.textContent = entry.id;
        slideshowTitle.textContent = entry.title || '';
        slideshowDesc.textContent = entry.description || '';
        slideshowCounter.textContent = `${slideshowIndex + 1} / ${slideshowEntries.length}`;
    }

    /** Stop slideshow */
    function _stopSlideshow() {
        slideshowOverlay.classList.remove('active');
        document.body.style.overflow = '';
        if (slideshowTimer) {
            clearInterval(slideshowTimer);
            slideshowTimer = null;
        }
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

        // Slideshow controls
        btnCloseSlideshow.addEventListener('click', _stopSlideshow);

        slideshowOverlay.addEventListener('click', (e) => {
            if (e.target === slideshowOverlay) _stopSlideshow();
        });

        // Click slideshow to advance
        slideshowImage.addEventListener('click', () => {
            if (slideshowEntries.length > 1) {
                slideshowIndex = (slideshowIndex + 1) % slideshowEntries.length;
                _showSlideshowSlide();
            }
        });

        // Year review play button
        btnPlayReview.addEventListener('click', () => {
            const now = new Date();
            const yearEntries = Storage.getEntriesByYear(now.getFullYear());
            // Sort ascending for slideshow
            yearEntries.sort((a, b) => a.id.localeCompare(b.id));
            _startSlideshow(yearEntries);
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (!slideshowOverlay.classList.contains('active')) return;

            if (e.key === 'Escape') _stopSlideshow();
            if (e.key === 'ArrowRight' || e.key === ' ') {
                slideshowIndex = (slideshowIndex + 1) % slideshowEntries.length;
                _showSlideshowSlide();
            }
            if (e.key === 'ArrowLeft') {
                slideshowIndex = (slideshowIndex - 1 + slideshowEntries.length) % slideshowEntries.length;
                _showSlideshowSlide();
            }
        });
    }

    return { init, render };
})();
