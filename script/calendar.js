/**
 * calendar.js — Calendar UI for 115KM
 */

const Calendar = (() => {
    let currentYear;
    let currentMonth;

    const grid = document.getElementById('calendar-grid');
    const titleEl = document.getElementById('calendar-title');
    const btnPrev = document.getElementById('btn-prev-month');
    const btnNext = document.getElementById('btn-next-month');

    const MONTH_NAMES = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];

    /** Get number of days in a month */
    function getDaysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }

    /** Get the day of week for the first day of the month (0 = Sun) */
    function getFirstDayOfMonth(year, month) {
        return new Date(year, month, 1).getDay();
    }

    /** Format date key */
    function toDateKey(year, month, day) {
        return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }

    /** Check if date is today */
    function isToday(year, month, day) {
        const now = new Date();
        return now.getFullYear() === year && now.getMonth() === month && now.getDate() === day;
    }

    /** Render the calendar grid */
    function render() {
        titleEl.textContent = `${currentYear}년 ${MONTH_NAMES[currentMonth]}`;

        const daysInMonth = getDaysInMonth(currentYear, currentMonth);
        const firstDay = getFirstDayOfMonth(currentYear, currentMonth);

        let html = '';

        // Empty cells before the first day
        for (let i = 0; i < firstDay; i++) {
            html += '<div class="calendar__day calendar__day--empty"></div>';
        }

        // Day cells
        for (let day = 1; day <= daysInMonth; day++) {
            const dateKey = toDateKey(currentYear, currentMonth, day);
            const hasEntry = Storage.hasEntry(dateKey);
            const today = isToday(currentYear, currentMonth, day);
            const dayOfWeek = new Date(currentYear, currentMonth, day).getDay();

            // KST Timezone safe future check
            const cellDate = new Date(currentYear, currentMonth, day);
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const isFuture = cellDate > now;

            let classes = 'calendar__day';
            if (today) classes += ' calendar__day--today';
            if (hasEntry) classes += ' calendar__day--has-entry';
            if (isFuture) classes += ' calendar__day--future';
            if (dayOfWeek === 0) classes += ' calendar__day--sun';
            if (dayOfWeek === 6) classes += ' calendar__day--sat';

            html += `<div class="${classes}" data-date="${dateKey}">`;
            html += `<div class="calendar__day-number">${day}</div>`;
            if (hasEntry) {
                html += '<div class="calendar__day-film"></div>';
            }
            html += '</div>';
        }

        grid.innerHTML = html;

        // Click handlers for day cells
        grid.querySelectorAll('.calendar__day:not(.calendar__day--empty)').forEach(cell => {
            cell.addEventListener('click', () => {
                if (cell.classList.contains('calendar__day--future')) {
                    App.showToast('미래의 날짜에는 기록할 수 없습니다.');
                    return;
                }

                Entry.open(cell.dataset.date);
            });
        });
    }

    /** Go to previous month */
    function prevMonth() {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        render();
    }

    /** Go to next month */
    function nextMonth() {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        render();
    }

    /** Initialize */
    function init() {
        const now = new Date();
        currentYear = now.getFullYear();
        currentMonth = now.getMonth();

        btnPrev.addEventListener('click', prevMonth);
        btnNext.addEventListener('click', nextMonth);

        render();
    }

    return { init, render };
})();
