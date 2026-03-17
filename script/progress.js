/**
 * progress.js — Distance progress bar for 115KM
 * 1 entry = 40m, goal = 115km = 115,000m = 2,875 entries
 */

const Progress = (() => {
    const METERS_PER_ENTRY = 40;
    const GOAL_METERS = 115000; // 115km

    const barEl = document.getElementById('progress-bar');
    const distanceEl = document.getElementById('progress-distance');
    const messageEl = document.getElementById('progress-message');

    /** Format meters to readable string */
    function _formatDistance(meters) {
        if (meters >= 1000) {
            const km = (meters / 1000).toFixed(1);
            return `${km}<span>km</span>`;
        }
        return `${meters}<span>m</span>`;
    }

    /** Update progress UI */
    function update() {
        const count = Storage.getCount();
        const totalMeters = count * METERS_PER_ENTRY;
        const percentage = Math.min((totalMeters / GOAL_METERS) * 100, 100);

        // Update bar
        barEl.style.width = `${percentage}%`;

        // Update distance text
        distanceEl.innerHTML = _formatDistance(totalMeters);

        // Update message
        if (count === 0) {
            messageEl.textContent = '첫 번째 기록을 남겨보세요.';
        } else {
            const todayKey = _getTodayKey();
            const hasTodayEntry = Storage.hasEntry(todayKey);

            if (hasTodayEntry) {
                messageEl.textContent = `오늘 당신은 ${METERS_PER_ENTRY}m의 추억을 더했습니다.`;
            } else {
                messageEl.textContent = `지금까지 쌓인 당신의 기록은 ${totalMeters >= 1000 ? (totalMeters / 1000).toFixed(1) + 'km' : totalMeters + 'm'}와 같습니다.`;
            }
        }
    }

    /** Get today's date key */
    function _getTodayKey() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    return { update };
})();
