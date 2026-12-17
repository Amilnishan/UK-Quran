import { ref, get, query, orderByKey, startAt, endAt } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { database } from "../../JavaScript/firebase-config.js";
import { archivedReports } from "../../JavaScript/archived-data.js";
import { isAdminEmail, requireTeacher } from "../../JavaScript/core/auth.js";
import { initSideMenu } from "../../JavaScript/core/ui-shell.js";
import { escapeHtml, showToast } from "../../JavaScript/core/utils.js";
import { aggregateMonthlyLogs, calculateAvgGrade, getMostFrequent } from "./report-helpers.js";

let currentTeacherUid = null;
let currentTeacherEmail = '';
let studentsObj = {};
let logsData = {};
let latestReportRows = [];
let latestReportSummary = { totalStudents: 0, avgGrade: '-', avgPresence: '0%' };

const btnBack = document.getElementById('btn-back');
const filterMonth = document.getElementById('filter-month');
const filterYear = document.getElementById('filter-year');
const tableBody = document.getElementById('report-table-body');
const tableTitle = document.getElementById('table-title');
const btnDownload = document.getElementById('btn-download-pdf');
const btnDownloadLabel = document.getElementById('btn-download-label') || btnDownload;

// Populate Month & Dynamic Year Dropdowns
const today = new Date();
if (filterMonth) {
    filterMonth.value = String(today.getMonth() + 1).padStart(2, '0');
}
if (filterYear) {
    const currentYear = today.getFullYear();
    const startYear = Math.min(2026, currentYear - 1);
    const endYear = Math.max(2030, currentYear + 2);
    filterYear.innerHTML = '';
    for (let y = startYear; y <= endYear; y++) {
        const opt = document.createElement('option');
        opt.value = String(y);
        opt.textContent = String(y);
        if (y === currentYear) opt.selected = true;
        filterYear.appendChild(opt);
    }
}

initSideMenu({ role: 'teacher', activeKey: 'btn-menu-report', title: 'Menu' });

btnBack?.addEventListener('click', () => { window.location.href = '../Teacher/teacher.html'; });
btnDownload?.addEventListener('click', downloadPdfReport);
filterMonth?.addEventListener('change', loadAllData);
filterYear?.addEventListener('change', loadAllData);

requireTeacher((user) => {
    currentTeacherUid = user.uid;
    currentTeacherEmail = user.email ? user.email.toLowerCase() : '';
    showReportLoading();
    loadAllData();
});

function showReportLoading() {
    const totalEl = document.getElementById('report-total-students');
    const avgPresenceEl = document.getElementById('report-avg-presence');
    const avgGradeEl = document.getElementById('report-avg-grade');
    if (totalEl) totalEl.innerHTML = '<span class="loader-inline"></span>';
    if (avgPresenceEl) avgPresenceEl.innerHTML = '<span class="loader-inline"></span>';
    if (avgGradeEl) avgGradeEl.innerHTML = '<span class="loader-inline"></span>';
    if (tableBody) {
        tableBody.innerHTML = '<tr><td colspan="6" style="padding:20px; text-align:center;"><div class="loader-block"><div class="loader-inline"></div><div>Loading report...</div></div></td></tr>';
    }
}

function loadAllData() {
    if (!currentTeacherUid) return;
    const prefix = `${filterYear.value}-${filterMonth.value}`;

    const studentsRef = ref(database, `teachers/${currentTeacherUid}/students`);
    const logsRef = query(
        ref(database, `teachers/${currentTeacherUid}/logs`),
        orderByKey(),
        startAt(`${prefix}-01`),
        endAt(`${prefix}-31`)
    );

    Promise.all([get(studentsRef), get(logsRef)])
        .then(([studentSnap, logSnap]) => {
            studentsObj = studentSnap.exists() ? studentSnap.val() : {};
            logsData = logSnap.exists() ? logSnap.val() : {};
            generateReport();
            if (!Object.keys(studentsObj).length) {
                const totalEl = document.getElementById('report-total-students');
                if (totalEl) totalEl.innerText = '0';
            }
        })
        .catch((err) => {
            console.error(err);
            showToast('Could not load report data.', 'error');
        });
}

function generateReport() {
    const month = filterMonth.value;
    const year = filterYear.value;
    const key = `${year}-${month}`;
    const monthName = filterMonth.options[filterMonth.selectedIndex].text;

    tableTitle.innerText = `Month of ${monthName} ${year}`;
    tableBody.innerHTML = '';

    if (isAdminEmail(currentTeacherEmail) && archivedReports[key]) {
        renderArchivedReport(archivedReports[key], monthName, year);
        return;
    }

    document.getElementById('report-total-students').innerText = String(Object.keys(studentsObj).length);

    const { totals, allRemarksList } = aggregateMonthlyLogs(studentsObj, logsData, key);

    let totalPresencePercentage = 0;
    let studentsWithData = 0;
    latestReportRows = [];
    const fragment = document.createDocumentFragment();

    for (const id in totals) {
        const st = totals[id];
        if (st.loggedDays > 0) {
            totalPresencePercentage += (st.present / st.loggedDays) * 100;
            studentsWithData++;
        }

        const finalRemark = getMostFrequent(st.remarksList);
        const presentStyle = st.present > 0 ? 'color: #137333; font-weight:bold;' : '';
        const absentStyle = st.absent > 0 ? 'color: #b71c1c; font-weight:bold; background:#ffebee;' : '';
        const remarkStyle = finalRemark !== '-' ? 'background:#e8f5e9; color:#1b5e20;' : '';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(st.name)}</td>
            <td>${st.newPages > 0 ? st.newPages : ''}</td>
            <td>${st.rev > 0 ? st.rev : ''}</td>
            <td style="${presentStyle}">${st.present}</td>
            <td style="${absentStyle}">${st.absent}</td>
            <td style="${remarkStyle}; font-size:11px;">${escapeHtml(finalRemark)}</td>
        `;
        fragment.appendChild(tr);

        latestReportRows.push({
            name: st.name,
            newPages: st.newPages > 0 ? st.newPages : '',
            rev: st.rev > 0 ? st.rev : '',
            present: st.present,
            absent: st.absent,
            remark: finalRemark
        });
    }

    tableBody.appendChild(fragment);

    const avgPresenceText = studentsWithData > 0
        ? `${(totalPresencePercentage / studentsWithData).toFixed(0)}%`
        : '0%';
    const avgGradeText = calculateAvgGrade(allRemarksList);

    document.getElementById('report-avg-presence').innerText = avgPresenceText;
    document.getElementById('report-avg-grade').innerText = avgGradeText;

    latestReportSummary = {
        totalStudents: document.getElementById('report-total-students').innerText,
        avgGrade: avgGradeText,
        avgPresence: avgPresenceText
    };
}

function renderArchivedReport(monthData, monthName, year) {
    tableTitle.innerText = `Month of ${monthName} ${year}`;
    tableBody.innerHTML = '';
    document.getElementById('report-total-students').innerText = String(monthData.students.length);

    let totalPresencePct = 0;
    let studentsWithData = 0;
    latestReportRows = [];
    const fragment = document.createDocumentFragment();

    monthData.students.forEach((s) => {
        const totalDays = s.present + s.absent;
        if (totalDays > 0) {
            totalPresencePct += (s.present / totalDays) * 100;
            studentsWithData++;
        }

        const presentStyle = s.present > 0 ? 'color: #137333; font-weight:bold;' : '';
        const absentStyle = s.absent > 0 ? 'color: #b71c1c; font-weight:bold; background:#ffebee;' : '';
        const remarkStyle = s.remarks ? 'background:#e8f5e9; color:#1b5e20;' : '';

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(s.name)}</td>
            <td></td>
            <td>${s.rev > 0 ? s.rev : ''}</td>
            <td style="${presentStyle}">${s.present}</td>
            <td style="${absentStyle}">${s.absent}</td>
            <td style="${remarkStyle}; font-size:11px;">${escapeHtml(s.remarks || '-')}</td>
        `;
        fragment.appendChild(tr);

        latestReportRows.push({
            name: s.name,
            newPages: '',
            rev: s.rev > 0 ? s.rev : '',
            present: s.present,
            absent: s.absent,
            remark: s.remarks || '-'
        });
    });

    tableBody.appendChild(fragment);

    const avgPresenceText = studentsWithData > 0
        ? `${(totalPresencePct / studentsWithData).toFixed(0)}%`
        : '0%';
    document.getElementById('report-avg-presence').innerText = avgPresenceText;
    document.getElementById('report-avg-grade').innerText = '-';

    latestReportSummary = {
        totalStudents: monthData.students.length,
        avgGrade: '-',
        avgPresence: avgPresenceText
    };
}

function downloadPdfReport() {
    const jsPDFLib = window.jspdf && window.jspdf.jsPDF;
    const monthName = filterMonth.options[filterMonth.selectedIndex].text;
    const year = filterYear.value;
    const fileName = `Quran Learning Report - ${monthName} ${year}.pdf`;

    if (!jsPDFLib) {
        showToast('PDF library failed to load. Opening print dialog instead.', 'error');
        window.print();
        return;
    }

    btnDownload.disabled = true;
    const originalLabel = btnDownloadLabel.innerText;
    if (btnDownloadLabel) {
        btnDownloadLabel.innerHTML = '<span class="loader-inline1" aria-hidden="true"></span> Downloading...';
    }
    showToast('downloading....');

    try {
        const doc = new jsPDFLib({ orientation: 'landscape', unit: 'mm', format: 'a4' });

        doc.setFont('NotoNaskhArabic-Regular');
        doc.setFontSize(18);
        doc.setTextColor(216, 130, 18);
        doc.text(`Monthly Report - ${monthName} ${year}`, 14, 16);

        const cardY = 24;
        const cardH = 18;

        doc.setFillColor(255, 243, 224);
        doc.roundedRect(14, cardY, 90, cardH, 3, 3, 'F');
        doc.setFontSize(9); doc.setTextColor(136, 136, 136); doc.setFont('helvetica', 'normal');
        doc.text('Total Students', 18, cardY + 7);
        doc.setFontSize(14); doc.setTextColor(216, 130, 18); doc.setFont('helvetica', 'bold');
        doc.text(String(latestReportSummary.totalStudents), 18, cardY + 14);

        doc.setFillColor(232, 240, 254);
        doc.roundedRect(110, cardY, 85, cardH, 3, 3, 'F');
        doc.setFontSize(9); doc.setTextColor(25, 103, 210); doc.setFont('helvetica', 'normal');
        doc.text('Avg Grade', 114, cardY + 7);
        doc.setFontSize(14); doc.setFont('helvetica', 'bold');
        doc.text(String(latestReportSummary.avgGrade), 114, cardY + 14);

        doc.setFillColor(230, 244, 234);
        doc.roundedRect(201, cardY, 85, cardH, 3, 3, 'F');
        doc.setFontSize(9); doc.setTextColor(19, 115, 51); doc.setFont('helvetica', 'normal');
        doc.text('Avg Presence', 205, cardY + 7);
        doc.setFontSize(14); doc.setFont('helvetica', 'bold');
        doc.text(String(latestReportSummary.avgPresence), 205, cardY + 14);

        const head = [['Name', 'New (NW)', 'Revision (M)', 'Present (A)', 'Absent (AB)', 'Remarks']];
        const rows = latestReportRows.length > 0 ? latestReportRows : getRowsForPdf();
        const body = rows.map((r) => [r.name, r.newPages, r.rev, r.present, r.absent, r.remark || '-']);

        doc.autoTable({
            head,
            body,
            startY: cardY + cardH + 8,
            theme: 'grid',
            headStyles: { fillColor: [74, 144, 226], textColor: 255, fontStyle: 'bold', halign: 'center' },
            styles: { fontSize: 9, cellPadding: 3, halign: 'center' },
            columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
            didParseCell: (data) => {
                if (data.section === 'body' && data.column.index === 3) data.cell.styles.textColor = [22, 163, 74];
                if (data.section === 'body' && data.column.index === 4) data.cell.styles.textColor = [220, 38, 38];
                if (data.section === 'body' && (data.column.index === 0 || data.column.index === 5)) {
                    const text = String(data.cell.raw || '');
                    if (/[\u0600-\u06FF]/.test(text)) {
                        data.cell.styles.font = 'NotoNaskhArabic-Regular';
                    }
                }
            }
        });

        doc.save(fileName);
    } catch (err) {
        console.error(err);
        showToast('Could not generate PDF. Please try again.', 'error');
    } finally {
        btnDownload.disabled = false;
        btnDownloadLabel.innerText = originalLabel;
    }
}

function getRowsForPdf() {
    return Array.from(tableBody.querySelectorAll('tr')).map((tr) => {
        const cells = tr.querySelectorAll('td');
        return {
            name: cells[0]?.innerText.trim() || '-',
            newPages: cells[1]?.innerText.trim() || '',
            rev: cells[2]?.innerText.trim() || '',
            present: cells[3]?.innerText.trim() || '0',
            absent: cells[4]?.innerText.trim() || '0',
            remark: cells[5]?.innerText.trim() || '-'
        };
    });
}
