/**
 * filmroll.js — Film roll management & PDF export for 115KM
 * 
 * A "roll" = one calendar month (1st ~ last day)
 * Standard film roll: 24–36 frames
 */

const FilmRoll = (() => {
    const rollControls = document.getElementById('film-roll-controls');
    const rollInfo = document.getElementById('film-roll-info');
    const btnExportPdf = document.getElementById('btn-export-pdf');

    /** Get roll data for all months that have entries */
    function getRolls() {
        const entries = Storage.getAllEntries();
        if (entries.length === 0) return [];

        // Group entries by month
        const monthGroups = {};
        entries.forEach(entry => {
            const monthKey = entry.id.substring(0, 7); // YYYY-MM
            if (!monthGroups[monthKey]) monthGroups[monthKey] = [];
            monthGroups[monthKey].push(entry);
        });

        // Create roll objects sorted by month desc
        return Object.keys(monthGroups)
            .sort((a, b) => b.localeCompare(a))
            .map(monthKey => {
                const [y, m] = monthKey.split('-');
                const monthEntries = monthGroups[monthKey].sort((a, b) => a.id.localeCompare(b.id));
                return {
                    key: monthKey,
                    label: `${y}년 ${parseInt(m)}월`,
                    entries: monthEntries,
                    frameCount: monthEntries.length,
                    maxFrames: 36,
                };
            });
    }

    /** Update roll info display */
    function updateInfo() {
        const rolls = getRolls();

        if (rolls.length === 0) {
            rollControls.style.display = 'none';
            return;
        }

        rollControls.style.display = 'block';

        const currentRoll = rolls[0];
        const rollSummary = rolls.map(r =>
            `${r.label}: ${r.frameCount}장 / ${r.maxFrames}장`
        ).join(' · ');

        rollInfo.textContent = rollSummary;
    }

    /** Generate PDF for a specific month or all rolls */
    async function exportPdf() {
        const rolls = getRolls();
        if (rolls.length === 0) {
            App.showToast('내보낼 기록이 없습니다.');
            return;
        }

        App.showToast('PDF를 생성하는 중...');

        try {
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pageWidth = 210;
            const pageHeight = 297;
            const margin = 15;
            const contentWidth = pageWidth - margin * 2;

            let isFirstPage = true;

            for (const roll of rolls) {
                if (!isFirstPage) {
                    pdf.addPage();
                }
                isFirstPage = false;

                // Roll header
                _drawRollHeader(pdf, roll, margin, margin, contentWidth);

                // Film frames grid (2 columns)
                const colWidth = (contentWidth - 8) / 2;
                const frameHeight = 60;
                let x = margin;
                let y = margin + 32;

                for (let i = 0; i < roll.entries.length; i++) {
                    const entry = roll.entries[i];

                    // Check if we need a new page
                    if (y + frameHeight > pageHeight - margin) {
                        pdf.addPage();
                        y = margin;
                    }

                    await _drawFilmFrame(pdf, entry, x, y, colWidth, frameHeight);

                    // Move to next column or next row
                    if (i % 2 === 0) {
                        x = margin + colWidth + 8;
                    } else {
                        x = margin;
                        y += frameHeight + 8;
                    }
                }

                // Roll footer
                const footerY = Math.min(y + frameHeight + 16, pageHeight - margin - 10);
                pdf.setFontSize(8);
                pdf.setTextColor(140);
                pdf.text(`115KM — ${roll.label} · ${roll.frameCount}장`, pageWidth / 2, Math.min(footerY, pageHeight - 10), { align: 'center' });
            }

            pdf.save(`115km_film_rolls.pdf`);
            App.showToast('PDF가 저장되었습니다! 📄');
        } catch (err) {
            console.error('PDF export error:', err);
            App.showToast('PDF 생성에 실패했습니다.');
        }
    }

    /** Draw roll header on PDF */
    function _drawRollHeader(pdf, roll, x, y, width) {
        // Background strip
        pdf.setFillColor(74, 63, 53); // #4A3F35
        pdf.rect(x, y, width, 24, 'F');

        // Sprocket holes
        pdf.setFillColor(243, 239, 224); // #F3EFE0
        const holeCount = 14;
        const spacing = width / (holeCount + 1);
        for (let i = 1; i <= holeCount; i++) {
            pdf.roundedRect(x + spacing * i - 3, y + 2, 6, 4, 1, 1, 'F');
            pdf.roundedRect(x + spacing * i - 3, y + 18, 6, 4, 1, 1, 'F');
        }

        // Month label
        pdf.setFontSize(12);
        pdf.setTextColor(243, 239, 224);
        pdf.text(roll.label, x + width / 2, y + 14, { align: 'center' });

        // Frame count
        pdf.setFontSize(8);
        pdf.text(`${roll.frameCount} / ${roll.maxFrames} frames`, x + width - 4, y + 14, { align: 'right' });
    }

    /** Draw a single film frame on PDF */
    async function _drawFilmFrame(pdf, entry, x, y, width, height) {
        // Frame border (film look)
        pdf.setFillColor(74, 63, 53);
        pdf.rect(x, y, width, height, 'F');

        // Mini sprocket holes (top & bottom)
        pdf.setFillColor(243, 239, 224);
        for (let i = 0; i < 6; i++) {
            const hx = x + 8 + i * ((width - 16) / 5);
            pdf.roundedRect(hx, y + 1.5, 4, 2.5, 0.5, 0.5, 'F');
            pdf.roundedRect(hx, y + height - 4, 4, 2.5, 0.5, 0.5, 'F');
        }

        // Image area
        const imgX = x + 4;
        const imgY = y + 6;
        const imgW = width - 8;
        const imgH = height - 22;

        if (entry.mediaData && entry.mediaType === 'image') {
            try {
                pdf.addImage(entry.mediaData, 'JPEG', imgX, imgY, imgW, imgH);
            } catch {
                // Fallback: gray placeholder
                pdf.setFillColor(230, 225, 215);
                pdf.rect(imgX, imgY, imgW, imgH, 'F');
                pdf.setFontSize(7);
                pdf.setTextColor(180);
                pdf.text('📷', imgX + imgW / 2, imgY + imgH / 2, { align: 'center' });
            }
        } else {
            pdf.setFillColor(250, 248, 242);
            pdf.rect(imgX, imgY, imgW, imgH, 'F');
        }

        // Text info below image
        const textY = y + height - 12;
        pdf.setFontSize(6);
        pdf.setTextColor(200);
        pdf.text(entry.id, imgX + 1, textY);

        if (entry.title) {
            pdf.setFontSize(7);
            pdf.setTextColor(243, 239, 224);
            const titleText = entry.title.length > 20 ? entry.title.substring(0, 20) + '…' : entry.title;
            pdf.text(titleText, imgX + 1, textY + 4);
        }
    }

    /** Initialize */
    function init() {
        btnExportPdf.addEventListener('click', exportPdf);
    }

    return { init, updateInfo, exportPdf, getRolls };
})();
