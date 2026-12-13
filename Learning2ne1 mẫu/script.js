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

let lastGeneratedId = Date.now() * 1000;

// --- UI FEEDBACK: TOASTS & MODAL ---
const toastRegion = document.getElementById('toast-region');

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
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.getElementById('content-modal').style.display === 'flex') window.closeContentModal();
});

window.alert = message => showToast(message, 'info');

function createId() {
    const candidate = Date.now() * 1000 + Math.floor(Math.random() * 1000);
    lastGeneratedId = Math.max(lastGeneratedId + 1, candidate);
    return lastGeneratedId;
}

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

function normalizeReports(reports) {
    if (!reports || Array.isArray(reports) || typeof reports !== 'object') return {};
    return Object.fromEntries(Object.entries(reports).filter(([, report]) => {
        return report && typeof report.reason === 'string' && Number.isFinite(report.timestamp);
    }).map(([username, report]) => [username, {
        reason: report.reason.slice(0, 200),
        timestamp: report.timestamp,
        resolved: report.resolved === true
    }]));
}

function migrateReply(reply, isSub = false) {
    if (!reply || Array.isArray(reply) || typeof reply !== 'object') return null;
    const allowedModerationStatuses = ['visible', 'pending', 'hidden', 'changes-requested', 'removed'];
    const migratedReply = {
        ...reply,
        reactions: normalizeReactions(reply.reactions),
        reports: normalizeReports(reply.reports),
        moderationStatus: allowedModerationStatuses.includes(reply.moderationStatus) ? reply.moderationStatus : 'visible',
        hiddenReason: reply.hiddenReason || null,
        media: typeof reply.media === 'string' && isValidHttpUrl(reply.media) ? reply.media : null,
        deleted: reply.deleted === true,
        subReplies: isSub ? [] : (Array.isArray(reply.subReplies) ? reply.subReplies.map(sub => migrateReply(sub, true)).filter(Boolean) : [])
    };
    delete migratedReply.contentVersion;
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
        replies: Array.isArray(post.replies) ? post.replies.map(r => migrateReply(r, false)).filter(Boolean) : [],
        reactions: normalizeReactions(post.reactions && typeof post.reactions === 'object' ? post.reactions : legacyReactions),
        reports: normalizeReports(post.reports),
        acceptedReplyId: Number.isFinite(post.acceptedReplyId) ? post.acceptedReplyId : null,
        createdAt: Number.isFinite(post.createdAt) ? post.createdAt : (Number.isFinite(post.id) ? post.id : Date.now()),
        editedAt: Number.isFinite(post.editedAt) ? post.editedAt : null,
        moderationStatus: ['visible', 'pending', 'hidden', 'changes-requested', 'removed'].includes(post.moderationStatus) ? post.moderationStatus : 'visible',
        hiddenReason: post.hiddenReason || null
    };
    delete migratedPost.contentVersion;
    evaluateModeration(migratedPost, 'post');
    return migratedPost;
}

let postsData = loadJSON(STORAGE_KEYS.posts, defaultPosts);
postsData = Array.isArray(postsData) ? postsData.map(migratePost).filter(Boolean) : defaultPosts.map(migratePost);
if (postsData.length === 0) postsData = defaultPosts.map(migratePost);

// Bài viết mẫu đủ Public, Friends, Only Me và Chờ duyệt.
if (localStorage.getItem(STORAGE_KEYS.posts) === null) {
    postsData = [
        { id:11, title:'Chia sẻ cách học JavaScript cơ bản', content:'Bạn có thể bắt đầu từ biến, điều kiện if...else, vòng lặp và hàm. Hãy thử từng ví dụ nhỏ.', author:'minh', tags:['javascript'], status:'unsolved', reactions:{}, reports:{}, acceptedReplyId:null, createdAt:Date.now()-500000, replies:[], visibility:'public', moderationStatus:'visible', hiddenReason:null },
        { id:12, title:'Nhóm bạn trao đổi HTML và CSS', content:'Bài viết dành cho bạn bè: cùng thảo luận cách xây dựng giao diện responsive.', author:'lan', tags:['html css'], status:'unsolved', reactions:{}, reports:{}, acceptedReplyId:null, createdAt:Date.now()-400000, replies:[], visibility:'friend', moderationStatus:'visible', hiddenReason:null },
        { id:13, title:'Ghi chú học tập cá nhân', content:'Đây là nội dung Chỉ mình tôi. Chỉ chủ bài viết được phép xem khi đã được duyệt.', author:'minh', tags:['info'], status:'unsolved', reactions:{}, reports:{}, acceptedReplyId:null, createdAt:Date.now()-300000, replies:[], visibility:'only-me', moderationStatus:'visible', hiddenReason:null },
        { id:14, title:'Bài đang chờ Quản trị viên kiểm duyệt', content:'Bài này chưa được duyệt nên không xuất hiện trong danh sách xem thông thường.', author:'lan', tags:['javascript'], status:'unsolved', reactions:{}, reports:{}, acceptedReplyId:null, createdAt:Date.now()-200000, replies:[], visibility:'public', moderationStatus:'pending', hiddenReason:null }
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
    delete account.email;
    delete account.rejected;
    delete account.notifications;
    delete account.bookmarkFolders;
    account.trangThai = (account.trangThai === 1 || account.trangThai === 2) ? 1 : 0;
    account.bio = typeof account.bio === 'string' ? account.bio.slice(0, 300) : '';
    if (!Array.isArray(account.friends)) account.friends = [];
    if (!Array.isArray(account.pending)) account.pending = [];
    if (!Array.isArray(account.bookmarks)) account.bookmarks = [];
    account.bookmarks = account.bookmarks.filter(item => item && ['post', 'resource'].includes(item.type) && Number.isFinite(item.id))
        .slice(0, 100)
        .map(item => ({
            key: getBookmarkKey(item.type, item.id, Number.isFinite(item.parentId) ? item.parentId : null),
            type: item.type,
            id: item.id,
            parentId: Number.isFinite(item.parentId) ? item.parentId : null,
            createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now()
        }));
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
    admin: { fullname:'Quản trị viên', password:'admin123', role:'admin', trangThai:0 },
    minh:  { fullname:'Nguyễn Văn Minh', password:'123456', role:'user', trangThai:0 },
    lan:   { fullname:'Trần Thị Lan', password:'123456', role:'user', trangThai:0 }
};
for (const [ten, duLieuMau] of Object.entries(taiKhoanMau)) {
    if (!accountsData[ten]) accountsData[ten] = {
        ...duLieuMau, bio:'Tài khoản minh họa', friends: [], pending: [], bookmarks: []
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
        reports: normalizeReports(resource.reports),
        hiddenReason: resource.hiddenReason || null,
        rejectionReason: resource.rejectionReason || null
    };
    delete migratedResource.contentVersion;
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

function xacThucPhien(capNhatGiaoDien = false) {
    const savedUser = sessionStorage.getItem(STORAGE_KEYS.session);
    const tk = savedUser && Object.prototype.hasOwnProperty.call(accountsData, savedUser)
        ? accountsData[savedUser]
        : null;

    if (tk && tk.trangThai === 0) {
        currentUser = savedUser;
        isLogin = 1;
        A = { maNguoiDung: savedUser, vaiTro: tk.role };
        accountData = { username: savedUser, ...tk };
        return true;
    }

    const daTungDangNhap = Boolean(savedUser || isLogin === 1);
    const biKhoa = Boolean(tk && tk.trangThai === 1);
    sessionStorage.removeItem(STORAGE_KEYS.session);
    currentUser = 'Guest';
    isLogin = 0;
    A = null;
    accountData = {};

    if (capNhatGiaoDien && daTungDangNhap) {
        updateAuthUI();
        if (biKhoa) alert('Tài khoản của bạn đã bị Quản trị viên khóa.');
        switchTab('forum');
    }
    return false;
}

xacThucPhien(false);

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

function getUserRole(username = currentUser) {
    if (username === 'Guest' || !accountsData[username]) return 'guest';
    return accountsData[username].role || 'user';
}

function isPostOwner(post) {
    return isLogin === 1 && post.author === currentUser;
}

function isTeacher(username = currentUser) {
    if (!username || username === 'Guest') return false;
    const tk = accountsData[username];
    if (!tk || tk.trangThai !== 0 || tk.role !== 'admin') return false;
    if (username === currentUser) return isLogin === 1 && A !== null && A.maNguoiDung === username;
    return true;
}

function yeuCauDangNhap(thongBao = 'Vui lòng đăng nhập để thực hiện thao tác này.') {
    if (xacThucPhien(true) && isLogin === 1) return true;
    alert(thongBao);
    document.getElementById('login-btn')?.click();
    return false;
}

function yeuCauAdmin(thongBao = 'Cần quyền Quản trị viên để truy cập mục này.') {
    if (!xacThucPhien(true)) {
        alert('Vui lòng đăng nhập bằng tài khoản Quản trị viên.');
        document.getElementById('login-btn')?.click();
        return false;
    }
    if (!isTeacher()) {
        alert(thongBao);
        return false;
    }
    return true;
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

function getReportCount(content) {
    return getActiveReports(content).length;
}

function getActiveReports(content) {
    return Object.values(content.reports || {}).filter(report => !report.resolved);
}

function hasReported(content, username = currentUser) {
    return Boolean(content.reports?.[username]);
}

function resolveReports(content) {
    getActiveReports(content).forEach(report => { report.resolved = true; });
}

function renderReportButton(content, type, parentId = null) {
    if (isLogin === 0 || canManageContent(content, type) || content.moderationStatus === 'removed') return '';
    const alreadyReported = hasReported(content);
    const myReport = content.reports?.[currentUser];
    const label = alreadyReported ? (myReport.resolved ? 'Đã xem xét báo cáo' : 'Đã báo cáo') : 'Báo cáo';
    return `<button class="filter-btn report-btn" ${alreadyReported ? 'disabled' : ''} onclick="reportContent('${type}', ${content.id}, ${parentId ?? 'null'})">${label}</button>`;
}

window.reportContent = (type, id, parentId = null) => {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để báo cáo nội dung.')) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content || !canAccessContent(content, type, parentId)) return alert('Nội dung này hiện không khả dụng.');
    if (canManageContent(content, type)) return alert('Bạn không thể tự báo cáo nội dung của mình.');
    if (!content.reports || typeof content.reports !== 'object') content.reports = {};
    if (hasReported(content)) return alert('Bạn đã báo cáo nội dung này rồi.');
    const reason = prompt('Nhập lý do báo cáo nội dung này (tối thiểu 3 ký tự):');
    if (reason === null) return;
    if (reason.trim().length < 3) return showToast('Lý do báo cáo phải có ít nhất 3 ký tự.', 'error');
    content.reports[currentUser] = {
        reason: reason.trim().slice(0, 200),
        timestamp: Date.now(),
        resolved: false
    };
    if (!saveModeratedContent(type)) return;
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

window.toggleBookmark = (type, id, parentId = null) => {
    if (!yeuCauDangNhap()) return;
    if (!['post', 'resource'].includes(type)) return alert('Chỉ có thể lưu Bài thảo luận và Tài liệu.');
    const account = accountsData[currentUser];
    if (!account) return;
    if (!canOpenSavedTarget({ type, id, parentId })) return alert('Nội dung này hiện không khả dụng.');
    const key = getBookmarkKey(type, id, parentId);
    const existingIndex = account.bookmarks.findIndex(item => item.key === key);
    if (existingIndex >= 0) {
        account.bookmarks.splice(existingIndex, 1);
        showToast('Đã bỏ lưu nội dung.', 'info');
    } else {
        if (account.bookmarks.length >= 100) return alert('Bạn chỉ có thể lưu tối đa 100 mục.');
        account.bookmarks.unshift({ key, type, id, parentId, createdAt: Date.now() });
        showToast('Đã lưu nội dung vào trang Cá nhân.', 'info');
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
    const reconcileReplies = replies => (Array.isArray(replies) ? replies : [])
        .filter(reply => reply && reply.moderationStatus !== 'removed')
        .map(reply => {
            sanitizeFeedback(reply, reply.user);
            reply.subReplies = (Array.isArray(reply.subReplies) ? reply.subReplies : [])
                .filter(sub => sub && sub.moderationStatus !== 'removed')
                .map(sub => { sanitizeFeedback(sub, sub.user); sub.subReplies = []; return sub; });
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
    });

    Object.values(accountsData).forEach(account => {
        const seenBookmarks = new Set();
        account.bookmarks = account.bookmarks.filter(bookmark => {
            const exists = bookmark.type === 'post'
                ? postsData.some(post => post.id === bookmark.id)
                : resourcesData.some(resource => resource.id === bookmark.id);
            if (!exists || seenBookmarks.has(bookmark.key)) return false;
            seenBookmarks.add(bookmark.key);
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
    if (group === 'moderation' && !yeuCauAdmin()) return;
    if (group === 'dashboard' && !yeuCauDangNhap('Vui lòng đăng nhập để xem khu vực này.')) return;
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
    if (tabName === 'moderation' && !yeuCauAdmin()) return;
    if (['dashboard', 'profile'].includes(tabName) && !yeuCauDangNhap('Vui lòng đăng nhập để xem khu vực này.')) return;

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
    const activity = [...authoredPosts.map(post => ({ title: post.title, type: 'Bài thảo luận', date: post.createdAt })), ...authoredResources.map(resource => ({ title: resource.title, type: 'Tài liệu', date: resource.createdAt }))]
        .sort((a, b) => b.date - a.date).slice(0, 8);
    document.getElementById('profile-activity').innerHTML = activity.length ? `<ul>${activity.map(item => `<li><strong>${escapeHTML(item.type)}:</strong> ${escapeHTML(item.title)}</li>`).join('')}</ul>` : '<div class="empty-state">Chưa có hoạt động công khai nào.</div>';
}

function countRepliesByUser(replies = [], username) {
    let total = 0;
    for (const reply of replies) {
        if (reply.moderationStatus === 'visible' && reply.user === username) total++;
        for (const sub of reply.subReplies || []) {
            if (sub.moderationStatus === 'visible' && sub.user === username) total++;
        }
    }
    return total;
}

window.editOwnProfile = () => {
    if (!yeuCauDangNhap()) return;
    const account = accountsData[currentUser];
    if (!account) return;
    openContentModal('Chỉnh sửa hồ sơ', `
        <form id="edit-profile-form">
            <div class="form-group">
                <label for="edit-fullname">Tên hiển thị</label>
                <input type="text" id="edit-fullname" value="${escapeHTML(account.fullname)}" minlength="2" maxlength="50" required>
            </div>
            <div class="form-group">
                <label for="edit-bio">Giới thiệu</label>
                <textarea id="edit-bio" rows="4" maxlength="300">${escapeHTML(account.bio || '')}</textarea>
            </div>
            <div class="dialog-actions">
                <button type="button" class="filter-btn" onclick="closeContentModal()">Hủy</button>
                <button type="submit" class="btn-primary">Lưu hồ sơ</button>
            </div>
        </form>
    `);
    document.getElementById('edit-profile-form').addEventListener('submit', e => {
        e.preventDefault();
        const fullname = document.getElementById('edit-fullname').value.trim();
        if (fullname.length < 2 || fullname.length > 50) return alert('Tên hiển thị phải từ 2–50 ký tự.');
        account.fullname = fullname;
        account.bio = document.getElementById('edit-bio').value.trim().slice(0, 300);
        accountData = { username: currentUser, ...account };
        if (!saveAccounts()) return;
        closeContentModal();
        updateAuthUI(); renderProfile(currentUser); renderPosts(); renderResources();
        showToast('Đã cập nhật hồ sơ.', 'info');
    });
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
    if (profileSubmenu) profileSubmenu.hidden = true;
    if (profileButton) profileButton.setAttribute('aria-expanded', 'false');
}
document.getElementById('profile-parent-btn').addEventListener('click', event => {
    event.preventDefault();
    const submenu = document.getElementById('profile-submenu');
    const isOpening = submenu.hidden;
    submenu.hidden = !isOpening;
    event.currentTarget.setAttribute('aria-expanded', String(isOpening));
});
document.getElementById('change-password-btn').addEventListener('click', event => {
    event.preventDefault();
    if (!yeuCauDangNhap()) return;
    closeAccountFlyouts();
    openContentModal('Đổi mật khẩu', `
        <form id="change-pass-form">
            <div class="form-group">
                <label for="cp-current">Mật khẩu hiện tại</label>
                <input type="password" id="cp-current" maxlength="50" autocomplete="current-password" required>
            </div>
            <div class="form-group">
                <label for="cp-next">Mật khẩu mới (6–50 ký tự, không dấu cách)</label>
                <input type="password" id="cp-next" maxlength="50" autocomplete="new-password" required>
            </div>
            <div class="form-group">
                <label for="cp-confirm">Xác nhận mật khẩu mới</label>
                <input type="password" id="cp-confirm" maxlength="50" autocomplete="new-password" required>
            </div>
            <div class="dialog-actions">
                <button type="button" class="filter-btn" onclick="closeContentModal()">Hủy</button>
                <button type="submit" class="btn-primary">Đổi mật khẩu</button>
            </div>
        </form>
    `);
    document.getElementById('change-pass-form').addEventListener('submit', e => {
        e.preventDefault();
        const current = document.getElementById('cp-current').value;
        const next = document.getElementById('cp-next').value;
        const confirmPass = document.getElementById('cp-confirm').value;
        const account = accountsData[currentUser];
        if (account.password !== current) return alert('Mật khẩu hiện tại không chính xác.');
        if (next.length < 6 || next.length > 50 || /\s/.test(next)) return alert('Mật khẩu mới phải từ 6–50 ký tự và không được chứa khoảng trắng.');
        if (next !== confirmPass) return alert('Mật khẩu mới xác nhận không khớp.');
        account.password = next;
        if (saveAccounts()) {
            closeContentModal();
            showToast('Đã đổi mật khẩu thành công.', 'info');
        }
    });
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

function xoaLoiXacThuc() {
    const loginErr = document.getElementById('login-error');
    const regErr = document.getElementById('register-error');
    if (loginErr) loginErr.textContent = '';
    if (regErr) regErr.textContent = '';
}

function hienLoiXacThuc(loai, thongBao, fieldId) {
    const el = document.getElementById(loai === 'login' ? 'login-error' : 'register-error');
    if (el) el.textContent = thongBao;
    if (fieldId) document.getElementById(fieldId)?.focus();
    return false;
}

function kiemTraFormDangNhap() {
    xoaLoiXacThuc();
    const userInput = document.getElementById('login-username').value.trim().toLowerCase();
    const passInput = document.getElementById('login-password').value;

    if (!userInput) return hienLoiXacThuc('login', 'Vui lòng nhập tên đăng nhập.', 'login-username');
    if (!passInput) return hienLoiXacThuc('login', 'Vui lòng nhập mật khẩu.', 'login-password');
    if (!Object.prototype.hasOwnProperty.call(accountsData, userInput)) {
        return hienLoiXacThuc('login', 'Tên đăng nhập hoặc mật khẩu không đúng.', 'login-username');
    }

    const userAccount = accountsData[userInput];
    if (userAccount.password !== passInput) {
        return hienLoiXacThuc('login', 'Tên đăng nhập hoặc mật khẩu không đúng.', 'login-password');
    }
    if (userAccount.trangThai === 1) {
        return hienLoiXacThuc('login', 'Tài khoản của bạn đã bị Quản trị viên khóa, không thể đăng nhập.', 'login-username');
    }

    return { userInput, userAccount };
}

function kiemTraFormDangKy() {
    xoaLoiXacThuc();
    const user = document.getElementById('reg-username').value.trim().toLowerCase();
    const full = document.getElementById('reg-fullname').value.trim();
    const pass = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (!user) return hienLoiXacThuc('register', 'Vui lòng nhập tên đăng nhập.', 'reg-username');
    if (!/^[a-z0-9_]{3,20}$/.test(user)) {
        return hienLoiXacThuc('register', 'Tên đăng nhập phải từ 3–20 ký tự, viết liền không dấu (chỉ gồm a–z, 0–9, _).', 'reg-username');
    }
    if (Object.prototype.hasOwnProperty.call(accountsData, user)) {
        return hienLoiXacThuc('register', 'Tên đăng nhập này đã tồn tại.', 'reg-username');
    }
    if (!full) return hienLoiXacThuc('register', 'Vui lòng nhập họ và tên.', 'reg-fullname');
    if (full.length < 2 || full.length > 50) {
        return hienLoiXacThuc('register', 'Họ và tên phải từ 2–50 ký tự.', 'reg-fullname');
    }
    if (!pass) return hienLoiXacThuc('register', 'Vui lòng nhập mật khẩu.', 'reg-password');
    if (pass.length < 6 || pass.length > 50 || /\s/.test(pass)) {
        return hienLoiXacThuc('register', 'Mật khẩu phải từ 6–50 ký tự và không chứa khoảng trắng.', 'reg-password');
    }
    if (!confirm) return hienLoiXacThuc('register', 'Vui lòng nhập lại mật khẩu xác nhận.', 'reg-confirm');
    if (pass !== confirm) {
        return hienLoiXacThuc('register', 'Mật khẩu xác nhận không khớp.', 'reg-confirm');
    }

    return { user, full, pass };
}

document.getElementById('login-btn').addEventListener('click', () => {
    xoaLoiXacThuc();
    modal.style.display = "flex";
    loginForm.style.display = "block";
    registerForm.style.display = "none";
    document.getElementById('login-username')?.focus();
});

window.closeModal = () => {
    xoaLoiXacThuc();
    modal.style.display = "none";
};

document.getElementById('show-register-btn').addEventListener('click', (e) => {
    e.preventDefault();
    xoaLoiXacThuc();
    loginForm.style.display = "none";
    registerForm.style.display = "block";
    document.getElementById('reg-username')?.focus();
});

document.getElementById('show-login-btn').addEventListener('click', (e) => {
    e.preventDefault();
    xoaLoiXacThuc();
    registerForm.style.display = "none";
    loginForm.style.display = "block";
    document.getElementById('login-username')?.focus();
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
    const ketQua = kiemTraFormDangNhap();
    if (!ketQua) return;
    const { userInput, userAccount } = ketQua;

    isLogin = 1;
    currentUser = userInput;
    A = { maNguoiDung: userInput, vaiTro: userAccount.role };
    accountData = { username: userInput, ...userAccount };
    sessionStorage.setItem(STORAGE_KEYS.session, currentUser);
    updateAuthUI();
    closeModal();
    
    if(sections.dashboard.style.display === 'block') {
        renderDashboard();
    }

    document.getElementById('login-username').value = "";
    document.getElementById('login-password').value = "";
    
    renderPosts();
    renderResources();
});

document.getElementById('perform-register-btn').addEventListener('click', () => {
    const ketQua = kiemTraFormDangKy();
    if (!ketQua) return;
    const { user, full, pass } = ketQua;

    accountsData[user] = { 
        fullname: full, 
        bio: '',
        password: pass,
        role: 'user',
        trangThai: 0,
        friends: [],       
        pending: [],       
        bookmarks: []
    };
    
    if (!saveAccounts()) return;

    alert("Đăng ký thành công! Vui lòng đăng nhập.");
    xoaLoiXacThuc();
    registerForm.style.display = "none";
    loginForm.style.display = "block";
    
    document.getElementById('reg-username').value = "";
    document.getElementById('reg-fullname').value = "";
    document.getElementById('reg-password').value = "";
    document.getElementById('reg-confirm').value = "";
    document.getElementById('login-username').value = user;
    document.getElementById('login-password')?.focus();
});

loginForm?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('perform-login-btn')?.click();
    }
});

registerForm?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('perform-register-btn')?.click();
    }
});

// --- 5. POST CREATION ---
document.getElementById('submitPostBtn').addEventListener('click', () => {
    if (!yeuCauDangNhap("Vui lòng đăng nhập để đăng bài.")) return;

    const title = document.getElementById('postTitle').value.trim();
    const content = document.getElementById('postContent').value.trim();
    const selectedTag = document.getElementById('postTag').value;
    const visibility = document.getElementById('postVisibility').value;

    if(title.length < 5 || title.length > 100) return alert("Tiêu đề phải từ 5–100 ký tự.");
    if(content.length < 10 || content.length > 2000) return alert("Nội dung phải từ 10–2000 ký tự.");
    if (!['public', 'friend', 'only-me'].includes(visibility)) return alert("Phạm vi hiển thị không hợp lệ.");
    if (!APPROVED_TAGS.includes(selectedTag)) return alert('Vui lòng chọn một chủ đề hợp lệ.');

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
        acceptedReplyId: null,
        createdAt: Date.now(),
        editedAt: null,
        replies: [],
        visibility: visibility,
        moderationStatus: 'pending',
        hiddenReason: null,
        rejectionReason: null
    };
    postsData.unshift(newPost);

    if (!saveToLocal()) return renderPosts();
    alert('Bài viết đã được gửi và đang chờ Quản trị viên duyệt.');
    renderPosts();
    
    document.getElementById('postTitle').value = '';
    document.getElementById('postContent').value = '';
    document.getElementById('postTag').value = FIXED_TOPICS[0].value;
    sections.form.style.display = 'none';
});

// --- HELPER: GET COMMENT STATISTICS (2 CẤP) ---
function getCommentStats(replies = []) {
    let total = 0;
    for (const r of replies) {
        if (!['hidden', 'changes-requested', 'removed'].includes(r.moderationStatus) && !r.deleted) total++;
        for (const sub of r.subReplies || []) {
            if (!['hidden', 'changes-requested', 'removed'].includes(sub.moderationStatus) && !sub.deleted) total++;
        }
    }
    return { total };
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
        const repliesHTML = sortTopLevelReplies(post).map(reply => renderReplyHTML(reply, post.id, false)).join('');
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

function renderReplyHTML(reply, postId, isSub = false) {
    const canReviewReply = isTeacher() || canManageContent(reply, 'reply');
    if (['hidden', 'changes-requested', 'removed'].includes(reply.moderationStatus)) return '';

    const subHTML = isSub ? '' : (reply.subReplies || []).map(sub => renderReplyHTML(sub, postId, true)).join('');
    const mediaHTML = getMediaHTML(reply.media);
    const replyAuthorName = getAuthorName(reply.user);
    const moderationBadge = getModerationBadgeHTML(reply.moderationStatus);
    const canReply = !isSub && !reply.deleted && reply.moderationStatus === 'visible' && isLogin === 1;

    return `
        <div class="reply-comment" data-reply-id="${reply.id}">
            <div class="reply-header-box">
                <span class="reply-author">${escapeHTML(replyAuthorName)} ${getRoleBadgeHTML(reply.user)} ${moderationBadge}</span>
                <span class="timestamp">${escapeHTML(reply.timestamp || '')}</span>
            </div>
            <div class="reply-content-box">
                ${reply.deleted ? '<em class="deleted-reply">Bình luận đã được xóa</em>' : escapeHTML(reply.text || '')}
                ${reply.deleted ? '' : mediaHTML}
                ${reply.rejectionReason && canReviewReply ? `<p class="content-hidden"><strong>Ghi chú Quản trị viên:</strong> ${escapeHTML(reply.rejectionReason)}</p>` : ''}
            </div>
            <div class="reply-actions">
                 ${canReply ? `<span class="reply-btn-text" onclick="toggleSubReplyBox(${reply.id})">Trả lời</span>` : ''}
                 ${canManageContent(reply, 'reply') && !reply.deleted ? `<span class="reply-btn-text danger-text" onclick="deleteReply(${postId}, ${reply.id})">Xóa</span>` : ''}
                 ${reply.deleted ? '' : renderReportButton(reply, 'reply', postId)}
            </div>
            ${canReply ? `<div class="sub-reply-input-area" id="sub-reply-box-${reply.id}" style="display:none;">
                <input type="text" id="sub-reply-input-${reply.id}" maxlength="1000" placeholder="Trả lời ${escapeHTML(replyAuthorName)}...">
                <input type="url" id="sub-reply-media-${reply.id}" maxlength="500" placeholder="Liên kết ảnh/video (không bắt buộc)">
                <button class="btn-primary btn-sm" onclick="addNestedReply(${postId}, ${reply.id})">Gửi</button>
            </div>` : ''}
            ${subHTML ? `<div class="sub-reply-container">${subHTML}</div>` : ''}
        </div>
    `;
}

// --- 7. ACTIONS ---
window.reactToPost = (id, value) => {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để tương tác bài viết.')) return;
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

window.addReply = (id) => {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để bình luận.')) return;
    const post = postsData.find(item => item.id === id);
    if (!post || !canAccessPost(post)) return alert('Không có quyền bình luận bài này.');
    const input = document.getElementById(`reply-input-${id}`);
    const mediaUrl = document.getElementById(`reply-media-${id}`).value.trim();
    const text = input.value.trim();

    if (mediaUrl && !isValidHttpUrl(mediaUrl)) return alert('Liên kết tệp đính kèm phải bắt đầu bằng http:// hoặc https://.');
    if (text.length > 1000) return alert('Bình luận không được vượt quá 1000 ký tự.');
    if (!text && !mediaUrl) return;

    if (!Array.isArray(post.replies)) post.replies = [];
    post.replies.push({
        id: createId(),
        user: currentUser,
        text,
        media: mediaUrl || null,
        timestamp: new Date().toLocaleString('vi-VN'),
        subReplies: [],
        reactions: {},
        reports: {},
        moderationStatus: 'visible',
        hiddenReason: null
    });
    if (!saveToLocal()) return renderPosts();
    renderPosts();
};

function findReplyById(replies = [], targetId) {
    for (const r of replies) {
        if (r.id === targetId) return r;
        const sub = (r.subReplies || []).find(s => s.id === targetId);
        if (sub) return sub;
    }
    return null;
}

window.addNestedReply = (postId, parentReplyId) => {
    if (!yeuCauDangNhap('Vui lòng đăng nhập để trả lời.')) return;

    const input = document.getElementById(`sub-reply-input-${parentReplyId}`);
    const mediaUrl = document.getElementById(`sub-reply-media-${parentReplyId}`).value.trim();
    const text = input.value.trim();

    if (mediaUrl && !isValidHttpUrl(mediaUrl)) return alert('Liên kết tệp đính kèm phải bắt đầu bằng http:// hoặc https://.');
    if (text.length > 1000) return alert('Bình luận không được vượt quá 1000 ký tự.');
    if (!text && !mediaUrl) return;

    const post = postsData.find(p => p.id === postId);
    if (!post || !canAccessPost(post)) return alert('Không có quyền trả lời bài này.');
    const parentNode = (post.replies || []).find(r => r.id === parentReplyId);

    if (parentNode && !parentNode.deleted && parentNode.moderationStatus === 'visible') {
        if (!Array.isArray(parentNode.subReplies)) parentNode.subReplies = [];
        parentNode.subReplies.push({
            id: createId(),
            user: currentUser,
            text,
            media: mediaUrl || null,
            timestamp: new Date().toLocaleString('vi-VN'),
            subReplies: [],
            reactions: {},
            reports: {},
            moderationStatus: 'visible',
            hiddenReason: null
        });
        if (!saveToLocal()) return renderPosts();
        renderPosts();
    }
};

window.editPost = (id) => {
    closeContentMenus();
    if (!yeuCauDangNhap()) return;
    const post = postsData.find(item => item.id === id);
    if (!post || !isPostOwner(post) || post.moderationStatus === 'removed') return;
    openContentModal('Sửa bài thảo luận', `
        <form id="edit-post-form">
            <div class="form-group">
                <label for="ep-title">Tiêu đề</label>
                <input type="text" id="ep-title" value="${escapeHTML(post.title)}" minlength="5" maxlength="100" required>
            </div>
            <div class="form-group">
                <label for="ep-content">Nội dung mô tả</label>
                <textarea id="ep-content" rows="5" minlength="10" maxlength="2000" required>${escapeHTML(post.content)}</textarea>
            </div>
            <div class="form-group">
                <label for="ep-visibility">Phạm vi hiển thị</label>
                <select id="ep-visibility">
                    <option value="public" ${post.visibility === 'public' ? 'selected' : ''}>Công khai (Mọi người)</option>
                    <option value="friend" ${post.visibility === 'friend' ? 'selected' : ''}>Chỉ bạn bè</option>
                    <option value="only-me" ${post.visibility === 'only-me' ? 'selected' : ''}>Chỉ mình tôi</option>
                </select>
            </div>
            <div class="dialog-actions">
                <button type="button" class="filter-btn" onclick="closeContentModal()">Hủy</button>
                <button type="submit" class="btn-primary">Lưu thay đổi</button>
            </div>
        </form>
    `);
    document.getElementById('edit-post-form').addEventListener('submit', e => {
        e.preventDefault();
        const cleanTitle = document.getElementById('ep-title').value.trim();
        const cleanContent = document.getElementById('ep-content').value.trim();
        const newVisibility = document.getElementById('ep-visibility').value;
        if (cleanTitle.length < 5 || cleanTitle.length > 100) return alert('Tiêu đề phải từ 5–100 ký tự.');
        if (cleanContent.length < 10 || cleanContent.length > 2000) return alert('Nội dung phải từ 10–2000 ký tự.');
        if (!['public', 'friend', 'only-me'].includes(newVisibility)) return alert('Phạm vi hiển thị không hợp lệ.');
        post.title = cleanTitle;
        post.content = cleanContent;
        post.visibility = newVisibility;
        post.editedAt = Date.now();
        post.moderationStatus = 'pending';
        post.hiddenReason = null;
        post.rejectionReason = null;
        if (!saveToLocal()) return renderPosts();
        closeContentModal();
        alert('Đã lưu thay đổi và gửi bài vào danh sách chờ Quản trị viên duyệt.');
        renderPosts();
        if (sections.dashboard.style.display === 'block') renderDashboard();
    });
};

window.deletePost = (id) => {
    if (!yeuCauDangNhap()) return;
    const post = postsData.find(item => item.id === id);
    if (!post || !A || post.author !== A.maNguoiDung) return alert('Bạn không có quyền xóa bài viết.');
    if (!confirm('Xóa bài viết này? Bài viết sẽ không còn hiển thị trong danh sách.')) return;
    const before = postsData;
    postsData = postsData.filter(item => item.id !== id);
    if (!saveToLocal()) { postsData = before; return; }
    renderPosts();
    if (sections.dashboard.style.display === 'block') renderDashboard();
    showToast('Đã xóa bài viết.', 'info');
};

window.deleteReply = (postId, replyId) => {
    if (!yeuCauDangNhap()) return;
    const post = postsData.find(item => item.id === postId);
    const reply = post ? findReplyById(post.replies || [], replyId) : null;
    if (!A || !reply || reply.deleted || (reply.user !== A.maNguoiDung && !isTeacher())) {
        return alert('Không có quyền xóa bình luận này.');
    }
    if (!confirm('Xóa bình luận này? Các câu trả lời bên dưới (nếu có) vẫn được giữ.')) return;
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
    if (!saveAccounts()) return renderDashboard();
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
    }
    
    if (!saveAccounts()) return renderDashboard();
    if (action === 'accept') {
        alert(`Bạn và ${getAuthorName(requester)} (@${requester}) đã trở thành bạn bè!`);
    }
    renderDashboard(); 
    renderFriendSearchResults();
};

window.removeFriend = (friend) => {
    if (!confirm(`Xóa ${getAuthorName(friend)} (@${friend}) khỏi danh sách bạn bè của cả hai người?`)) return;
    const myData = accountsData[currentUser];
    const friendData = accountsData[friend];
    if (!myData || !friendData) return;
    myData.friends = (myData.friends || []).filter(user => user !== friend);
    friendData.friends = (friendData.friends || []).filter(user => user !== currentUser);
    if (!saveAccounts()) return renderDashboard();
    renderDashboard();
    renderPosts();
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

function renderBookmarks() {
    const container = document.getElementById('bookmark-list');
    if (!container) return;
    const bookmarks = accountsData[currentUser]?.bookmarks || [];
    container.innerHTML = bookmarks.length ? bookmarks.map(item => {
        const label = getBookmarkLabel(item);
        const typeText = item.type === 'post' ? 'Thảo luận' : 'Tài liệu';
        return `<div class="bookmark-item">
            <button class="bookmark-open" ${label ? `onclick="openSavedTarget('${item.type}', ${item.id}, ${item.parentId ?? 'null'})"` : 'disabled'}>[${typeText}] ${escapeHTML(label || 'Nội dung không còn khả dụng')}</button>
            <button class="filter-btn" onclick="removeBookmark('${item.key}')">Bỏ lưu</button>
        </div>`;
    }).join('') : '<div class="empty-state">Bạn chưa lưu nội dung nào.</div>';
}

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

    let repliesToOthersCount = othersVisiblePosts.reduce((total, post) => {
        return total + countRepliesByUser(post.replies || [], currentUser);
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

    const uniqueThreadsJoined = othersVisiblePosts.filter(post => countRepliesByUser(post.replies || [], currentUser) > 0);
    const myContributionsList = document.getElementById('my-contributions-list');
    if (myContributionsList) {
        myContributionsList.innerHTML = uniqueThreadsJoined.length > 0 ? uniqueThreadsJoined.map(p => 
            `<li>Đã bình luận tại: "${escapeHTML(p.title)}" <span style="font-size:0.8rem; color:#888;">(bởi ${escapeHTML(getAuthorName(p.author))})</span></li>`
        ).join('') : '<li style="color:#888; font-size:0.9rem;">Bạn chưa tham gia thảo luận nào của người khác.</li>';
    }
    
    renderTopicStatsTable(myPrivatePosts, 'topics-table');
    renderTopicStatsTable(othersVisiblePosts, 'personal-table'); 
    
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
    if (!yeuCauAdmin()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content || content.moderationStatus === 'removed' || content.approvalStatus === 'rejected') return;
    content.moderationStatus = 'visible';
    content.hiddenReason = null;
    content.rejectionReason = null;
    resolveReports(content);
    if (type === 'resource') content.approvalStatus = 'approved';
    if (!saveModeratedContent(type)) return;
    showToast('Đã duyệt nội dung.', 'info');
};

window.requestContentChanges = (type, id, parentId = null) => {
    if (!yeuCauAdmin()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content) return;
    const reason = prompt('Nhập ghi chú yêu cầu tác giả chỉnh sửa:');
    if (!reason || !reason.trim()) return;
    content.moderationStatus = 'changes-requested';
    content.hiddenReason = 'teacher-request';
    content.rejectionReason = reason.trim().slice(0, 300);
    if (type === 'resource') content.approvalStatus = 'pending';
    if (!saveModeratedContent(type)) return;
    showToast('Đã gửi yêu cầu chỉnh sửa.', 'info');
};

function removeReplyById(replies = [], id) {
    const index = replies.findIndex(r => r.id === id);
    if (index >= 0) { replies.splice(index, 1); return true; }
    for (const r of replies) {
        const subIdx = (r.subReplies || []).findIndex(s => s.id === id);
        if (subIdx >= 0) { r.subReplies.splice(subIdx, 1); return true; }
    }
    return false;
}

window.removeModeratedContent = (type, id, parentId = null) => {
    if (!yeuCauAdmin()) return;
    const content = getModeratedContent(type, id, parentId);
    const msg = type === 'resource' ? 'Từ chối và gỡ tài liệu này khỏi hệ thống?' : 'Gỡ bỏ nội dung này khỏi cộng đồng?';
    if (!content || !confirm(msg)) return;
    if (type === 'resource') resourcesData = resourcesData.filter(resource => resource.id !== id);
    else if (type === 'post') postsData = postsData.filter(post => post.id !== id);
    else {
        const post = postsData.find(item => item.id === parentId);
        if (post) removeReplyById(post.replies || [], id);
    }
    if (!saveModeratedContent(type)) return;
    showToast('Đã gỡ bỏ nội dung.', 'info');
};

window.dismissReports = (type, id, parentId = null) => {
    if (!yeuCauAdmin()) return;
    const content = getModeratedContent(type, id, parentId);
    if (!content || getReportCount(content) === 0 || !confirm('Bỏ qua các báo cáo này và giữ nguyên nội dung?')) return;
    resolveReports(content);
    saveModeratedContent(type);
    showToast('Đã bỏ qua báo cáo.', 'info');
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
        for (const reply of post.replies || []) {
            if (reply.moderationStatus !== 'removed' && (['hidden', 'changes-requested'].includes(reply.moderationStatus) || getReportCount(reply) > 0)) {
                queue.push({ type: 'reply', content: reply, parentId: post.id, title: reply.text || 'Bình luận đính kèm tệp' });
            }
            for (const sub of reply.subReplies || []) {
                if (sub.moderationStatus !== 'removed' && (['hidden', 'changes-requested'].includes(sub.moderationStatus) || getReportCount(sub) > 0)) {
                    queue.push({ type: 'reply', content: sub, parentId: post.id, title: sub.text || 'Bình luận đính kèm tệp' });
                }
            }
        }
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
            hiddenReason: null,
            rejectionReason: null,
            user: accountData.fullname,
            owner: currentUser,
            createdAt: Date.now()
        });
    }
    if (!saveResources()) return renderResources();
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

window.deleteResource = (id) => {
    if (!yeuCauDangNhap()) return;
    const index = resourcesData.findIndex(item => item.id === id && item.owner === currentUser);
    if (index < 0 || !confirm('Xóa tài liệu này khỏi thư viện?')) return;
    resourcesData.splice(index, 1);
    if (!saveResources()) return renderResources();
    renderResources();
    if (sections.dashboard.style.display === 'block') renderDashboard();
    if (isTeacher()) renderModerationQueue();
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

window.openResource = (id) => {
    const resource = resourcesData.find(item => item.id === id);
    if (!resource || !isValidHttpUrl(resource.link) || !canViewResource(resource)) return;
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

// --- 10. BẢNG THỐNG KÊ CHỦ ĐỀ (THAY BIỂU ĐỒ CANVAS) ---
function renderTopicStatsTable(data = [], containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const counts = {};
    data.forEach(post => {
        const label = getTagLabel(getPrimaryTag(post));
        counts[label] = (counts[label] || 0) + 1;
    });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
        container.innerHTML = '<div class="empty-state">Chưa có dữ liệu thống kê.</div>';
        return;
    }
    const total = data.length || 1;
    container.innerHTML = `<table class="stats-table">
        <thead><tr><th>Chủ đề</th><th>Số bài</th><th>Tỷ lệ</th></tr></thead>
        <tbody>${entries.map(([name, count]) => {
            const pct = Math.round((count / total) * 100);
            return `<tr>
                <td>${escapeHTML(name)}</td>
                <td><strong>${count}</strong></td>
                <td><div class="stats-bar-wrap"><span class="stats-bar" style="width:${pct}%"></span><small>${pct}%</small></div></td>
            </tr>`;
        }).join('')}</tbody>
    </table>`;
}

// --- ADMIN: QUẢN LÝ TÀI KHOẢN VÀ THỐNG KÊ CỘNG ĐỒNG ---
function renderAdminStats() {
    const box = document.getElementById('admin-stats');
    if (!box || !isTeacher()) return;
    const soBaiDuyet = postsData.filter(p => p.moderationStatus === 'visible').length;
    const soChoDuyet = postsData.filter(p => p.moderationStatus === 'pending').length +
        resourcesData.filter(r => r.approvalStatus === 'pending').length;
    let soBaoCaoBL = 0;
    for (const post of postsData) {
        for (const r of post.replies || []) {
            soBaoCaoBL += getReportCount(r);
            for (const sub of r.subReplies || []) soBaoCaoBL += getReportCount(sub);
        }
    }
    const soBaoCao = [...postsData, ...resourcesData].reduce((n, item) => n + getReportCount(item), 0) + soBaoCaoBL;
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
    const labels = { 0:'Bình thường', 1:'Bị Admin khóa' };
    const accounts = Object.entries(accountsData).filter(([name,account]) =>
        `${name} ${account.fullname}`.toLowerCase().includes(keyword));
    box.innerHTML = accounts.map(([name,account]) => {
        const canChange = name !== currentUser;
        const action = account.trangThai === 1
            ? `<button class="filter-btn" onclick="xuLyTaiKhoan('${name}',0)">Mở khóa</button>`
            : `<button class="filter-btn danger-text" onclick="xuLyTaiKhoan('${name}',1)">Khóa</button>`;
        return `<div class="account-row"><div><strong>${escapeHTML(account.fullname)}</strong>
            <small>@${escapeHTML(name)} · ${account.role === 'admin' ? 'Quản trị viên' : 'Thành viên'} · ${labels[account.trangThai] || 'Không rõ'}</small></div>
            ${canChange ? action : '<small>Tài khoản đang dùng</small>'}</div>`;
    }).join('') || '<div class="empty-state">Không tìm thấy tài khoản.</div>';
}
window.xuLyTaiKhoan = (ten, trangThaiMoi) => {
    if (!yeuCauAdmin()) return;
    if (!A || !accountsData[ten] || ten === A.maNguoiDung || ![0,1].includes(trangThaiMoi)) return;
    const label = trangThaiMoi === 1 ? 'Khóa' : 'Mở khóa';
    if (!confirm(`${label} tài khoản @${ten}?`)) return;
    const old = accountsData[ten].trangThai;
    accountsData[ten].trangThai = trangThaiMoi;
    if (!saveAccounts()) { accountsData[ten].trangThai = old; return; }
    renderAdminAccounts();
    showToast(`Đã ${label.toLowerCase()} tài khoản @${ten}.`, 'info');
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
