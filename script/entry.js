/**
 * entry.js — Diary entry creation/editing for 115KM
 */

const Entry = (() => {
    const modal = document.getElementById('entry-modal');
    const form = document.getElementById('entry-form');
    const btnClose = document.getElementById('btn-close-entry');
    const btnDelete = document.getElementById('btn-delete-entry');
    const modalTitle = document.getElementById('entry-modal-title');
    const dateDisplay = document.getElementById('entry-date-display');
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const titleInput = document.getElementById('entry-title');
    const descInput = document.getElementById('entry-desc');

    let currentDateKey = null;
    let currentMediaData = null;
    let currentMediaType = null;

    /** Open entry modal for a specific date */
    function open(dateKey) {
        currentDateKey = dateKey;
        const existing = Storage.getEntry(dateKey);

        dateDisplay.textContent = App.formatDate(dateKey);

        if (existing) {
            modalTitle.textContent = '기록 수정';
            titleInput.value = existing.title || '';
            descInput.value = existing.description || '';
            currentMediaData = existing.mediaData;
            currentMediaType = existing.mediaType;
            btnDelete.style.display = 'block';

            if (existing.mediaData) {
                _showPreview(existing.mediaData, existing.mediaType);
            }
        } else {
            modalTitle.textContent = '기록하기';
            titleInput.value = '';
            descInput.value = '';
            currentMediaData = null;
            currentMediaType = null;
            btnDelete.style.display = 'none';
            _clearPreview();
        }

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    /** Close entry modal */
    function close() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        currentDateKey = null;
        currentMediaData = null;
        currentMediaType = null;
        _clearPreview();
    }

    /** Show media preview in upload area */
    function _showPreview(dataUrl, type) {
        uploadArea.classList.add('has-media');
        // Remove existing preview elements
        _clearPreviewElements();

        if (type === 'video') {
            const video = document.createElement('video');
            video.src = dataUrl;
            video.className = 'entry-form__preview';
            video.muted = true;
            video.autoplay = false;
            video.controls = false;
            video.style.objectFit = 'cover';
            uploadArea.appendChild(video);
        } else {
            const img = document.createElement('img');
            img.src = dataUrl;
            img.className = 'entry-form__preview';
            img.alt = '미리보기';
            uploadArea.appendChild(img);
        }

        // Add remove button
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'entry-form__remove-media';
        removeBtn.innerHTML = '✕';
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            currentMediaData = null;
            currentMediaType = null;
            _clearPreview();
        });
        uploadArea.appendChild(removeBtn);
    }

    /** Clear preview elements only */
    function _clearPreviewElements() {
        uploadArea.querySelectorAll('.entry-form__preview, .entry-form__remove-media').forEach(el => el.remove());
    }

    /** Clear preview entirely */
    function _clearPreview() {
        uploadArea.classList.remove('has-media');
        _clearPreviewElements();
        fileInput.value = '';
    }

    /** Handle file selection */
    async function _handleFile(file) {
        if (!file) return;

        try {
            if (file.type.startsWith('image/')) {
                currentMediaType = 'image';
                currentMediaData = await Storage.resizeImage(file);
                _showPreview(currentMediaData, 'image');
            } else if (file.type.startsWith('video/')) {
                currentMediaType = 'video';
                currentMediaData = await Storage.readVideoFile(file);
                _showPreview(currentMediaData, 'video');
            }
        } catch (err) {
            App.showToast(err.message || '파일 처리 중 오류가 발생했습니다.');
        }
    }

    /** Save entry */
    function _save(e) {
        e.preventDefault();

        if (!currentDateKey) return;

        const title = titleInput.value.trim();
        const description = descInput.value.trim();

        if (!title && !description && !currentMediaData) {
            App.showToast('제목, 설명, 또는 사진을 하나 이상 입력해주세요.');
            return;
        }

        Storage.saveEntry(currentDateKey, {
            title,
            description,
            mediaType: currentMediaType,
            mediaData: currentMediaData,
        });

        close();
        Calendar.render();
        Progress.update();
        App.showToast('기록이 저장되었습니다 🎞️');
    }

    /** Delete entry */
    function _delete() {
        if (!currentDateKey) return;

        if (confirm('정말 이 기록을 삭제하시겠습니까?')) {
            Storage.deleteEntry(currentDateKey);
            close();
            Calendar.render();
            Progress.update();
            App.showToast('기록이 삭제되었습니다.');
        }
    }

    /** Initialize */
    function init() {
        btnClose.addEventListener('click', close);
        btnDelete.addEventListener('click', _delete);
        form.addEventListener('submit', _save);

        // Upload area click
        uploadArea.addEventListener('click', () => {
            if (!uploadArea.classList.contains('has-media')) {
                fileInput.click();
            }
        });

        // File input change
        fileInput.addEventListener('change', (e) => {
            _handleFile(e.target.files[0]);
        });

        // Close on overlay click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) close();
        });

        // Auto-resize textarea
        descInput.addEventListener('input', () => {
            descInput.style.height = 'auto';
            descInput.style.height = descInput.scrollHeight + 'px';
        });
    }

    return { init, open, close };
})();
