/**
 * share.js — Share functionality for 115KM
 */

const Share = (() => {
    const shareList = document.getElementById('share-list');

    /** Render share list */
    function render() {
        const entries = Storage.getAllEntries();

        if (entries.length === 0) {
            shareList.innerHTML = `
                <div class="share-empty">
                    <div class="share-empty__icon">📤</div>
                    <p class="share-empty__text">공유할 기록이 없습니다.<br>먼저 캘린더에서 기록을 남겨보세요!</p>
                </div>
            `;
            return;
        }

        let html = '';
        entries.forEach(entry => {
            const thumbHtml = entry.mediaData
                ? `<img src="${entry.mediaData}" alt="">`
                : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:20px;">🎞️</div>`;

            html += `
                <div class="share-item" data-id="${entry.id}">
                    <div class="share-item__thumb">${thumbHtml}</div>
                    <div class="share-item__info">
                        <div class="share-item__title">${_escapeHtml(entry.title || App.formatDate(entry.id))}</div>
                        <div class="share-item__date">${App.formatDate(entry.id)}</div>
                    </div>
                    <button class="share-item__btn" data-id="${entry.id}">공유</button>
                </div>
            `;
        });

        shareList.innerHTML = html;

        // Click handlers
        shareList.querySelectorAll('.share-item__btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                shareEntry(btn.dataset.id);
            });
        });
    }

    /** Share a single entry */
    async function shareEntry(dateKey) {
        const entry = Storage.getEntry(dateKey);
        if (!entry) return;

        // Try Web Share API first (mobile)
        if (navigator.share && entry.mediaData) {
            try {
                const blob = await _dataUrlToBlob(entry.mediaData);
                const file = new File([blob], `115km_${dateKey}.jpg`, { type: blob.type });

                await navigator.share({
                    title: `115KM — ${entry.title || App.formatDate(dateKey)}`,
                    text: entry.description || '',
                    files: [file],
                });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
                // Fall through to download
            }
        }

        // Fallback: generate and download image
        if (entry.mediaData) {
            _downloadImage(entry);
        } else {
            // Copy text to clipboard
            const text = `🎞️ 115KM\n${App.formatDate(dateKey)}\n${entry.title || ''}\n${entry.description || ''}`;
            try {
                await navigator.clipboard.writeText(text);
                App.showToast('텍스트가 복사되었습니다!');
            } catch {
                App.showToast('공유에 실패했습니다.');
            }
        }
    }

    /** Generate film-style card image and download */
    function _downloadImage(entry) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const width = 600;
        const height = 800;

        canvas.width = width;
        canvas.height = height;

        // Background
        ctx.fillStyle = '#4A3F35';
        ctx.fillRect(0, 0, width, height);

        // Sprocket holes (top)
        _drawSprockets(ctx, 0, 20, width);

        // Image area
        const img = new Image();
        img.onload = () => {
            const imgY = 50;
            const imgH = 450;
            const imgW = width - 60;

            ctx.fillStyle = '#F3EFE0';
            ctx.fillRect(30, imgY, imgW, imgH);

            // Draw image centered/cover
            const scale = Math.max(imgW / img.width, imgH / img.height);
            const drawW = img.width * scale;
            const drawH = img.height * scale;
            const drawX = 30 + (imgW - drawW) / 2;
            const drawY = imgY + (imgH - drawH) / 2;

            ctx.save();
            ctx.beginPath();
            ctx.rect(30, imgY, imgW, imgH);
            ctx.clip();
            ctx.drawImage(img, drawX, drawY, drawW, drawH);
            ctx.restore();

            // Text area
            const textY = imgY + imgH + 30;
            ctx.fillStyle = '#F3EFE0';
            ctx.font = '12px monospace';
            ctx.fillText(entry.id, 30, textY);

            ctx.fillStyle = '#F3EFE0';
            ctx.font = 'bold 20px sans-serif';
            ctx.fillText(entry.title || '', 30, textY + 35);

            ctx.fillStyle = 'rgba(243, 239, 224, 0.7)';
            ctx.font = '14px sans-serif';
            const desc = entry.description || '';
            _wrapText(ctx, desc, 30, textY + 65, imgW, 20);

            // Sprocket holes (bottom)
            _drawSprockets(ctx, 0, height - 35, width);

            // Logo
            ctx.fillStyle = '#E9A61B';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText('115KM', width - 80, height - 15);

            // Download
            const link = document.createElement('a');
            link.download = `115km_${entry.id}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();

            App.showToast('필름 이미지가 저장되었습니다!');
        };
        img.src = entry.mediaData;
    }

    /** Draw sprocket holes row */
    function _drawSprockets(ctx, x, y, width) {
        const holeCount = 12;
        const spacing = width / (holeCount + 1);
        ctx.fillStyle = '#F3EFE0';
        for (let i = 1; i <= holeCount; i++) {
            const hx = x + spacing * i - 6;
            _roundRect(ctx, hx, y, 12, 8, 2);
        }
    }

    /** Draw rounded rectangle */
    function _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
        ctx.fill();
    }

    /** Word wrap text on canvas */
    function _wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const chars = text.split('');
        let line = '';
        let currentY = y;

        for (let i = 0; i < chars.length; i++) {
            const testLine = line + chars[i];
            const metrics = ctx.measureText(testLine);

            if (metrics.width > maxWidth && i > 0) {
                ctx.fillText(line, x, currentY);
                line = chars[i];
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, x, currentY);
    }

    /** Convert data URL to blob */
    function _dataUrlToBlob(dataUrl) {
        return fetch(dataUrl).then(r => r.blob());
    }

    /** Escape HTML */
    function _escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /** Initialize */
    function init() {
        // Nothing extra needed
    }

    return { init, render, shareEntry };
})();
