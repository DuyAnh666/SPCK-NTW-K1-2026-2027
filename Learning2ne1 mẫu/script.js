// --- 1. GLOBAL STATE & AUTO-LOAD ---
const STORAGE_KEYS = {
    posts: 'spck_demo_posts_v2',
    accounts: 'spck_demo_accounts_v2',
    resources: 'spck_demo_resources_v2',
    session: 'spck_demo_current_v2'
};

function loadJSON(key, fallback) {
    try {
        const storedValue = localStorage.getItem(key);
        return storedValue ? JSON.parse(storedValue) : fallback;
    } catch (error) {
        console.warn(`Could not read ${key}; default data will be used.`, error);
        return fallback;
    }
}

// A là biến tạm quản lý người đang đăng nhập, chỉ chứa mã người dùng và vai trò.
let A = null;
let currentUser = "Guest";
let isLogin = 0;
let accountData = {};
let currentTagFilter = '';
let currentSearchKeyword = '';
let currentSortMode = 'newest';
let openedPostId = null;
let currentResourceSearch = '';
let currentResourceCategory = 'all';
let currentResourceVisibility = 'all';
let currentResourceSort = 'newest';
let editingResourceId = null;

const MAX_NOTIFICATIONS_PER_USER = 50;
let lastGeneratedId = Date.now() * 1000;

// --- UI FEEDBACK: TOASTS & REUSABLE DIALOG ---
const toastRegion = document.getElementById('toast-region');
const appDialog = document.getElementById('app-dialog');
const appDialogTitle = document.getElementById('app-dialog-title');
const appDialogMessage = document.getElementById('app-dialog-message');
const appDialogFields = document.getElementById('app-dialog-fields');
const appDialogForm = document.getElementById('app-dialog-form');
const appDialogError = document.getElementById('app-dialog-error');
const appDialogConfirm = document.getElementById('app-dialog-confirm');
const appDialogCancel = document.getElementById('app-dialog-cancel');
let resolveAppDialog = null;

function showToast(message, type = 'info') {
    if (!toastRegion) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.textContent = String(message);
    toastRegion.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 220);
    }, 3600);
}

function openContentModal(title, html) {
    const modal = document.getElementById('content-modal');
    document.getElementById('content-modal-title').textContent = title;
    document.getElementById('content-modal-body').innerHTML = html;
    modal.style.display = 'flex';
}
window.closeContentModal = () => { document.getElementById('content-modal').style.display = 'none'; };
document.getElementById('content-modal').addEventListener('click', event => { if (event.target.id === 'content-modal') window.closeContentModal(); });

// Existing validation calls stay concise while all messages use the new toast UI.
window.alert = message => showToast(message, 'info');

function closeAppDialog(result = null) {
    if (!resolveAppDialog) return;
    const resolve = resolveAppDialog;
    resolveAppDialog = null;
    appDialog.style.display = 'none';
    appDialogFields.innerHTML = '';
    appDialogError.textContent = '';
    resolve(result);
}

function showAppDialog({ title, message = '', fields = [], confirmLabel = 'Tiếp tục', cancelLabel = 'Hủy', tone = 'default' }) {
    if (resolveAppDialog) closeAppDialog(null);
    appDialogTitle.textContent = title;
    appDialogMessage.textContent = message;
    appDialogMessage.style.display = message ? 'block' : 'none';
    appDialogFields.innerHTML = '';
    appDialogError.textContent = '';
    appDialog.dataset.tone = tone;
    appDialogConfirm.textContent = confirmLabel;
    appDialogCancel.textContent = cancelLabel || '';
    appDialogCancel.style.display = cancelLabel ? 'inline-flex' : 'none';

    fields.forEach(field => {
        const group = document.createElement('div');
        group.className = 'form-group dialog-field';
        const label = document.createElement('label');
        label.htmlFor = `dialog-field-${field.name}`;
        label.textContent = field.label;
        let input;
        if (field.type === 'select') {
            input = document.createElement('select');
            (field.options || []).forEach(optionData => {
                const option = document.createElement('option');
                option.value = typeof optionData === 'string' ? optionData : optionData.value;
                option.textContent = typeof optionData === 'string' ? optionData : optionData.label;
                input.appendChild(option);
            });
        } else {
            input = field.multiline ? document.createElement('textarea') : document.createElement('input');
        }
        input.id = `dialog-field-${field.name}`;
        input.name = field.name;
        input.value = field.value || '';
        input.placeholder = field.placeholder || '';
        if (field.type !== 'select') input.maxLength = field.maxLength || 1000;
        if (field.multiline) input.rows = field.rows || 4;
        else if (field.type !== 'select') input.type = field.type || 'text';
        if (field.autocomplete) input.autocomplete = field.autocomplete;
        if (field.required) input.required = true;
        group.append(label, input);
        appDialogFields.appendChild(group);
    });

    appDialog.style.display = 'flex';
    setTimeout(() => appDialogFields.querySelector('input, textarea, select')?.focus(), 0);
    return new Promise(resolve => { resolveAppDialog = resolve; });
}

async function askConfirmation(title, message, confirmLabel = 'Xác nhận', tone = 'danger') {
    const result = await showAppDialog({ title, message, confirmLabel, tone });
    return result !== null;
}

async function askText(title, message, label, value = '', options = {}) {
    const result = await showAppDialog({
        title, message, confirmLabel: options.confirmLabel || 'Lưu', tone: options.tone || 'default',
        fields: [{ name: 'value', label, value, multiline: options.multiline, rows: options.rows, maxLength: options.maxLength || 1000, required: options.required !== false }]
    });
    return result ? result.value : null;
}

async function askFields(title, message, fields, confirmLabel = 'Lưu') {
    return showAppDialog({ title, message, fields, confirmLabel });
}

appDialogForm.addEventListener('submit', event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(appDialogForm).entries());
    if ([...appDialogFields.querySelectorAll('[required]')].some(input => !input.value.trim())) {
        appDialogError.textContent = 'Vui lòng điền đầy đủ các trường bắt buộc.';
        return;
    }
    closeAppDialog(values);
});
appDialogCancel.addEventListener('click', () => closeAppDialog(null));
document.getElementById('app-dialog-close').addEventListener('click', () => closeAppDialog(null));
appDialog.addEventListener('click', event => { if (event.target === appDialog) closeAppDialog(null); });
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && appDialog.style.display === 'flex') closeAppDialog(null);
});

function createId() {
    const candidate = Date.now() * 1000 + Math.floor(Math.random() * 1000);
    lastGeneratedId = Math.max(lastGeneratedId + 1, candidate);
    return lastGeneratedId;
}

const DEFAULT_BOOKMARK_FOLDER = 'Đã lưu';

const defaultPosts = [
    { 
        id: 1, 
        title: "Chào mừng đến với Learning2ne1!", 
        content: "Dữ liệu bản demo được lưu trực tiếp trên trình duyệt của bạn!", 
        author: "System", 
        tags: ["info"], 
        status: "solved", 
        reactions: {},
        reports: {},
        contentVersion: 1,
        acceptedReplyId: null,
        createdAt: Date.now(),
        replies: [],
        visibility: "public",
        moderationStatus: "visible",
        hiddenReason: null
    }
];

function normalizeReactions(reactions) {
    if (!reactions || Array.isArray(reactions) || typeof reactions !== 'object') return {};
    return Object.fromEntries(Object.entries(reactions).filter(([, value]) => value === 1 || value === -1));
}

function normalizeReports(reports, contentVersion = 1) {
    if (!reports || Array.isArray(reports) || typeof reports !== 'object') return {};
    return Object.fromEntries(Object.entries(reports).filter(([, report]) => {
        return report && typeof report.reason === 'string' && Number.isFinite(report.timestamp);
    }).map(([username, report]) => [username, {
        reason: report.reason.slice(0, 200),
        timestamp: report.timestamp,
        contentVersion: Number.isFinite(report.contentVersion) ? report.contentVersion : contentVersion,
        resolved: report.resolved === true
    }]));
}

function migrateReply(reply) {
    if (!reply || Array.isArray(reply) || typeof reply !== 'object') return null;
    const allowedModerationStatuses = ['visible', 'pending', 'hidden', 'changes-requested', 'removed'];
    const migratedReply = {
        ...reply,
        reactions: normalizeReactions(reply.reactions),
        contentVersion: Number.isFinite(reply.contentVersion) ? reply.contentVersion : 1,
        reports: normalizeReports(reply.reports, Number.isFinite(reply.contentVersion) ? reply.contentVersion : 1),
        editedAt: Number.isFinite(reply.editedAt) ? reply.editedAt : null,
        moderationStatus: allowedModerationStatuses.includes(reply.moderationStatus) ? reply.moderationStatus : 'visible',
        hiddenReason: reply.hiddenReason || null,
        media: typeof reply.media === 'string' && isValidHttpUrl(reply.media) ? reply.media : null,
        deleted: reply.deleted === true,
        subReplies: Array.isArray(reply.subReplies) ? reply.subReplies.map(migrateReply).filter(Boolean) : []
    };
    evaluateModeration(migratedReply, 'reply');
    return migratedReply;
}

function migratePost(post) {
    if (!post || Array.isArray(post) || typeof post !== 'object') return null;
    const legacyReactions = {};
    if (post.voters && typeof post.voters === 'object') {
        Object.entries(post.voters).forEach(([username, count]) => {
            if (count > 0) legacyReactions[username] = 1;
        });
    }
    const migratedPost = {
        ...post,
        tags: Array.isArray(post.tags) ? post.tags.slice(0, 1).map(normalizeTag).filter(Boolean) : [],
        suggestedTag: typeof post.suggestedTag === 'string' ? normalizeTag(post.suggestedTag).slice(0, 30) : null,
        replies: Array.isArray(post.replies) ? post.replies.map(migrateReply) : [],
        reactions: normalizeReactions(post.reactions && typeof post.reactions === 'object' ? post.reactions : legacyReactions),
        contentVersion: Number.isFinite(post.contentVersion) ? post.contentVersion : 1,
        reports: normalizeReports(post.reports, Number.isFinite(post.contentVersion) ? post.contentVersion : 1),
        acceptedReplyId: Number.isFinite(post.acceptedReplyId) ? post.acceptedReplyId : null,
        createdAt: Number.isFinite(post.createdAt) ? post.createdAt : (Number.isFinite(post.id) ? post.id : Date.now()),
        editedAt: Number.isFinite(post.editedAt) ? post.editedAt : null,
        moderationStatus: ['visible', 'pending', 'hidden', 'changes-requested', 'removed'].includes(post.moderationStatus) ? post.moderationStatus : 'visible',
        hiddenReason: post.hiddenReason || null
    };
    evaluateModeration(migratedPost, 'post');
    return migratedPost;
}

let postsData = loadJSON(STORAGE_KEYS.posts, defaultPosts);
postsData = Array.isArray(postsData) ? postsData.map(migratePost).filter(Boolean) : defaultPosts.map(migratePost);
if (postsData.length === 0) postsData = defaultPosts.map(migratePost);

// Bài viết mẫu đủ Public, Friends, Only Me và Chờ duyệt.
if (localStorage.getItem(STORAGE_KEYS.posts) === null) {
    postsData = [
        { id:11, title:'Chia sẻ cách học JavaScript cơ bản', content:'Bạn có thể bắt đầu từ biến, điều kiện if...else, vòng lặp và hàm. Hãy thử từng ví dụ nhỏ.', author:'minh', tags:['javascript'], status:'unsolved', reactions:{}, reports:{}, contentVersion:1, acceptedReplyId:null, createdAt:Date.now()-500000, replies:[], visibility:'public', moderationStatus:'visible', hiddenReason:null },
        { id:12, title:'Nhóm bạn trao đổi HTML và CSS', content:'Bài viết dành cho bạn bè: cùng thảo luận cách xây dựng giao diện responsive.', author:'lan', tags:['html css'], status:'unsolved', reactions:{}, reports:{}, contentVersion:1, acceptedReplyId:null, createdAt:Date.now()-400000, replies:[], visibility:'friend', moderationStatus:'visible', hiddenReason:null },
        { id:13, title:'Ghi chú học tập cá nhân', content:'Đây là nội dung Chỉ mình tôi. Chỉ chủ bài viết được phép xem khi đã được duyệt.', author:'minh', tags:['info'], status:'unsolved', reactions:{}, reports:{}, contentVersion:1, acceptedReplyId:null, createdAt:Date.now()-300000, replies:[], visibility:'only-me', moderationStatus:'visible', hiddenReason:null },
        { id:14, title:'Bài đang chờ Quản trị viên kiểm duyệt', content:'Bài này chưa được duyệt nên không xuất hiện trong danh sách xem thông thường.', author:'lan', tags:['javascript'], status:'unsolved', reactions:{}, reports:{}, contentVersion:1, acceptedReplyId:null, createdAt:Date.now()-200000, replies:[], visibility:'public', moderationStatus:'pending', hiddenReason:null }
    ].map(migratePost);
}

// Load registered accounts
let accountsData = loadJSON(STORAGE_KEYS.accounts, {});
if (!accountsData || Array.isArray(accountsData) || typeof accountsData !== 'object') accountsData = {};

Object.entries(accountsData).forEach(([username, account]) => {
    if (!account || Array.isArray(account) || typeof account !== 'object') {
        delete accountsData[username];
        return;
    }
    account.role = ['teacher', 'admin'].includes(account.role) ? 'admin' : 'user';
    account.email = typeof account.email === 'string' ? account.email : '';
    account.trangThai = [0,1,2].includes(account.trangThai) ? account.trangThai : 0;
    account.bio = typeof account.bio === 'string' ? account.bio.slice(0, 300) : '';
    if (!Array.isArray(account.friends)) account.friends = [];
    if (!Array.isArray(account.pending)) account.pending = [];
    if (!Array.isArray(account.rejected)) account.rejected = [];
    if (!Array.isArray(account.notifications)) account.notifications = [];
    account.notifications = account.notifications.filter(item => item && Number.isFinite(item.id) && typeof item.message === 'string')
        .slice(0, MAX_NOTIFICATIONS_PER_USER);
    if (!Array.isArray(account.bookmarks)) account.bookmarks = [];
    account.bookmarks = account.bookmarks.filter(item => item && ['post', 'resource'].includes(item.type) && Number.isFinite(item.id))
        .slice(0, 100)
        .map(item => ({
            ...item,
            parentId: Number.isFinite(item.parentId) ? item.parentId : null,
            folder: typeof item.folder === 'string' && item.folder !== 'Saved' ? item.folder.slice(0, 30) : DEFAULT_BOOKMARK_FOLDER,
            key: getBookmarkKey(item.type, item.id, Number.isFinite(item.parentId) ? item.parentId : null)
        }));
    if (!Array.isArray(account.bookmarkFolders)) account.bookmarkFolders = [];
    account.bookmarkFolders = [...new Set(account.bookmarkFolders.filter(folder => typeof folder === 'string' && folder.trim()).map(folder => {
        const trimmed = folder.trim().slice(0, 30);
        return trimmed === 'Saved' ? DEFAULT_BOOKMARK_FOLDER : trimmed;
    }))].slice(0, 10);
    if (account.bookmarkFolders.length === 0) account.bookmarkFolders = [DEFAULT_BOOKMARK_FOLDER];
});

const FIXED_TOPICS = [
    { value: 'info', label: 'Thông tin chung' },
    { value: 'html css', label: 'HTML / CSS' },
    { value: 'javascript', label: 'JavaScript' },
    { value: 'database', label: 'Cơ sở dữ liệu' },
    { value: 'algorithms', label: 'Thuật toán' },
    { value: 'ui ux', label: 'UI / UX' },
    { value: 'other', label: 'Khác' }
];
const APPROVED_TAGS = FIXED_TOPICS.map(topic => topic.value);
reconcileTagData();

// Tài khoản mẫu phục vụ trình diễn. Không dùng dữ liệu này cho ứng dụng thật.
const taiKhoanMau = {
    admin: { fullname:'Quản trị viên', email:'admin@demo.local', password:'admin123', role:'admin', trangThai:0 },
    minh:  { fullname:'Nguyễn Văn Minh', email:'minh@demo.local', password:'123456', role:'user', trangThai:0 },
    lan:   { fullname:'Trần Thị Lan', email:'lan@demo.local', password:'123456', role:'user', trangThai:0 }
};
for (const [ten, duLieuMau] of Object.entries(taiKhoanMau)) {
    if (!accountsData[ten]) accountsData[ten] = {
        ...duLieuMau, bio:'Tài khoản minh họa', friends: [], pending: [], rejected: [],
        notifications: [], bookmarks: [], bookmarkFolders:[DEFAULT_BOOKMARK_FOLDER]
    };
}
// Hai tài khoản mẫu là bạn bè để kiểm thử nội dung Friends.
if (!accountsData.minh.friends.includes('lan')) accountsData.minh.friends.push('lan');
if (!accountsData.lan.friends.includes('minh')) accountsData.lan.friends.push('minh');

// Resource Data
const defaultResources = [
    { id: 101, title: "Bài 1: Trí tuệ nhân tạo (AI) là gì? (Tài liệu đọc)", description: "Tài liệu nhập môn giải thích các khái niệm nền tảng của trí tuệ nhân tạo.", link: "https://en.wikipedia.org/wiki/Artificial_intelligence", category: "Documentation", user: "Ban quản trị" },
    { id: 102, title: "Thực hành: Teachable Machine", description: "Xây dựng mô hình học máy đơn giản trực tiếp trên trình duyệt của bạn.", link: "https://teachablemachine.withgoogle.com/", category: "Tool", user: "Ban quản trị" },
    { id: 103, title: "Bài 2: Mạng nơ-ron nhân tạo (Neural Networks)", description: "Công cụ trực quan tương tác để thử nghiệm với mạng nơ-ron nhân tạo.", link: "https://playground.tensorflow.org/", category: "Tool", user: "Ban quản trị" },
    { id: 104, title: "Thuật toán Gradient Descent", description: "Tài liệu học tập giới thiệu về thuật toán tối ưu Gradient Descent.", link: "https://en.wikipedia.org/wiki/Gradient_descent", category: "Documentation", user: "Giảng viên" },
    { id: 105, title: "Bài 3: Đạo đức trong Trí tuệ nhân tạo", description: "Tài liệu đọc về việc sử dụng AI có trách nhiệm và tuân thủ đạo đức.", link: "https://en.wikipedia.org/wiki/Ethics_of_artificial_intelligence", category: "Documentation", user: "Ban quản trị" }
];

const DEFAULT_RESOURCE_LINKS = {
    101: 'https://en.wikipedia.org/wiki/Artificial_intelligence',
    104: 'https://en.wikipedia.org/wiki/Gradient_descent',
    105: 'https://en.wikipedia.org/wiki/Ethics_of_artificial_intelligence'
};

function migrateResource(resource, index) {
    if (!resource || Array.isArray(resource) || typeof resource !== 'object') return null;
    const migratedResource = {
        ...resource,
        id: Number.isFinite(resource.id) ? resource.id : Date.now() + index,
        link: resource.link === '#' && DEFAULT_RESOURCE_LINKS[resource.id] ? DEFAULT_RESOURCE_LINKS[resource.id] : resource.link,
        description: typeof resource.description === 'string' ? resource.description : 'Tài liệu học tập được chia sẻ.',
        owner: resource.owner || 'minh',
        createdAt: Number.isFinite(resource.createdAt) ? resource.createdAt : Date.now() - index,
        updatedAt: Number.isFinite(resource.updatedAt) ? resource.updatedAt : null,
        visibility: ['public', 'friend', 'only-me'].includes(resource.visibility) ? resource.visibility : 'public',
        approvalStatus: ['pending', 'approved', 'rejected'].includes(resource.approvalStatus) ? resource.approvalStatus : 'approved',
        moderationStatus: ['visible', 'hidden', 'changes-requested', 'removed'].includes(resource.moderationStatus) ? resource.moderationStatus : 'visible',
        reactions: normalizeReactions(resource.reactions),
        contentVersion: Number.isFinite(resource.contentVersion) ? resource.contentVersion : 1,
        reports: normalizeReports(resource.reports, Number.isFinite(resource.contentVersion) ? resource.contentVersion : 1),
        hiddenReason: resource.hiddenReason || null,
        rejectionReason: resource.rejectionReason || null
    };
    evaluateModeration(migratedResource, 'resource');
    return migratedResource;
}

let resourcesData = loadJSON(STORAGE_KEYS.resources, defaultResources);
resourcesData = (Array.isArray(resourcesData) ? resourcesData : defaultResources).map(migrateResource).filter(Boolean);
if (resourcesData.length === 0) resourcesData = defaultResources.map(migrateResource).filter(Boolean);
reconcileLinkedData();

try {
    localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accountsData));
    localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(postsData));
    localStorage.setItem(STORAGE_KEYS.resources, JSON.stringify(resourcesData));
} catch (error) {
    console.warn('Could not persist migrated data because browser storage is full.', error);
}

const savedUser = sessionStorage.getItem(STORAGE_KEYS.session);
if (savedUser && accountsData[savedUser] && accountsData[savedUser].trangThai === 0) {
    currentUser = savedUser;
    isLogin = 1;
    A = { maNguoiDung: savedUser, vaiTro: accountsData[savedUser].role };
    accountData = { username: savedUser, ...accountsData[savedUser] };
} else {
    sessionStorage.removeItem(STORAGE_KEYS.session);
}

// --- 2. HELPER: SAVE DATA ---
function saveToLocal() {
    try {
        localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(postsData));
        if(document.getElementById('dashboard-section').style.display === 'block') {
            renderDashboard();
        }
        return true;
    } catch (e) {
        const storedPosts = loadJSON(STORAGE_KEYS.posts, defaultPosts);
        postsData = (Array.isArray(storedPosts) ? storedPosts : defaultPosts).map(migratePost).filter(Boolean);
        alert("Bộ nhớ trình duyệt đã đầy! Vui lòng xóa bớt bài viết hoặc tài liệu.");
        return false;
    }
}

function saveAccounts() {
    try {
        localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accountsData));
        return true;
    } catch (error) {
        const storedAccounts = loadJSON(STORAGE_KEYS.accounts, {});
        accountsData = storedAccounts && !Array.isArray(storedAccounts) && typeof storedAccounts === 'object' ? storedAccounts : {};
        accountData = accountsData[currentUser] ? { username: currentUser, ...accountsData[currentUser] } : {};
        alert('Bộ nhớ trình duyệt đã đầy. Vui lòng xóa bớt nội dung đã lưu hoặc dữ liệu cũ trước khi thêm mới.');
        return false;
    }
}

function saveResources() {
    try {
        localStorage.setItem(STORAGE_KEYS.resources, JSON.stringify(resourcesData));
        return true;
    } catch (error) {
        const storedResources = loadJSON(STORAGE_KEYS.resources, defaultResources);
        resourcesData = (Array.isArray(storedResources) ? storedResources : defaultResources).map(migrateResource).filter(Boolean);
        alert('Bộ nhớ trình duyệt đã đầy. Vui lòng xóa bớt tệp đính kèm hoặc tài liệu trước khi thêm mới.');
        return false;
    }
}

function escapeHTML(value = '') {
    const element = document.createElement('div');
    element.textContent = String(value);
    return element.innerHTML;
}

function getAvatarHTML(name = '', sizeClass = '') {
    const cleanName = String(name).trim() || '?';
    const initials = cleanName.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
    const palette = ['#4338ca', '#ea580c', '#0284c7', '#059669', '#7c3aed', '#be123c'];
    const hash = [...cleanName].reduce((total, character) => total + character.charCodeAt(0), 0);
    return `<span class="generated-avatar ${sizeClass}" style="--avatar-color:${palette[hash % palette.length]}" aria-hidden="true">${escapeHTML(initials)}</span>`;
}

function isValidHttpUrl(value) {
    try {
        const parsedUrl = new URL(value);
        return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
    } catch (error) {
        return false;
    }
}

function getMediaHTML(url) {
    if (!url || !isValidHttpUrl(url)) return '';
    const pathname = new URL(url).pathname.toLowerCase();
    const safeUrl = escapeHTML(url);
    if (/\.(png|jpe?g|gif|webp|avif|svg)$/.test(pathname)) return `<br><img src="${safeUrl}" class="comment-media" alt="Hình ảnh đính kèm" loading="lazy">`;
    if (/\.(mp4|webm|ogg|mov)$/.test(pathname)) return `<br><video src="${safeUrl}" controls preload="metadata" class="comment-media"></video>`;
    return `<br><a class="media-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">Mở tệp đính kèm ↗</a>`;
}

function getUrls(value = '') {
    return [...String(value).matchAll(/https?:\/\/[^\s<>"]+/gi)].map(match => match[0]).sort();
}

function linksChanged(before = '', after = '') {
    return JSON.stringify(getUrls(before)) !== JSON.stringify(getUrls(after));
}

function getUserRole(username = currentUser) {
    if (username === 'Guest' || !accountsData[username]) return 'guest';
    return accountsData[username].role || 'user';
}

function isPostOwner(post) {
    return isLogin === 1 && post.author === currentUser;
}

function isTeacher(username = currentUser) {
    return getUserRole(username) === 'admin';
}

function getContentOwner(content, type) {
    if (type === 'post') return content.author;
    if (type === 'reply') return content.user;
    return content.owner;
}

function getVisibilityLabel(visibility) {
    return ({ public: 'Công khai', friend: 'Bạn bè', 'only-me': 'Chỉ mình tôi' })[visibility] || visibility || '';
}

function getCategoryLabel(category) {
    return ({ Documentation: 'Tài liệu đọc', Video: 'Video hướng dẫn', Tool: 'Công cụ / Phần mềm' })[category] || category || '';
}

function getContentTypeLabel(type, capitalized = false) {
    const labels = capitalized
        ? { post: 'Bài thảo luận', reply: 'Bình luận', resource: 'Tài liệu' }
        : { post: 'bài thảo luận', reply: 'bình luận', resource: 'tài liệu' };
    return labels[type] || type;
}

function getTagLabel(tag) {
    return FIXED_TOPICS.find(topic => topic.value === tag)?.label || tag;
}

function getApprovalLabel(status) {
    return ({ pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối' })[status] || status || '';
}

function getRoleBadgeHTML(username) {
    return isTeacher(username) ? '<span class="role-badge teacher">QUẢN TRỊ</span>' : '';
}

function getModerationBadgeHTML(status) {
    if (!status || status === 'visible') return '';
    const labels = {
        pending: 'Chờ duyệt',
        hidden: 'Đang ẩn',
        'changes-requested': 'Cần chỉnh sửa',
        removed: 'Đã gỡ'
    };
    const label = labels[status] || status.replace(/-/g, ' ');
    return `<span class="moderation-badge ${escapeHTML(status)}">${escapeHTML(label)}</span>`;
}

function getPostReactionCounts(post) {
    const values = Object.values(post?.reactions || {});
    const likes = values.filter(value => value === 1).length;
    const dislikes = values.filter(value => value === -1).length;
    return { likes, dislikes, total: likes + dislikes };
}

function renderPostReactions(post) {
    const { likes, dislikes } = getPostReactionCounts(post);
    const myReaction = isLogin === 1 ? (post.reactions?.[currentUser] || 0) : 0;
    return `
        <div class="reaction-group">
            <button type="button" class="reaction-btn ${myReaction === 1 ? 'active-like' : ''}" onclick="reactToPost(${post.id}, 1)" aria-pressed="${myReaction === 1}" title="Thích bài viết">👍 Thích <span>(${likes})</span></button>
            <button type="button" class="reaction-btn ${myReaction === -1 ? 'active-dislike' : ''}" onclick="reactToPost(${post.id}, -1)" aria-pressed="${myReaction === -1}" title="Không thích bài viết">👎 Không thích <span>(${dislikes})</span></button>
        </div>
    `;
}

function evaluateModeration() {
    // Không tự động ẩn nội dung theo lượt đánh giá.
}

function canManageContent(content, type) {
    return isLogin === 1 && getContentOwner(content, type) === currentUser;
}

function canAccessPost(post) {
    if (!post || post.moderationStatus !== 'visible') return false;
    if (post.visibility === 'public') return true;
    if (!A || !accountsData[A.maNguoiDung] || accountsData[A.maNguoiDung].trangThai !== 0) return false;
    if (post.author === A.maNguoiDung) return true;
    if (post.visibility === 'friend') return Boolean(accountsData[post.author]?.friends?.includes(A.maNguoiDung));
    return false;
}

function isPubliclyBrowsable(content, type) {
    if (!content || content.moderationStatus !== 'visible') return false;
    return type !== 'resource' || content.approvalStatus === 'approved';
}

function canAccessContent(content, type, parentId = null) {
    if (type === 'resource') return canViewResource(content);
    if (type === 'post') return canAccessPost(content);
    const post = postsData.find(item => item.id === parentId);
    if (!canAccessPost(post)) return false;
    return content.moderationStatus === 'visible' && !content.deleted;
}

function addNotification(username, type, message, target = {}) {
    const account = accountsData[username];
    if (!account || username === currentUser) return;
    if (!Array.isArray(account.notifications)) account.notifications = [];
    account.notifications.unshift({
        id: createId(),
        type,
        message: String(message).slice(0, 220),
        target,
        read: false,
        createdAt: Date.now()
    });
    account.notifications = account.notifications.slice(0, MAX_NOTIFICATIONS_PER_USER);
    saveAccounts();
    updateNotificationBadge();
}

function notifyTeachers(type, message, target = {}) {
    Object.entries(accountsData).forEach(([username, account]) => {
        if (account.role === 'admin') addNotification(username, type, message, target);
    });
}

function updateNotificationBadge() {
    const navItem = document.getElementById('notification-nav-item');
    const countElement = document.getElementById('notification-count');
    if (!navItem || !countElement) return;
    navItem.style.display = isLogin === 1 ? 'block' : 'none';
    const unreadCount = isLogin === 1
        ? (accountsData[currentUser]?.notifications || []).filter(item => !item.read).length
        : 0;
    countElement.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    countElement.style.display = unreadCount > 0 ? 'inline-block' : 'none';
}

function getReportCount(content) {
    return getActiveReports(content).length;
}

function getActiveReports(content) {
    const version = content.contentVersion || 1;
    return Object.values(content.reports || {}).filter(report => !report.resolved && report.contentVersion === version);
}

function hasReportedCurrentVersion(content, username = currentUser) {
    const report = content.reports?.[username];
    return Boolean(report && report.contentVersion === (content.contentVersion || 1));
}

function resolveReports(content) {
    getActiveReports(content).forEach(report => { report.resolved = true; });
}

function renderReportButton(content, type, parentId = null) {
    if (isLogin === 0 || canManageContent(content, type) || content.moderationStatus === 'removed') return '';
    const alreadyReported = hasReportedCurrentVersion(content);
    const myReport = content.reports?.[currentUser];
    const label = alreadyReported ? (myReport.resolved ? 'Đã xem xét báo cáo' : 'Đã báo cáo') : 'Báo cáo';
    return `<button class="filter-btn report-btn" ${alreadyReported ? 'disabled' : ''} onclick="reportContent('${type}', ${content.id}, ${parentId ?? 'null'})">${label}</button>`;
}

window.reportContent = async (type, id, parentId = null) => {
    if (isLogin === 0) return alert('Vui lòng đăng nhập để báo cáo nội dung.');
    const content = getModeratedContent(type, id, parentId);
    if (!content || !canAccessContent(content, type, parentId)) return alert('Nội dung này hiện không khả dụng.');
    if (canManageContent(content, type)) return alert('Bạn không thể tự báo cáo nội dung của mình.');
    if (!content.reports || typeof content.reports !== 'object') content.reports = {};
    if (hasReportedCurrentVersion(content)) return alert('Bạn đã báo cáo phiên bản nội dung này rồi.');
    const reason = await askText('Báo cáo nội dung', 'Hãy cho Quản trị viên biết vấn đề cần xem xét. Báo cáo của bạn sẽ gắn với phiên bản hiện tại của nội dung.', 'Lý do báo cáo', '', { multiline: true, rows: 4, maxLength: 200, confirmLabel: 'Gửi báo cáo' });
    if (!reason || reason.trim().length < 3) return showToast('Lý do báo cáo phải có ít nhất 3 ký tự.', 'error');
    content.reports[currentUser] = {
        reason: reason.trim().slice(0, 200),
        timestamp: Date.now(),
        contentVersion: content.contentVersion || 1,
        resolved: false
    };
    if (!saveModeratedContent(type)) return;
    notifyTeachers('report', `${getAuthorName(currentUser)} đã báo cáo một ${getContentTypeLabel(type)}.`, { type, id, parentId });
    alert('Đã gửi báo cáo tới danh sách kiểm duyệt của Quản trị viên.');
};

function getBookmarkKey(type, id, parentId = null) {
    return `${type}:${parentId ?? ''}:${id}`;
}

function isBookmarked(type, id, parentId = null) {
    const bookmarks = accountsData[currentUser]?.bookmarks || [];
    const key = getBookmarkKey(type, id, parentId);
    return bookmarks.some(item => item.key === key);
}

function renderBookmarkButton(type, id, parentId = null) {
    if (isLogin === 0) return '';
    const saved = isBookmarked(type, id, parentId);
    return `<button class="filter-btn" onclick="toggleBookmark('${type}', ${id}, ${parentId ?? 'null'})">${saved ? 'Đã lưu' : 'Lưu'}</button>`;
}

window.toggleBookmark = async (type, id, parentId = null) => {
    if (isLogin === 0) return;
    if (!['post', 'resource'].includes(type)) return alert('Chỉ có thể lưu Bài thảo luận và Tài liệu.');
    const account = accountsData[currentUser];
    if (!account) return;
    if (!canOpenSavedTarget({ type, id, parentId })) return alert('Nội dung này hiện không khả dụng.');
    const key = getBookmarkKey(type, id, parentId);
    const existingIndex = account.bookmarks.findIndex(item => item.key === key);
    if (existingIndex >= 0) {
        account.bookmarks.splice(existingIndex, 1);
    } else {
        if (account.bookmarks.length >= 100) return alert('Bạn chỉ có thể lưu tối đa 100 mục.');
        const result = await askFields('Lưu nội dung', 'Chọn thư mục để lưu mục này.', [{
            name: 'folder', label: 'Thư mục', type: 'select', value: account.bookmarkFolders[0], options: account.bookmarkFolders, required: true
        }], 'Lưu');
        if (!result) return;
        const folder = result.folder;
        if (!account.bookmarkFolders.includes(folder)) return alert('Thư mục đã chọn không còn tồn tại.');
        account.bookmarks.unshift({ key, type, id, parentId, folder, createdAt: Date.now() });
    }
    saveAccounts();
    renderPosts();
    renderResources();
    if (document.getElementById('dashboard-section').style.display === 'block') renderDashboard();
};

// --- HELPER: GET DISPLAY NAME ---
function getAuthorName(username) {
    if (username === 'System') return 'Hệ thống';
    if (username === 'Guest') return 'Khách';
    if (accountsData[username]) {
        return accountsData[username].fullname;
    }
    return username; 
}

// --- HELPER: ADVANCED TAG NORMALIZATION ---
function normalizeTag(tag) {
    if (!tag) return "";
    const normalized = String(tag)
        .replace(/[-_]/g, ' ')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
    const legacyAliases = {
        'java script': 'javascript',
        'h t m l': 'html',
        'c s s': 'css',
        'u i u x': 'ui ux'
    };
    return legacyAliases[normalized] || normalized;
}

function reconcileTagData() {
    postsData.forEach(post => {
        const originalTag = normalizeTag(Array.isArray(post.tags) ? post.tags[0] : '');
        post.tags = [APPROVED_TAGS.includes(originalTag) ? originalTag : 'other'];
        post.suggestedTag = null;
    });
}

function getPrimaryTag(post) {
    const tag = normalizeTag(post?.tags?.[0] || 'other');
    return APPROVED_TAGS.includes(tag) ? tag : 'other';
}

function reconcileLinkedData() {
    const usernames = new Set(Object.keys(accountsData));
    const cleanUserList = (values, self) => [...new Set((Array.isArray(values) ? values : [])
        .filter(username => typeof username === 'string' && username !== self && usernames.has(username)))];

    Object.entries(accountsData).forEach(([username, account]) => {
        account.fullname = typeof account.fullname === 'string' && account.fullname.trim() ? account.fullname.trim().slice(0, 50) : username;
        account.bio = typeof account.bio === 'string' ? account.bio.slice(0, 300) : '';
        account.friends = cleanUserList(account.friends, username);
        account.pending = cleanUserList(account.pending, username).filter(other => !account.friends.includes(other));
        account.rejected = cleanUserList(account.rejected, username).filter(other => !account.friends.includes(other) && !account.pending.includes(other));
        if (!account.bookmarkFolders.includes(DEFAULT_BOOKMARK_FOLDER)) account.bookmarkFolders.unshift(DEFAULT_BOOKMARK_FOLDER);
        account.bookmarkFolders = account.bookmarkFolders.slice(0, 10);
        const seenNotificationIds = new Set();
        account.notifications = account.notifications.filter(notification => {
            if (seenNotificationIds.has(notification.id)) return false;
            seenNotificationIds.add(notification.id);
            notification.type = typeof notification.type === 'string' ? notification.type : 'general';
            notification.message = notification.message.slice(0, 220);
            notification.read = notification.read === true;
            notification.createdAt = Number.isFinite(notification.createdAt) ? notification.createdAt : Date.now();
            return true;
        });
    });

    Object.entries(accountsData).forEach(([username, account]) => {
        account.friends.forEach(friend => {
            if (!accountsData[friend].friends.includes(username)) accountsData[friend].friends.push(username);
        });
        [...account.pending].forEach(other => {
            if (accountsData[other].pending.includes(username)) {
                account.pending = account.pending.filter(item => item !== other);
                accountsData[other].pending = accountsData[other].pending.filter(item => item !== username);
                if (!account.friends.includes(other)) account.friends.push(other);
                if (!accountsData[other].friends.includes(username)) accountsData[other].friends.push(username);
            }
        });
    });

    const sanitizeFeedback = (content, owner) => {
        content.reactions = Object.fromEntries(Object.entries(content.reactions || {})
            .filter(([username, value]) => usernames.has(username) && (value === 1 || value === -1)));
        content.reports = Object.fromEntries(Object.entries(content.reports || {})
            .filter(([username]) => usernames.has(username) && username !== owner));
    };
    const reconcileReplies = replies => (Array.isArray(replies) ? replies : []).filter(reply => reply && reply.moderationStatus !== 'removed').map(reply => {
        sanitizeFeedback(reply, reply.user);
        reply.subReplies = reconcileReplies(reply.subReplies);
        return reply;
    });

    postsData = postsData.filter(post => post.moderationStatus !== 'removed');
    postsData.forEach(post => {
        sanitizeFeedback(post, post.author);
        post.replies = reconcileReplies(post.replies);
    });

    resourcesData = resourcesData.filter(resource => resource.moderationStatus !== 'removed' && resource.approvalStatus !== 'rejected');
    resourcesData.forEach(resource => {
        sanitizeFeedback(resource, resource.owner);
        // Giữ nguyên trạng thái duyệt của tài liệu, kể cả Only Me.
    });

    Object.values(accountsData).forEach(account => {
        const seenBookmarks = new Set();
        account.bookmarks = account.bookmarks.filter(bookmark => {
            const exists = bookmark.type === 'post'
                ? postsData.some(post => post.id === bookmark.id)
                : resourcesData.some(resource => resource.id === bookmark.id);
            if (!exists || seenBookmarks.has(bookmark.key)) return false;
            seenBookmarks.add(bookmark.key);
            if (!account.bookmarkFolders.includes(bookmark.folder)) bookmark.folder = DEFAULT_BOOKMARK_FOLDER;
            return true;
        });
    });
}

// --- 3. NAVIGATION LOGIC ---
const sections = {
    forumHero: document.querySelector('.forum-hero'),
    forum: document.querySelector('.discussion-feed'),
    form: document.getElementById('post-creation-panel'),
    divider: document.getElementById('forum-divider'),
    resources: document.getElementById('resource-section'),
    dashboard: document.getElementById('dashboard-section'),
    moderation: document.getElementById('moderation-section'),
    profile: document.getElementById('profile-section')
};

window.switchSubTab = (group, tab) => {
    document.querySelectorAll(`[data-subtab-group="${group}"]`).forEach(button => {
        button.classList.toggle('active', button.dataset.subtab === tab);
    });
    document.querySelectorAll(`[data-subtab-panel^="${group}:"]`).forEach(panel => {
        panel.classList.toggle('active', panel.dataset.subtabPanel === `${group}:${tab}`);
    });
    if (group === 'dashboard' && tab === 'overview') renderDashboard();
    if (group === 'moderation') {
        if (tab === 'queue') renderModerationQueue();
        else if (tab === 'stats') renderAdminStats();
        else if (tab === 'accounts') renderAdminAccounts();
    }
};

function switchTab(tabName) {
    if (['dashboard', 'moderation', 'profile'].includes(tabName) && isLogin === 0) {
        alert("Vui lòng đăng nhập để xem khu vực này.");
        document.getElementById('login-btn').click();
        return; 
    }
    if (tabName === 'moderation' && !isTeacher()) return alert('Cần quyền Quản trị viên để truy cập mục này.');

    if (tabName !== 'forum') {
        currentSearchKeyword = '';
        const searchBar = document.getElementById('search-bar');
        if (searchBar) searchBar.value = '';
    }

    Object.values(sections).forEach(el => {
        if(el) el.style.display = 'none';
    });
    
    if(tabName === 'forum') {
        sections.forumHero.style.display = 'flex';
        sections.forum.style.display = 'block';
        sections.divider.style.display = 'block';
        renderPosts();
    } else if(tabName === 'resources') {
        sections.resources.style.display = 'block';
        renderResources();
    } else if(tabName === 'dashboard') {
        sections.dashboard.style.display = 'block';
        renderDashboard(); 
    } else if(tabName === 'moderation') {
        sections.moderation.style.display = 'block';
        renderModerationQueue();
        renderAdminStats();
        renderAdminAccounts();
    } else if(tabName === 'profile') {
        sections.profile.style.display = 'block';
        renderProfile(currentUser);
    }

    const activeNavId = `nav-${tabName}`;
    document.querySelectorAll('.navbar-links a[id^="nav-"]').forEach(link => {
        link.classList.toggle('active-tab', link.id === activeNavId);
    });
    navbarLinks?.classList.remove('active');
}

function renderProfile(username = currentUser) {
    const account = accountsData[username];
    if (!account) return;
    const ownProfile = username === currentUser;
    const authoredPosts = postsData.filter(post => post.author === username && isPubliclyBrowsable(post, 'post') && canAccessPost(post));
    const authoredResources = resourcesData.filter(resource => resource.owner === username && isPubliclyBrowsable(resource, 'resource') && canViewResource(resource));
    const replyCount = postsData.filter(canAccessPost).reduce((count, post) => count + countRepliesByUser(post.replies || [], username), 0);
    document.getElementById('profile-name').textContent = account.fullname;
    document.getElementById('profile-avatar-large').innerHTML = getAvatarHTML(account.fullname, 'avatar-lg');
    document.getElementById('profile-role').innerHTML = `${escapeHTML(username)} ${getRoleBadgeHTML(username)}`;
    document.getElementById('profile-bio').textContent = account.bio || 'Chưa có thông tin giới thiệu.';
    document.getElementById('profile-stats').innerHTML = `<p><strong>${authoredPosts.length}</strong> bài thảo luận công khai</p><p><strong>${authoredResources.length}</strong> tài liệu đã chia sẻ</p><p><strong>${replyCount}</strong> bình luận</p>`;
    document.getElementById('edit-profile-btn').style.display = ownProfile ? 'inline-flex' : 'none';
    document.getElementById('self-lock-btn').style.display = ownProfile && !isTeacher() ? 'inline-flex' : 'none';
    const activity = [...authoredPosts.map(post => ({ title: post.title, type: 'Bài thảo luận', date: post.createdAt })), ...authoredResources.map(resource => ({ title: resource.title, type: 'Tài liệu', date: resource.createdAt }))]
        .sort((a, b) => b.date - a.date).slice(0, 8);
    document.getElementById('profile-activity').innerHTML = activity.length ? `<ul>${activity.map(item => `<li><strong>${escapeHTML(item.type)}:</strong> ${escapeHTML(item.title)}</li>`).join('')}</ul>` : '<div class="empty-state">Chưa có hoạt động công khai nào.</div>';
}

function countRepliesByUser(replies, username) {
    return replies.reduce((total, reply) => {
        if (reply.moderationStatus !== 'visible') return total;
        return total + (reply.user === username ? 1 : 0) + countRepliesByUser(reply.subReplies || [], username);
    }, 0);
}

window.editOwnProfile = async () => {
    const account = accountsData[currentUser];
    if (!account) return;
    const values = await askFields('Chỉnh sửa hồ sơ', 'Cập nhật ngắn gọn thông tin công khai của bạn.', [
        { name: 'fullname', label: 'Tên hiển thị', value: account.fullname, maxLength: 50, required: true },
        { name: 'bio', label: 'Giới thiệu', value: account.bio || '', multiline: true, rows: 4, maxLength: 300 }
    ], 'Lưu hồ sơ');
    if (!values) return;
    const fullname = values.fullname.trim();
    if (fullname.length < 2 || fullname.length > 50) return alert('Tên hiển thị phải từ 2–50 ký tự.');
    account.fullname = fullname;
    account.bio = values.bio.trim().slice(0, 300);
    accountData = { username: currentUser, ...account };
    if (!saveAccounts()) return;
    updateAuthUI(); renderProfile(currentUser); renderPosts(); renderResources();
};

window.viewProfile = username => {
    if (!accountsData[username]) return;
    switchTab('profile');
    renderProfile(username);
};

function renderTagSelector() {
    const select = document.getElementById('postTag');
    if (!select) return;
    const selected = APPROVED_TAGS.includes(select.value) ? select.value : FIXED_TOPICS[0].value;
    select.innerHTML = FIXED_TOPICS.map(topic => `<option value="${escapeHTML(topic.value)}">${escapeHTML(topic.label)}</option>`).join('');
    select.value = selected;
}

document.getElementById('nav-forum').addEventListener('click', (event) => {
    event.preventDefault();
    switchTab('forum');
});
document.getElementById('nav-resources').addEventListener('click', (event) => {
    event.preventDefault();
    switchTab('resources');
});
document.getElementById('nav-dashboard').addEventListener('click', (event) => {
    event.preventDefault();
    switchTab('dashboard');
});
document.getElementById('nav-moderation').addEventListener('click', (event) => {
    event.preventDefault();
    switchTab('moderation');
});
document.getElementById('profile-menu-btn').addEventListener('click', event => { event.preventDefault(); closeAccountFlyouts(); switchTab('profile'); });
function closeAccountFlyouts() {
    const profileButton = document.getElementById('profile-parent-btn');
    const profileSubmenu = document.getElementById('profile-submenu');
    const notificationButton = document.getElementById('notification-btn');
    const notificationPopover = document.getElementById('notification-popover');
    if (profileSubmenu) profileSubmenu.hidden = true;
    if (profileButton) profileButton.setAttribute('aria-expanded', 'false');
    if (notificationPopover) notificationPopover.hidden = true;
    if (notificationButton) notificationButton.setAttribute('aria-expanded', 'false');
}
document.getElementById('profile-parent-btn').addEventListener('click', event => {
    event.preventDefault();
    const submenu = document.getElementById('profile-submenu');
    const isOpening = submenu.hidden;
    document.getElementById('notification-popover').hidden = true;
    document.getElementById('notification-btn').setAttribute('aria-expanded', 'false');
    submenu.hidden = !isOpening;
    event.currentTarget.setAttribute('aria-expanded', String(isOpening));
});
document.getElementById('change-password-btn').addEventListener('click', async event => {
    event.preventDefault();
    if (isLogin === 0) return;
    closeAccountFlyouts();
    const values = await askFields('Đổi mật khẩu', 'Nhập mật khẩu hiện tại và mật khẩu mới từ 6–50 ký tự.', [
        { name: 'current', label: 'Mật khẩu hiện tại', type: 'password', autocomplete: 'current-password', maxLength: 50, required: true },
        { name: 'next', label: 'Mật khẩu mới', type: 'password', autocomplete: 'new-password', maxLength: 50, required: true },
        { name: 'confirm', label: 'Xác nhận mật khẩu mới', type: 'password', autocomplete: 'new-password', maxLength: 50, required: true }
    ], 'Đổi mật khẩu');
    if (!values) return;
    const account = accountsData[currentUser];
    if (account.password !== values.current) return alert('Mật khẩu hiện tại không chính xác.');
    if (values.next.trim().length < 6 || values.next.length > 50) return alert('Mật khẩu mới phải từ 6–50 ký tự và không được chỉ gồm khoảng trắng.');
    if (values.next !== values.confirm) return alert('Mật khẩu mới xác nhận không khớp.');
    account.password = values.next;
    if (saveAccounts()) showToast('Đã đổi mật khẩu thành công.', 'info');
});
document.getElementById('notification-btn').addEventListener('click', () => {
    const popover = document.getElementById('notification-popover');
    const willOpen = popover.hidden;
    document.getElementById('profile-submenu').hidden = true;
    document.getElementById('profile-parent-btn').setAttribute('aria-expanded', 'false');
    popover.hidden = !willOpen;
    document.getElementById('notification-btn').setAttribute('aria-expanded', String(willOpen));
    if (willOpen) renderNotificationPreview();
});

window.togglePostForm = () => {
    if (isLogin === 0) {
        document.getElementById('login-btn').click();
        return;
    }
    const form = sections.form;
    const willOpen = form.style.display === 'none' || !form.style.display;
    form.style.display = willOpen ? 'block' : 'none';
    if (willOpen) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// --- 4. AUTHENTICATION LOGIC ---
const modal = document.getElementById('login-modal');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginBtnItem = document.getElementById('login-link-item');
const userDropdown = document.getElementById('user-dropdown');
const displayFullname = document.getElementById('display-fullname');
displayFullname.addEventListener('click', event => {
    event.preventDefault();
    const isOpening = !userDropdown.classList.contains('open');
    userDropdown.classList.toggle('open', isOpening);
    if (!isOpening) closeAccountFlyouts();
});
document.addEventListener('click', event => {
    if (!userDropdown.contains(event.target)) {
        userDropdown.classList.remove('open');
        closeAccountFlyouts();
    }
});

function updateAuthUI() {
    const loggedIn = isLogin === 1 && accountsData[currentUser];
    loginBtnItem.style.display = loggedIn ? "none" : "block";
    userDropdown.style.display = loggedIn ? "block" : "none";
    if (loggedIn) {
        displayFullname.innerHTML = `${getAvatarHTML(accountsData[currentUser].fullname, 'avatar-sm')}<span>${escapeHTML(accountsData[currentUser].fullname)} ${getRoleBadgeHTML(currentUser)} ▾</span>`;
    }
    const moderationNav = document.getElementById('moderation-nav-item');
    if (moderationNav) moderationNav.style.display = isTeacher() ? 'block' : 'none';
    updateNotificationBadge();
    for (const id of ['search-bar','resource-search','resource-category-filter','resource-visibility-filter','resource-sort']) {
        const input = document.getElementById(id);
        if (input) {
            input.disabled = !loggedIn;
            if (input.tagName === 'INPUT') {
                const defaultPlaceholder = id === 'resource-search' ? 'Tìm kiếm tài liệu...' : 'Tìm kiếm bài thảo luận...';
                input.placeholder = loggedIn ? defaultPlaceholder : 'Đăng nhập để tìm kiếm';
            }
        }
    }
    for (const button of document.querySelectorAll('[data-filter],[data-sort]')) {
        button.disabled = !loggedIn;
        button.title = loggedIn ? (button.dataset.sort === 'interactions' ? 'Sắp xếp theo tổng lượt thích, không thích và bình luận' : '') : 'Đăng nhập để dùng bộ lọc';
    }
}

document.getElementById('login-btn').addEventListener('click', () => {
    modal.style.display = "flex";
    loginForm.style.display = "block";
    registerForm.style.display = "none";
});

window.closeModal = () => { modal.style.display = "none"; };

document.getElementById('show-register-btn').addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.style.display = "none";
    registerForm.style.display = "block";
});

document.getElementById('show-login-btn').addEventListener('click', (e) => {
    e.preventDefault();
    registerForm.style.display = "none";
    loginForm.style.display = "block";
});

document.getElementById('logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    accountData = {};
    A = null;
    isLogin = 0;
    currentUser = "Guest";
    sessionStorage.removeItem(STORAGE_KEYS.session);
    updateAuthUI();
    
    alert("Đã đăng xuất thành công.");
    switchTab('forum'); // Secure redirect to main feed
});

document.getElementById('perform-login-btn').addEventListener('click', () => {
    const rawUserInput = document.getElementById('login-username').value.trim();
    const passInput = document.getElementById('login-password').value;

    if(!rawUserInput || !passInput.trim()) return alert("Vui lòng điền đầy đủ thông tin bắt buộc.");

    const input = rawUserInput.toLowerCase();
    const userInput = Object.prototype.hasOwnProperty.call(accountsData, input)
        ? input
        : Object.keys(accountsData).find(name => (accountsData[name].email || '').toLowerCase() === input);
    if (!userInput || !Object.prototype.hasOwnProperty.call(accountsData, userInput)) return alert("Không tìm thấy tài khoản.");

    const userAccount = accountsData[userInput];
    if (userAccount.password !== passInput) return alert("Sai mật khẩu.");
    if (userAccount.trangThai === 2) return alert('Tài khoản đã bị Quản trị viên khóa, không thể đăng nhập.');
    // Trạng thái 1: Người dùng tự khóa; nhập đúng mật khẩu sẽ kích hoạt lại.
    if (userAccount.trangThai === 1) {
        userAccount.trangThai = 0;
        if (!saveAccounts()) return alert('Không thể mở lại tài khoản.');
    }

    isLogin = 1;
    currentUser = userInput;
    A = { maNguoiDung: userInput, vaiTro: userAccount.role };
    accountData = { username: userInput, ...userAccount };
    sessionStorage.setItem(STORAGE_KEYS.session, currentUser);
    updateAuthUI();
    modal.style.display = "none";
    
    if(sections.dashboard.style.display === 'block') {
        renderDashboard();
    }

    document.getElementById('login-username').value = "";
    document.getElementById('login-password').value = "";
    
    renderPosts();
    renderResources();
});

document.getElementById('perform-register-btn').addEventListener('click', () => {
    const user = document.getElementById('reg-username').value.trim().toLowerCase();
    const full = document.getElementById('reg-fullname').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const pass = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if(!user || !email || !full || !pass || !confirm) return alert("Vui lòng nhập đủ thông tin bắt buộc.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return alert('Email không đúng định dạng.');
    if (Object.values(accountsData).some(account => account.email === email)) return alert('Email đã được sử dụng.');
    if (!/^[a-z0-9_]{3,20}$/.test(user)) return alert("Tên đăng nhập phải từ 3–20 ký tự, chỉ gồm chữ cái không dấu, chữ số hoặc dấu gạch dưới (_).");
    if (full.length < 2 || full.length > 50) return alert("Họ và tên phải từ 2–50 ký tự.");
    if (pass.trim().length < 6 || pass.length > 50) return alert("Mật khẩu phải từ 6–50 ký tự và không được chỉ gồm khoảng trắng.");
    if (Object.prototype.hasOwnProperty.call(accountsData, user)) return alert("Tên tài khoản này đã tồn tại.");
    if (pass !== confirm) return alert("Mật khẩu xác nhận không khớp.");

    accountsData[user] = { 
        fullname: full, 
        email,
        bio: '',
        password: pass,
        role: 'user',
        trangThai: 0,
        friends: [],       
        pending: [],       
        rejected: [],
        notifications: [],
        bookmarks: [],
        bookmarkFolders: [DEFAULT_BOOKMARK_FOLDER]
    };
    
    if (!saveAccounts()) return;

    alert("Đăng ký thành công! Vui lòng đăng nhập.");
    registerForm.style.display = "none";
    loginForm.style.display = "block";
    
    document.getElementById('reg-username').value = "";
    document.getElementById('reg-email').value = "";
    document.getElementById('reg-fullname').value = "";
    document.getElementById('reg-password').value = "";
    document.getElementById('reg-confirm').value = "";
});

// --- 5. POST CREATION ---
document.getElementById('submitPostBtn').addEventListener('click', () => {
    if(isLogin === 0) return alert("Vui lòng đăng nhập để đăng bài.");

    const title = document.getElementById('postTitle').value.trim();
    const content = document.getElementById('postContent').value.trim();
    const selectedTag = document.getElementById('postTag').value;
    const visibility = document.getElementById('postVisibility').value;

    if(title.length < 5 || title.length > 100) return alert("Tiêu đề phải từ 5–100 ký tự.");
    if(content.length < 10 || content.length > 2000) return alert("Nội dung phải từ 10–2000 ký tự.");
    if (!['public', 'friend', 'only-me'].includes(visibility)) return alert("Phạm vi hiển thị không hợp lệ.");
    if (!APPROVED_TAGS.includes(selectedTag)) return alert('Vui lòng chọn một chủ đề hợp lệ.');

    const requiresLinkReview = visibility !== 'only-me' && getUrls(`${title} ${content}`).length > 0;

    const newPost = {
        id: createId(),
        title, 
        content, 
        author: currentUser, 
        tags: [selectedTag],
        suggestedTag: null,
        status: 'unsolved',
        reactions: {},
        reports: {},
        contentVersion: 1,
        acceptedReplyId: null,
        createdAt: Date.now(),
        editedAt: null,
        replies: [],
        visibility: visibility,
        moderationStatus: 'pending',
        hiddenReason: requiresLinkReview ? 'new-link-review' : null,
        rejectionReason: requiresLinkReview ? 'Bài viết mới có chứa liên kết cần kiểm duyệt.' : null
    };
    postsData.unshift(newPost);

    if (!saveToLocal()) return renderPosts();
    notifyTeachers('review', `${getAuthorName(currentUser)} vừa tạo bài chờ duyệt.`, { type: 'post', id: newPost.id });
    alert('Bài viết đã được gửi và đang chờ Quản trị viên duyệt.');
    renderPosts();
    
    document.getElementById('postTitle').value = '';
    document.getElementById('postContent').value = '';
    document.getElementById('postTag').value = FIXED_TOPICS[0].value;
    sections.form.style.display = 'none';
});

// --- HELPER: GET COMMENT STATISTICS ---
function getCommentStats(replies) {
    let stats = { total: 0, textOnly: 0, withMedia: 0 };
    if (!replies) return stats;
    
    for (let r of replies) {
        const restricted = ['hidden', 'changes-requested', 'removed'].includes(r.moderationStatus);
        if (restricted || r.deleted) {
            const nestedStats = getCommentStats(r.subReplies || []);
            stats.total += nestedStats.total;
            stats.textOnly += nestedStats.textOnly;
            stats.withMedia += nestedStats.withMedia;
            continue;
        }
        stats.total++;
        if (r.media) {
            stats.withMedia++;
        } else {
            stats.textOnly++;
        }
        
        if (r.subReplies && r.subReplies.length > 0) {
            let subStats = getCommentStats(r.subReplies);
            stats.total += subStats.total;
            stats.textOnly += subStats.textOnly;
            stats.withMedia += subStats.withMedia;
        }
    }
    return stats;
}

// Đếm tổng lượt tương tác (Thích + Không thích + Bình luận hiển thị).
function getPostInteractionCount(post) {
    return getPostReactionCounts(post).total + getCommentStats(post.replies).total;
}

// --- 6. RENDER ENGINE ---
function sortTopLevelReplies(post) {
    return [...(post.replies || [])].sort((first, second) => second.id - first.id);
}

window.toggleContentMenu = menuId => {
    document.querySelectorAll('.content-menu.open').forEach(menu => {
        if (menu.id !== menuId) menu.classList.remove('open');
    });
    document.getElementById(menuId)?.classList.toggle('open');
};

function closeContentMenus() {
    document.querySelectorAll('.content-menu.open').forEach(menu => menu.classList.remove('open'));
}

function renderPostMenu(post) {
    if (isLogin === 0) return '';
    const ownerControls = isPostOwner(post) && post.moderationStatus !== 'removed' ? `
        <button onclick="editPost(${post.id})">Sửa bài viết</button>
        <button class="danger-action" onclick="deletePost(${post.id})">Xóa bài viết</button>` : '';
    return `<div class="menu-wrap">
        <button class="icon-btn" aria-label="Thêm tùy chọn bài thảo luận" onclick="toggleContentMenu('post-menu-${post.id}')">⋯</button>
        <div class="content-menu" id="post-menu-${post.id}">
            ${renderBookmarkButton('post', post.id)}
            ${renderReportButton(post, 'post')}
            ${ownerControls}
        </div>
    </div>`;
}

function renderPosts() {
    const container = document.getElementById('postsContainer');
    if(!container) return;
    
    container.innerHTML = '';
    const renderedPosts = [...postsData];
    if (currentSortMode === 'interactions') {
        renderedPosts.sort((a, b) =>
            getPostInteractionCount(b) - getPostInteractionCount(a) ||
            (b.id || 0) - (a.id || 0)
        );
    } else {
        renderedPosts.sort((a, b) => (b.id || 0) - (a.id || 0));
    }

    let renderedCount = 0;
    renderedPosts.forEach(post => {
        // Tiến trình 2.2: CHỈ bài đã duyệt, rồi kiểm tra Public/Friends/Only Me.
        if (!canAccessPost(post)) return;
        const restrictedByModeration = false;

        const canReviewPost = isPostOwner(post);

        if (currentTagFilter && getPrimaryTag(post) !== currentTagFilter) return;
        if (currentSearchKeyword) {
            const text = (post.title + " " + post.content).toLowerCase();
            if (!text.includes(currentSearchKeyword)) return;
        }

        const primaryTag = getPrimaryTag(post);
        const tagsHTML = `<span class="post-tag" data-tag="${escapeHTML(primaryTag)}" onclick="selectTag(this.dataset.tag)">#${escapeHTML(getTagLabel(primaryTag))}</span>`;
        const repliesHTML = sortTopLevelReplies(post).map(reply => generateRecursiveReplyHTML(reply, post.id, 0)).join('');
        const authorDisplayName = getAuthorName(post.author);
        const moderationBadge = getModerationBadgeHTML(post.moderationStatus);
        const postIsVisible = post.moderationStatus === 'visible';
        const commentsAreOpen = postIsVisible && isLogin === 1;

        // Comment Statistics
        const commentStats = getCommentStats(post.replies);
        const commentBtnText = `Bình luận (${commentStats.total})`;

        const div = document.createElement('div');
        div.classList.add('post-card');
        div.dataset.postId = post.id;
        div.innerHTML = `
            <div class="post-top-row">
                <div class="post-meta">
                    ${getAvatarHTML(authorDisplayName, 'avatar-xs')}
                    <strong>${escapeHTML(authorDisplayName)}</strong>
                    ${getRoleBadgeHTML(post.author)}
                    <span class="meta-dot">·</span>
                    <span>${escapeHTML(getVisibilityLabel(post.visibility))}</span>
                    <span class="meta-dot">·</span>
                    ${tagsHTML}
                </div>
                <div class="card-heading-actions">${moderationBadge} ${renderPostMenu(post)}</div>
            </div>
            <h3 class="post-title">${escapeHTML(post.title)}</h3>
            <p class="post-body">${escapeHTML(post.content)} ${post.editedAt ? '<span class="edited-label">(đã chỉnh sửa)</span>' : ''}</p>
            ${post.rejectionReason && canReviewPost ? `<p class="content-hidden"><strong>Ghi chú Quản trị viên:</strong> ${escapeHTML(post.rejectionReason)}</p>` : ''}
            <div class="post-footer">
                ${renderPostReactions(post)}
                <button class="btn-reply" onclick="toggleReplyBox(${post.id})">${commentBtnText}</button>
            </div>
            
            <div class="reply-section" id="reply-box-${post.id}">
                <div class="existing-replies">${repliesHTML}</div>
                ${postIsVisible && isLogin === 0 ? '<div class="comments-closed"><button class="text-btn" onclick="document.getElementById(\'login-btn\').click()">Đăng nhập</button> để thích, bình luận, báo cáo hoặc lưu bài thảo luận này.</div>' : ''}
                ${commentsAreOpen ? `<div class="reply-input-area">
                    <input type="text" id="reply-input-${post.id}" maxlength="1000" placeholder="Viết bình luận...">
                    <input type="url" id="reply-media-${post.id}" maxlength="500" placeholder="Liên kết ảnh/video (tùy chọn)">
                    <button class="btn-primary btn-sm" onclick="addReply(${post.id})">Gửi</button>
                </div>` : ''}
            </div>
        `;
        container.appendChild(div);
        renderedCount++;
    });

    if (renderedCount === 0) {
        container.innerHTML = '<div class="empty-state">Không có bài thảo luận nào phù hợp với bộ lọc hiện tại.</div>';
    }

    if (openedPostId !== null) {
        document.getElementById(`reply-box-${openedPostId}`)?.classList.add('open');
    }

    document.querySelectorAll('[data-filter="all"]').forEach(button => {
        button.classList.toggle('active', currentSortMode === 'newest' && !currentTagFilter);
    });
    document.querySelectorAll('[data-sort]').forEach(button => {
        button.classList.toggle('active', button.dataset.sort === currentSortMode);
    });
}

function generateRecursiveReplyHTML(reply, postId, depth = 0) {
    const canReviewReply = isTeacher() || canManageContent(reply, 'reply');
    if (['hidden', 'changes-requested', 'removed'].includes(reply.moderationStatus)) return '';

    const nestedHTML = (reply.subReplies || []).map(sub => generateRecursiveReplyHTML(sub, postId, depth + 1)).join('');
    
    let mediaHTML = '';
    mediaHTML = getMediaHTML(reply.media);

    const replyAuthorName = getAuthorName(reply.user);
    const moderationBadge = getModerationBadgeHTML(reply.moderationStatus);
    const canReply = !reply.deleted && reply.moderationStatus === 'visible' && isLogin === 1;

    return `
        <div class="reply-comment" data-reply-id="${reply.id}" style="margin-left: ${reply.subReplies ? '0' : '20px'}">
            <div class="reply-header-box">
                <span class="reply-author">${escapeHTML(replyAuthorName)} ${getRoleBadgeHTML(reply.user)} ${moderationBadge}</span>
                <span class="timestamp">${escapeHTML(reply.timestamp || '')}</span>
            </div>
            <div class="reply-content-box">
                ${reply.deleted ? '<em class="deleted-reply">Bình luận đã được xóa</em>' : escapeHTML(reply.text || '')} ${reply.editedAt ? '<span class="edited-label">(đã chỉnh sửa)</span>' : ''}
                ${reply.deleted ? '' : mediaHTML}
                ${reply.rejectionReason && canReviewReply ? `<p class="content-hidden"><strong>Ghi chú Quản trị viên:</strong> ${escapeHTML(reply.rejectionReason)}</p>` : ''}
            </div>
            <div class="reply-actions">
                 ${canReply ? `<span class="reply-btn-text" onclick="toggleSubReplyBox(${reply.id})">Trả lời</span>` : ''}
                 ${canManageContent(reply, 'reply') && !reply.deleted ? `<span class="reply-btn-text" onclick="editReply(${postId}, ${reply.id})">Sửa</span><span class="reply-btn-text danger-text" onclick="deleteReply(${postId}, ${reply.id})">Xóa</span>` : ''}
                 ${reply.deleted ? '' : renderReportButton(reply, 'reply', postId)}
            </div>
            
            <div class="sub-reply-input-area" id="sub-reply-box-${reply.id}" style="display:none;">
                <input type="text" id="sub-reply-input-${reply.id}" maxlength="1000" placeholder="Trả lời ${escapeHTML(replyAuthorName)}...">
                <input type="url" id="sub-reply-media-${reply.id}" maxlength="500" placeholder="Liên kết ảnh/video (không bắt buộc)">
                <button class="btn-primary btn-sm" onclick="addNestedReply(${postId}, ${reply.id})">Gửi</button>
            </div>
            <div class="sub-reply-container">
                ${nestedHTML}
            </div>
        </div>
    `;
}

// --- 7. ACTIONS (ASYNC) ---
window.reactToPost = (id, value) => {
    if (isLogin === 0) return alert('Vui lòng đăng nhập để tương tác bài viết.');
    if (value !== 1 && value !== -1) return;
    const post = postsData.find(item => item.id === id);
    if (!post || !canAccessPost(post)) return;
    if (!post.reactions || typeof post.reactions !== 'object') post.reactions = {};
    if (post.reactions[currentUser] === value) {
        delete post.reactions[currentUser];
    } else {
        post.reactions[currentUser] = value;
    }
    if (!saveToLocal()) return;
    renderPosts();
};

window.addReply = async (id) => {
    if(isLogin === 0) return alert("Vui lòng đăng nhập để bình luận.");
    const post = postsData.find(item => item.id === id);
    if (!post || !canAccessPost(post)) return alert('Không có quyền bình luận bài này.');
    const input = document.getElementById(`reply-input-${id}`);
    const mediaUrl = document.getElementById(`reply-media-${id}`).value.trim();
    const text = input.value.trim();

    if (mediaUrl && !isValidHttpUrl(mediaUrl)) return alert('Liên kết tệp đính kèm phải bắt đầu bằng http:// hoặc https://.');

    if (text.length > 1000) return alert("Bình luận không được vượt quá 1000 ký tự.");
    if(text || mediaUrl) {
        if (!Array.isArray(post.replies)) post.replies = [];
        const newReply = {
            id: createId(), 
            user: currentUser, 
            text,
            media: mediaUrl || null,
            timestamp: new Date().toLocaleString('vi-VN'),
            subReplies: [],
            reactions: {},
            reports: {},
            contentVersion: 1,
            editedAt: null,
            moderationStatus: 'visible',
            hiddenReason: null
        };
        post.replies.push(newReply);
        if (!saveToLocal()) return renderPosts();
        addNotification(post.author, 'reply', `${getAuthorName(currentUser)} đã bình luận vào bài thảo luận của bạn.`, { type: 'reply', id: newReply.id, parentId: post.id });
        renderPosts();
    }
};

function findReplyById(replies, targetId) {
    for (let r of replies) {
        if (r.id === targetId) return r;
        if (r.subReplies) {
            const found = findReplyById(r.subReplies, targetId);
            if (found) return found;
        }
    }
    return null;
}

function findParentPostId(replyId) {
    const post = postsData.find(item => findReplyById(item.replies || [], replyId));
    return post?.id ?? null;
}

window.addNestedReply = async (postId, parentReplyId) => {
    if(isLogin === 0) return alert("Vui lòng đăng nhập để trả lời.");
    
    const input = document.getElementById(`sub-reply-input-${parentReplyId}`);
    const mediaUrl = document.getElementById(`sub-reply-media-${parentReplyId}`).value.trim();
    const text = input.value.trim();

    if (mediaUrl && !isValidHttpUrl(mediaUrl)) return alert('Liên kết tệp đính kèm phải bắt đầu bằng http:// hoặc https://.');

    if (text.length > 1000) return alert("Bình luận không được vượt quá 1000 ký tự.");
    if(!text && !mediaUrl) return;

    const post = postsData.find(p => p.id === postId);
    if (!post || !canAccessPost(post)) return alert('Không có quyền trả lời bài này.');
    const parentNode = findReplyById(post.replies, parentReplyId);

    if (parentNode && parentNode.moderationStatus === 'visible') {
        if (!parentNode.subReplies) parentNode.subReplies = [];
        const newReply = {
            id: createId(),
            user: currentUser, 
            text,
            media: mediaUrl || null,
            timestamp: new Date().toLocaleString('vi-VN'),
            subReplies: [],
            reactions: {},
            reports: {},
            contentVersion: 1,
            editedAt: null,
            moderationStatus: 'visible',
            hiddenReason: null
        };
        parentNode.subReplies.push(newReply);
        if (!saveToLocal()) return renderPosts();
        addNotification(parentNode.user, 'reply', `${getAuthorName(currentUser)} đã trả lời bình luận của bạn.`, { type: 'reply', id: newReply.id, parentId: post.id });
        if (post.author !== parentNode.user) {
            addNotification(post.author, 'reply', `${getAuthorName(currentUser)} đã thêm phản hồi trong bài thảo luận của bạn.`, { type: 'reply', id: newReply.id, parentId: post.id });
        }
        renderPosts();
    }
};

window.editPost = async (id) => {
    closeContentMenus();
    const post = postsData.find(item => item.id === id);
    if (!post || !isPostOwner(post) || post.moderationStatus === 'removed') return;
    const values = await askFields('Sửa bài thảo luận', 'Cập nhật nội dung hoặc phạm vi hiển thị sẽ gửi lại bài để Quản trị viên duyệt.', [
        { name: 'title', label: 'Tiêu đề', value: post.title, maxLength: 100, required: true },
        { name: 'content', label: 'Nội dung mô tả', value: post.content, multiline: true, rows: 5, maxLength: 2000, required: true },
        {
            name: 'visibility',
            label: 'Phạm vi hiển thị',
            type: 'select',
            value: post.visibility || 'public',
            options: [
                { value: 'public', label: 'Công khai (Mọi người)' },
                { value: 'friend', label: 'Chỉ bạn bè' },
                { value: 'only-me', label: 'Chỉ mình tôi' }
            ],
            required: true
        }
    ], 'Lưu thay đổi');
    if (!values) return;
    const cleanTitle = values.title.trim();
    const cleanContent = values.content.trim();
    const newVisibility = values.visibility;
    if (cleanTitle.length < 5 || cleanTitle.length > 100) return alert('Tiêu đề phải từ 5–100 ký tự.');
    if (cleanContent.length < 10 || cleanContent.length > 2000) return alert('Nội dung phải từ 10–2000 ký tự.');
    if (!['public', 'friend', 'only-me'].includes(newVisibility)) return alert('Phạm vi hiển thị không hợp lệ.');
    post.title = cleanTitle;
    post.content = cleanContent;
    post.visibility = newVisibility;
    post.editedAt = Date.now();
    post.contentVersion = (post.contentVersion || 1) + 1;
    post.moderationStatus = 'pending';
    post.hiddenReason = 'edited-content-review';
    post.rejectionReason = linksChanged('', cleanContent) ? 'Nội dung vừa sửa có chứa liên kết cần kiểm duyệt.' : null;
    if (!saveToLocal()) return renderPosts();
    notifyTeachers('review', `${getAuthorName(currentUser)} đã sửa bài và đang chờ duyệt lại.`, { type: 'post', id: post.id });
    alert('Đã lưu thay đổi và gửi bài vào danh sách chờ Quản trị viên duyệt.');
    renderPosts();
    if (sections.dashboard.style.display === 'block') renderDashboard();
};

window.deletePost = async id => {
    const post = postsData.find(item => item.id === id);
    if (!post || !A || post.author !== A.maNguoiDung) return alert('Bạn không có quyền xóa bài viết.');
    if (!await askConfirmation('Xóa bài viết?', 'Bài viết sẽ không còn hiển thị trong danh sách.', 'Xóa bài')) return;
    const before = postsData;
    postsData = postsData.filter(item => item.id !== id);
    if (!saveToLocal()) { postsData = before; return; }
    renderPosts();
    if (sections.dashboard.style.display === 'block') renderDashboard();
    showToast('Đã xóa bài viết.', 'info');
};

window.editReply = async (postId, replyId) => {
    const post = postsData.find(item => item.id === postId);
    const reply = post ? findReplyById(post.replies || [], replyId) : null;
    if (!reply || reply.deleted || !canManageContent(reply, 'reply') || reply.moderationStatus === 'removed') return;
    const text = await askText('Sửa bình luận', 'Chỉnh sửa nội dung bình luận của bạn.', 'Bình luận', reply.text || '', { multiline: true, rows: 5, maxLength: 1000, confirmLabel: 'Lưu thay đổi', required: Boolean(reply.text) });
    if (text === null) return;
    const cleanText = text.trim();
    if (!cleanText && !reply.media) return alert('Bình luận cần có nội dung văn bản hoặc tệp đính kèm.');
    if (cleanText.length > 1000) return alert('Bình luận không được vượt quá 1000 ký tự.');
    const requiresReview = linksChanged(reply.text || '', cleanText) ||
        reply.moderationStatus === 'hidden' || reply.moderationStatus === 'changes-requested';
    reply.text = cleanText;
    reply.editedAt = Date.now();
    reply.contentVersion = (reply.contentVersion || 1) + 1;
    reply.reactions = {};
    if (requiresReview) {
        reply.moderationStatus = 'changes-requested';
        reply.hiddenReason = 'edited-content-review';
        reply.rejectionReason = linksChanged('', cleanText) ? 'Bình luận vừa sửa có chứa liên kết cần kiểm duyệt.' : reply.rejectionReason;
    }
    if (!saveToLocal()) return renderPosts();
    if (requiresReview) {
        notifyTeachers('review', `${getAuthorName(currentUser)} đã sửa một bình luận cần kiểm duyệt.`, { type: 'reply', id: reply.id, parentId: postId });
        alert('Đã lưu thay đổi và gửi bình luận tới hàng chờ kiểm duyệt.');
    }
    renderPosts();
};

window.deleteReply = async (postId, replyId) => {
    const post = postsData.find(item => item.id === postId);
    const reply = post ? findReplyById(post.replies || [], replyId) : null;
    if (!A || !reply || reply.deleted || (reply.user !== A.maNguoiDung && !isTeacher())) {
        return alert('Không có quyền xóa bình luận này.');
    }
    if (!await askConfirmation('Xóa bình luận?', 'Nội dung bình luận sẽ bị ẩn; các câu trả lời bên dưới vẫn được giữ.', 'Xóa bình luận')) return;
    reply.deleted = true;
    reply.text = '';
    reply.media = null;
    reply.reactions = {};
    reply.reports = {};
    if (!saveToLocal()) return;
    renderPosts();
    showToast('Đã xóa bình luận.', 'info');
};

window.toggleReplyBox = (id) => {
    const replyBox = document.getElementById(`reply-box-${id}`);
    if (!replyBox) return;
    const willOpen = !replyBox.classList.contains('open');
    document.querySelectorAll('.reply-section.open').forEach(box => box.classList.remove('open'));
    replyBox.classList.toggle('open', willOpen);
    openedPostId = willOpen ? id : null;
};
window.toggleSubReplyBox = (replyId) => {
    const box = document.getElementById(`sub-reply-box-${replyId}`);
    box.style.display = box.style.display === 'none' ? 'flex' : 'none';
};

window.filterPosts = () => {
    if (!A) return alert('Hãy đăng nhập để lọc bài viết.');
    currentSortMode = 'newest';
    currentTagFilter = '';
    renderPosts();
};
window.selectTag = (tag) => {
    if (!A) return alert('Hãy đăng nhập để tìm theo chủ đề.');
    currentTagFilter = currentTagFilter === tag ? '' : tag;
    renderPosts();
};
window.sortByInteractions = () => {
    if (!A) return alert('Hãy đăng nhập để sắp xếp.');
    currentSortMode = currentSortMode === 'interactions' ? 'newest' : 'interactions';
    renderPosts();
};
const topicSearchBar = document.getElementById('search-bar');
const unlockTopicSearch = () => topicSearchBar.removeAttribute('readonly');
topicSearchBar.addEventListener('focus', unlockTopicSearch);
topicSearchBar.addEventListener('pointerdown', unlockTopicSearch, { once: true });
topicSearchBar.addEventListener('input', (event) => {
    if (!A) return;
    currentSearchKeyword = event.target.value.trim().toLowerCase();
    renderPosts();
});

// Some browsers restore form values despite autocomplete="off". Reset on normal
// loads and back/forward cache restores, then unlock only when the user interacts.
window.addEventListener('pageshow', () => {
    currentSearchKeyword = '';
    topicSearchBar.value = '';
    topicSearchBar.setAttribute('readonly', '');
    if (sections.forum.style.display === 'block') renderPosts();
});

// --- FRIEND MANAGEMENT LOGIC ---
window.sendFriendRequest = (requestedUsername = null) => {
    if (!A || accountsData[A.maNguoiDung]?.trangThai !== 0) return alert('Bạn cần đăng nhập.');
    const rawTargetUser = requestedUsername || document.getElementById('friendSearchInput').value.trim();
    const targetUser = Object.prototype.hasOwnProperty.call(accountsData, rawTargetUser)
        ? rawTargetUser
        : rawTargetUser.toLowerCase();
    if (!targetUser) return alert("Vui lòng nhập tên đăng nhập.");
    if (targetUser === currentUser) return alert("Bạn không thể tự kết bạn với chính mình.");
    if (!accountsData[targetUser]) return alert("Không tìm thấy người dùng này.");

    const myData = accountsData[currentUser];
    const targetData = accountsData[targetUser];

    if (!targetData.pending) targetData.pending = [];
    if (!myData.friends) myData.friends = [];

    if (myData.friends.includes(targetUser)) return alert("Hai bạn đã là bạn bè.");
    if (targetData.pending.includes(currentUser)) return alert("Lời mời kết bạn đang chờ phản hồi.");
    if ((myData.pending || []).includes(targetUser)) {
        window.handleRequest(targetUser, 'accept');
        document.getElementById('friendSearchInput').value = '';
        return;
    }

    targetData.pending.push(currentUser);
    targetData.rejected = (targetData.rejected || []).filter(username => username !== currentUser);
    if (!saveAccounts()) return renderDashboard();
    addNotification(targetUser, 'friend-request', `${getAuthorName(currentUser)} đã gửi cho bạn lời mời kết bạn.`, { type: 'dashboard' });
    alert("Đã gửi lời mời kết bạn!");
    document.getElementById('friendSearchInput').value = '';
    renderFriendSearchResults();
};

function renderFriendSearchResults() {
    const input = document.getElementById('friendSearchInput');
    const container = document.getElementById('friend-search-results');
    if (!input || !container || isLogin === 0) return;
    const query = input.value.trim().toLowerCase();
    if (!query) { container.innerHTML = ''; return; }
    const mine = accountsData[currentUser];
    const users = Object.entries(accountsData).filter(([username, account]) => username !== currentUser && (`${username} ${account.fullname}`.toLowerCase().includes(query))).slice(0, 8);
    container.innerHTML = users.length ? users.map(([username, account]) => {
        const received = (mine.pending || []).includes(username);
        const sent = (account.pending || []).includes(currentUser);
        const friends = (mine.friends || []).includes(username);
        const actions = friends ? '<span class="relationship-label">Bạn bè</span>'
            : received ? `<button class="btn-primary btn-sm" onclick="handleRequest('${username}', 'accept')">Chấp nhận</button><button class="filter-btn" onclick="handleRequest('${username}', 'decline')">Từ chối</button>`
            : sent ? '<span class="relationship-label">Đã gửi lời mời</span>'
            : `<button class="btn-primary btn-sm" onclick="sendFriendRequest('${username}')">Kết bạn</button>`;
        return `<div class="friend-result"><div><strong>${escapeHTML(account.fullname)}</strong> <small>@${escapeHTML(username)}</small> ${getRoleBadgeHTML(username)}</div><div class="friend-result-actions">${actions}<button class="filter-btn" onclick="viewProfile('${username}')">Xem hồ sơ</button></div></div>`;
    }).join('') : '<div class="empty-state">Không tìm thấy thành viên nào phù hợp.</div>';
}
document.getElementById('friendSearchInput').addEventListener('input', renderFriendSearchResults);

window.handleRequest = (requester, action) => {
    const myData = accountsData[currentUser];
    const reqData = accountsData[requester];
    if (!myData || !reqData || !myData.pending.includes(requester)) return;
    
    myData.pending = myData.pending.filter(u => u !== requester);

    if (action === 'accept') {
        if (!myData.friends) myData.friends = [];
        if (!reqData.friends) reqData.friends = [];
        if (!myData.friends.includes(requester)) myData.friends.push(requester);
        if (!reqData.friends.includes(currentUser)) reqData.friends.push(currentUser);
        reqData.pending = (reqData.pending || []).filter(username => username !== currentUser);
        myData.rejected = (myData.rejected || []).filter(username => username !== requester);
        reqData.rejected = (reqData.rejected || []).filter(username => username !== currentUser);
    } else if (action === 'decline' || action === 'ignore') {
        if (!myData.rejected) myData.rejected = [];
        if (!myData.rejected.includes(requester)) myData.rejected.push(requester);
    }
    
    if (!saveAccounts()) return renderDashboard();
    if (action === 'accept') {
        addNotification(requester, 'friend-accepted', `${getAuthorName(currentUser)} đã chấp nhận lời mời kết bạn của bạn.`, { type: 'dashboard' });
        alert(`Bạn và ${getAuthorName(requester)} (@${requester}) đã trở thành bạn bè!`);
    }
    renderDashboard(); 
    renderFriendSearchResults();
};

window.removeFriend = async (friend) => {
    if (!await askConfirmation('Hủy kết bạn?', `Xóa ${getAuthorName(friend)} (@${friend}) khỏi danh sách bạn bè của cả hai người?`, 'Hủy kết bạn')) return;
    const myData = accountsData[currentUser];
    const friendData = accountsData[friend];
    if (!myData || !friendData) return;
    myData.friends = (myData.friends || []).filter(user => user !== friend);
    friendData.friends = (friendData.friends || []).filter(user => user !== currentUser);
    if (!saveAccounts()) return renderDashboard();
    renderDashboard();
    renderPosts();
};

window.showQRCode = () => {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=Learning2ne1_add_${currentUser}`;
    showAppDialog({ title: 'Chia sẻ mã kết bạn', message: `Đây là mã kết bạn demo cho tài khoản ${currentUser}. Ở phiên bản đầy đủ, hình ảnh mã QR sẽ được hiển thị tại đây.\n\n${qrUrl}`, confirmLabel: 'Đóng', cancelLabel: null });
};

window.changeVisibility = (id, newVisibility) => {
    const post = postsData.find(p => p.id === id);
    if (post && isPostOwner(post) && ['public', 'friend', 'only-me'].includes(newVisibility)) {
        const requiresLinkReview = post.visibility === 'only-me' && newVisibility !== 'only-me' && getUrls(`${post.title} ${post.content}`).length > 0;
        post.visibility = newVisibility;
        if (true) {
            post.moderationStatus = 'pending';
            post.hiddenReason = 'sharing-link-review';
            post.rejectionReason = requiresLinkReview ? 'Bài viết được chia sẻ có chứa liên kết cần kiểm duyệt.' : 'Bài viết đã đổi phạm vi hiển thị và đang chờ Quản trị viên duyệt lại.';
        }
        if (!saveToLocal()) return renderPosts();
        if (true) notifyTeachers('review', `${getAuthorName(currentUser)} đã thay đổi phạm vi hiển thị của một bài viết và đang chờ duyệt lại.`, { type: 'post', id: post.id });
        renderPosts();
        if (document.getElementById('dashboard-section').style.display === 'block') {
            renderDashboard();
        }
    }
};

// --- 8. DASHBOARD & DATA ---
function getBookmarkLabel(bookmark) {
    if (!canOpenSavedTarget(bookmark)) return null;
    if (bookmark.type === 'resource') return resourcesData.find(item => item.id === bookmark.id)?.title || null;
    const post = postsData.find(item => item.id === bookmark.id);
    if (!post) return null;
    return bookmark.type === 'post' ? post.title : null;
}

function canOpenSavedTarget(target) {
    if (target.type === 'resource') {
        const resource = resourcesData.find(item => item.id === target.id);
        return Boolean(resource && canViewResource(resource));
    }
    const postId = target.type === 'reply' ? target.parentId : target.id;
    const post = postsData.find(item => item.id === postId);
    if (!canAccessPost(post) || !isPubliclyBrowsable(post, 'post')) return false;
    return target.type === 'post' || target.type === 'reply';
}

window.openSavedTarget = (type, id, parentId = null) => {
    if (type === 'dashboard') {
        switchTab('dashboard');
        return;
    }
    if (!canOpenSavedTarget({ type, id, parentId })) return alert('Nội dung này không còn khả dụng với bạn.');
    if (type === 'resource') {
        switchTab('resources');
        renderResources();
        requestAnimationFrame(() => document.querySelector(`[data-resource-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
        return;
    }
    const postId = type === 'reply' ? parentId : id;
    currentTagFilter = '';
    currentSearchKeyword = '';
    document.getElementById('search-bar').value = '';
    openedPostId = postId;
    switchTab('forum');
    renderPosts();
    requestAnimationFrame(() => {
        const selector = `[data-post-id="${postId}"]`;
        document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
};

function renderNotificationPreview() {
    const container = document.getElementById('notification-preview');
    if (!container) return;
    const notifications = (accountsData[currentUser]?.notifications || []).slice(0, 4);
    container.innerHTML = notifications.length ? notifications.map(item => `
        <button class="notification-item ${item.read ? '' : 'unread'}" onclick="openNotification(${item.id})">
            <span>${escapeHTML(item.message)}</span>
            <small>${new Date(item.createdAt).toLocaleDateString('vi-VN')}</small>
        </button>
    `).join('') : '<div class="empty-state">Chưa có thông báo nào.</div>';
}

window.openNotification = id => {
    const notification = (accountsData[currentUser]?.notifications || []).find(item => item.id === id);
    if (!notification) return;
    notification.read = true;
    saveAccounts();
    updateNotificationBadge();
    closeAccountFlyouts();
    const target = notification.target || { type: 'dashboard' };
    if (isTeacher() && ['review', 'report', 'resource-review'].includes(notification.type)) {
        switchTab('moderation');
        switchSubTab('moderation', 'queue');
        return;
    }
    if (['friend-request', 'friend-accepted'].includes(notification.type)) {
        switchTab('dashboard');
        switchSubTab('dashboard', 'friends');
        return;
    }
    if (notification.type === 'moderation' && !canOpenSavedTarget(target)) {
        switchTab('dashboard');
        switchSubTab('dashboard', 'overview');
        return;
    }
    openSavedTarget(target.type, target.id, target.parentId);
};

window.markAllNotificationsRead = () => {
    (accountsData[currentUser]?.notifications || []).forEach(item => { item.read = true; });
    saveAccounts();
    updateNotificationBadge();
    renderNotificationPreview();
};

window.openNotificationsModal = () => {
    const notifications = accountsData[currentUser]?.notifications || [];
    openContentModal('Tất cả thông báo', `
        <div class="modal-toolbar"><select id="notification-modal-filter" onchange="renderNotificationsModalList()"><option value="all">Tất cả loại</option><option value="unread">Chưa đọc</option><option value="reply">Thảo luận &amp; bình luận</option><option value="resource-review">Tài liệu</option><option value="friend-request">Bạn bè</option><option value="moderation">Kiểm duyệt</option></select><select id="notification-modal-sort" onchange="renderNotificationsModalList()"><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option></select><button class="filter-btn" onclick="markAllNotificationsRead();renderNotificationsModalList()">Đọc tất cả</button></div>
        <div id="notification-modal-list"></div>`);
    renderNotificationsModalList(notifications);
};

window.renderNotificationsModalList = () => {
    const container = document.getElementById('notification-modal-list');
    if (!container) return;
    const filter = document.getElementById('notification-modal-filter')?.value || 'all';
    const sort = document.getElementById('notification-modal-sort')?.value || 'newest';
    let items = [...(accountsData[currentUser]?.notifications || [])];
    if (filter === 'unread') items = items.filter(item => !item.read);
    else if (filter === 'reply') items = items.filter(item => ['reply', 'accepted-answer'].includes(item.type));
    else if (filter === 'resource-review') items = items.filter(item => item.type === 'resource-review');
    else if (filter === 'friend-request') items = items.filter(item => ['friend-request', 'friend-accepted'].includes(item.type));
    else if (filter !== 'all') items = items.filter(item => item.type === filter);
    items.sort((a, b) => sort === 'oldest' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt);
    container.innerHTML = items.length ? items.map(item => `<button class="notification-item ${item.read ? '' : 'unread'}" onclick="openNotification(${item.id});closeContentModal()"><span>${escapeHTML(item.message)}</span><small>${new Date(item.createdAt).toLocaleString('vi-VN')}</small></button>`).join('') : '<div class="empty-state">Không có thông báo nào phù hợp với bộ lọc.</div>';
};

window.openSavedModal = () => {
    openContentModal('Nội dung đã lưu', `<div class="modal-toolbar"><select id="saved-modal-type" onchange="renderSavedModalList()"><option value="all">Tất cả nội dung</option><option value="post">Bài thảo luận</option><option value="resource">Tài liệu</option></select><select id="saved-modal-folder" onchange="renderSavedModalList()"><option value="all">Tất cả thư mục</option>${(accountsData[currentUser]?.bookmarkFolders || []).map(folder => `<option value="${escapeHTML(folder)}">${escapeHTML(folder)}</option>`).join('')}</select><select id="saved-modal-sort" onchange="renderSavedModalList()"><option value="newest">Lưu mới nhất</option><option value="oldest">Lưu cũ nhất</option></select></div><div id="saved-modal-list"></div>`);
    renderSavedModalList();
};

window.renderSavedModalList = () => {
    const container = document.getElementById('saved-modal-list');
    if (!container) return;
    const type = document.getElementById('saved-modal-type').value;
    const folder = document.getElementById('saved-modal-folder').value;
    const sort = document.getElementById('saved-modal-sort').value;
    let items = [...(accountsData[currentUser]?.bookmarks || [])].filter(item => (type === 'all' || item.type === type) && (folder === 'all' || item.folder === folder));
    items.sort((a, b) => sort === 'oldest' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt);
    container.innerHTML = items.length ? items.map(item => `<div class="saved-modal-item"><button class="bookmark-open" onclick="openSavedTarget('${item.type}', ${item.id});closeContentModal()">[${item.type === 'post' ? 'Thảo luận' : 'Tài liệu'}] ${escapeHTML(getBookmarkLabel(item) || 'Nội dung không khả dụng')}</button><button class="filter-btn" onclick="removeBookmark('${item.key}');renderSavedModalList()">Bỏ lưu</button></div>`).join('') : '<div class="empty-state">Không có nội dung đã lưu nào phù hợp với bộ lọc.</div>';
};

function renderBookmarks() {
    const container = document.getElementById('bookmark-list');
    if (!container) return;
    const bookmarks = accountsData[currentUser]?.bookmarks || [];
    const grouped = Object.groupBy ? Object.groupBy(bookmarks, item => item.folder || DEFAULT_BOOKMARK_FOLDER) : bookmarks.reduce((groups, item) => {
        const folder = item.folder || DEFAULT_BOOKMARK_FOLDER;
        (groups[folder] ||= []).push(item);
        return groups;
    }, {});
    const configuredFolders = accountsData[currentUser]?.bookmarkFolders || [DEFAULT_BOOKMARK_FOLDER];
    const folders = [...new Set([...configuredFolders, ...Object.keys(grouped)])];
    container.innerHTML = folders.map(folder => {
        const items = grouped[folder] || [];
        return `
        <section class="bookmark-folder">
            <h4>${escapeHTML(folder)} (${items.length})</h4>
            ${items.slice(0, 4).map(item => {
                const label = getBookmarkLabel(item);
                return `<div class="bookmark-item">
                    <button class="bookmark-open" ${label ? `onclick="openSavedTarget('${item.type}', ${item.id}, ${item.parentId ?? 'null'})"` : 'disabled'}>${escapeHTML(label || 'Nội dung không còn khả dụng')}</button>
                    <button class="filter-btn" onclick="removeBookmark('${item.key}')">Bỏ lưu</button>
                </div>`;
            }).join('')}
            ${items.length ? '' : '<div class="empty-state">Thư mục này đang trống.</div>'}
        </section>`;
    }).join('');
}

window.addBookmarkFolder = () => {
    const account = accountsData[currentUser];
    const input = document.getElementById('bookmark-folder-input');
    if (!account || !input) return;
    const folder = input.value.trim().slice(0, 30);
    if (!folder) return alert('Vui lòng nhập tên thư mục.');
    if (account.bookmarkFolders.some(existing => existing.toLowerCase() === folder.toLowerCase())) return alert('Thư mục này đã tồn tại.');
    if (account.bookmarkFolders.length >= 10) return alert('Bạn chỉ có thể tạo tối đa 10 thư mục.');
    account.bookmarkFolders.push(folder);
    input.value = '';
    saveAccounts();
    renderBookmarks();
};

window.removeBookmark = key => {
    const account = accountsData[currentUser];
    if (!account) return;
    account.bookmarks = account.bookmarks.filter(item => item.key !== key);
    saveAccounts();
    renderBookmarks();
    renderPosts();
    renderResources();
};

function renderDashboard() {
    const myData = accountsData[currentUser];
    if (!myData) return;
    renderBookmarks();

    const myPrivatePosts = postsData.filter(p => p.author === currentUser && p.visibility === 'only-me' && p.moderationStatus === 'visible');
    
    const othersVisiblePosts = postsData.filter(post => {
        if (post.author === currentUser) return false; 
        if (post.moderationStatus !== 'visible') return false;
        if (post.visibility === 'only-me') return false; 
        if (post.visibility === 'friend') {
            const authorData = accountsData[post.author];
            if (!authorData || !authorData.friends || !authorData.friends.includes(currentUser)) return false;
        }
        return true;
    });

    const countUserReplies = (replies = []) => replies.reduce((total, reply) => {
        if (reply.moderationStatus !== 'visible') return total;
        return total + (reply.user === currentUser ? 1 : 0) + countUserReplies(reply.subReplies || []);
    }, 0);

    let repliesToOthersCount = othersVisiblePosts.reduce((total, post) => {
        return total + countUserReplies(post.replies || []);
    }, 0);

    const statPrivateEl = document.getElementById('stat-private-posts');
    const statOthersEl = document.getElementById('stat-others-posts');
    const statRepliesEl = document.getElementById('stat-replies-others');
    
    if(statPrivateEl) statPrivateEl.innerText = myPrivatePosts.length;
    if(statOthersEl) statOthersEl.innerText = othersVisiblePosts.length;
    if(statRepliesEl) statRepliesEl.innerText = repliesToOthersCount;

    const myQuestionsList = document.getElementById('my-questions-list');
    if (myQuestionsList) {
        myQuestionsList.innerHTML = myPrivatePosts.length > 0 ? myPrivatePosts.map(p => 
            `<li>${escapeHTML(p.title)} <span style="float:right; font-size:0.8rem; color:#71717a;">#${escapeHTML(getTagLabel(getPrimaryTag(p)))}</span></li>`
        ).join('') : '<li style="color:#888; font-size:0.9rem;">Chưa có bài viết riêng tư nào.</li>';
    }

    const uniqueThreadsJoined = othersVisiblePosts.filter(post => countUserReplies(post.replies || []) > 0);
    const myContributionsList = document.getElementById('my-contributions-list');
    if (myContributionsList) {
        myContributionsList.innerHTML = uniqueThreadsJoined.length > 0 ? uniqueThreadsJoined.map(p => 
            `<li>Đã bình luận tại: "${escapeHTML(p.title)}" <span style="font-size:0.8rem; color:#888;">(bởi ${escapeHTML(getAuthorName(p.author))})</span></li>`
        ).join('') : '<li style="color:#888; font-size:0.9rem;">Bạn chưa tham gia thảo luận nào của người khác.</li>';
    }
    
    renderGenericChart(myPrivatePosts, 'topicsChart');
    renderGenericChart(othersVisiblePosts, 'personalChart'); 
    
    const pendingList = document.getElementById('pending-requests-list');
    if (myData && myData.pending && myData.pending.length > 0) {
        pendingList.innerHTML = myData.pending.map(user => `
            <li class="friend-row">
                <span><strong>${escapeHTML(getAuthorName(user))}</strong> <small>@${escapeHTML(user)}</small> ${getRoleBadgeHTML(user)}</span>
                <div class="friend-result-actions">
                    <button class="btn-primary btn-sm" onclick="handleRequest('${user}', 'accept')">Chấp nhận</button>
                    <button class="filter-btn danger-text" onclick="handleRequest('${user}', 'decline')">Từ chối</button>
                </div>
            </li>
        `).join('');
    } else if (pendingList) {
        pendingList.innerHTML = '<li class="empty-inline">Không có lời mời kết bạn nào đang chờ.</li>';
    }

    const friendsList = document.getElementById('friends-list');
    if (myData && myData.friends && myData.friends.length > 0) {
        friendsList.innerHTML = myData.friends.map(friend => `
            <li class="friend-row">
                <span><strong>${escapeHTML(getAuthorName(friend))}</strong> <small>@${escapeHTML(friend)}</small> ${getRoleBadgeHTML(friend)}</span>
                <button class="filter-btn danger-text" onclick="removeFriend('${friend}')">Hủy kết bạn</button>
            </li>
        `).join('');
    } else if (friendsList) {
        friendsList.innerHTML = '<li class="empty-inline">Bạn chưa có bạn bè nào trong danh sách.</li>';
    }

    const myModerationList = document.getElementById('my-moderation-list');
    if (myModerationList) {
        const pendingPosts = postsData.filter(post => post.author === currentUser && ['pending', 'hidden', 'changes-requested'].includes(post.moderationStatus));
        const pendingResources = resourcesData.filter(resource => resource.owner === currentUser && (resource.approvalStatus === 'pending' || ['hidden', 'changes-requested'].includes(resource.moderationStatus)));
        const items = [...pendingPosts.map(post => ({ type: 'post', item: post })), ...pendingResources.map(resource => ({ type: 'resource', item: resource }))];
        myModerationList.innerHTML = items.length ? items.map(({ type, item }) => `<div class="bookmark-item"><span><strong>${getContentTypeLabel(type, true)}:</strong> ${escapeHTML(item.title)}<br><small>${escapeHTML(item.rejectionReason || 'Đang chờ Quản trị viên duyệt.')}</small></span><div class="pending-actions"><button class="filter-btn" onclick="openOwnedModeration('${type}', ${item.id})">Xem / sửa</button>${type === 'post' ? `<button class="filter-btn danger-text" onclick="deletePost(${item.id})">Xóa</button>` : `<button class="filter-btn danger-text" onclick="deleteResource(${item.id})">Xóa</button>`}</div></div>`).join('') : '<div class="empty-state">Hiện không có nội dung nào cần chỉnh sửa hoặc chờ duyệt.</div>';
    }

    if (isTeacher()) renderModerationQueue();
}

window.openOwnedModeration = (type, id) => {
    const content = type === 'post' ? postsData.find(item => item.id === id) : resourcesData.find(item => item.id === id);
    if (!content || getContentOwner(content, type) !== currentUser) return;
    openContentModal('Nội dung đang chờ duyệt / cần chỉnh sửa', `<p><strong>${escapeHTML(content.title)}</strong></p><p>${escapeHTML(content.rejectionReason || 'Đang chờ Quản trị viên duyệt.')}</p><button class="btn-primary" onclick="${type === 'post' ? `editPost(${id})` : `switchTab('resources');editResource(${id})`};closeContentModal()">Chỉnh sửa và gửi lại</button>`);
};

function getModeratedContent(type, id, parentId = null) {
    if (type === 'resource') return resourcesData.find(item => item.id === id) || null;
    if (type === 'post') return postsData.find(item => item.id === id) || null;
    const post = postsData.find(item => item.id === parentId);
    return post ? findReplyById(post.replies || [], id) : null;
}

function saveModeratedContent(type) {
    let saved;
    if (type === 'resource') {
        saved = saveResources();
        renderResources();
    } else {
        saved = saveToLocal();
        renderPosts();
    }
    renderModerationQueue();
    if (isTeacher()) renderAdminStats();
    return saved;
}

window.approveContent = (type, id, parentId = null) => {
    if (!isTeacher()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content || content.moderationStatus === 'removed' || content.approvalStatus === 'rejected') return;
    content.moderationStatus = 'visible';
    content.hiddenReason = null;
    content.rejectionReason = null;
    resolveReports(content);
    if (type === 'resource') content.approvalStatus = 'approved';
    if (!saveModeratedContent(type)) return;
    addNotification(getContentOwner(content, type), 'moderation', `${getContentTypeLabel(type, true)} của bạn đã được Quản trị viên duyệt.`, { type, id, parentId });
};

window.requestContentChanges = async (type, id, parentId = null) => {
    if (!isTeacher()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content) return;
    const reason = await askText('Yêu cầu chỉnh sửa', 'Giải thích rõ nội dung mà tác giả cần chỉnh sửa trước khi gửi duyệt lại.', 'Ghi chú của Quản trị viên', '', { multiline: true, rows: 4, maxLength: 300, confirmLabel: 'Gửi yêu cầu' });
    if (!reason || !reason.trim()) return;
    content.moderationStatus = 'changes-requested';
    content.hiddenReason = 'teacher-request';
    content.rejectionReason = reason.trim().slice(0, 300);
    if (type === 'resource') content.approvalStatus = 'pending';
    if (!saveModeratedContent(type)) return;
    addNotification(getContentOwner(content, type), 'moderation', `Quản trị viên yêu cầu chỉnh sửa ${getContentTypeLabel(type)} của bạn: ${content.rejectionReason}`, { type, id, parentId });
};

function removeReplyById(replies, id) {
    const index = replies.findIndex(reply => reply.id === id);
    if (index >= 0) { replies.splice(index, 1); return true; }
    return replies.some(reply => removeReplyById(reply.subReplies || [], id));
}

window.removeModeratedContent = async (type, id, parentId = null) => {
    if (!isTeacher()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content || !await askConfirmation(type === 'resource' ? 'Từ chối tài liệu?' : 'Gỡ bỏ nội dung?', type === 'resource' ? 'Tài liệu này sẽ bị từ chối và gỡ khỏi hệ thống.' : 'Nội dung này sẽ bị gỡ khỏi cộng đồng.', type === 'resource' ? 'Từ chối tài liệu' : 'Gỡ bỏ nội dung')) return;
    const owner = getContentOwner(content, type);
    if (type === 'resource') resourcesData = resourcesData.filter(resource => resource.id !== id);
    else if (type === 'post') postsData = postsData.filter(post => post.id !== id);
    else {
        const post = postsData.find(item => item.id === parentId);
        if (post) removeReplyById(post.replies || [], id);
    }
    if (!saveModeratedContent(type)) return;
    addNotification(owner, 'moderation', `${getContentTypeLabel(type, true)} của bạn đã bị Quản trị viên gỡ bỏ.`, { type: 'dashboard' });
};

window.dismissReports = async (type, id, parentId = null) => {
    if (!isTeacher()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content || getReportCount(content) === 0 || !await askConfirmation('Bỏ qua báo cáo?', 'Các báo cáo hiện tại sẽ được đánh dấu là đã xem xét và nội dung vẫn giữ nguyên.', 'Bỏ qua báo cáo', 'default')) return;
    resolveReports(content);
    saveModeratedContent(type);
};

function renderModerationQueue() {
    const container = document.getElementById('moderation-list');
    if (!container || !isTeacher()) return;
    const typeFilter = document.getElementById('moderation-type-filter')?.value || 'all';
    const queue = [];

    postsData.forEach(post => {
        if (post.moderationStatus !== 'removed' && (['pending', 'hidden', 'changes-requested'].includes(post.moderationStatus) || getReportCount(post) > 0)) {
            queue.push({ type: 'post', content: post, parentId: null, title: post.title });
        }
        const collectReplies = replies => replies.forEach(reply => {
            if (reply.moderationStatus !== 'removed' && (['hidden', 'changes-requested'].includes(reply.moderationStatus) || getReportCount(reply) > 0)) {
                queue.push({ type: 'reply', content: reply, parentId: post.id, title: reply.text || 'Bình luận đính kèm tệp' });
            }
            collectReplies(reply.subReplies || []);
        });
        collectReplies(post.replies || []);
    });

    resourcesData.forEach(resource => {
        if (resource.approvalStatus !== 'rejected' && (resource.approvalStatus === 'pending' || ['hidden', 'changes-requested'].includes(resource.moderationStatus) || getReportCount(resource) > 0)) {
            queue.push({ type: 'resource', content: resource, parentId: null, title: resource.title });
        }
    });

    const filteredQueue = typeFilter === 'all' ? queue : queue.filter(item => item.type === typeFilter);
    if (filteredQueue.length === 0) {
        container.innerHTML = '<div class="empty-state">Danh sách chờ kiểm duyệt hiện đang trống.</div>';
        return;
    }

    container.innerHTML = filteredQueue.map(item => {
        const { type, content, parentId } = item;
        const typeLabel = getContentTypeLabel(type, true);
        const reports = getActiveReports(content);
        const owner = getContentOwner(content, type);
        const approveAction = `<button class="btn-primary btn-sm" onclick="approveContent('${type}', ${content.id}, ${parentId ?? 'null'})">Duyệt</button>`;
        return `
            <div class="moderation-card">
                <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                    <strong>${typeLabel}: ${escapeHTML(String(item.title).slice(0, 120))}</strong>
                </div>
                <p>Tác giả: ${escapeHTML(getAuthorName(owner))} ${getRoleBadgeHTML(owner)}</p>
                <p>Trạng thái: ${getModerationBadgeHTML(content.moderationStatus)} ${type === 'resource' ? `<span class="moderation-badge ${content.approvalStatus}">${escapeHTML(getApprovalLabel(content.approvalStatus))}</span>` : ''}</p>
                ${content.rejectionReason ? `<p><strong>Ghi chú kiểm duyệt:</strong> ${escapeHTML(content.rejectionReason)}</p>` : ''}
                ${reports.length ? `<p><strong>Báo cáo (${reports.length}):</strong> ${reports.map(report => escapeHTML(report.reason)).join(' · ')}</p>` : ''}
                ${type === 'resource' && isValidHttpUrl(content.link) ? `<p>Tên miền: <strong>${escapeHTML(new URL(content.link).hostname)}</strong></p>` : ''}
                <div class="moderation-actions">
                    <button class="filter-btn" onclick="viewModerationDetails('${type}', ${content.id}, ${parentId ?? 'null'})">Xem chi tiết</button>
                    ${reports.length ? `<button class="filter-btn" onclick="dismissReports('${type}', ${content.id}, ${parentId ?? 'null'})">Bỏ qua báo cáo</button>` : ''}
                    ${approveAction}
                    <button class="filter-btn" onclick="requestContentChanges('${type}', ${content.id}, ${parentId ?? 'null'})">Yêu cầu sửa</button>
                    <button class="filter-btn" style="color:#dc2626;" onclick="removeModeratedContent('${type}', ${content.id}, ${parentId ?? 'null'})">${type === 'resource' ? 'Từ chối' : 'Gỡ bỏ'}</button>
                </div>
            </div>
        `;
    }).join('');
}

window.renderModerationQueue = renderModerationQueue;

window.viewModerationDetails = (type, id, parentId = null) => {
    if (!isTeacher()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content) return;
    const body = type === 'resource'
        ? `<p><strong>Mô tả</strong></p><p>${escapeHTML(content.description)}</p><p><strong>Liên kết</strong><br><a href="${escapeHTML(content.link)}" target="_blank" rel="noopener noreferrer">${escapeHTML(content.link)}</a></p>`
        : type === 'post'
            ? `<p><strong>Nội dung thảo luận</strong></p><p>${escapeHTML(content.content)}</p><p><strong>Chủ đề:</strong> ${escapeHTML((content.tags || []).map(getTagLabel).join(', '))}</p>`
            : `<p><strong>Nội dung bình luận</strong></p><p>${escapeHTML(content.text || '(chỉ có tệp đính kèm)')}</p>${content.media ? `<p><a href="${escapeHTML(content.media)}" target="_blank" rel="noopener noreferrer">Mở tệp đính kèm ↗</a></p>` : ''}`;
    const reports = getActiveReports(content);
    openContentModal(`Chi tiết kiểm duyệt ${getContentTypeLabel(type)}`, `
        <div class="detail-grid"><p><strong>Tác giả:</strong> ${escapeHTML(getAuthorName(getContentOwner(content, type)))}</p><p><strong>Phạm vi:</strong> ${escapeHTML(content.visibility ? getVisibilityLabel(content.visibility) : 'Bình luận bài viết')}</p><p><strong>Thời gian tạo:</strong> ${escapeHTML(content.timestamp || new Date(content.createdAt || Date.now()).toLocaleString('vi-VN'))}</p></div>
        ${body}
        ${content.rejectionReason ? `<p><strong>Ghi chú kiểm duyệt:</strong> ${escapeHTML(content.rejectionReason)}</p>` : ''}
        ${reports.length ? `<p><strong>Báo cáo</strong></p><ul>${reports.map(report => `<li>${escapeHTML(report.reason)}</li>`).join('')}</ul>` : '<p>Chưa có báo cáo nào đang chờ xử lý.</p>'}
    `);
};

// --- 9. RESOURCES ---
window.toggleResourceForm = () => {
    if (isLogin === 0) {
        alert("Vui lòng đăng nhập để chia sẻ tài liệu.");
        document.getElementById('login-btn').click();
        return;
    }
    const form = document.getElementById('resource-form');
    if (form.style.display === 'none') {
        resetResourceForm();
        form.style.display = 'block';
    } else {
        form.style.display = 'none';
    }
};

function resetResourceForm() {
    editingResourceId = null;
    document.getElementById('resource-form-title').textContent = 'Chia sẻ tài liệu';
    document.getElementById('save-resource-btn').textContent = 'Gửi duyệt';
    document.getElementById('resTitle').value = '';
    document.getElementById('resDescription').value = '';
    document.getElementById('resLink').value = '';
    document.getElementById('resCategory').value = 'Documentation';
    document.getElementById('resVisibility').value = 'public';
}

window.cancelResourceEdit = () => {
    resetResourceForm();
    document.getElementById('resource-form').style.display = 'none';
};

window.saveResource = () => {
    if (isLogin === 0) return alert("Vui lòng đăng nhập để chia sẻ tài liệu.");

    const title = document.getElementById('resTitle').value.trim();
    const description = document.getElementById('resDescription').value.trim();
    const link = document.getElementById('resLink').value.trim();
    const category = document.getElementById('resCategory').value;
    const visibility = document.getElementById('resVisibility').value;

    if (title.length < 3 || title.length > 100) return alert("Tiêu đề tài liệu phải từ 3–100 ký tự.");
    if (description.length < 10 || description.length > 500) return alert("Mô tả tài liệu phải từ 10–500 ký tự.");
    if (!isValidHttpUrl(link)) return alert("Vui lòng nhập liên kết http:// hoặc https:// hợp lệ.");
    if (!['Documentation', 'Video', 'Tool'].includes(category)) return alert("Danh mục tài liệu không hợp lệ.");
    if (!['public', 'friend', 'only-me'].includes(visibility)) return alert("Phạm vi hiển thị không hợp lệ.");

    const approvalStatus = 'pending';
    if (editingResourceId !== null) {
        const resource = resourcesData.find(item => item.id === editingResourceId);
        if (!resource || resource.owner !== currentUser) return;
        Object.assign(resource, {
            title,
            description,
            link,
            category,
            visibility,
            approvalStatus,
            moderationStatus: 'visible',
            reactions: {},
            contentVersion: (resource.contentVersion || 1) + 1,
            hiddenReason: null,
            rejectionReason: null,
            updatedAt: Date.now()
        });
    } else {
        resourcesData.unshift({
            id: createId(),
            title,
            description,
            link,
            category,
            visibility,
            approvalStatus,
            moderationStatus: 'visible',
            reactions: {},
            reports: {},
            contentVersion: 1,
            hiddenReason: null,
            rejectionReason: null,
            user: accountData.fullname,
            owner: currentUser,
            createdAt: Date.now()
        });
    }
    const savedResourceId = editingResourceId ?? resourcesData[0].id;
    if (!saveResources()) return renderResources();
    if (approvalStatus === 'pending') {
        notifyTeachers('resource-review', `${getAuthorName(currentUser)} đã gửi một tài liệu chờ duyệt.`, { type: 'resource', id: savedResourceId });
    }
    renderResources();
    if (isTeacher()) renderModerationQueue();
    document.getElementById('resource-form').style.display = 'none';
    alert('Tài liệu đã được gửi và đang chờ Quản trị viên duyệt.');
    resetResourceForm();
};

window.editResource = (id) => {
    closeContentMenus();
    const resource = resourcesData.find(item => item.id === id);
    if (!resource || resource.owner !== currentUser || resource.moderationStatus === 'removed') return;
    editingResourceId = id;
    document.getElementById('resource-form-title').textContent = 'Chỉnh sửa tài liệu';
    document.getElementById('save-resource-btn').textContent = 'Lưu và gửi duyệt';
    document.getElementById('resTitle').value = resource.title;
    document.getElementById('resDescription').value = resource.description;
    document.getElementById('resLink').value = resource.link;
    document.getElementById('resCategory').value = resource.category;
    document.getElementById('resVisibility').value = resource.visibility;
    document.getElementById('resource-form').style.display = 'block';
    document.getElementById('resource-form').scrollIntoView({ behavior: 'smooth' });
};

window.deleteResource = async (id) => {
    const index = resourcesData.findIndex(item => item.id === id && item.owner === currentUser);
    if (index < 0 || !await askConfirmation('Xóa tài liệu?', 'Thao tác này sẽ xóa tài liệu khỏi thư viện trên trình duyệt của bạn.', 'Xóa tài liệu')) return;
    resourcesData.splice(index, 1);
    if (!saveResources()) return renderResources();
    renderResources();
    if (sections.dashboard.style.display === 'block') renderDashboard();
    if (isTeacher()) renderModerationQueue();
};

window.changeResourceVisibility = (id, visibility) => {
    const resource = resourcesData.find(item => item.id === id);
    if (!A || !resource || resource.owner !== A.maNguoiDung || !['public','friend','only-me'].includes(visibility)) return;
    if (visibility === resource.visibility) return;
    resource.visibility = visibility;
    resource.approvalStatus = 'pending';
    resource.moderationStatus = 'pending';
    resource.hiddenReason = null;
    resource.rejectionReason = null;
    if (!saveResources()) return renderResources();
    notifyTeachers('resource-review', `${getAuthorName(currentUser)} thay đổi phạm vi tài liệu và đang chờ duyệt lại.`, { type:'resource', id });
    renderResources();
};

function canViewResource(resource) {
    if (!resource || resource.moderationStatus !== 'visible' || resource.approvalStatus !== 'approved') return false;
    if (resource.visibility === 'public') return true;
    if (!A || accountsData[A.maNguoiDung]?.trangThai !== 0) return false;
    if (resource.owner === A.maNguoiDung) return true;
    return resource.visibility === 'friend' && Boolean(accountsData[resource.owner]?.friends?.includes(A.maNguoiDung));
}

function renderResourceMenu(resource) {
    if (isLogin === 0) return '';
    const ownerControls = resource.owner === currentUser ? `
        <button onclick="editResource(${resource.id})">Sửa tài liệu</button>
        <button class="danger-action" onclick="deleteResource(${resource.id})">Xóa tài liệu</button>` : '';
    return `<div class="menu-wrap">
        <button class="icon-btn" aria-label="Thêm tùy chọn tài liệu" onclick="toggleContentMenu('resource-menu-${resource.id}')">⋯</button>
        <div class="content-menu" id="resource-menu-${resource.id}">
            ${renderBookmarkButton('resource', resource.id)}
            ${renderReportButton(resource, 'resource')}
            ${ownerControls}
        </div>
    </div>`;
}

window.openResource = async (id) => {
    const resource = resourcesData.find(item => item.id === id);
    if (!resource || !isValidHttpUrl(resource.link) || !canViewResource(resource)) return;
    if ((resource.moderationStatus !== 'visible' || resource.approvalStatus !== 'approved') && !isTeacher() && resource.owner !== currentUser) return;
    if ((resource.moderationStatus !== 'visible' || resource.approvalStatus !== 'approved') &&
        !await askConfirmation('Mở liên kết chưa duyệt?', `Mở tên miền ${new URL(resource.link).hostname} để kiểm duyệt?`, 'Mở liên kết', 'default')) return;
    window.open(resource.link, '_blank', 'noopener,noreferrer');
};

function renderResources() {
    const container = document.getElementById('resource-list');
    if(container) {
        let visibleResources = resourcesData.filter(resource => isPubliclyBrowsable(resource, 'resource') && canViewResource(resource));
        visibleResources = visibleResources.filter(resource => {
            if (currentResourceCategory !== 'all' && resource.category !== currentResourceCategory) return false;
            if (currentResourceVisibility === 'mine' && resource.owner !== currentUser) return false;
            if (currentResourceVisibility !== 'all' && currentResourceVisibility !== 'mine' && resource.visibility !== currentResourceVisibility) return false;
            const searchableText = `${resource.title} ${resource.description} ${resource.user}`.toLowerCase();
            return !currentResourceSearch || searchableText.includes(currentResourceSearch);
        });

        visibleResources.sort((first, second) => {
            if (currentResourceSort === 'oldest') return first.createdAt - second.createdAt;
            return second.createdAt - first.createdAt;
        });

        if (visibleResources.length === 0) {
            container.innerHTML = '<div class="empty-state">Không có tài liệu nào phù hợp với bộ lọc hiện tại.</div>';
            return;
        }

        container.innerHTML = visibleResources.map(res => {
            const hasUsableLink = isValidHttpUrl(res.link);
            const statusBadge = res.approvalStatus !== 'approved'
                ? `<span class="moderation-badge ${res.approvalStatus}">${escapeHTML(getApprovalLabel(res.approvalStatus))}</span> ${getModerationBadgeHTML(res.moderationStatus)}`
                : getModerationBadgeHTML(res.moderationStatus);
            return `
                <div class="resource-card" data-resource-id="${res.id}">
                    <div class="card-heading">
                        <span class="resource-tag">${escapeHTML(getCategoryLabel(res.category))}</span>
                        <div class="card-heading-actions">${statusBadge} ${renderResourceMenu(res)}</div>
                    </div>
                    <h3>${escapeHTML(res.title)}</h3>
                    <p class="resource-desc">${escapeHTML(res.description)} ${res.updatedAt ? '<span class="edited-label">(đã chỉnh sửa)</span>' : ''}</p>
                    ${res.rejectionReason ? `<p class="content-hidden"><strong>Ghi chú Quản trị viên:</strong> ${escapeHTML(res.rejectionReason)}</p>` : ''}
                    <div class="resource-actions">
                        <span class="resource-meta">${escapeHTML(res.user)} · ${escapeHTML(getVisibilityLabel(res.visibility))} · ${new Date(res.createdAt).toLocaleDateString('vi-VN')}</span>
                        ${hasUsableLink ? `<button class="btn-primary btn-sm" onclick="openResource(${res.id})">${res.approvalStatus === 'approved' && res.moderationStatus === 'visible' ? 'Mở tài liệu ↗' : 'Kiểm tra ↗'}</button>` : '<span class="moderation-badge rejected">Không khả dụng</span>'}
                    </div>
                </div>
            `;
        }).join('');
    }
}

document.getElementById('resource-search').addEventListener('input', event => {
    if (!A) return;
    currentResourceSearch = event.target.value.trim().toLowerCase();
    renderResources();
});
document.getElementById('resource-category-filter').addEventListener('change', event => {
    currentResourceCategory = event.target.value;
    renderResources();
});
document.getElementById('resource-visibility-filter').addEventListener('change', event => {
    currentResourceVisibility = event.target.value;
    renderResources();
});
document.getElementById('resource-sort').addEventListener('change', event => {
    currentResourceSort = event.target.value;
    renderResources();
});

// --- 10. CHARTS (Dual Chart System) ---
const chartInstances = {}; 

function renderGenericChart(data = [], canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    // Khi không có Internet/Chart.js, biểu đồ vẫn được vẽ bằng Canvas thuần.
    if (typeof Chart === 'undefined') {
        const tagCounts = {};
        data.forEach(post => {
            const tag = getTagLabel(getPrimaryTag(post));
            tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
        const entries = Object.entries(tagCounts).sort((a,b) => b[1]-a[1]).slice(0,5);
        const w = Math.max(220, canvas.parentElement?.clientWidth || 360);
        const h = Math.max(180, canvas.parentElement?.clientHeight || 220);
        const dpr = window.devicePixelRatio || 1;
        canvas.style.width = '100%';
        canvas.style.height = `${h}px`;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        if (entries.length === 0) {
            ctx.fillStyle = '#64748b';
            ctx.font = '13px "Be Vietnam Pro", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Chưa có dữ liệu thống kê', w / 2, h / 2);
            return;
        }
        const colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6'];
        const max = Math.max(1, ...entries.map(([, n]) => n));
        const topPad = 28;
        const bottomPad = 34;
        const plotHeight = h - bottomPad;
        const left = 16;
        const right = 16;
        const slot = (w - left - right) / entries.length;

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, plotHeight + 0.5);
        ctx.lineTo(w - right, plotHeight + 0.5);
        ctx.stroke();

        ctx.textAlign = 'center';
        entries.forEach(([name, n], i) => {
            const bw = Math.min(48, slot * 0.5);
            const bh = Math.max(6, (n / max) * (plotHeight - topPad));
            const x = left + i * slot + (slot - bw) / 2;
            const y = plotHeight - bh;
            const r = Math.min(6, bw / 2, bh / 2);
            ctx.fillStyle = colors[i % colors.length];
            ctx.beginPath();
            ctx.moveTo(x, plotHeight);
            ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.lineTo(x + bw - r, y);
            ctx.quadraticCurveTo(x + bw, y, x + bw, y + r);
            ctx.lineTo(x + bw, plotHeight);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#0f172a';
            ctx.font = '600 12px "Be Vietnam Pro", sans-serif';
            ctx.fillText(String(n), x + bw / 2, Math.max(14, y - 8));

            ctx.fillStyle = '#64748b';
            ctx.font = '500 12px "Be Vietnam Pro", sans-serif';
            ctx.fillText(name.length > 13 ? name.slice(0, 11) + '…' : name, x + bw / 2, plotHeight + 20);
        });
        return;
    }

    const ctx = canvas.getContext('2d');

    const tagCounts = {};
    data.forEach(post => {
        const primaryTag = getTagLabel(getPrimaryTag(post));
        tagCounts[primaryTag] = (tagCounts[primaryTag] || 0) + 1;
    });

    const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const labels = sortedTags.map(item => item[0]);
    const chartData = sortedTags.map(item => item[1]);

    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
    }

    const backgroundColors = [
        '#4338ca', 
        '#ea580c', 
        '#0284c7',  
        '#059669', 
        '#7c3aed'  
    ];

    chartInstances[canvasId] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Chủ đề',
                data: chartData,
                backgroundColor: backgroundColors,
                borderRadius: 4,
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { 
                    beginAtZero: true, 
                    ticks: { stepSize: 1 } 
                },
                x: {
                    grid: { display: false }
                }
            },
            plugins: {
                legend: { display: false } 
            }
        }
    });
}

// --- ADMIN: QUẢN LÝ TÀI KHOẢN VÀ THỐNG KÊ CỘNG ĐỒNG ---
function renderAdminStats() {
    const box = document.getElementById('admin-stats');
    if (!box || !isTeacher()) return;
    const soBaiDuyet = postsData.filter(p => p.moderationStatus === 'visible').length;
    const soChoDuyet = postsData.filter(p => p.moderationStatus === 'pending').length +
        resourcesData.filter(r => r.approvalStatus === 'pending').length;
    function demBaoCaoBinhLuan(replies) {
        return (replies || []).reduce((n, item) => n + getReportCount(item) + demBaoCaoBinhLuan(item.subReplies), 0);
    }
    const soBaoCao = [...postsData, ...resourcesData].reduce((n, item) => n + getReportCount(item), 0)
        + postsData.reduce((n,post) => n + demBaoCaoBinhLuan(post.replies),0);
    const soBinhLuan = postsData.reduce((n,p) => n + getCommentStats(p.replies || []).total, 0);
    const cards = [
        ['Tài khoản', Object.keys(accountsData).length], ['Bài đã duyệt', soBaiDuyet],
        ['Nội dung chờ duyệt', soChoDuyet], ['Tài liệu', resourcesData.length],
        ['Bình luận', soBinhLuan], ['Báo cáo chưa xử lý', soBaoCao]
    ];
    box.innerHTML = cards.map(([name,count]) => `<div class="mini-stat"><strong>${count}</strong><span>${name}</span></div>`).join('');
}
function renderAdminAccounts() {
    const box = document.getElementById('admin-account-list');
    if (!box || !isTeacher()) return;
    const keyword = (document.getElementById('admin-user-search')?.value || '').trim().toLowerCase();
    const labels = { 0:'Đang hoạt động', 1:'Người dùng tự khóa', 2:'Quản trị viên đã khóa' };
    const accounts = Object.entries(accountsData).filter(([name,account]) =>
        `${name} ${account.fullname}`.toLowerCase().includes(keyword));
    box.innerHTML = accounts.map(([name,account]) => {
        const canChange = name !== currentUser;
        const action = account.trangThai === 2
            ? `<button class="filter-btn" onclick="xuLyTaiKhoan('${name}',0)">Mở khóa</button>`
            : `<button class="filter-btn danger-text" onclick="xuLyTaiKhoan('${name}',2)">Khóa</button>`;
        return `<div class="account-row"><div><strong>${escapeHTML(account.fullname)}</strong>
            <small>@${escapeHTML(name)} · ${account.role === 'admin' ? 'Quản trị viên' : 'Thành viên'} · ${labels[account.trangThai] || 'Không rõ'}</small></div>
            ${canChange ? action : '<small>Tài khoản đang dùng</small>'}</div>`;
    }).join('') || '<div class="empty-state">Không tìm thấy tài khoản.</div>';
}
window.xuLyTaiKhoan = async (ten, trangThaiMoi) => {
    if (!isTeacher() || !A || !accountsData[ten] || ten === A.maNguoiDung || ![0,2].includes(trangThaiMoi)) return;
    const label = trangThaiMoi === 2 ? 'Khóa' : 'Mở khóa';
    if (!await askConfirmation(`${label} tài khoản?`, `${label} tài khoản @${ten}?`, label)) return;
    const old = accountsData[ten].trangThai;
    accountsData[ten].trangThai = trangThaiMoi;
    if (!saveAccounts()) { accountsData[ten].trangThai = old; return; }
    renderAdminAccounts();
    showToast(`Đã ${label.toLowerCase()} tài khoản @${ten}.`, 'info');
};
window.tuKhoaTaiKhoan = async () => {
    if (!A || !accountsData[A.maNguoiDung]) return;
    if (getUserRole(A.maNguoiDung) === 'admin') return alert('Quản trị viên không thể tự khóa tại chức năng này.');
    if (!await askConfirmation('Tự khóa tài khoản?', 'Sau khi khóa sẽ trở về trạng thái Khách. Đăng nhập đúng mật khẩu để tự mở lại.', 'Tự khóa')) return;
    accountsData[A.maNguoiDung].trangThai = 1;
    if (!saveAccounts()) return;
    document.getElementById('logout-btn').click();
};
document.getElementById('admin-user-search')?.addEventListener('input', renderAdminAccounts);

// --- 11. NAVBAR LOGIC ---
const toggleButton = document.getElementsByClassName('toggle-button')[0];
const navbarLinks = document.getElementsByClassName('navbar-links')[0];

if (toggleButton) {
    toggleButton.addEventListener('click', event => {
        event.preventDefault();
        navbarLinks.classList.toggle('active');
    });
}
document.querySelector('.brand-title')?.addEventListener('click', () => switchTab('forum'));

// Initial Render
updateAuthUI();
renderTagSelector();
renderPosts();
