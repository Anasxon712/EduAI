/* ============================================
   O'ZGARUVCHILAR
   ============================================ */

let curUser = null;      // Hozirgi foydalanuvchi ismi
let userType = null;      // 'teacher' yoki 'student'
let curTab = 'teacher';   // Login sahifasidagi aktiv tab
let selFile = null;       // Tanlangan vazifa fayli
let subFile = null;       // Tanlangan topshiriq fayli
let subTid = null;        // Topshirilayotgan vazifa ID si
let editTid = null;       // Tahrirlanayotgan vazifa ID si


/* ============================================
   YORDAMCHI FUNKSIYALAR
   ============================================ */

// Elementni ID bo'yicha olish
function $(id) {
    return document.getElementById(id);
}

// XSS himoyasi — matnni HTML entity ga aylantirish
function esc(s) {
    if (!s) return '';
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
}

// Kechikish
function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
}

// ISO sanani o'qishga qulay formatga o'girish
function fmtD(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('uz-UZ', {
        day: 'numeric', month: 'short', year: 'numeric'
    }) + ' ' + d.toLocaleTimeString('uz-UZ', {
        hour: '2-digit', minute: '2-digit'
    });
}

// Baytlarni KB/MB ga o'girish
function fmtS(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(1) + ' MB';
}

// Bahoga mos matn
function gLbl(g) {
    if (g >= 5) return "A'lo";
    if (g >= 4) return "Yaxshi";
    if (g >= 3) return "Qoniqarli";
    return "Qoniqarsiz";
}

// Bahoga mos CSS klass
function gCls(g) {
    return 'grd-' + Math.max(0, Math.min(5, Math.round(g)));
}

// Fayl turiga mos ma'lumotlar
function tpInfo(t) {
    const m = {
        mp3:  { icon: 'fa-headphones', l: 'MP3',  c: 'fb-mp3' },
        mp4:  { icon: 'fa-video',      l: 'MP4',  c: 'fb-mp4' },
        img:  { icon: 'fa-image',      l: 'Rasm', c: 'fb-img' },
        file: { icon: 'fa-file',       l: 'Fayl', c: 'fb-file' },
        link: { icon: 'fa-link',       l: 'Link', c: 'fb-file' }
    };
    return m[t] || m.file;
}


/* ============================================
   MA'LUMOTLAR BAZASI (localStorage)
   ============================================ */

// Bazani o'qish, bo'sh bo'lsa standart qiymat qaytarish
function getDB() {
    try {
        const d = localStorage.getItem('eduDB');
        if (d) return JSON.parse(d);
    } catch (e) {}

    const def = {
        teacher: { name: "O'qituvchi", password: "123", avatar: "" },
        tasks: [],
        submissions: []
    };
    localStorage.setItem('eduDB', JSON.stringify(def));
    return def;
}

// Bazani saqlash
function saveDB(d) {
    try {
        localStorage.setItem('eduDB', JSON.stringify(d));
    } catch (e) {
        toast("Xotira to'ldi!", "err");
    }
}


/* ============================================
   XABARNOMALAR (Toast)
   ============================================ */

function toast(msg, type = 'ok') {
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    const ic = type === 'ok' ? 'check-circle' : 'exclamation-circle';
    t.innerHTML = `<i class="fas fa-${ic}"></i><span>${msg}</span>`;
    $('toastBox').appendChild(t);

    setTimeout(() => t.classList.add('show'), 10);
    setTimeout(() => {
        t.classList.remove('show');
        setTimeout(() => t.remove(), 350);
    }, 3200);
}


/* ============================================
   QORONG'I REJIM
   ============================================ */

function togDark() {
    document.documentElement.classList.toggle('dark');
    localStorage.setItem(
        'eduDk',
        document.documentElement.classList.contains('dark') ? '1' : '0'
    );
}

// Sahifa yuklanganda so'nggi rejimni tiklash {
    if (localStorage.getItem('eduDk') === '1') {
        document.documentElement.classList.add('dark');
    };


/* ============================================
   LOGIN SAHIFA
   ============================================ */

// O'qituvchi / Talaba tabini almashtirish
function switchTab(t) {
    curTab = t;
    document.querySelectorAll('.tab-b').forEach(b => {
        b.classList.toggle('on', b.dataset.tab === t);
    });
    $('teacherForm').classList.toggle('hidden', t !== 'teacher');
    $('studentForm').classList.toggle('hidden', t !== 'student');
}

// Parolni ko'rsatish / yashirish
function togglePw(id, btn) {
    const i = $(id);
    const p = i.type === 'password';
    i.type = p ? 'text' : 'password';
    btn.innerHTML = `<i class="fas fa-eye${p ? '-slash' : ''}"></i>`;
}

// Kirish tugmasi
function handleLogin() {
    if (curTab === 'teacher') {
        const n = $('tName').value.trim();
        const p = $('tPass').value.trim();

        if (!n) { toast('Ismni kiriting', 'err'); return; }
        if (!p) { toast('Parolni kiriting', 'err'); return; }

        const db = getDB();
        if (p !== db.teacher.password) {
            toast("Parol noto'g'ri", 'err');
            return;
        }

        db.teacher.name = n;
        saveDB(db);
        curUser = n;
        userType = 'teacher';

        $('loginPage').classList.add('hidden');
        $('teacherPanel').classList.remove('hidden');
        updTSide();
        tSec('tasks');
        toast(`Xush kelibsiz, ${n}!`);

    } else {
        const n = $('sName').value.trim();
        if (!n || n.length < 2) {
            toast("Ismni to'g'ri kiriting", 'err');
            return;
        }

        curUser = n;
        userType = 'student';

        $('loginPage').classList.add('hidden');
        $('studentPanel').classList.remove('hidden');
        updSSide();
        sSec('tasks');
        toast(`Xush kelibsiz, ${n}!`);
    }
}

// Chiqish
function logout() {
    curUser = null;
    userType = null;
    $('teacherPanel').classList.add('hidden');
    $('studentPanel').classList.add('hidden');
    $('loginPage').classList.remove('hidden');
}


/* ============================================
   YON PANEL (Sidebar) BOSQICHLARI
   ============================================ */

// O'qituvchi yon panelidagi foydalanuvchi ma'lumotini yangilash
function updTSide() {
    const db = getDB();
    const t = db.teacher;
    const avatarHtml = t.avatar
        ? `<img src="${t.avatar}" style="width:32px;height:32px;border-radius:50%;object-fit:cover">`
        : t.name.charAt(0).toUpperCase();

    $('tSideUser').innerHTML = `
        <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
             style="background:rgba(255,255,255,0.1);color:var(--side-act)">
            ${avatarHtml}
        </div>
        <div>
            <div class="text-xs font-bold" style="color:var(--side-act)">${esc(t.name)}</div>
        </div>
    `;
}

// Talaba yon panelidagi foydalanuvchi ma'lumotini yangilash
function updSSide() {
    $('sSideUser').innerHTML = `
        <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black"
             style="background:rgba(255,255,255,0.1);color:var(--side-act)">
            ${curUser.charAt(0).toUpperCase()}
        </div>
        <div>
            <div class="text-xs font-bold" style="color:var(--side-act)">${esc(curUser)}</div>
        </div>
    `;
}

// Mobil qurilmalarda yon panelni ochish
function openSb() {
    const sb = userType === 'teacher' ? $('tSidebar') : $('sSidebar');
    const ov = userType === 'teacher' ? $('tOv') : $('sOv');
    sb.classList.add('open');
    ov.classList.remove('hidden');
}

// Yon panelni yopish
function closeSb() {
    $('tSidebar').classList.remove('open');
    $('sSidebar').classList.remove('open');
    $('tOv').classList.add('hidden');
    $('sOv').classList.add('hidden');
}

// Modal oynani yopish
function closeM(id) {
    $(id).classList.add('hidden');
}


/* ============================================
   O'QITUVCHI: BO'LIMLAR ALMASHTIRISH
   ============================================ */

const tSections = {
    tasks: 'tTasks',
    results: 'tResults',
    settings: 'tSettings'
};

const tTitles = {
    tasks: 'Vazifalar',
    results: 'Natijalar',
    settings: 'Sozlamalar'
};

function tSec(s) {
    // Barcha bo'limlarni yashirish
    Object.values(tSections).forEach(id => {
        if ($(id)) $(id).classList.add('hidden');
    });

    // Kerakli bo'limni ko'rsatish
    $(tSections[s]).classList.remove('hidden');
    $('tTitle').textContent = tTitles[s];

    // Yon panel aktiv elementini yangilash
    document.querySelectorAll('#tSidebar .nav-item').forEach(n => {
        n.classList.toggle('active', n.dataset.sec === s);
    });

    closeSb();

    // Bo'lim kontentini chizish
    if (s === 'tasks') renderTasks();
    else if (s === 'results') renderRes();
    else if (s === 'settings') renderSett();
}


/* ============================================
   O'QITUVCHI: VAZIFALAR RO'YXATI
   ============================================ */

function renderTasks() {
    const db = getDB();
    const tasks = db.tasks;
    const subs = db.submissions;

    // Statistika
    const total = tasks.length;
    const submitted = subs.length;
    const uniqueStudents = [...new Set(subs.map(s => s.studentName))].length;
    const graded = subs.filter(s => s.aiResult);
    const avgG = graded.length
        ? Math.round(graded.reduce((a, s) => a + s.aiResult.grade, 0) / graded.length)
        : '—';

    let html = `
        <!-- Statistika kartochkalari -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
            <div class="crd" style="background:linear-gradient(135deg,var(--pri),#0e6bc5);color:#fff">
                <p class="text-[11px] font-bold opacity-80">Jami vazifalar</p>
                <p class="text-2xl font-black mt-1">${total}</p>
            </div>
            <div class="crd" style="background:linear-gradient(135deg,var(--ok),#34d399);color:#fff">
                <p class="text-[11px] font-bold opacity-80">Topshirilgan</p>
                <p class="text-2xl font-black mt-1">${submitted}</p>
            </div>
            <div class="crd" style="background:linear-gradient(135deg,#8b5cf6,#a78bfa);color:#fff">
                <p class="text-[11px] font-bold opacity-80">Talabalar</p>
                <p class="text-2xl font-black mt-1">${uniqueStudents}</p>
            </div>
            <div class="crd" style="background:linear-gradient(135deg,var(--warn),#fbbf24);color:#fff">
                <p class="text-[11px] font-bold opacity-80">O'rtacha baho</p>
                <p class="text-2xl font-black mt-1">${avgG}</p>
            </div>
        </div>

        <!-- Qidiruv va yangi vazifa tugmasi -->
        <div class="flex flex-col sm:flex-row gap-3 mb-4">
            <div class="relative flex-1">
                <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2"
                   style="color:var(--muted);font-size:13px"></i>
                <input id="tSearch" class="inp" style="padding-left:36px"
                       placeholder="Qidirish..." oninput="filterTasks()">
            </div>
            <button class="btn-p" onclick="openTM()">
                <i class="fas fa-plus"></i> Yangi vazifa
            </button>
        </div>

        <div id="taskList"></div>
    `;

    $('tTasks').innerHTML = html;
    filterTasks();
}

// Qidiruv bo'yicha filtrlash
function filterTasks() {
    const db = getDB();
    const q = $('tSearch').value.toLowerCase();

    let filtered = db.tasks.filter(t => {
        if (q && !t.name.toLowerCase().includes(q)) return false;
        return true;
    }).reverse();

    if (!filtered.length) {
        $('taskList').innerHTML = `
            <div class="crd text-center py-12">
                <p class="font-bold text-sm" style="color:var(--muted)">Vazifalar topilmadi</p>
            </div>
        `;
        return;
    }

    let h = '';
    filtered.forEach(t => {
        const ti = tpInfo(t.type);
        const subs = db.submissions.filter(s => s.taskId === t.id);

        h += `
            <div class="crd mb-3 fade-in">
                <div class="flex flex-col sm:flex-row sm:items-start gap-3">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 flex-wrap mb-1">
                            <h4 class="font-extrabold text-sm">${esc(t.name)}</h4>
                            <span class="fbadge ${ti.c}">
                                <i class="fas ${ti.icon}"></i>${ti.l}
                            </span>
                        </div>
                        ${t.description
                            ? `<p class="text-xs mb-1.5" style="color:var(--txt2)">${esc(t.description)}</p>`
                            : ''}
                        <p class="text-[11px]" style="color:var(--muted)">
                            ${fmtD(t.createdAt)} · ${subs.length} topshiriq
                        </p>
                    </div>
                    <div class="flex items-center gap-2 flex-shrink-0">
                        <a href="${t.fileData}" download="${esc(t.fileName)}"
                           class="btn-n" title="Yuklab olish">
                            <i class="fas fa-download"></i>
                        </a>
                        <button class="btn-s" onclick="prevTask('${t.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-g" onclick="openEdit('${t.id}')">
                            <i class="fas fa-pen"></i>
                        </button>
                        <button class="btn-d" onclick="delTask('${t.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });

    $('taskList').innerHTML = h;
}


/* ============================================
   O'QITUVCHI: YANGI VAZIFA YARATISH
   ============================================ */

function openTM() {
    selFile = null;
    $('mTName').value = '';
    $('mTDesc').value = '';
    $('mFile').value = '';
    $('fLabel').textContent = 'Maks 2MB';
    $('taskModal').classList.remove('hidden');
}

// Faylni tashlash (drag & drop)
function hDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dov');
    if (e.dataTransfer.files[0]) procFile(e.dataTransfer.files[0]);
}

// Faylni tanlash (input)
function onFSel(inp) {
    if (inp.files[0]) procFile(inp.files[0]);
}

// Faylni Base64 ga o'girish
function procFile(f) {
    if (f.size > 2 * 1024 * 1024) {
        toast('Fayl hajmi 2MB dan oshmasligi kerak', 'err');
        return;
    }
    const r = new FileReader();
    r.onload = e => {
        selFile = { data: e.target.result, name: f.name, size: f.size };
        $('fLabel').textContent = f.name + ' (' + fmtS(f.size) + ')';
    };
    r.readAsDataURL(f);
}

// Vazifani saqlash
function saveTask() {
    const name = $('mTName').value.trim();
    if (!name) { toast('Vazifa nomini kiriting', 'err'); return; }
    if (!selFile) { toast('Faylni tanlang', 'err'); return; }

    const db = getDB();
    const newTask = {
        id: 't_' + Date.now(),
        name: name,
        description: $('mTDesc').value.trim(),
        type: 'file',
        fileData: selFile.data,
        fileName: selFile.name,
        fileSize: selFile.size,
        createdAt: new Date().toISOString()
    };

    db.tasks.push(newTask);

    try {
        saveDB(db);
    } catch (e) {
        db.tasks.pop();
        return;
    }

    closeM('taskModal');
    renderTasks();
    toast('Vazifa yaratildi!');
}


/* ============================================
   O'QITUVCHI: VAZIFA TAHRIRLASH VA O'CHIRISH
   ============================================ */

function delTask(id) {
    if (!confirm("O'chirishni tasdiqlaysizmi?")) return;
    const db = getDB();
    db.tasks = db.tasks.filter(t => t.id !== id);
    db.submissions = db.submissions.filter(s => s.taskId !== id);
    saveDB(db);
    renderTasks();
    toast("O'chirildi");
}

function openEdit(id) {
    editTid = id;
    const t = getDB().tasks.find(x => x.id === id);
    if (!t) return;
    $('eTName').value = t.name;
    $('eTDesc').value = t.description || '';
    $('editModal').classList.remove('hidden');
}

function saveEdit() {
    const db = getDB();
    const t = db.tasks.find(x => x.id === editTid);
    if (!t) return;

    const n = $('eTName').value.trim();
    if (!n) { toast("Nom bo'sh bo'lmasligi kerak", 'err'); return; }

    t.name = n;
    t.description = $('eTDesc').value.trim();
    saveDB(db);
    closeM('editModal');
    renderTasks();
    toast('Yangilandi!');
}


/* ============================================
   O'QITUVCHI: VAZIFANI KO'RISH (Preview)
   ============================================ */

function prevTask(id) {
    const t = getDB().tasks.find(x => x.id === id);
    if (!t) return;

    const ti = tpInfo(t.type);
    let c = `
        <div class="flex items-center justify-between mb-4">
            <h4 class="font-extrabold" style="color:var(--pri)">${esc(t.name)}</h4>
            <span class="fbadge ${ti.c}">
                <i class="fas ${ti.icon}"></i>${ti.l}
            </span>
        </div>
    `;

    if (t.description) {
        c += `<p class="text-sm mb-3" style="color:var(--txt2)">${esc(t.description)}</p>`;
    }

    // Fayl turiga qarab kontent chizish
    if (t.type === 'link') {
        c += `<a href="${esc(t.link)}" target="_blank" class="text-sm font-bold"
              style="color:var(--pri)">${esc(t.link)}</a>`;
    } else if (t.type === 'mp3') {
        c += `<audio controls src="${t.fileData}" style="width:100%"></audio>`;
    } else if (t.type === 'mp4') {
        c += `<video controls src="${t.fileData}"
              style="width:100%;border-radius:8px;max-height:300px"></video>`;
    } else if (t.type === 'img') {
        c += `<img src="${t.fileData}"
              style="width:100%;border-radius:8px;max-height:400px;object-fit:contain" alt="Rasm">`;
    } else {
        c += `
            <div class="p-3 rounded-lg" style="background:var(--bg)">
                <p class="font-bold">${esc(t.fileName)}</p>
                <p class="text-xs">${fmtS(t.fileSize)}</p>
            </div>
        `;
    }

    $('prevContent').innerHTML = c;
    $('prevModal').classList.remove('hidden');
}


/* ============================================
   O'QITUVCHI: NATIJALAR JADVALI
   ============================================ */

function renderRes() {
    const db = getDB();
    const subs = db.submissions;

    if (!subs.length) {
        $('tResults').innerHTML = `
            <div class="crd text-center py-12">
                <p class="font-bold text-sm" style="color:var(--muted)">Topshiriqlar yo'q</p>
            </div>
        `;
        return;
    }

    let html = `
        <div class="crd" style="padding:0;overflow:hidden">
            <table class="res-table">
                <thead>
                    <tr>
                        <th>Talaba</th>
                        <th>Vazifa</th>
                        <th>Baho</th>
                        <th>Amallar</th>
                    </tr>
                </thead>
                <tbody>
    `;

    subs.slice().reverse().forEach(s => {
        const t = db.tasks.find(x => x.id === s.taskId);
        const r = s.aiResult;
        const g = r ? Math.round(r.grade) : 0;

        html += `
            <tr>
                <td>
                    <div class="flex items-center gap-2">
                        <div style="width:30px;height:30px;background:var(--pri-l);
                                    border-radius:50%;display:flex;align-items:center;
                                    justify-content:center;color:var(--pri);
                                    font-weight:bold;font-size:12px">
                            ${s.studentName[0]}
                        </div>
                        <span class="font-bold text-sm">${esc(s.studentName)}</span>
                    </div>
                </td>
                <td>
                    <p class="font-bold text-xs">
                        ${t ? esc(t.name) : "O'chirilgan"}
                    </p>
                </td>
                <td>
                    <div style="display:flex;align-items:center;justify-content:center;gap:5px">
                        ${r
                            ? `<div class="grd-b ${gCls(g)}"
                                    style="width:35px;height:35px;font-size:16px;border-radius:8px">
                                    ${g}
                               </div>`
                            : '<span class="text-xs" style="color:var(--warn)">Tekshirilmoqda</span>'}
                    </div>
                </td>
                <td style="text-align:center">
                    ${r ? `<button class="btn-n" onclick="viewAIRes('${s.id}')">
                        <i class="fas fa-list-check"></i>
                    </button>` : ''}
                </td>
            </tr>
        `;
    });

    $('tResults').innerHTML = html + '</tbody></table></div>';
}


/* ============================================
   O'QITUVCHI: SOZLAMALAR
   ============================================ */

function renderSett() {
    const db = getDB();
    const t = db.teacher;

    const avatarHtml = t.avatar
        ? `<img src="${t.avatar}" class="avatar">`
        : `<div class="avatar-ph">${t.name[0]}</div>`;

    const rmBtnHtml = t.avatar
        ? `<button class="text-xs mt-2 block bg-transparent border-none cursor-pointer font-bold"
                   style="color:var(--err)" onclick="rmAvatar()">O'chirish</button>`
        : '';

    $('tSettings').innerHTML = `
        <div class="max-w-lg mx-auto space-y-4">

            <!-- Profil rasmi -->
            <div class="crd">
                <h4 class="font-extrabold mb-4 text-sm">Profil</h4>
                <div class="flex items-center gap-5">
                    ${avatarHtml}
                    <div>
                        <label class="btn-p text-xs py-2 px-3 cursor-pointer">
                            <i class="fas fa-camera"></i> O'zgartirish
                            <input type="file" accept="image/*" class="hidden"
                                   onchange="uplAvatar(this)">
                        </label>
                        ${rmBtnHtml}
                    </div>
                </div>
            </div>

            <!-- Ismni o'zgartirish -->
            <div class="crd">
                <h4 class="font-extrabold mb-4 text-sm">Ma'lumotlar</h4>
                <input id="setName" class="inp" value="${esc(t.name)}">
                <button class="btn-p mt-3" onclick="saveName()">Saqlash</button>
            </div>

            <!-- Barchasini o'chirish -->
            <div class="crd">
                <button class="btn-d w-full" onclick="clearAll()">
                    <i class="fas fa-exclamation-triangle"></i> Barchasini o'chirish
                </button>
            </div>
        </div>
    `;
}

// Avatar yuklash
function uplAvatar(inp) {
    const f = inp.files[0];
    if (!f) return;
    if (f.size > 512 * 1024) {
        toast('Rasm hajmi 512KB dan oshmasligi kerak', 'err');
        return;
    }
    const r = new FileReader();
    r.onload = e => {
        const db = getDB();
        db.teacher.avatar = e.target.result;
        saveDB(db);
        renderSett();
        updTSide();
    };
    r.readAsDataURL(f);
}

// Avatar o'chirish
function rmAvatar() {
    const db = getDB();
    db.teacher.avatar = '';
    saveDB(db);
    renderSett();
    updTSide();
}

// Ismni saqlash
function saveName() {
    const n = $('setName').value.trim();
    if (!n) return;
    const db = getDB();
    db.teacher.name = n;
    saveDB(db);
    curUser = n;
    updTSide();
    toast('Saqlandi!');
}

// Barcha ma'lumotlarni o'chirish
function clearAll() {
    if (!confirm("Barchasini o'chirishni tasdiqlaysizmi?")) return;
    localStorage.removeItem('eduDB');
    location.reload();
}


/* ============================================
   TALABA: BO'LIMLAR ALMASHTIRISH
   ============================================ */

function sSec(s) {
    ['sTasks', 'sMysubs'].forEach(id => $(id).classList.add('hidden'));
    $(s === 'tasks' ? 'sTasks' : 'sMysubs').classList.remove('hidden');

    $('sTitle').textContent = s === 'tasks' ? 'Vazifalar' : "Topshiriqlarim";

    document.querySelectorAll('#sSidebar .nav-item').forEach(n => {
        n.classList.toggle('active', n.dataset.sec === s);
    });

    closeSb();

    if (s === 'tasks') renderSTasks();
    else renderMySubs();
}


/* ============================================
   TALABA: VAZIFALAR RO'YXATI
   ============================================ */

function renderSTasks() {
    const db = getDB();
    const tasks = db.tasks;

    if (!tasks.length) {
        $('sTasks').innerHTML = `
            <div class="crd text-center py-12">
                <p class="font-bold text-sm" style="color:var(--muted)">Vazifalar yo'q</p>
            </div>
        `;
        return;
    }

    let h = '<div class="space-y-3">';

    tasks.slice().reverse().forEach(t => {
        const ti = tpInfo(t.type);
        const subbed = db.submissions.some(
            s => s.taskId === t.id && s.studentName === curUser
        );
        const mySub = db.submissions.find(
            s => s.taskId === t.id && s.studentName === curUser
        );

        // Topshirilganlik belgisi
        let badge = '';
        if (subbed) {
            if (mySub && mySub.aiResult) {
                badge = `<span class="fbadge" style="background:var(--ok);color:#fff">
                    <i class="fas fa-check"></i> ${Math.round(mySub.aiResult.grade)}
                </span>`;
            } else {
                badge = `<span class="fbadge" style="background:#fef3c7;color:#92400e">
                    <i class="fas fa-clock"></i> Jarayonda
                </span>`;
            }
        }

        // Fayl kontenti
        let content = '';
        if (t.type === 'link') {
            content = `<a href="${esc(t.link)}" target="_blank" class="text-xs font-bold"
                            style="color:var(--pri)">${esc(t.link)}</a>`;
        } else if (t.type === 'mp3') {
            content = `<audio controls src="${t.fileData}" style="width:100%"></audio>`;
        } else if (t.type === 'mp4') {
            content = `<video controls src="${t.fileData}"
                       style="width:100%;border-radius:8px;max-height:220px"></video>`;
        } else if (t.type === 'img') {
            content = `<img src="${t.fileData}"
                       style="width:100%;border-radius:8px;max-height:300px;object-fit:contain">`;
        } else {
            content = `
                <div class="flex items-center gap-2">
                    <i class="fas fa-file" style="color:var(--pri)"></i>
                    <span class="text-xs font-bold">${esc(t.fileName)}</span>
                    <span class="text-[11px]" style="color:var(--muted)">(${fmtS(t.fileSize)})</span>
                </div>
            `;
        }

        // Topshirish tugmasi (faqat topshirmagan bo'lsa)
        let subBtn = '';
        if (!subbed) {
            subBtn = `
                <button class="btn-p w-full mt-3 text-xs"
                        onclick="openSub('${t.id}','${esc(t.name).replace(/'/g, "\\'")}')">
                    <i class="fas fa-paper-plane"></i> Topshirish
                </button>
            `;
        }

        h += `
            <div class="crd fade-in">
                <div class="flex items-center gap-2 mb-2 flex-wrap">
                    <h4 class="font-extrabold text-sm">${esc(t.name)}</h4>
                    <span class="fbadge ${ti.c}">
                        <i class="fas ${ti.icon}"></i>${ti.l}
                    </span>
                    ${badge}
                </div>
                ${t.description
                    ? `<p class="text-xs mb-2" style="color:var(--txt2)">${esc(t.description)}</p>`
                    : ''}
                <div class="p-3 rounded-lg mb-3" style="background:var(--bg)">
                    ${content}
                </div>
                <div class="flex gap-2 mt-3">
                    <a href="${t.fileData}" download="${esc(t.fileName)}"
                       class="btn-p text-xs flex-1 justify-center" style="text-decoration:none">
                        <i class="fas fa-download"></i> Yuklab olish
                    </a>
                    <button class="btn-s text-xs flex-1 justify-center"
                            onclick="prevTask('${t.id}')">
                        <i class="fas fa-eye"></i> Ko'rish
                    </button>
                </div>
                ${subBtn}
            </div>
        `;
    });

    $('sTasks').innerHTML = h + '</div>';
}


/* ============================================
   TALABA: TOPSHIRIQLARIM
   ============================================ */

function renderMySubs() {
    const db = getDB();
    const my = db.submissions
        .filter(s => s.studentName === curUser)
        .reverse();

    if (!my.length) {
        $('sMysubs').innerHTML = `
            <div class="crd text-center py-12">
                <p class="font-bold text-sm" style="color:var(--muted)">Topshiriqlar yo'q</p>
            </div>
        `;
        return;
    }

    let h = '<div class="space-y-3">';

    my.forEach(s => {
        const t = db.tasks.find(x => x.id === s.taskId);
        const r = s.aiResult;
        const g = r ? Math.round(r.grade) : 0;

        const gradeHtml = r
            ? `<div class="grd-b ${gCls(g)}"
                    style="width:40px;height:40px;font-size:18px;border-radius:10px">
                    ${g}
               </div>`
            : '';

        const feedbackHtml = r
            ? `<div class="p-3 rounded-lg mt-2" style="background:var(--bg)">
                    <p class="text-xs">${esc(r.feedback)}</p>
               </div>`
            : '';

        h += `
            <div class="crd res-card fade-in">
                <div class="flex items-center justify-between mb-2">
                    <div>
                        <p class="font-extrabold text-sm">${esc(s.customName || s.fileName)}</p>
                        <p class="text-[11px]" style="color:var(--muted)">
                            ${t ? esc(t.name) : '?'} · ${fmtD(s.submittedAt)}
                        </p>
                    </div>
                    <div class="flex items-center gap-2">
                        ${gradeHtml}
                    </div>
                </div>
                ${feedbackHtml}
            </div>
        `;
    });

    $('sMysubs').innerHTML = h + '</div>';
}


/* ============================================
   TALABA: TOPSHIRISH
   ============================================ */

// Topshirish modallarini ochish
function openSub(tid, tname) {
    subTid = tid;
    subFile = null;
    $('subName').value = '';
    $('subOrigName').textContent = tname;
    $('subFile').value = '';
    $('subFLabel').textContent = 'Har qanday fayl, maks 2MB';
    $('subBtn').disabled = true;
    $('subModal').classList.remove('hidden');
}

// Faylni tashlash
function hSubDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('dov');
    if (e.dataTransfer.files[0]) procSubF(e.dataTransfer.files[0]);
}

// Faylni tanlash
function onSubFSel(inp) {
    if (inp.files[0]) procSubF(inp.files[0]);
}

// Faylni Base64 ga o'girish
function procSubF(f) {
    if (f.size > 2 * 1024 * 1024) {
        toast('Fayl 2MB dan oshmasligi kerak', 'err');
        return;
    }
    const r = new FileReader();
    r.onload = e => {
        subFile = { data: e.target.result, name: f.name, size: f.size };
        $('subFLabel').textContent = f.name + ' (' + fmtS(f.size) + ')';
        $('subBtn').disabled = false;
    };
    r.readAsDataURL(f);
}

// Topshiriqni yuborish
async function submitW() {
    if (!subFile || !$('subName').value.trim()) {
        toast('Barcha maydonlarni to\'ldiring', 'err');
        return;
    }

    closeM('subModal');

    const db = getDB();
    const sub = {
        id: 's_' + Date.now(),
        taskId: subTid,
        studentName: curUser,
        customName: $('subName').value.trim(),
        fileData: subFile.data,
        fileName: subFile.name,
        fileSize: subFile.size,
        submittedAt: new Date().toISOString(),
        aiResult: null
    };

    db.submissions.push(sub);

    try {
        saveDB(db);
    } catch (e) {
        db.submissions.pop();
        return;
    }

    // AI tekshiruvni boshlash
    await runAI(sub);
    renderSTasks();
}


/* ============================================
   AI TEKSHIRUV
   ============================================ */

// O'qituvchi natijani ko'rish
function viewAIRes(subId) {
    const db = getDB();
    const sub = db.submissions.find(x => x.id === subId);
    if (!sub || !sub.aiResult) return;

    $('aiModal').classList.remove('hidden');
    $('aiStepsArea').classList.add('hidden');
    $('aiResultArea').classList.add('hidden');
    $('aiCloseBtn').classList.add('hidden');

    const task = db.tasks.find(t => t.id === sub.taskId);
    showAIRes(sub.aiResult, sub.customName || sub.fileName, task ? task.name : '');
}

// AI tekshiruv jarayoni
async function runAI(sub) {
    try {
        // Modalni ochish, qadamlarni ko'rsatish
        $('aiModal').classList.remove('hidden');
        $('aiStepsArea').classList.remove('hidden');
        $('aiResultArea').classList.add('hidden');
        $('aiCloseBtn').classList.add('hidden');
        $('aiSub').textContent = 'Matematik tahlil qilinmoqda...';

        // Barcha qadamlarni boshlang'ich holatga qaytarish
        ['as1', 'as2', 'as3'].forEach(id => {
            if ($(id)) $(id).className = 'ai-st';
        });

        // Har bir qadamni ketma-ket bajarish
        const steps = [
            { id: 'as1', d: 1200 },
            { id: 'as2', d: 1600 },
            { id: 'as3', d: 1400 }
        ];

        for (const st of steps) {
            const el = $(st.id);
            if (!el) throw new Error('Element topilmadi');

            el.classList.add('on');
            $('aiSub').textContent = el.querySelector('.text-xs').textContent + '...';

            await delay(st.d + Math.random() * 500);

            el.classList.remove('on');
            el.classList.add('done');
        }

        await delay(350);

        // Vazifa ma'lumotlarini olish
        const db = getDB();
        const task = db.tasks.find(t => t.id === sub.taskId);
        sub.taskName = task ? task.name : 'Nomsiz vazifa';
        sub.taskDesc = task ? (task.description || '') : '';

        // Matematik usul bilan tekshirish
        const result = mathCheckAI(sub);

        // Natijani bazaga saqlash
        const s = db.submissions.find(x => x.id === sub.id);
        if (s) s.aiResult = result;

        try {
            saveDB(db);
        } catch (e) {
            throw new Error("Natijani saqlab bo'lmadi");
        }

        // Natijani ko'rsatish
        showAIRes(result, sub.customName || sub.fileName, sub.taskName);

    } catch (error) {
        console.error(error);
        toast("Xatolik: " + error.message, 'err');
        closeM('aiModal');
    }
}


/* ============================================
   MATMATIK TEKSHIRISH USULI
   ============================================ */

function mathCheckAI(sub) {
    let textContent = '';
    let isTextFile = false;

    try {
        // Fayl ma'lumotlarini matnga o'girish
        const base64 = sub.fileData.split(',')[1];
        textContent = decodeURIComponent(escape(atob(base64)));

        // O'qib bo'ladigan harflar ko'p bo'lsa — matnli fayl
        const readableChars = textContent.match(/[a-zA-ZO'gilshuvtarndkbmepiyf jc]/g);
        if (readableChars && readableChars.length > 20) {
            isTextFile = true;
        }
    } catch (e) {
        // Xatolik — fayl kodlangan (PDF/Rasm) deb hisoblaymiz
        isTextFile = false;
    }

    if (isTextFile) {

        /* ------------------------------------------
           MATNLI FAYL (TXT): QATTIY TEKSHIRISH
           ------------------------------------------ */

        let score = 2.0; // Boshlang'ich baho
        const taskText = (sub.taskName + ' ' + sub.taskDesc).toLowerCase();
        const answerText = textContent.toLowerCase();

        // 1. Kalit so'zlar mosligi
        const taskWords = taskText.split(/\s+/).filter(w => w.length > 3);
        let matchCount = 0;
        taskWords.forEach(word => {
            if (answerText.includes(word)) matchCount++;
        });
        score += (matchCount * 0.3);

        // 2. Matn hajmi
        if (answerText.length < 50) score -= 1.0;
        else if (answerText.length > 500) score += 0.5;

        // 3. Matematik belgilar
        const mathSymbols = ['=', '+', '-', '*', '/', 'x', 'y',
                             'sin', 'cos', 'log', 'tenglama', 'formula'];
        let mathMatch = 0;
        mathSymbols.forEach(sym => {
            if (answerText.includes(sym)) mathMatch++;
        });

        if (taskText.includes('matematik') ||
            taskText.includes('hisob') ||
            taskText.includes('algebra')) {
            score += (mathMatch * 0.2);
        }

        // 4. Natijani 1–5 oraliqqa solish
        let finalScore = Math.max(1, Math.min(5, Math.round(score)));

        // 5. Izoh
        let fb = '';
        if (finalScore >= 5) {
            fb = "A'lo ish! Vazifa berilgan barcha kalit so'z va tushunchalar " +
                 "to'g'ri ishlatilgan, hajmi ham yetarli.";
        } else if (finalScore >= 4) {
            fb = "Yaxshi natija. Ko'p qismi to'g'ri, lekin ba'zi bir " +
                 "muhim tushunchalar yetishmayapti yoki batafsil yozilmagan.";
        } else if (finalScore >= 3) {
            fb = "Qoniqarli. Asosiy g'oyalar bor, lekin vazifa talablariga " +
                 "to'liq javob bermayapti. Matnni biroz uzaytiring.";
        } else {
            fb = "Qoniqarsiz. Javob juda qisqa yoki vazifa bilan bog'liq " +
                 "bo'lmagan. Qayta topshiring.";
        }

        return {
            grade: finalScore,
            criteria: {
                "Vazifani bajarish": Math.min(5, Math.max(1, Math.round(score + 0.2))),
                "Sifat":            Math.min(5, Math.max(1, Math.round(score - 0.3))),
                "To'g'rilik":       Math.min(5, Math.max(1, Math.round(score)))
            },
            feedback: fb,
            confidence: 88
        };

    } else {

        /* ------------------------------------------
           BOSHQA FAYL: SIRTAKI BAHOLASH
           ------------------------------------------ */

        let base = 3.0;

        if (sub.fileSize < 10000) base -= 1.0;
        if (sub.fileSize > 100000) base += 0.5;
        if (sub.customName && sub.customName.length > 3) base += 0.2;

        // Fayl nomi va hajmidan deterministik o'zgaruvchanlik
        let hash = 0;
        const str = sub.fileName + sub.fileSize;
        for (let i = 0; i < str.length; i++) {
            hash = ((hash << 5) - hash) + str.charCodeAt(i);
            hash |= 0;
        }
        const variance = (Math.abs(hash) % 10) / 10 - 0.5;

        let finalScore = Math.max(1, Math.min(5, Math.round(base + variance)));

        return {
            grade: finalScore,
            criteria: {
                "Vazifani bajarish": Math.min(5, Math.max(1, finalScore)),
                "Sifat":            Math.min(5, Math.max(1, finalScore - 1)),
                "To'g'rilik":       Math.min(5, Math.max(1, finalScore))
            },
            feedback: "Fayl matnli formatda (TXT) emas, shuning uchun to'liq " +
                      "matematik tahlil qilib bo'lmadi. Faqat fayl hajmi va nomiga " +
                      "qarab baho berildi. To'liq tekshirish uchun Bloknotda (.txt) " +
                      "saqlab yuboring.",
            confidence: 45
        };
    }
}


/* ============================================
   AI NATIJANI KO'RSATISH
   ============================================ */

function showAIRes(r, subName, taskName) {
    const g = Math.round(r.grade);

    // Me'yorlar bo'yicha progress barlar
    let ch = '';
    for (const [k, v] of Object.entries(r.criteria)) {
        const pct = Math.round(v / 5 * 100);
        const cl = v >= 4 ? 'var(--ok)' : v >= 3 ? 'var(--warn)' : 'var(--err)';

        ch += `
            <div class="mb-2">
                <div class="flex justify-between text-[11px] font-bold mb-1">
                    <span>${k}</span>
                    <span style="color:${cl}">${v}/5</span>
                </div>
                <div class="pbar" style="height:6px">
                    <div class="pbar-f" style="width:${pct}%;background:${cl}"></div>
                </div>
            </div>
        `;
    }

    // Qadamlarni yashirish, natijani ko'rsatish
    $('aiStepsArea').classList.add('hidden');

    let header = '';
    if (subName) {
        header += `<p class="text-[11px] mb-1" style="color:var(--muted)">
            <i class="fas fa-file mr-1"></i>${esc(subName)}
        </p>`;
    }
    if (taskName) {
        header += `<p class="text-[10px] mb-1" style="color:var(--muted)">
            <i class="fas fa-book mr-1"></i>${esc(taskName)}
        </p>`;
    }

    $('aiResultArea').innerHTML = `
        ${header}
        <div class="text-center mb-3">
            <div class="grd-b ${gCls(g)} mx-auto mb-1"
                 style="width:56px;height:56px;font-size:24px;border-radius:14px">
                ${g}
            </div>
            <p class="font-black text-sm">${gLbl(g)}</p>
        </div>
        <div>${ch}</div>
        <div class="mt-3 p-2.5 rounded-xl" style="background:var(--pri-l)">
            <p class="text-xs font-bold mb-1" style="color:var(--pri)">
                <i class="fas fa-comment-dots mr-1"></i>Izoh:
            </p>
            <p class="text-xs leading-relaxed" style="color:var(--txt2)">
                ${esc(r.feedback)}
            </p>
        </div>
    `;

    $('aiResultArea').classList.remove('hidden');
    $('aiCloseBtn').classList.remove('hidden');
}


/* ============================================
   KLAVIATURA HODISALARI
   ============================================ */

document.addEventListener('keydown', e => {
    // Enter — login sahifasida kirish
    if (e.key === 'Enter' && !$('loginPage').classList.contains('hidden')) {
        handleLogin();
    }

    // Escape — barcha modallarni yopish
    if (e.key === 'Escape') {
        ['taskModal', 'subModal', 'aiModal', 'prevModal', 'editModal'].forEach(id => {
            if (!$(id).classList.contains('hidden')) closeM(id);
        });
    }
});


/* ============================================
   SAHIFA YUKLANGANDA
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
    // O'qituvchi ismini inputga avtomatik to'ldirish
    const db = getDB();
    $('tName').value = db.teacher.name;
});