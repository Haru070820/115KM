/**
 * storage.js — localStorage CRUD for 115KM diary entries
 * 
 * Entry schema:
 * {
 *   id: string (date key: 'YYYY-MM-DD'),
 *   title: string,
 *   description: string,
 *   mediaType: 'image' | 'video' | null,
 *   mediaData: string (base64 data URL),
 *   createdAt: string (ISO),
 *   updatedAt: string (ISO)
 * }
 */

const Storage = (() => {
    const STORAGE_KEY = '115km_entries';

    function _getAll() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            console.error('Storage read error', e);
            return {};
        }
    }

    function _saveAll(entries) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        } catch (e) {
            console.error('Storage write error', e);
            alert('저장 공간이 부족합니다. 일부 오래된 기록을 삭제해주세요.');
        }
    }

    /** Get entry by date key (YYYY-MM-DD) */
    function getEntry(dateKey) {
        const entries = _getAll();
        return entries[dateKey] || null;
    }

    /** Save or update an entry */
    function saveEntry(dateKey, data) {
        const entries = _getAll();
        const now = new Date().toISOString();
        const existing = entries[dateKey];

        entries[dateKey] = {
            id: dateKey,
            title: data.title || '',
            description: data.description || '',
            mediaType: data.mediaType || null,
            mediaData: data.mediaData || null,
            createdAt: existing ? existing.createdAt : now,
            updatedAt: now,
        };

        _saveAll(entries);
        return entries[dateKey];
    }

    /** Delete an entry */
    function deleteEntry(dateKey) {
        const entries = _getAll();
        delete entries[dateKey];
        _saveAll(entries);
    }

    /** Get all entries as array (sorted by date desc) */
    function getAllEntries() {
        const entries = _getAll();
        return Object.values(entries).sort((a, b) => b.id.localeCompare(a.id));
    }

    /** Get entries for a specific month (YYYY-MM) */
    function getEntriesByMonth(yearMonth) {
        return getAllEntries().filter(e => e.id.startsWith(yearMonth));
    }

    /** Get entries for a specific year (YYYY) */
    function getEntriesByYear(year) {
        return getAllEntries().filter(e => e.id.startsWith(String(year)));
    }

    /** Get total count of entries */
    function getCount() {
        return Object.keys(_getAll()).length;
    }

    /** Check if a date has an entry */
    function hasEntry(dateKey) {
        const entries = _getAll();
        return !!entries[dateKey];
    }

    /** Resize image and return base64 data URL */
    function resizeImage(file, maxWidth = 800) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let { width, height } = img;

                    if (width > maxWidth) {
                        height = (height * maxWidth) / width;
                        width = maxWidth;
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    resolve(canvas.toDataURL('image/jpeg', 0.75));
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /** Read video as base64 (limited size) */
    function readVideoFile(file, maxSizeMB = 5) {
        return new Promise((resolve, reject) => {
            if (file.size > maxSizeMB * 1024 * 1024) {
                reject(new Error(`동영상은 ${maxSizeMB}MB 이하만 지원됩니다.`));
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    return {
        getEntry,
        saveEntry,
        deleteEntry,
        getAllEntries,
        getEntriesByMonth,
        getEntriesByYear,
        getCount,
        hasEntry,
        resizeImage,
        readVideoFile,
    };
})();
