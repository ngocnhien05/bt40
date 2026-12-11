/* ===== ClinicCare - thongke.js: Giao diện 3 - Thống kê & Lịch khám sắp tới ===== */

renderLayout("g3");

/* ---------- Thẻ số liệu ---------- */
function renderStats(list) {
    const count = status => list.filter(a => a.status === status).length;
    document.getElementById("stat-total").textContent = list.length;
    document.getElementById("stat-pending").textContent = count(STATUS.PENDING);
    document.getElementById("stat-confirmed").textContent = count(STATUS.CONFIRMED);
    document.getElementById("stat-cancelled").textContent = count(STATUS.CANCELLED);
}

/* ---------- Biểu đồ cột ngang theo khoa ---------- */
function renderDeptChart(list) {
    const active = list.filter(a => a.status !== STATUS.CANCELLED);
    const counts = DEPARTMENTS.map(d => ({ name: d, total: active.filter(a => a.department === d).length }));
    const max = Math.max(1, ...counts.map(c => c.total));

    document.getElementById("dept-chart").innerHTML = counts.map(c => `
        <div class="bar-row">
            <span class="bar-name">${c.name}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${(c.total / max) * 100}%"></div></div>
            <b class="bar-value">${c.total}</b>
        </div>`).join("") +
        '<p class="hint">Không tính các lịch hẹn đã hủy.</p>';
}

/* ---------- Tỉ lệ buổi sáng / buổi chiều ---------- */
function renderSession(list) {
    const active = list.filter(a => a.status !== STATUS.CANCELLED);
    const morning = active.filter(a => a.time < "12:00").length;
    const afternoon = active.length - morning;
    const pMorning = active.length ? Math.round((morning / active.length) * 100) : 50;

    document.getElementById("session-bar").innerHTML = `
        <div class="morning" style="width:${pMorning}%"></div>
        <div class="afternoon" style="width:${100 - pMorning}%"></div>`;
    document.getElementById("session-legend").innerHTML = `
        <span><i class="dot morning"></i>Sáng: ${morning} lịch</span>
        <span><i class="dot afternoon"></i>Chiều: ${afternoon} lịch</span>`;
}

/* ---------- Lịch khám trong 7 ngày tới (nhóm theo ngày) ---------- */
function renderUpcoming(list) {
    const today = todayISO();
    const limit = new Date();
    limit.setDate(limit.getDate() + 7);
    const limitISO = limit.getFullYear() + "-" +
        String(limit.getMonth() + 1).padStart(2, "0") + "-" +
        String(limit.getDate()).padStart(2, "0");

    const upcoming = list
        .filter(a => a.status !== STATUS.CANCELLED && a.date >= today && a.date <= limitISO)
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    const box = document.getElementById("upcoming");
    if (upcoming.length === 0) {
        box.innerHTML = '<p class="hint">Không có lịch khám nào trong 7 ngày tới.</p>';
        return;
    }

    // Gom nhóm theo ngày
    const groups = {};
    upcoming.forEach(a => {
        if (!groups[a.date]) groups[a.date] = [];
        groups[a.date].push(a);
    });

    box.innerHTML = Object.keys(groups).map(date => `
        <div class="day-group">
            <h3>${date === today ? "Hôm nay" : dayName(date)}, ${formatDate(date)} <small>(${groups[date].length} lịch)</small></h3>
            ${groups[date].map(a => `
                <div class="up-item">
                    <span class="up-time">${a.time}</span>
                    <div class="up-info">
                        <b>${escapeHTML(a.name)}</b>
                        <span>${a.phone} · Khoa ${a.department}</span>
                    </div>
                    <span class="badge ${statusClass(a.status)}">${a.status}</span>
                </div>`).join("")}
        </div>`).join("");
}

function dayName(isoDate) {
    const names = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
    return names[new Date(isoDate + "T00:00:00").getDay()];
}

/* ---------- Xuất danh sách ra file CSV (mở được bằng Excel) ---------- */
function exportCSV() {
    const list = getAppointments();
    if (list.length === 0) {
        showModal({ type: "warning", title: "Chưa có dữ liệu", html: "Chưa có lịch hẹn nào để xuất file." });
        return;
    }
    const header = ["Mã lịch hẹn", "Họ tên", "Số điện thoại", "Email", "Khoa", "Ngày khám", "Giờ khám", "Triệu chứng", "Trạng thái"];
    const rows = list.map(a => [a.code, a.name, a.phone, a.email, a.department, formatDate(a.date), a.time, a.symptoms, a.status]);
    const csv = [header, ...rows]
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\r\n");

    // "﻿" giúp Excel hiển thị đúng tiếng Việt
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `lich-hen-${todayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
}

/* ---------- Khởi tạo ---------- */
function renderAll() {
    const list = getAppointments();
    renderStats(list);
    renderDeptChart(list);
    renderSession(list);
    renderUpcoming(list);
}

document.getElementById("btn-export").addEventListener("click", exportCSV);
window.addEventListener("storage", renderAll);
renderAll();
