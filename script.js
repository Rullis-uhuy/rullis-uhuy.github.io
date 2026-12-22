/* Skrip website portofolio */

// Mode awal: pilihan pengunjung > tema aplikasi pembuka > setelan perangkat
function modeAwal() {
  let simpan = null;
  try { simpan = localStorage.getItem('mode'); } catch (e) {}
  return simpan || document.documentElement.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}
document.documentElement.dataset.mode = modeAwal();

// Sisanya berjalan setelah seluruh halaman terbaca
document.addEventListener('DOMContentLoaded', () => {
  const akar = document.documentElement;
  const ambil = id => document.getElementById(id);

  // 1. Garis-garis oranye mengalir.
  //    tengah(t) = posisi pita, lebar(t) = jarak antar garis, t dari 0 (kiri) ke 1 (kanan)
  const bentuk = {
    hero:   { n: 26, tengah: t => 640 - 330 * t ** 1.6 + 60 * Math.sin(t * 7), lebar: t => 3 + 26 * t * Math.sin(t * 4.2 + .5) },
    kartu:  { n: 22, tengah: t => 360 + 170 * Math.sin(t * 5 + 1), lebar: t => 24 * Math.sin(t * 5 + .6) },
    kontak: { n: 20, tengah: t => 430 + 130 * Math.sin(t * 5.4 + 2.4), lebar: t => 20 * Math.cos(t * 4) }
  };
  document.querySelectorAll('[data-alur]').forEach(svg => {
    const { n, tengah, lebar } = bentuk[svg.dataset.alur];
    svg.innerHTML = Array.from({ length: n }, (_, i) => {
      let d = '';
      for (let x = -40; x <= 1480; x += 20) {
        const t = x / 1440;
        const y = tengah(Math.max(t, 0)) + (i - n / 2) * lebar(Math.max(t, 0));
        d += (d ? 'L' : 'M') + x + ' ' + y.toFixed(1);
      }
      return `<path d="${d}" style="opacity:${(.25 + .7 * i / n).toFixed(2)}"/>`;
    }).join('');
  });

  // 2. Mode terang / gelap (pilihan diingat di browser pengunjung)
  let dipilih = false;
  ambil('tombolMode').addEventListener('click', () => {
    dipilih = true;
    akar.dataset.mode = akar.dataset.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('mode', akar.dataset.mode); } catch (e) {}
  });
  // Ikuti perubahan tema perangkat selama pengunjung belum memilih sendiri
  const ikuti = () => { if (!dipilih) akar.dataset.mode = modeAwal(); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ikuti);
  const pengamatTema = new MutationObserver(ikuti);
  pengamatTema.observe(akar, { attributes: true, attributeFilter: ['data-theme'] });

  // 3. Menu HP
  const menu = ambil('menu'), tombolMenu = ambil('tombolMenu');
  const aturMenu = buka => {
    menu.classList.toggle('buka', buka);
    tombolMenu.setAttribute('aria-expanded', buka);
    tombolMenu.setAttribute('aria-label', buka ? 'Tutup menu' : 'Buka menu');
  };
  tombolMenu.addEventListener('click', () => aturMenu(!menu.classList.contains('buka')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) aturMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') aturMenu(false); });

  // 4. Tandai menu sesuai bagian yang sedang dilihat
  const tautan = [...menu.querySelectorAll('a')];
  const pengamat = new IntersectionObserver(daftar => {
    for (const d of daftar) {
      const a = tautan.find(t => t.hash === '#' + d.target.id);
      if (!a) continue;
      if (d.isIntersecting) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('main section[id]').forEach(s => pengamat.observe(s));

  // 5. Tampilkan ilustrasi cadangan bila tangkapan layar gagal dimuat
  const layar = ambil('layarDompetku');
  layar.querySelectorAll('img').forEach(g => {
    const gagal = () => layar.classList.add('gagal');
    if (g.complete && !g.naturalWidth) gagal();
    g.addEventListener('error', gagal);
  });

  // 6. Tahun di footer
  ambil('tahun').textContent = new Date().getFullYear();
});
