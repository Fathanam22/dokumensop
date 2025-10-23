// simple asset manager using localStorage
const KEY = 'assets_v1';
const form = document.getElementById('assetForm');
const tbody = document.querySelector('#assetsTable tbody');
const emptyNote = document.getElementById('emptyNote');
const searchInput = document.getElementById('search');
const fileInput = document.getElementById('fileInput');

let assets = [];

function loadAssets(){
  try{
    const raw = localStorage.getItem(KEY);
    assets = raw ? JSON.parse(raw) : [];
  }catch(e){
    assets = [];
  }
}

function saveAssets(){
  localStorage.setItem(KEY, JSON.stringify(assets));
}

function renderTable(filter=''){
  tbody.innerHTML = '';
  const list = assets.filter(a => {
    if(!filter) return true;
    const k = filter.toLowerCase();
    return (a.name||'').toLowerCase().includes(k) ||
           (a.category||'').toLowerCase().includes(k) ||
           (a.location||'').toLowerCase().includes(k) ||
           (a.serial||'').toLowerCase().includes(k) ||  // jika masih ada data lama
           (a.quantity != null && String(a.quantity).includes(k));
 
  });
  if(list.length === 0){
    emptyNote.style.display = 'block';
  } else {
    emptyNote.style.display = 'none';
  }
  list.forEach(a => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${escapeHtml(a.name||'')}</td>
      <td>${escapeHtml(a.category||'')}</td>
      <td>${a.quantity != null ? escapeHtml(String(a.quantity)) : ''}</td>
      <td>${escapeHtml(a.location||'')}</td>
      <td>${a.purchaseDate || ''}</td>
      <td>${a.price ? formatCurrency(a.price) : ''}</td>
      <td>
        <button class="action-btn edit-btn" data-id="${a.id}">Edit</button>
        <button class="action-btn delete-btn" data-id="${a.id}">Hapus</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#039;"})[m]);
}

function formatCurrency(n){
  return new Intl.NumberFormat('id-ID', { style:'currency', currency:'IDR', maximumFractionDigits:0 }).format(Number(n));
}

function resetForm(){
  form.reset();
  document.getElementById('assetId').value = '';
  document.getElementById('saveBtn').textContent = 'Tambah Aset';
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('assetId').value;
  const name = document.getElementById('name').value.trim();
  if(!name) return alert('Nama aset wajib diisi.');
  const item = {
  id: id || Date.now().toString(),
  name,
  category: document.getElementById('category').value.trim(),
  quantity: document.getElementById('quantity').value ? Number(document.getElementById('quantity').value) : null,
  location: document.getElementById('location').value.trim(),
  purchaseDate: document.getElementById('purchaseDate').value,
  price: document.getElementById('price').value ? Number(document.getElementById('price').value) : null
};


  if(id){
    const idx = assets.findIndex(a => a.id === id);
    if(idx !== -1) assets[idx] = item;
  } else {
    assets.unshift(item); // newest first
  }
  saveAssets();
  renderTable(searchInput.value.trim());
  resetForm();
});

document.getElementById('resetBtn').addEventListener('click', e => {
  e.preventDefault();
  resetForm();
});

tbody.addEventListener('click', e => {
  const id = e.target.getAttribute('data-id');
  if(!id) return;
  if(e.target.classList.contains('edit-btn')){
    const a = assets.find(x => x.id === id);
    if(!a) return;
    document.getElementById('assetId').value = a.id;
    document.getElementById('name').value = a.name;
    document.getElementById('category').value = a.category;
    document.getElementById('quantity').value = a.quantity || '';
    document.getElementById('location').value = a.location;
    document.getElementById('purchaseDate').value = a.purchaseDate || '';
    document.getElementById('price').value = a.price || '';
    document.getElementById('saveBtn').textContent = 'Simpan Perubahan';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if(e.target.classList.contains('delete-btn')){
    if(confirm('Hapus aset ini?')) {
      assets = assets.filter(x => x.id !== id);
      saveAssets();
      renderTable(searchInput.value.trim());
    }
  }
});

searchInput.addEventListener('input', () => {
  renderTable(searchInput.value.trim());
});

// Export / Import / Clear
document.getElementById('exportBtn').addEventListener('click', () => {
  const data = JSON.stringify(assets, null, 2);
  const blob = new Blob([data], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'assets.json';
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('importBtn').addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', async (ev) => {
  const f = ev.target.files[0];
  if(!f) return;
  try {
    const txt = await f.text();
    const parsed = JSON.parse(txt);
    if(!Array.isArray(parsed)) throw new Error('Format tidak valid');
    // optional: merge or overwrite? we'll merge but keep unique ids
    const existingIds = new Set(assets.map(a => a.id));
    parsed.forEach(p => {
      if(!p.id) p.id = Date.now().toString() + Math.random().toString(36).slice(2,6);
      if(!existingIds.has(p.id)) assets.push(p);
    });
    saveAssets();
    renderTable(searchInput.value.trim());
    alert('Import selesai.');
  } catch(err){
    alert('Gagal import: ' + err.message);
  } finally {
    fileInput.value = '';
  }
});

document.getElementById('clearAllBtn').addEventListener('click', () => {
  if(confirm('Hapus semua data aset? Tindakan ini tidak bisa dibatalkan.')) {
    assets = [];
    saveAssets();
    renderTable();
  }
});

// initial load
loadAssets();
renderTable();
