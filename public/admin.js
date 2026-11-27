const optionsList = document.getElementById('optionsList');
const addOptionBtn = document.getElementById('addOptionBtn');
const createBtn = document.getElementById('createBtn');
const titleInput = document.getElementById('titleInput');
const noteInput = document.getElementById('noteInput');
const pollListEl = document.getElementById('pollList');
const pollTypeRadios = document.querySelectorAll('input[name="pollType"]');
const multiLimitSection = document.getElementById('multiLimitSection');
const maxChoicesInput = document.getElementById('maxChoicesInput');
const maxChoicesHint = document.getElementById('maxChoicesHint');
const labelSingle = document.getElementById('labelSingle');
const labelMultiple = document.getElementById('labelMultiple');

// 自訂選項元件
const allowCustomOptionCheckbox = document.getElementById('allowCustomOptionCheckbox');
const customMaxLengthRow = document.getElementById('customMaxLengthRow');
const customMaxLengthInput = document.getElementById('customMaxLengthInput');

if (allowCustomOptionCheckbox && customMaxLengthRow) {
  allowCustomOptionCheckbox.addEventListener('change', () => {
    customMaxLengthRow.style.display = allowCustomOptionCheckbox.checked ? 'flex' : 'none';
  });
}

// AI 輔助建立元件
const aiUploadDropzone = document.getElementById('aiUploadDropzone');
const aiImageInput = document.getElementById('aiImageInput');
const aiUploadPlaceholder = document.getElementById('aiUploadPlaceholder');
const aiPreviewWrap = document.getElementById('aiPreviewWrap');
const aiPreviewImg = document.getElementById('aiPreviewImg');
const aiRemoveImgBtn = document.getElementById('aiRemoveImgBtn');
const aiPromptInput = document.getElementById('aiPromptInput');
const aiAnalyzeBtn = document.getElementById('aiAnalyzeBtn');
const labelGemini = document.getElementById('labelGemini');
const labelNvidia = document.getElementById('labelNvidia');
const aiProviderRadios = document.querySelectorAll('input[name="aiProvider"]');

let currentImageBase64 = null;

// 編輯投票主題與備註 Modal 元件
const editPollModal = document.getElementById('editPollModal');
const modalPollTitleInput = document.getElementById('modalPollTitleInput');
const modalNoteTextarea = document.getElementById('modalNoteTextarea');
const closePollModalBtn = document.getElementById('closePollModalBtn');
const cancelPollModalBtn = document.getElementById('cancelPollModalBtn');
const savePollModalBtn = document.getElementById('savePollModalBtn');
let currentEditingShortCode = null;

// 投票主題表單查詢與統計元件
const logPollSelect = document.getElementById('logPollSelect');
const queryLogBtn = document.getElementById('queryLogBtn');
const refreshLogBtn = document.getElementById('refreshLogBtn');
const logResultContainer = document.getElementById('logResultContainer');
const tabStatsBtn = document.getElementById('tabStatsBtn');
const tabLogBtn = document.getElementById('tabLogBtn');
let currentQueryMode = 'stats'; // 'stats' 或 'log'
let cachedPolls = [];
let duplicateDraft = false;

// ---------- 管理者金鑰儲存與狀態管理 ----------
const authModal = document.getElementById('authModal');
const adminKeyInput = document.getElementById('adminKeyInput');
const closeAuthModalBtn = document.getElementById('closeAuthModalBtn');
const cancelAuthModalBtn = document.getElementById('cancelAuthModalBtn');
const saveAuthModalBtn = document.getElementById('saveAuthModalBtn');
const adminAuthBadge = document.getElementById('adminAuthBadge');
const adminAuthToggleBtn = document.getElementById('adminAuthToggleBtn');
const systemLockBadge = document.getElementById('systemLockBadge');
const toggleSystemLockBtn = document.getElementById('toggleSystemLockBtn');

let currentSystemConfig = {
  adminAuthEnabled: false,
  isForced: false,
  hasAdminKeyConfigured: false
};

function getAdminKey() {
  return localStorage.getItem('bv_admin_key') || '';
}

function setAdminKey(key) {
  if (key && key.trim()) {
    localStorage.setItem('bv_admin_key', key.trim());
  } else {
    localStorage.removeItem('bv_admin_key');
  }
  updateAuthStatusUI();
}

function clearAdminKey() {
  localStorage.removeItem('bv_admin_key');
  updateAuthStatusUI();
}

// 載入系統安全鎖配置
async function loadSystemConfig() {
  try {
    const res = await fetch('/api/admin/config');
    if (res.ok) {
      currentSystemConfig = await res.json();
    }
  } catch (err) {
    console.warn('載入系統安全設定失敗：', err);
  }
  updateAuthStatusUI();
}

function updateAuthStatusUI() {
  const isEnabled = currentSystemConfig.adminAuthEnabled;
  const isForced = currentSystemConfig.isForced;
  const key = getAdminKey();

  // 更新系統安全開關徽章與按鈕
  if (isEnabled) {
    systemLockBadge.textContent = isForced ? '🛡️ 安全鎖：強制開啟 (環境變數)' : '🛡️ 安全鎖：已開啟（需金鑰）';
    systemLockBadge.className = 'badge-lock lock-on';
    toggleSystemLockBtn.textContent = '🔓 關閉安全鎖';
    toggleSystemLockBtn.disabled = isForced;
    toggleSystemLockBtn.title = isForced ? '目前由環境變數強制鎖定，無法手動關閉' : '點擊以驗證金鑰並解除安全鎖';

    // 顯示金鑰狀態
    adminAuthBadge.style.display = 'inline-flex';
    adminAuthToggleBtn.style.display = 'inline-flex';

    if (key) {
      adminAuthBadge.textContent = '🟢 已解鎖';
      adminAuthBadge.className = 'badge-key key-unlocked';
      adminAuthToggleBtn.textContent = '🔒 鎖定 / 登出';
    } else {
      adminAuthBadge.textContent = '🔒 未解鎖';
      adminAuthBadge.className = 'badge-key key-locked';
      adminAuthToggleBtn.textContent = '🔑 輸入金鑰';
    }
  } else {
    systemLockBadge.textContent = '🟢 安全鎖：已關閉（自由管理模式）';
    systemLockBadge.className = 'badge-lock lock-off';
    toggleSystemLockBtn.textContent = '🔒 啟用安全鎖';
    toggleSystemLockBtn.disabled = false;
    toggleSystemLockBtn.title = '點擊立即啟用安全防護（建立、修改、刪除需金鑰）';

    // 關閉狀態時隱藏個別金鑰狀態，避免介面繁瑣
    adminAuthBadge.style.display = 'none';
    adminAuthToggleBtn.style.display = 'none';
  }
}

// 切換安全鎖開關
async function toggleSystemLock() {
  const willEnable = !currentSystemConfig.adminAuthEnabled;

  if (willEnable) {
    // 關閉 ➔ 開啟：提示後直接開啟
    if (!confirm('確定要啟用管理安全鎖嗎？\n\n啟用後，所有管理操作（建立、修改、刪除、同步、AI 辨識）都必須驗證管理者金鑰 (ADMIN_API_KEY)。\n「查看投票結果」將依然維持公開不受影響。')) {
      return;
    }

    try {
      toggleSystemLockBtn.disabled = true;
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ adminAuthEnabled: true })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '啟用安全鎖失敗');

      currentSystemConfig = data;
      updateAuthStatusUI();
      alert('🛡️ 管理安全鎖已成功啟用！\n若尚未在瀏覽器輸入金鑰，請點選「輸入金鑰」以解鎖管理操作。');

      if (!getAdminKey()) {
        openAuthModal();
      }
    } catch (err) {
      alert(`操作失敗：${err.message}`);
    } finally {
      toggleSystemLockBtn.disabled = false;
    }
  } else {
    // 開啟 ➔ 關閉：需驗證金鑰
    let key = getAdminKey();
    if (!key) {
      alert('關閉安全鎖需要驗證管理者金鑰，請先輸入金鑰！');
      openAuthModal();
      return;
    }

    if (!confirm('確定要關閉管理安全鎖嗎？\n\n關閉後，任何人造訪後台均可直接執行建立、編輯與刪除操作。\n你可以隨時再次開啟安全鎖。')) {
      return;
    }

    try {
      toggleSystemLockBtn.disabled = true;
      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ adminAuthEnabled: false })
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          clearAdminKey();
          openAuthModal();
          throw new Error('金鑰無效！請重新輸入正確金鑰後再嘗試關閉。');
        }
        throw new Error(data.error || '關閉安全鎖失敗');
      }

      currentSystemConfig = data;
      updateAuthStatusUI();
      alert('🟢 安全鎖已成功關閉，目前已切換為自由管理模式。');
    } catch (err) {
      alert(`操作失敗：${err.message}`);
    } finally {
      toggleSystemLockBtn.disabled = false;
    }
  }
}

toggleSystemLockBtn.onclick = toggleSystemLock;

function openAuthModal() {
  adminKeyInput.value = getAdminKey();
  authModal.classList.add('active');
  adminKeyInput.focus();
}

function closeAuthModal() {
  authModal.classList.remove('active');
}

closeAuthModalBtn.onclick = closeAuthModal;
cancelAuthModalBtn.onclick = closeAuthModal;

saveAuthModalBtn.onclick = () => {
  const val = adminKeyInput.value.trim();
  if (!val) {
    alert('請輸入管理者金鑰！');
    adminKeyInput.focus();
    return;
  }
  setAdminKey(val);
  closeAuthModal();
  loadPolls();
};

adminKeyInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') saveAuthModalBtn.click();
});

adminAuthToggleBtn.onclick = () => {
  if (getAdminKey()) {
    if (confirm('確定要登出並清除此瀏覽器上的管理金鑰嗎？\n登出後執行管理操作需要重新輸入金鑰。')) {
      clearAdminKey();
      alert('已成功登出並鎖定管理後台！');
    }
  } else {
    openAuthModal();
  }
};

function getAuthHeaders(headers = {}) {
  const key = getAdminKey();
  const res = { ...headers };
  if (key) {
    res['Authorization'] = `Bearer ${key}`;
  }
  return res;
}

function handleAuthError(res, data) {
  if (res.status === 401) {
    clearAdminKey();
    openAuthModal();
    throw new Error('未授權：安全鎖已啟用，請輸入正確的管理者金鑰後重試！');
  }
  if (!res.ok) {
    throw new Error((data && data.error) || `操作失敗 (HTTP ${res.status})`);
  }
}

function updateMultiLimitBounds() {
  const count = optionsList.querySelectorAll('.option-row').length;
  const maxLimit = Math.max(2, count);
  maxChoicesInput.max = maxLimit;
  maxChoicesInput.min = 2;
  maxChoicesHint.textContent = `（可設定 2 ~ ${maxLimit} 票，不能超過選項總數）`;
}

pollTypeRadios.forEach(radio => {
  radio.addEventListener('change', () => {
    const isMulti = radio.value === 'multiple';
    if (isMulti) {
      labelMultiple.classList.add('checked');
      labelSingle.classList.remove('checked');
      multiLimitSection.style.display = 'block';
      updateMultiLimitBounds();
    } else {
      labelSingle.classList.add('checked');
      labelMultiple.classList.remove('checked');
      multiLimitSection.style.display = 'none';
    }
  });
});

function addOptionRow(value = '') {
  const row = document.createElement('div');
  row.className = 'option-row';
  row.innerHTML = `
    <input type="text" placeholder="選項內容" value="${escapeHtml(value)}" />
    <button class="btn-secondary moveOptionUpBtn" type="button" aria-label="選項上移">↑</button>
    <button class="btn-secondary moveOptionDownBtn" type="button" aria-label="選項下移">↓</button>
    <button class="btn-secondary removeOptionBtn" type="button">刪除</button>
  `;
  row.querySelector('.moveOptionUpBtn').onclick = () => {
    if (row.previousElementSibling) optionsList.insertBefore(row, row.previousElementSibling);
  };
  row.querySelector('.moveOptionDownBtn').onclick = () => {
    if (row.nextElementSibling) optionsList.insertBefore(row.nextElementSibling, row);
  };
  row.querySelector('.removeOptionBtn').onclick = () => {
    row.remove();
    updateMultiLimitBounds();
  };
  optionsList.appendChild(row);
  updateMultiLimitBounds();
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

addOptionBtn.onclick = () => addOptionRow();
// 預設先給兩個空白選項
addOptionRow();
addOptionRow();

// ---------- AI 輔助建立邏輯 ----------

/**
 * 在前端縮圖，確保送出的 base64 遠低於 Vercel 4.5MB payload 限制。
 * 長邊最多 1600px、JPEG 品質 0.8；若仍超過 ~3.3MB base64 則降質再試。
 * @param {string} dataUrl  原始 data URL
 * @returns {Promise<string>} 縮圖後的 data URL（JPEG）
 */
async function resizeImageForUpload(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const MAX_SIDE = 1600;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > MAX_SIDE || h > MAX_SIDE) {
        if (w > h) { h = Math.round(h * MAX_SIDE / w); w = MAX_SIDE; }
        else { w = Math.round(w * MAX_SIDE / h); h = MAX_SIDE; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      // base64 portion 長度對應約 3.3MB 原始位元組時安全送出（base64 overhead ×4/3）
      const BASE64_LIMIT = 3.3 * 1024 * 1024 * (4 / 3);
      const getB64Len = (s) => (s.split(',')[1] || s).length;

      let quality = 0.8;
      let result = canvas.toDataURL('image/jpeg', quality);

      while (getB64Len(result) > BASE64_LIMIT && quality > 0.4) {
        quality = Math.round((quality - 0.1) * 10) / 10;
        result = canvas.toDataURL('image/jpeg', quality);
      }

      if (getB64Len(result) > BASE64_LIMIT) {
        reject(new Error('圖片壓縮後仍然過大，請換一張較小的圖片'));
        return;
      }

      resolve(result);
    };
    img.onerror = () => reject(new Error('圖片載入失敗，請重新上傳'));
    img.src = dataUrl;
  });
}

aiProviderRadios.forEach(radio => {
  radio.addEventListener('change', () => {
    if (radio.value === 'gemini') {
      labelGemini.classList.add('checked');
      labelNvidia.classList.remove('checked');
    } else {
      labelNvidia.classList.add('checked');
      labelGemini.classList.remove('checked');
    }
  });
});

function handleImageFile(file) {
  if (!file) return;

  const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    return alert('請上傳 JPG、PNG 或 WEBP 格式的圖片！');
  }

  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    return alert('圖片檔案過大，請選擇小於 10MB 的圖片！');
  }

  const reader = new FileReader();
  reader.onload = e => {
    currentImageBase64 = e.target.result;
    aiPreviewImg.src = currentImageBase64;
    aiPreviewWrap.style.display = 'inline-block';
    aiUploadPlaceholder.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

aiUploadDropzone.addEventListener('click', e => {
  if (e.target !== aiRemoveImgBtn) {
    aiImageInput.click();
  }
});

aiImageInput.addEventListener('change', e => {
  if (e.target.files && e.target.files[0]) {
    handleImageFile(e.target.files[0]);
  }
});

aiUploadDropzone.addEventListener('dragover', e => {
  e.preventDefault();
  aiUploadDropzone.style.borderColor = '#9333ea';
  aiUploadDropzone.style.background = '#faf5ff';
});

aiUploadDropzone.addEventListener('dragleave', () => {
  aiUploadDropzone.style.borderColor = '';
  aiUploadDropzone.style.background = '';
});

aiUploadDropzone.addEventListener('drop', e => {
  e.preventDefault();
  aiUploadDropzone.style.borderColor = '';
  aiUploadDropzone.style.background = '';
  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
    handleImageFile(e.dataTransfer.files[0]);
  }
});

aiRemoveImgBtn.addEventListener('click', e => {
  e.stopPropagation();
  currentImageBase64 = null;
  aiImageInput.value = '';
  aiPreviewImg.src = '';
  aiPreviewWrap.style.display = 'none';
  aiUploadPlaceholder.style.display = 'block';
});

aiAnalyzeBtn.onclick = async () => {
  if (!currentImageBase64) {
    return alert('請先上傳要辨識的圖片（例如菜單、海報或清單截圖）！');
  }

  const selectedProvider = document.querySelector('input[name="aiProvider"]:checked')?.value || 'gemini';
  const prompt = aiPromptInput.value.trim();

  aiAnalyzeBtn.disabled = true;
  const originalText = aiAnalyzeBtn.innerHTML;
  aiAnalyzeBtn.innerHTML = '⏳ AI 正在分析圖片中，請稍候...';

  let imageToSend;
  try {
    imageToSend = await resizeImageForUpload(currentImageBase64);
  } catch (resizeErr) {
    aiAnalyzeBtn.disabled = false;
    aiAnalyzeBtn.innerHTML = originalText;
    alert(resizeErr.message || '圖片處理失敗，請重新上傳');
    return;
  }

  try {
    const res = await fetch('/api/ai/extract-poll', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        image: imageToSend,
        provider: selectedProvider,
        prompt
      })
    });

    const data = await res.json();
    handleAuthError(res, data);

    if (data.title) {
      titleInput.value = data.title;
    }

    if (Array.isArray(data.options) && data.options.length > 0) {
      optionsList.innerHTML = '';
      data.options.forEach(opt => addOptionRow(opt));
      updateMultiLimitBounds();
    }

    alert('✨ AI 分析完成！已自動將主題與選項填入下方表單。\n請仔細檢查並可自由修改，確認無誤後點選「建立投票」。');
    titleInput.scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    alert(`AI 分析失敗：${err.message}`);
  } finally {
    aiAnalyzeBtn.disabled = false;
    aiAnalyzeBtn.innerHTML = originalText;
  }
};

// ---------- 建立投票 ----------

createBtn.onclick = async () => {
  const title = titleInput.value.trim();
  const note = noteInput.value.trim();
  const optionInputs = [...optionsList.querySelectorAll('input[type="text"]')];
  const options = optionInputs.map(i => i.value.trim());

  if (!title) return alert('請輸入投票主題');
  if (options.some(option => !option)) return alert('選項不可為空白，請填寫或刪除空白選項');
  if (options.length < 2) return alert('請至少輸入兩個選項');
  if (options.some(option => option.length > 200)) return alert('每個選項最多 200 字');
  const normalized = options.map(option => option.replace(/\s+/g, ' ').toLocaleLowerCase());
  if (new Set(normalized).size !== normalized.length) return alert('選項文字不可重複（忽略大小寫與多餘空白）');

  const selectedType = document.querySelector('input[name="pollType"]:checked').value;
  const isMultiple = selectedType === 'multiple';
  let maxChoices = 1;

  if (isMultiple) {
    maxChoices = parseInt(maxChoicesInput.value, 10);
    if (isNaN(maxChoices) || maxChoices < 2 || maxChoices > options.length) {
      return alert(`目前有 ${options.length} 個選項，複選上限需介於 2 到 ${options.length} 之間。請新增選項或調整 maxChoices。`);
    }
  }

  const allowCustomOption = allowCustomOptionCheckbox ? allowCustomOptionCheckbox.checked : false;
  const customOptionMaxLength = customMaxLengthInput ? (parseInt(customMaxLengthInput.value, 10) || 40) : 40;

  createBtn.disabled = true;
  try {
    const res = await fetch('/api/polls', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ title, note, options, isMultiple, maxChoices, allowCustomOption, customOptionMaxLength })
    });
    const data = await res.json();
    handleAuthError(res, data);

    titleInput.value = '';
    noteInput.value = '';
    optionsList.innerHTML = '';
    addOptionRow();
    addOptionRow();

    // 重設回單選模式與自訂選項開關
    document.querySelector('input[name="pollType"][value="single"]').checked = true;
    labelSingle.classList.add('checked');
    labelMultiple.classList.remove('checked');
    multiLimitSection.style.display = 'none';
    maxChoicesInput.value = 2;

    if (allowCustomOptionCheckbox) {
      allowCustomOptionCheckbox.checked = false;
      customMaxLengthRow.style.display = 'none';
      customMaxLengthInput.value = 40;
    }

    await loadPolls();
    alert(`${duplicateDraft ? '複製投票建立成功！' : '投票建立成功！'}\n投票模式：${isMultiple ? `複選（每人最多 ${maxChoices} 票）` : '單選'}${allowCustomOption ? `\n自訂選項：已開啟（上限 ${customOptionMaxLength} 字）` : ''}\n短連結：${data.voteUrl}`);
    duplicateDraft = false;
    createBtn.textContent = '建立投票';
  } catch (err) {
    alert(err.message);
  } finally {
    createBtn.disabled = false;
  }
};

// ---------- 編輯主題與備註 Modal 控制 ----------

function openEditPollModal(poll) {
  currentEditingShortCode = poll.shortCode;
  modalPollTitleInput.value = poll.title || '';
  modalNoteTextarea.value = poll.note || '';
  editPollModal.classList.add('active');
  modalPollTitleInput.focus();
}

function closeEditPollModal() {
  currentEditingShortCode = null;
  editPollModal.classList.remove('active');
}

closePollModalBtn.onclick = closeEditPollModal;
cancelPollModalBtn.onclick = closeEditPollModal;

savePollModalBtn.onclick = async () => {
  if (!currentEditingShortCode) return;

  const newTitle = modalPollTitleInput.value.trim();
  if (!newTitle) {
    return alert('請輸入投票主題 / 標題，不可為空！');
  }

  savePollModalBtn.disabled = true;
  savePollModalBtn.textContent = '儲存中...';

  try {
    const newNote = modalNoteTextarea.value.trim();
    const res = await fetch(`/api/polls/${currentEditingShortCode}`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ title: newTitle, note: newNote })
    });

    const data = await res.json();
    handleAuthError(res, data);

    closeEditPollModal();
    await loadPolls();

    // 若當前表單查詢區剛好正顯示此投票，自動同步更新顯示
    if (logPollSelect && logPollSelect.value === currentEditingShortCode) {
      if (currentQueryMode === 'stats') {
        fetchAndRenderPollStats(currentEditingShortCode);
      } else {
        fetchAndRenderPollLog(currentEditingShortCode);
      }
    }
    alert('✅ 投票主題與備註已更新成功！');
  } catch (err) {
    alert(`儲存失敗：${err.message}`);
  } finally {
    savePollModalBtn.disabled = false;
    savePollModalBtn.textContent = '儲存修改';
  }
};

// ---------- 查詢模式切換控制 ----------

function switchQueryMode(mode) {
  currentQueryMode = mode;
  if (tabStatsBtn && tabLogBtn) {
    tabStatsBtn.classList.toggle('active', mode === 'stats');
    tabLogBtn.classList.toggle('active', mode === 'log');
  }
  if (queryLogBtn) {
    queryLogBtn.textContent = mode === 'stats' ? '📊 查詢統計' : '🔍 查詢紀錄';
  }
}

if (tabStatsBtn && tabLogBtn) {
  tabStatsBtn.onclick = () => {
    switchQueryMode('stats');
    const code = logPollSelect.value;
    if (code) {
      fetchAndRenderPollStats(code);
    } else {
      logResultContainer.innerHTML = '<div class="empty">請由上方選單選擇投票主題後點選「查詢統計」</div>';
    }
  };

  tabLogBtn.onclick = () => {
    switchQueryMode('log');
    const code = logPollSelect.value;
    if (code) {
      fetchAndRenderPollLog(code);
    } else {
      logResultContainer.innerHTML = '<div class="empty">請由上方選單選擇投票主題後點選「查詢紀錄」</div>';
    }
  };
}

// ---------- 單張投票選項加總統計邏輯 ----------

async function fetchAndRenderPollStats(shortCode) {
  if (!shortCode) {
    logResultContainer.innerHTML = '<div class="empty">請由上方選單選擇投票主題後點選「查詢統計」</div>';
    return;
  }

  queryLogBtn.disabled = true;
  refreshLogBtn.disabled = true;
  logResultContainer.innerHTML = '<div class="empty">⏳ 正在載入選項加總統計資料，請稍候...</div>';

  try {
    const res = await fetch(`/api/admin/polls/${encodeURIComponent(shortCode)}/stats`, {
      headers: getAuthHeaders()
    });
    const data = await res.json();
    handleAuthError(res, data);

    const totalVotes = Number(data.totalVotes) || 0;
    const voterCount = Number(data.voterCount) || 0;
    const options = Array.isArray(data.options) ? data.options : [];
    const isMultiple = Boolean(data.isMultiple);
    const maxChoices = data.maxChoices || 1;

    const modeText = isMultiple
      ? `<span class="badge multi" style="vertical-align:middle;">複選（上限 ${maxChoices} 票）</span>`
      : `<span class="badge single" style="vertical-align:middle;">單選</span>`;

    // 依票數產生各選項統計列
    const rowsHtml = options.map((opt, idx) => {
      const customTag = opt.isCustom ? `<span class="badge-custom-tag">[自填]</span>` : '';
      const pctVotes = typeof opt.percentageOfVotes === 'number' ? opt.percentageOfVotes : 0;
      const pctVoters = typeof opt.percentageOfVoters === 'number' ? opt.percentageOfVoters : 0;

      // 排名色彩標記
      const rankClass = idx === 0 ? 'stats-rank-1' : (idx === 1 ? 'stats-rank-2' : (idx === 2 ? 'stats-rank-3' : ''));

      let pctDisplayHtml = '';
      if (isMultiple) {
        pctDisplayHtml = `
          <div class="stats-pct-wrap">
            <div class="stats-pct-text">
              <span>${pctVotes.toFixed(1)}%</span>
              <span class="stats-sub-pct">人次比 ${pctVoters.toFixed(1)}%</span>
            </div>
            <div class="stats-bar-bg"><div class="stats-bar-fill" style="width:${Math.min(100, pctVotes)}%;"></div></div>
          </div>
        `;
      } else {
        pctDisplayHtml = `
          <div class="stats-pct-wrap">
            <div class="stats-pct-text">
              <span>${pctVotes.toFixed(1)}%</span>
            </div>
            <div class="stats-bar-bg"><div class="stats-bar-fill" style="width:${Math.min(100, pctVotes)}%;"></div></div>
          </div>
        `;
      }

      return `
        <tr>
          <td style="text-align:center;"><span class="stats-rank ${rankClass}">${idx + 1}</span></td>
          <td>
            <div class="stats-opt-name">${escapeHtml(opt.text)} ${customTag}</div>
          </td>
          <td style="text-align:right;"><span class="stats-vote-count">${opt.votes}</span> <span style="font-size:12px; color:var(--text-muted);">票</span></td>
          <td>${pctDisplayHtml}</td>
        </tr>
      `;
    }).join('');

    const emptyHint = options.length === 0
      ? `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:20px;">此投票主題尚無任何選項</td></tr>`
      : '';

    logResultContainer.innerHTML = `
      <div class="log-stats-bar">
        <div class="log-stat-card">
          <div class="log-stat-title">查詢主題</div>
          <div class="log-stat-value" style="font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(data.title)}">${escapeHtml(data.title)}</div>
        </div>
        <div class="log-stat-card">
          <div class="log-stat-title">總票數</div>
          <div class="log-stat-value">${totalVotes} <span style="font-size:12px; font-weight:normal; color:var(--text-muted);">票</span></div>
        </div>
        <div class="log-stat-card">
          <div class="log-stat-title">投票人數</div>
          <div class="log-stat-value">${voterCount} <span style="font-size:12px; font-weight:normal; color:var(--text-muted);">人</span></div>
        </div>
        <div class="log-stat-card">
          <div class="log-stat-title">投票模式</div>
          <div class="log-stat-value" style="font-size:13px; font-weight:600; padding-top:4px;">${modeText}</div>
        </div>
      </div>

      <div class="stats-card-header">
        <div class="stats-header-title">
          <span>📊 單張選項票數加總統計表</span>
          <span style="font-size:12px; font-weight:normal; color:var(--text-muted); font-family:sans-serif;">（預設依票數由高到低排序）</span>
        </div>
        <div class="stats-header-badge">表頭總票數：<strong>${totalVotes}</strong> 票</div>
      </div>

      <div class="stats-table-wrap">
        <table class="stats-table">
          <thead>
            <tr>
              <th style="width:45px; text-align:center;">排名</th>
              <th>選項名稱</th>
              <th style="width:75px; text-align:right;">票數</th>
              <th style="width:140px;">百分比</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            ${emptyHint}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    logResultContainer.innerHTML = `<div class="empty" style="color:#ef4444;">查詢統計失敗：${escapeHtml(err.message)}</div>`;
  } finally {
    queryLogBtn.disabled = false;
    refreshLogBtn.disabled = false;
  }
}

// ---------- 投票主題紀錄查詢邏輯 ----------

async function fetchAndRenderPollLog(shortCode) {
  if (!shortCode) {
    logResultContainer.innerHTML = '<div class="empty">請由上方選單選擇投票主題後點選「查詢紀錄」</div>';
    return;
  }

  queryLogBtn.disabled = true;
  refreshLogBtn.disabled = true;
  logResultContainer.innerHTML = '<div class="empty">⏳ 正在載入投票紀錄，請稍候...</div>';

  try {
    const res = await fetch(`/api/admin/polls/${encodeURIComponent(shortCode)}/log`, {
      headers: getAuthHeaders()
    });
    const data = await res.json();
    handleAuthError(res, data);

    const logs = Array.isArray(data.voteLog) ? data.voteLog : [];
    const voters = data.voters || {};
    const voterCount = Object.keys(voters).length;
    const logCount = logs.length;
    const optionMap = {};
    (data.options || []).forEach(o => {
      optionMap[o.index] = o.text;
    });

    if (logCount === 0) {
      logResultContainer.innerHTML = `
        <div class="log-stats-bar">
          <div class="log-stat-card">
            <div class="log-stat-title">查詢主題</div>
            <div class="log-stat-value" style="font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(data.title)}">${escapeHtml(data.title)}</div>
          </div>
          <div class="log-stat-card">
            <div class="log-stat-title">已投票人數</div>
            <div class="log-stat-value">0 人</div>
          </div>
          <div class="log-stat-card">
            <div class="log-stat-title">投票紀錄總次數</div>
            <div class="log-stat-value">0 次</div>
          </div>
        </div>
        <div class="empty">🗳️ 此投票主題目前尚無任何投票紀錄（尚未有參與者填寫）</div>
      `;
      return;
    }

    // 將紀錄按時間由新到舊排序
    const sortedLogs = [...logs].reverse();

    const rowsHtml = sortedLogs.map((item, idx) => {
      const timeStr = item.timestamp ? new Date(item.timestamp).toLocaleString('zh-TW', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }) : '未知時間';

      const actionBadge = item.isChange
        ? `<span class="badge" style="background:#fffbeb; color:#b45309; border:1px solid #fef3c7;">🔄 更換選項</span>`
        : `<span class="badge" style="background:#ecfdf5; color:#047857; border:1px solid #a7f3d0;">✨ 初次投票</span>`;

      // 解析所選選項
      const chosenIndices = Array.isArray(item.newIndices) ? item.newIndices : [];
      let choicesHtml = '';
      if (chosenIndices.length === 0) {
        choicesHtml = '<span style="color:var(--text-muted); font-size:12px;">無選項紀錄</span>';
      } else {
        choicesHtml = chosenIndices.map(index => {
          const optText = optionMap[index] || (item.customText && index >= 0 ? item.customText : `選項 #${index}`);
          const isCustom = item.customText && (optionMap[index] === item.customText || optText.includes(item.customText));
          return `<span class="option-choice-tag ${isCustom ? 'option-choice-custom' : ''}">${escapeHtml(optText)}${isCustom ? ' [自填]' : ''}</span>`;
        }).join('');
      }

      // 顯示投票者：優先顯示暱稱，無則顯示縮短 ID
      const displayName = item.voterName
        ? `<span style="font-weight:600; color:#1e293b;">${escapeHtml(item.voterName)}</span>`
        : `<span class="voter-id-badge" title="${escapeHtml(item.voterId || '')}">${escapeHtml((item.voterId || '匿名').slice(0, 10))}${(item.voterId || '').length > 10 ? '...' : ''}</span>`;

      return `
        <tr>
          <td style="color:var(--text-muted); font-size:12px;">#${logCount - idx}</td>
          <td style="white-space:nowrap; font-size:12.5px;">${timeStr}</td>
          <td>${displayName}</td>
          <td>${choicesHtml}</td>
          <td style="white-space:nowrap;">${actionBadge}</td>
        </tr>
      `;
    }).join('');

    logResultContainer.innerHTML = `
      <div class="log-stats-bar">
        <div class="log-stat-card">
          <div class="log-stat-title">查詢主題</div>
          <div class="log-stat-value" style="font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(data.title)}">${escapeHtml(data.title)}</div>
        </div>
        <div class="log-stat-card">
          <div class="log-stat-title">已投票人數</div>
          <div class="log-stat-value">${voterCount} <span style="font-size:12px; font-weight:normal; color:var(--text-muted);">人</span></div>
        </div>
        <div class="log-stat-card">
          <div class="log-stat-title">投票紀錄總次數</div>
          <div class="log-stat-value">${logCount} <span style="font-size:12px; font-weight:normal; color:var(--text-muted);">次</span></div>
        </div>
      </div>

      <div class="log-table-wrap">
        <table class="log-table">
          <thead>
            <tr>
              <th style="width:45px;">序號</th>
              <th style="width:160px;">投票時間</th>
              <th style="width:120px;">投票者</th>
              <th>選擇項目</th>
              <th style="width:90px;">狀態</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    logResultContainer.innerHTML = `<div class="empty" style="color:#ef4444;">查詢紀錄失敗：${escapeHtml(err.message)}</div>`;
  } finally {
    queryLogBtn.disabled = false;
    refreshLogBtn.disabled = false;
  }
}

queryLogBtn.onclick = () => {
  const code = logPollSelect.value;
  if (!code) {
    return alert('請先從下拉選單選擇要查詢的投票主題！');
  }
  if (currentQueryMode === 'stats') {
    fetchAndRenderPollStats(code);
  } else {
    fetchAndRenderPollLog(code);
  }
};

refreshLogBtn.onclick = () => {
  const code = logPollSelect.value;
  if (!code) {
    return alert('請先從下拉選單選擇要查詢的投票主題！');
  }
  if (currentQueryMode === 'stats') {
    fetchAndRenderPollStats(code);
  } else {
    fetchAndRenderPollLog(code);
  }
};

logPollSelect.onchange = () => {
  if (logPollSelect.value) {
    if (currentQueryMode === 'stats') {
      fetchAndRenderPollStats(logPollSelect.value);
    } else {
      fetchAndRenderPollLog(logPollSelect.value);
    }
  } else {
    logResultContainer.innerHTML = `<div class="empty">請由上方選單選擇投票主題後點選「${currentQueryMode === 'stats' ? '查詢統計' : '查詢紀錄'}」</div>`;
  }
};

// ---------- 讀取與渲染所有投票 ----------

async function loadPolls() {
  const res = await fetch('/api/polls');
  const polls = await res.json();
  cachedPolls = Array.isArray(polls) ? polls : [];

  // 更新紀錄查詢下拉選單
  const prevSelected = logPollSelect.value;
  logPollSelect.innerHTML = '<option value="">-- 請選擇投票主題 --</option>' +
    cachedPolls.map(p => `<option value="${p.shortCode}">${escapeHtml(p.title)} (${p.shortCode})</option>`).join('');
  if (prevSelected && cachedPolls.some(p => p.shortCode === prevSelected)) {
    logPollSelect.value = prevSelected;
  }

  // 渲染快速切換標籤按鈕
  const quickPollChips = document.getElementById('quickPollChips');
  if (quickPollChips) {
    // 優先包含測試主題，其餘取前 4 筆
    const priorityCodes = ['single1', 'multi1', 'custom1', 'zero1'];
    const priorityPolls = cachedPolls.filter(p => priorityCodes.includes(p.shortCode));
    const otherPolls = cachedPolls.filter(p => !priorityCodes.includes(p.shortCode)).slice(0, 3);
    const chipPolls = [...priorityPolls, ...otherPolls];

    quickPollChips.innerHTML = chipPolls.map(p => `
      <button type="button" class="btn-secondary btn-sm quick-chip-btn" data-code="${p.shortCode}" style="padding:3px 8px; font-size:11.5px; border-radius:6px; background:#fff; cursor:pointer;" id="chip_${p.shortCode}">
        ${escapeHtml(p.shortCode)}: ${escapeHtml(p.title.slice(0, 8))}${p.title.length > 8 ? '..' : ''}
      </button>
    `).join('');

    quickPollChips.querySelectorAll('.quick-chip-btn').forEach(btn => {
      btn.onclick = () => {
        const code = btn.dataset.code;
        logPollSelect.value = code;
        if (currentQueryMode === 'stats') {
          fetchAndRenderPollStats(code);
        } else {
          fetchAndRenderPollLog(code);
        }
      };
    });
  }

  if (cachedPolls.length === 0) {
    pollListEl.innerHTML = '<div class="empty">尚未建立任何投票</div>';
    return;
  }

  pollListEl.innerHTML = cachedPolls.map(p => {
    const totalVotes = p.options.reduce((sum, o) => sum + o.votes, 0);
    const modeBadge = p.isMultiple
      ? `<span class="badge multi">複選 (最多 ${p.maxChoices || 2} 票)</span>`
      : `<span class="badge single">單選</span>`;

    const noteHtml = p.note
      ? `<div class="admin-poll-note">📝 <strong>備註：</strong>${escapeHtml(p.note)}</div>`
      : '';

    const customBadge = p.allowCustomOption
      ? `<span class="badge" style="background:#fdf4ff; color:#a21caf; border:1px solid #f0abfc;">✍️ 開放自填 (上限 ${p.customOptionMaxLength || 40} 字)</span>`
      : '';

    return `
      <div class="poll-item" data-code="${p.shortCode}">
        <div class="poll-item-header">
          <div class="poll-item-info">
            <div class="poll-title">${escapeHtml(p.title)}</div>
            <div class="poll-meta">
              ${modeBadge}
              ${customBadge}
              <span class="badge ${p.active ? '' : 'inactive'}">${p.active ? '進行中' : '已結束'}</span>
              <span>共 <strong>${totalVotes}</strong> 票</span>
            </div>
          </div>
          <div class="poll-item-actions">
            <button class="btn-secondary editPollBtn" data-code="${p.shortCode}">✏️ 編輯</button>
            <button class="btn-secondary duplicateBtn" data-code="${p.shortCode}">📋 複製</button>
            <button class="btn-secondary viewStatsBtn" data-code="${p.shortCode}">📊 統計</button>
            <button class="btn-secondary viewLogBtn" data-code="${p.shortCode}">📝 紀錄</button>
            <button class="btn-secondary toggleBtn" data-code="${p.shortCode}" data-active="${p.active}">
              ${p.active ? '⏸️ 結束' : '▶️ 開放'}
            </button>
            <button class="btn-secondary syncBtn" data-code="${p.shortCode}">🔄 同步 Sheet</button>
            <button class="btn-danger deleteBtn" data-code="${p.shortCode}">🗑️ 刪除</button>
          </div>
        </div>
        ${noteHtml}
        <div class="link-box poll-link-box">
          <span class="poll-link-url">${p.voteUrl}</span>
          <button class="btn-secondary copyBtn" data-url="${p.voteUrl}">複製</button>
        </div>
        <div class="poll-results-preview">
          ${p.options.map(o => {
            const pct = totalVotes ? Math.round((o.votes / totalVotes) * 100) : 0;
            const customTag = o.isCustom ? `<span class="badge-custom-tag">[自填]</span>` : '';
            return `
              <div style="font-size:13px; margin-bottom:8px;">
                <div style="display:flex; justify-content:space-between; font-weight: 500;">
                  <span>${escapeHtml(o.text)} ${customTag}</span>
                  <span>${o.votes} 票（${pct}%）</span>
                </div>
                <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');

  pollListEl.querySelectorAll('.copyBtn').forEach(btn => {
    btn.onclick = () => {
      navigator.clipboard.writeText(btn.dataset.url);
      btn.textContent = '已複製！';
      setTimeout(() => (btn.textContent = '複製'), 1500);
    };
  });

  pollListEl.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.onclick = async () => {
      if (!confirm('確定要刪除這個投票嗎？此動作無法復原。')) return;
      try {
        const res = await fetch(`/api/polls/${btn.dataset.code}`, {
          method: 'DELETE',
          headers: getAuthHeaders()
        });
        const data = await res.json().catch(() => ({}));
        handleAuthError(res, data);
        await loadPolls();
      } catch (err) {
        alert(err.message);
      }
    };
  });

  pollListEl.querySelectorAll('.toggleBtn').forEach(btn => {
    btn.onclick = async () => {
      const isActive = btn.dataset.active === 'true';
      try {
        const res = await fetch(`/api/polls/${btn.dataset.code}`, {
          method: 'PUT',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ active: !isActive })
        });
        const data = await res.json().catch(() => ({}));
        handleAuthError(res, data);
        await loadPolls();
      } catch (err) {
        alert(err.message);
      }
    };
  });

  pollListEl.querySelectorAll('.syncBtn').forEach(btn => {
    btn.onclick = async () => {
      btn.disabled = true;
      btn.textContent = '同步中...';
      try {
        const res = await fetch(`/api/polls/${btn.dataset.code}/sync`, {
          method: 'POST',
          headers: getAuthHeaders()
        });
        const data = await res.json();
        handleAuthError(res, data);
        if (data.skipped) {
          alert('尚未設定 Google Sheets，請參考 README 完成設定。');
        } else {
          alert('已同步到 Google Sheet！');
        }
      } catch (err) {
        alert('同步失敗：' + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = '🔄 同步 Sheet';
      }
    };
  });

  pollListEl.querySelectorAll('.editPollBtn').forEach(btn => {
    btn.onclick = () => {
      const code = btn.dataset.code;
      const poll = cachedPolls.find(p => p.shortCode === code);
      if (poll) {
        openEditPollModal(poll);
      }
    };
  });

  // 複製先前投票建立新主題
  pollListEl.querySelectorAll('.duplicateBtn').forEach(btn => {
    btn.onclick = async () => {
      const code = btn.dataset.code;
      const poll = cachedPolls.find(p => p.shortCode === code);
      if (!poll) return;

      const baseOptions = (poll.options || []).filter(o => !o.isCustom).map(o => o.text);
      if (baseOptions.length < 2) return alert('原始投票固定選項少於 2 個，無法複製！');
      titleInput.value = `[副本] ${poll.title}`;
      noteInput.value = poll.note || '';
      optionsList.innerHTML = '';
      baseOptions.forEach(option => addOptionRow(option));
      const isMultiple = Boolean(poll.isMultiple);
      document.querySelector(`input[name="pollType"][value="${isMultiple ? 'multiple' : 'single'}"]`).checked = true;
      document.querySelector(`input[name="pollType"][value="${isMultiple ? 'multiple' : 'single'}"]`).dispatchEvent(new Event('change'));
      maxChoicesInput.value = isMultiple ? (poll.maxChoices || 2) : 2;
      if (allowCustomOptionCheckbox) {
        allowCustomOptionCheckbox.checked = Boolean(poll.allowCustomOption);
        allowCustomOptionCheckbox.dispatchEvent(new Event('change'));
      }
      if (customMaxLengthInput) customMaxLengthInput.value = poll.customOptionMaxLength || 40;
      duplicateDraft = true;
      createBtn.textContent = '建立複製投票';
      document.getElementById('createSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      titleInput.focus();
    };
  });

  // 快速跳轉至單張投票選項加總統計表
  pollListEl.querySelectorAll('.viewStatsBtn').forEach(btn => {
    btn.onclick = () => {
      const code = btn.dataset.code;
      switchQueryMode('stats');
      logPollSelect.value = code;
      const logSection = document.getElementById('logSection');
      if (logSection) {
        logSection.scrollIntoView({ behavior: 'smooth' });
      }
      fetchAndRenderPollStats(code);
    };
  });

  // 快速跳轉至明細紀錄區塊
  pollListEl.querySelectorAll('.viewLogBtn').forEach(btn => {
    btn.onclick = () => {
      const code = btn.dataset.code;
      switchQueryMode('log');
      logPollSelect.value = code;
      const logSection = document.getElementById('logSection');
      if (logSection) {
        logSection.scrollIntoView({ behavior: 'smooth' });
      }
      fetchAndRenderPollLog(code);
    };
  });
}

async function initAdminPage() {
  await loadSystemConfig();
  await loadPolls();
  // 只有在系統安全鎖「已啟用」且瀏覽器尚未輸入金鑰時，才主動引導輸入金鑰
  if (currentSystemConfig.adminAuthEnabled && !getAdminKey()) {
    setTimeout(openAuthModal, 300);
  }
}

initAdminPage();

