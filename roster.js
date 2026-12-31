// --- roster.js: จัดการข้อมูลบุคลากรสังกัด MARS จาก Google Sheets (Roster) ---

const ROSTER_SHEET_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vS-vZD57djEboAG1wlDYDcVQkK0p9xtLrbwv1LhMtfJRz7NJjsb0uHqq_y5UEgkS-9aZXwtpm-XqhD8/pub?gid=1568928342&single=true&output=csv";
const FALLBACK_BIO_IMG = "https://via.placeholder.com/400x533/1e293b/60a5fa?text=MARS+BIO";

let allMembers = [];
let currentFilter = 'ALL';

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('rosterSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', () => renderRoster());
    }

    document.querySelectorAll('.roster-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.roster-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter || 'ALL';
            renderRoster();
        });
    });

    loadRosterData();
});

function parseCSV(text) {
    const result = [];
    const rows = [];
    let currentRow = [];
    let currentField = '';
    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        const nextC = text[i + 1];

        if (insideQuotes) {
            if (c === '"') {
                if (nextC === '"') {
                    currentField += '"';
                    i++;
                } else {
                    insideQuotes = false;
                }
            } else {
                currentField += c;
            }
        } else {
            if (c === '"') {
                insideQuotes = true;
            } else if (c === ',') {
                currentRow.push(currentField.trim());
                currentField = '';
            } else if (c === '\r') {
                // ข้าม \r
            } else if (c === '\n') {
                currentRow.push(currentField.trim());
                rows.push(currentRow);
                currentRow = [];
                currentField = '';
            } else {
                currentField += c;
            }
        }
    }

    if (currentField !== '' || currentRow.length > 0) {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
    }

    if (rows.length === 0) return result;

    const headers = rows[0].map(h => h.replace(/^["']|["']$/g, '').trim());

    for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.length === 1 && row[0] === '') continue;
        const obj = {};
        for (let j = 0; j < headers.length; j++) {
            let val = row[j] !== undefined ? row[j] : '';
            val = val.replace(/^["']|["']$/g, '').trim();
            obj[headers[j]] = val;
        }
        result.push(obj);
    }
    return result;
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function normalizeRoleGroup(roleRaw) {
    const r = (roleRaw || '').trim().toUpperCase();
    if (r === 'LEADER' || r === 'BOSS' || r === 'HEAD') return 'LEADER';
    if (r === 'ADMIN') return 'ADMIN';
    return 'VJ';
}

function getRoleBadgeText(roleGroup) {
    if (roleGroup === 'LEADER') return '👑 ผู้บริหาร';
    if (roleGroup === 'ADMIN') return '🛡️ แอดมิน';
    return '⭐ VJ';
}

async function loadRosterData() {
    const content = document.getElementById('rosterContent');
    try {
        const res = await fetch(ROSTER_SHEET_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = await res.text();
        const raw = parseCSV(text);

        allMembers = raw
            .filter(item => (item.is_active || '').toUpperCase() === 'TRUE')
            .map(item => ({
                id: item.id || '',
                role_group: normalizeRoleGroup(item.role_group),
                position: item.position || '',
                name: item.name || 'ไม่ระบุชื่อ',
                bigo_id: item.bigo_id || '',
                bio_image_url: item.bio_image_url || '',
                profile_url: item.profile_url || '',
                sort_order: parseFloat(item.sort_order) || 9999
            }))
            .sort((a, b) => a.sort_order - b.sort_order);

        updateStats();
        renderRoster();
    } catch (err) {
        console.error('เกิดข้อผิดพลาดในการโหลดข้อมูลบุคลากร:', err);
        if (content) {
            content.innerHTML = `<div class="roster-empty">⚠️ โหลดข้อมูลบุคลากรไม่สำเร็จ กรุณาลองรีเฟรชหน้าใหม่อีกครั้ง</div>`;
        }
    }
}

function updateStats() {
    const leaderCount = allMembers.filter(m => m.role_group === 'LEADER').length;
    const adminCount = allMembers.filter(m => m.role_group === 'ADMIN').length;
    const vjCount = allMembers.filter(m => m.role_group === 'VJ').length;

    const totalEl = document.getElementById('statTotal');
    const leaderEl = document.getElementById('statLeader');
    const adminEl = document.getElementById('statAdmin');
    const vjEl = document.getElementById('statVj');

    if (totalEl) totalEl.innerText = allMembers.length;
    if (leaderEl) leaderEl.innerText = leaderCount;
    if (adminEl) adminEl.innerText = adminCount;
    if (vjEl) vjEl.innerText = vjCount;
}

function createMemberCardHtml(member) {
    const roleClass = member.role_group === 'LEADER'
        ? 'role-leader'
        : (member.role_group === 'ADMIN' ? 'role-admin' : 'role-vj');
    const badgeText = getRoleBadgeText(member.role_group);
    const imgSrc = member.bio_image_url || FALLBACK_BIO_IMG;
    const safeName = escapeHtml(member.name);
    const safePos = escapeHtml(member.position || (member.role_group === 'VJ' ? 'VJ สังกัด MARS' : 'ทีมงาน MARS'));
    const safeId = escapeHtml(member.bigo_id || '-');
    const safeImg = escapeHtml(imgSrc);
    const safeProfile = escapeHtml(member.profile_url || '');

    return `
        <div class="member-card ${roleClass}">
            <div class="member-bio-media" onclick="openBioLightbox('${safeImg}', '${safeName}')">
                <span class="role-badge">${badgeText}</span>
                <img src="${safeImg}" alt="${safeName}" loading="lazy" onerror="this.onerror=null; this.src='${FALLBACK_BIO_IMG}';">
            </div>
            <div class="member-info">
                <div class="member-name" title="${safeName}">${safeName}</div>
                <div class="member-position" title="${safePos}">${safePos}</div>
                <div class="member-id-row">
                    <span>ID: ${safeId}</span>
                    ${member.bigo_id ? `<button type="button" class="member-copy-btn" onclick="copyRosterId('${safeId}')" title="คัดลอก Bigo ID">📋</button>` : ''}
                </div>
                ${member.profile_url
            ? `<a href="${safeProfile}" target="_blank" rel="noopener noreferrer" class="member-action-btn">🔗 ไปหน้า Bio / กดติดตาม</a>`
            : `<span class="member-action-btn" style="background:#334155; cursor:default;">ยังไม่มีลิงก์โปรไฟล์</span>`
        }
            </div>
        </div>
    `;
}

function renderSection(title, titleClass, items) {
    if (!items || items.length === 0) return '';
    return `
        <section class="roster-section">
            <h2 class="roster-section-title ${titleClass}">${title} (${items.length})</h2>
            <div class="roster-grid">
                ${items.map(createMemberCardHtml).join('')}
            </div>
        </section>
    `;
}

function renderRoster() {
    const content = document.getElementById('rosterContent');
    if (!content) return;

    const searchInput = document.getElementById('rosterSearchInput');
    const keyword = searchInput ? searchInput.value.toLowerCase().trim() : '';

    const filtered = allMembers.filter(m => {
        const matchRole = currentFilter === 'ALL' || m.role_group === currentFilter;
        if (!matchRole) return false;
        if (!keyword) return true;
        return (
            m.name.toLowerCase().includes(keyword) ||
            m.position.toLowerCase().includes(keyword) ||
            m.bigo_id.toLowerCase().includes(keyword)
        );
    });

    if (filtered.length === 0) {
        content.innerHTML = `<div class="roster-empty">📌 ยังไม่พบข้อมูลบุคลากรที่ตรงกับเงื่อนไข</div>`;
        return;
    }

    const leaders = filtered.filter(m => m.role_group === 'LEADER');
    const admins = filtered.filter(m => m.role_group === 'ADMIN');
    const vjs = filtered.filter(m => m.role_group === 'VJ');

    let html = '';
    html += renderSection('👑 ผู้บริหาร / หัวหน้าสังกัด', 'leader-title', leaders);
    html += renderSection('🛡️ แอดมินประจำสังกัด', 'admin-title', admins);
    html += renderSection('⭐ VJ ในสังกัด MARS', '', vjs);

    content.innerHTML = html;
}

window.copyRosterId = function (id) {
    if (!id || id === '-') return;
    navigator.clipboard.writeText(id).then(() => {
        alert('คัดลอก Bigo ID เรียบร้อยแล้ว: ' + id);
    }).catch(err => console.error('Failed to copy:', err));
};

window.openBioLightbox = function (imgUrl, name) {
    const lightbox = document.getElementById('bioLightbox');
    const img = document.getElementById('bioLightboxImg');
    const caption = document.getElementById('bioLightboxCaption');
    if (lightbox && img) {
        img.src = imgUrl || FALLBACK_BIO_IMG;
        if (caption) caption.innerText = name || '';
        lightbox.classList.add('active');
    }
};

window.closeBioLightbox = function () {
    const lightbox = document.getElementById('bioLightbox');
    if (lightbox) {
        lightbox.classList.remove('active');
    }
};