(() => {
  const KEY = 'inventaris_lab_nriki_v3';
  const $ = id => document.getElementById(id);
  const KONDISI = {Baik: 'Baik', 'Perlu Perbaikan': 'Perbaikan', Rusak: 'Rusak'};
  let data = [];
  let sortKey = null, sortDir = 1, hapusId = null, newId = null;
  let prevStats = {Total: 0, Baik: 0, Perbaikan: 0, Rusak: 0};
  let isFirstLoad = true;

  const save = () => localStorage.setItem(KEY, JSON.stringify(data));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const bcls = k => k === 'Baik' ? 'b-Baik' : k === 'Rusak' ? 'b-Rusak' : 'b-Perlu';

  // ===== LOGO CANDIDATES AUTO-DETECTION =====
  const LOGO_PATHS = [
    'images/logoku.png',
    'images/logoku.jpg',
    'images/logoku.jpeg',
    'images/logoku-png.png',
    'images/logoku-png'
  ];

  window.handleLogoError = function(img) {
    const curIdx = parseInt(img.dataset.tryIdx || '0', 10);
    if (curIdx + 1 < LOGO_PATHS.length) {
      img.dataset.tryIdx = curIdx + 1;
      img.src = LOGO_PATHS[curIdx + 1];
    } else {
      // Jika belum ada file yang diunggah, sembunyikan gambar & tampilkan ikon fallback
      img.style.display = 'none';
      const icon = img.nextElementSibling;
      if (icon) icon.style.display = 'inline-block';
    }
  };

  function initLogoDetection() {
    LOGO_PATHS.forEach(p => {
      const img = new Image();
      img.onload = () => {
        const fav = $('tabFavicon');
        if (fav) fav.href = p;
        ['headerLogoImg', 'bootLogoImg'].forEach(id => {
          const el = $(id);
          if (el) {
            el.src = p;
            el.style.display = 'block';
            const icon = el.nextElementSibling;
            if (icon) icon.style.display = 'none';
          }
        });
      };
      img.src = p;
    });
  }

  // ===== 1. LIVE DIGITAL CLOCK (HUD Header) =====
  function startClock() {
    const el = $('liveClock');
    if (!el) return;
    const tick = () => {
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const h = pad(now.getHours()), m = pad(now.getMinutes()), s = pad(now.getSeconds());
      el.textContent = `${h}:${m}:${s} WIB`;
    };
    tick();
    setInterval(tick, 1000);
  }

  // ===== 2. HIGH-IMPACT ANIMATED HUD ALERT SYSTEM =====
  const ICONS = {
    success: 'bi-check2-circle',
    danger: 'bi-shield-fill-exclamation',
    info: 'bi-info-circle-fill',
    warn: 'bi-exclamation-triangle-fill'
  };

  const TITLES = {
    success: 'OPERASI BERHASIL',
    danger: 'PERINGATAN SISTEM',
    info: 'INFORMASI SISTEM',
    warn: 'PERHATIAN'
  };

  function showAlert({ type = 'success', title, message = '', duration = 3500 }) {
    const container = $('alertContainer');
    if (!container) return;

    const alertEl = document.createElement('div');
    alertEl.className = `hud-alert hud-alert-${type}`;
    alertEl.setAttribute('role', 'alert');

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const heading = title || TITLES[type] || 'NOTIFIKASI';
    const iconClass = ICONS[type] || ICONS.info;

    alertEl.innerHTML = `
      <div class="alert-icon-box">
        <i class="bi ${iconClass}"></i>
      </div>
      <div class="alert-body">
        <div class="alert-header-row">
          <span class="alert-title">${esc(heading)}</span>
          <span class="alert-time">${timeStr}</span>
        </div>
        <p class="alert-msg">${esc(message)}</p>
      </div>
      <button type="button" class="alert-close" aria-label="Tutup notifikasi">
        <i class="bi bi-x-lg"></i>
      </button>
      <div class="alert-progress">
        <div class="alert-progress-bar" style="animation-duration:${duration}ms;"></div>
      </div>
    `;

    container.appendChild(alertEl);

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      alertEl.classList.add('dismissing');
      setTimeout(() => {
        if (alertEl.parentNode) alertEl.parentNode.removeChild(alertEl);
      }, 360);
    };

    const timer = setTimeout(dismiss, duration);
    alertEl.querySelector('.alert-close').onclick = () => {
      clearTimeout(timer);
      dismiss();
    };
  }

  // Helper cepat
  const toast = (msg, type = 'success', title) => showAlert({ message: msg, type, title });

  // ===== 3. ANIMATED NUMBER COUNTER (WOW Factor saat load) =====
  function animateCounter(el, start, end, duration = 800) {
    if (!el) return;
    if (start === end) {
      el.textContent = end;
      return;
    }
    const startTime = performance.now();
    const step = currentTime => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * ease);
      el.textContent = current;
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = end;
      }
    };
    requestAnimationFrame(step);
  }

  // ===== 4. STATISTIK & KONDISI =====
  function stats() {
    const n = data.length;
    const count = k => data.filter(d => d.kondisi === k).length;
    const pct = k => n ? Math.round(count(k) / n * 100) : 0;

    const currentCounts = {
      Total: n,
      Baik: count('Baik'),
      Perbaikan: count('Perlu Perbaikan'),
      Rusak: count('Rusak')
    };

    // Animasi angka count-up
    animateCounter($('cTotal'), prevStats.Total, currentCounts.Total, isFirstLoad ? 1000 : 400);
    animateCounter($('cBaik'), prevStats.Baik, currentCounts.Baik, isFirstLoad ? 1000 : 400);
    animateCounter($('cPerbaikan'), prevStats.Perbaikan, currentCounts.Perbaikan, isFirstLoad ? 1000 : 400);
    animateCounter($('cRusak'), prevStats.Rusak, currentCounts.Rusak, isFirstLoad ? 1000 : 400);
    prevStats = currentCounts;

    // Persentase & progress bar
    Object.entries(KONDISI).forEach(([k, s]) => {
      const p = pct(k);
      const pEl = $('p' + s);
      const barEl = $('bar' + s);
      const stackEl = $('s' + s);
      if (pEl) pEl.textContent = p + '%';
      if (barEl) barEl.style.width = p + '%';
      if (stackEl) stackEl.style.width = (n ? (currentCounts[s] / n * 100) : 0) + '%';
    });

    const readyPct = pct('Baik');
    $('healthText').textContent = n ? `${readyPct}% alat siap pakai` : 'Belum ada data';
  }

  // ===== 5. KATEGORI FILTER =====
  function fillKategori() {
    const sel = $('filterKategori'), cur = sel.value;
    const list = [...new Set(data.map(d => d.kategori))].sort();
    sel.innerHTML = '<option value="">Semua Kategori</option>' + list.map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('');
    sel.value = list.includes(cur) ? cur : '';
  }

  // ===== 6. RENDER TABEL & SEARCH =====
  function render() {
    const q = $('cari').value.toLowerCase().trim();
    const fk = $('filterKondisi').value, fc = $('filterKategori').value;

    // Toggle tombol clear search
    const btnClear = $('btnClearSearch');
    if (btnClear) btnClear.hidden = (q.length === 0);

    const rows = data
      .filter(d => (!fk || d.kondisi === fk) && (!fc || d.kategori === fc) &&
        Object.values(d).join(' ').toLowerCase().includes(q))
      .sort((a, b) => {
        if (!sortKey) return 0; // default urutan data: terbaru di atas
        const x = a[sortKey], y = b[sortKey];
        const r = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'id', {numeric: true});
        return r * sortDir;
      });

    $('tbody').innerHTML = rows.map(d => `
      <tr${d.id === newId ? ' class="row-new"' : ''}>
        <td class="nama" data-label="Nama">${esc(d.nama)}</td>
        <td data-label="Kategori">${esc(d.kategori)}</td>
        <td data-label="Merk">${esc(d.merk)}</td>
        <td data-label="Rak / Meja">${esc(d.rak)}</td>
        <td data-label="Tahun">${esc(d.tahun)}</td>
        <td data-label="Kondisi"><span class="badge ${bcls(d.kondisi)}">${esc(d.kondisi)}</span></td>
        <td class="aksi">
          <button class="icon-btn" data-edit="${d.id}" title="Edit perangkat" aria-label="Edit ${esc(d.nama)}"><i class="bi bi-pencil-square"></i></button>
          <button class="icon-btn del" data-del="${d.id}" title="Hapus perangkat" aria-label="Hapus ${esc(d.nama)}"><i class="bi bi-trash3"></i></button>
        </td>
      </tr>`).join('');

    $('kosong').hidden = rows.length > 0;
    $('jumlahTampil').textContent = `${rows.length} dari ${data.length} alat`;

    // Sort icon indicator
    document.querySelectorAll('th[data-sort] i').forEach(i => i.className = 'bi');
    if (sortKey) {
      const active = document.querySelector(`th[data-sort="${sortKey}"] i`);
      if (active) active.className = 'bi ' + (sortDir === 1 ? 'bi-caret-up-fill' : 'bi-caret-down-fill');
    }

    stats();
  }

  const refresh = () => { fillKategori(); render(); };

  // ===== 7. MODAL FORM TAMBAH / EDIT =====
  const FIELDS = ['nama', 'kategori', 'merk', 'rak', 'tahun', 'kondisi'];

  function openForm(d) {
    $('modalTitle').textContent = d ? 'Edit Data Perangkat' : 'Tambah Perangkat Baru';
    $('form').reset();
    $('formError').hidden = true;
    $('id').value = d ? d.id : '';
    if (d) {
      FIELDS.forEach(k => { if ($(k)) $(k).value = d[k]; });
    } else {
      $('tahun').value = new Date().getFullYear();
    }
    $('modal').showModal();
    setTimeout(() => $('nama').focus(), 100);
  }

  const closeForm = () => $('modal').close();

  $('form').onsubmit = e => {
    e.preventDefault();
    const showFormErr = msg => {
      $('formErrorMsg').textContent = msg;
      $('formError').hidden = false;
      $('formError').scrollIntoView({behavior: 'smooth', block: 'nearest'});
    };

    const item = {
      id: $('id').value ? +$('id').value : Date.now(),
      nama: $('nama').value.trim(),
      kategori: $('kategori').value,
      merk: $('merk').value.trim(),
      rak: $('rak').value.trim(),
      tahun: +$('tahun').value,
      kondisi: $('kondisi').value
    };

    if (!item.nama) return showFormErr('Nama perangkat wajib diisi.');
    if (!item.merk) return showFormErr('Merk / brand perangkat wajib diisi.');
    if (!item.rak) return showFormErr('Nomor rak atau meja wajib diisi.');
    if (!item.tahun || item.tahun < 1990 || item.tahun > 2100) return showFormErr('Tahun pengadaan tidak valid (1990 - 2100).');

    const i = data.findIndex(d => d.id === item.id);
    if (i >= 0) {
      data[i] = item;
      save(); closeForm(); refresh();
      toast(`Perubahan data "${item.nama}" berhasil disimpan.`, 'success', 'DATA DIPERBARUI');
    } else {
      data.unshift(item); // Perangkat baru selalu di posisi paling atas
      newId = item.id;
      sortKey = null; sortDir = 1;
      $('cari').value = ''; $('filterKondisi').value = ''; $('filterKategori').value = '';
      save(); closeForm(); refresh();
      $('ttlData').scrollIntoView({behavior: 'smooth', block: 'start'});
      setTimeout(() => { newId = null; }, 3000);
      toast(`"${item.nama}" ditambahkan di urutan paling atas.`, 'success', 'PERANGKAT DITAMBAHKAN');
    }
  };

  $('btnTambah').onclick = () => openForm();
  $('batal').onclick = $('tutup').onclick = closeForm;

  // Tutup dialog saat klik backdrop
  [$('modal'), $('hapusDlg'), $('resetDlg')].forEach(dlg => {
    if (!dlg) return;
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  });

  // ===== 8. HAPUS PERANGKAT (Hazard Confirmation Modal) =====
  $('tbody').onclick = e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.edit) openForm(data.find(d => d.id == btn.dataset.edit));
    if (btn.dataset.del) {
      const d = data.find(x => x.id == btn.dataset.del);
      if (!d) return;
      hapusId = d.id;
      $('hapusInfo').textContent = `${d.nama} (${d.kategori} - ${d.merk})`;
      $('hapusDlg').showModal();
    }
  };

  $('hapusBatal').onclick = () => $('hapusDlg').close();
  $('hapusOk').onclick = () => {
    const deleted = data.find(d => d.id === hapusId);
    data = data.filter(d => d.id !== hapusId);
    save();
    $('hapusDlg').close();
    refresh();
    toast(`Perangkat "${deleted ? deleted.nama : ''}" telah dihapus dari inventaris.`, 'danger', 'DATA DIHAPUS');
  };

  // ===== 9. FILTER & SORT =====
  $('cari').oninput = render;
  $('filterKondisi').onchange = $('filterKategori').onchange = render;

  const btnClearSearch = $('btnClearSearch');
  if (btnClearSearch) {
    btnClearSearch.onclick = () => {
      $('cari').value = '';
      render();
      $('cari').focus();
    };
  }

  const btnResetFilter = $('btnResetFilter');
  if (btnResetFilter) {
    btnResetFilter.onclick = () => {
      $('cari').value = '';
      $('filterKondisi').value = '';
      $('filterKategori').value = '';
      render();
    };
  }

  document.querySelectorAll('th[data-sort]').forEach(th => th.onclick = () => {
    const k = th.dataset.sort;
    // Siklus: klik 1 (naik) -> klik 2 (turun) -> klik 3 (kembali ke terbaru di atas)
    if (sortKey !== k) { sortKey = k; sortDir = 1; }
    else if (sortDir === 1) sortDir = -1;
    else { sortKey = null; sortDir = 1; }
    render();
  });

  // ===== 10. EXPORT (Excel .xlsx & CSV .csv) =====
  const HEAD = ['No', 'Nama Alat', 'Kategori', 'Merk', 'Rak / Meja', 'Tahun Pengadaan', 'Kondisi'];
  const stamp = () => new Date().toISOString().slice(0, 10);

  function buildRows() {
    const sorted = [...data].sort((a, b) => a.kategori.localeCompare(b.kategori, 'id') || a.nama.localeCompare(b.nama, 'id', {numeric: true}));
    return [HEAD, ...sorted.map((d, i) => [i + 1, d.nama, d.kategori, d.merk, d.rak, d.tahun, d.kondisi])];
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }

  function exportXlsx() {
    menu.classList.remove('open');
    if (typeof XLSX === 'undefined') {
      return toast('Library Excel belum siap. Periksa koneksi internet.', 'warn', 'LIBRARY GAGAL');
    }
    const rows = buildRows();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = HEAD.map((_, c) => ({wch: Math.max(...rows.map(r => String(r[c]).length)) + 4}));
    ws['!cols'][0] = {wch: 6};
    ws['!autofilter'] = {ref: XLSX.utils.encode_range({s: {r: 0, c: 0}, e: {r: rows.length - 1, c: HEAD.length - 1}})};
    ws['!freeze'] = {xSplit: 0, ySplit: 1};
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventaris Lab');
    XLSX.writeFile(wb, `inventaris-lab-tkj-${stamp()}.xlsx`);
    toast('File Excel (.xlsx) berhasil diunduh ke komputer Anda.', 'success', 'EXPORT BERHASIL');
  }

  function exportCsv() {
    menu.classList.remove('open');
    const cell = v => {
      const s = String(v ?? '');
      return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = buildRows().map(r => r.map(cell).join(';')).join('\r\n');
    download(new Blob(['\ufeff' + csv], {type: 'text/csv;charset=utf-8'}), `inventaris-lab-tkj-${stamp()}.csv`);
    toast('File CSV (.csv) berhasil diexport dengan format rapi.', 'success', 'EXPORT BERHASIL');
  }

  // Parser CSV pintar dengan deteksi separator (; , tab) & quote handling
  function parseCsv(text) {
    text = text.replace(/^\ufeff/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const sep = [';', ',', '\t'].map(s => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') q = false;
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === sep) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); rows.push(row); row = []; cur = '';
      } else cur += c;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  const norm = s => String(s ?? '').toLowerCase().replace(/[^a-z]/g, '');
  const COL = {
    nama: ['namaalat', 'nama', 'alat', 'perangkat'],
    kategori: ['kategori', 'jenis'],
    merk: ['merk', 'brand', 'merkbrand'],
    rak: ['rakmeja', 'nomorrakmeja', 'rak', 'meja', 'lokasi'],
    tahun: ['tahunpengadaan', 'tahun'],
    kondisi: ['kondisi', 'status']
  };

  function cleanKondisi(v) {
    const s = norm(v);
    if (s.includes('rusak')) return 'Rusak';
    if (s.includes('perbaik') || s.includes('servis') || s.includes('service')) return 'Perlu Perbaikan';
    return 'Baik';
  }

  function rowsToData(rows) {
    rows = rows.filter(r => r.some(c => String(c ?? '').trim() !== ''));
    if (rows.length < 2) throw new Error('File tidak memiliki baris data.');
    const heads = rows[0].map(norm);
    const idx = {};
    for (const [k, names] of Object.entries(COL)) idx[k] = heads.findIndex(h => names.includes(h));
    if (idx.nama < 0) throw new Error('Kolom "Nama Alat" tidak ditemukan dalam file.');
    const get = (r, k) => idx[k] >= 0 ? String(r[idx[k]] ?? '').trim() : '';
    const base = Date.now();
    const out = rows.slice(1).map((r, i) => ({
      id: base + i,
      nama: get(r, 'nama'),
      kategori: get(r, 'kategori') || 'Lainnya',
      merk: get(r, 'merk') || '-',
      rak: get(r, 'rak') || '-',
      tahun: parseInt(get(r, 'tahun'), 10) || new Date().getFullYear(),
      kondisi: cleanKondisi(get(r, 'kondisi'))
    })).filter(d => d.nama);
    if (!out.length) throw new Error('Tidak ada data valid yang dapat diimpor.');
    return out;
  }

  const menu = $('exportMenu');
  $('btnExport').onclick = e => {
    e.stopPropagation();
    const open = menu.classList.toggle('open');
    $('btnExport').setAttribute('aria-expanded', open);
  };
  document.addEventListener('click', () => menu.classList.remove('open'));
  $('expXlsx').onclick = exportXlsx;
  $('expCsv').onclick = exportCsv;

  // ===== 11. IMPORT (Excel .xlsx & CSV) =====
  $('btnImport').onclick = () => $('fileImport').click();
  $('fileImport').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      let rows;
      if (/\.csv$/i.test(file.name)) {
        rows = parseCsv(await file.text());
      } else {
        if (typeof XLSX === 'undefined') throw new Error('Library Excel belum siap. Cek koneksi internet.');
        const wb = XLSX.read(await file.arrayBuffer(), {type: 'array'});
        rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {header: 1, defval: ''});
      }
      data = rowsToData(rows);
      save(); refresh();
      toast(`Berhasil mengimpor ${data.length} perangkat dari file.`, 'success', 'IMPORT BERHASIL');
    } catch (err) {
      toast(err.message || 'File tidak dapat diproses.', 'danger', 'IMPORT GAGAL');
    }
    e.target.value = '';
  };

  // ===== 12. RESET KE DATA DEFAULT (data.json) =====
  async function loadDefault() {
    const res = await fetch('data.json', {cache: 'no-store'});
    if (!res.ok) throw new Error('File data.json tidak ditemukan.');
    return res.json();
  }

  $('btnReset').onclick = () => $('resetDlg').showModal();
  $('resetBatal').onclick = () => $('resetDlg').close();
  $('resetOk').onclick = async () => {
    try {
      data = await loadDefault();
      localStorage.removeItem(KEY);
      $('cari').value = '';
      $('filterKondisi').value = '';
      $('filterKategori').value = '';
      sortKey = null; sortDir = 1;
      refresh();
      toast('Seluruh data telah di-reset ke 14 perangkat awal lab.', 'info', 'SISTEM DI-RESET');
    } catch (err) {
      toast(err.message || 'Gagal memuat data default.', 'danger', 'RESET GAGAL');
    }
    $('resetDlg').close();
  };

  // ===== 13. CYBER BOOT SEQUENCE ANIMATION (Refresh / Open) =====
  function runBootSequence(onComplete) {
    const boot = $('systemBoot');
    const fill = $('bootBarFill');
    const pct = $('bootPercent');
    const log = $('bootStatusText');

    if (!boot || !fill) {
      if (onComplete) onComplete();
      return;
    }

    const steps = [
      { progress: 28, text: '> Memuat modul sistem inventaris...', delay: 180 },
      { progress: 64, text: '> Memverifikasi 14 perangkat lab jaringan...', delay: 500 },
      { progress: 92, text: '> Sinkronisasi database lokal & status rak...', delay: 850 },
      { progress: 100, text: '> Sistem Siap. Membuka dashboard...', delay: 1150 }
    ];

    let completed = false;
    const finishBoot = () => {
      if (completed) return;
      completed = true;
      if (fill) fill.style.width = '100%';
      if (pct) pct.textContent = '100%';
      if (log) log.textContent = '> Sistem Siap!';

      setTimeout(() => {
        boot.classList.add('loaded');
        setTimeout(() => {
          boot.style.display = 'none';
          if (onComplete) onComplete();
        }, 550);
      }, 250);
    };

    // Klik di mana saja pada splash boot untuk langsung masuk
    boot.addEventListener('click', finishBoot);

    steps.forEach(s => {
      setTimeout(() => {
        if (completed) return;
        if (fill) fill.style.width = s.progress + '%';
        if (pct) pct.textContent = s.progress + '%';
        if (log) log.textContent = s.text;
      }, s.delay);
    });

    setTimeout(finishBoot, 1450);
  }

  // ===== 14. INITIAL BOOT & LOAD =====
  (async () => {
    startClock();
    initLogoDetection();
    try {
      const cache = localStorage.getItem(KEY);
      data = cache ? JSON.parse(cache) : await loadDefault();
    } catch {
      data = [];
    }
    fillKategori();

    // Jalankan Animasi Booting Cyber saat web dibuka / direfresh
    runBootSequence(() => {
      render();
      setTimeout(() => {
        showAlert({
          type: 'info',
          title: 'SISTEM SIAP DIGUNAKAN',
          message: 'Inventaris Lab Jaringan TKJ aktif & sinkron. Data tersimpan di browser Anda.',
          duration: 3800
        });
        isFirstLoad = false;
      }, 350);
    });
  })();
})();
