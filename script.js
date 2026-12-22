/* Skrip website portofolio */

// Mode awal: pilihan pengunjung > tema aplikasi pembuka > setelan perangkat
function modeAwal() {
  let simpan = null;
  try { simpan = localStorage.getItem('mode'); } catch (e) {}
  return simpan || document.documentElement.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}
document.documentElement.dataset.mode = modeAwal();

// Tahan bagian atas sebentar agar animasi pembuka mulus; paling lama 2 detik
document.documentElement.classList.add('tunggu');
setTimeout(() => document.documentElement.classList.remove('tunggu'), 2000);

// Sisanya berjalan setelah seluruh halaman terbaca
document.addEventListener('DOMContentLoaded', () => {
  const akar = document.documentElement;
  const ambil = id => document.getElementById(id);

  // 1. Garis-garis oranye mengalir (kanvas).
  //    tengah = posisi pita, lebar = jarak antar garis;
  //    t dari 0 (kiri) ke 1 (kanan), w = waktu dalam detik
  const { sin, cos, exp } = Math;
  const bentuk = {
    hero:   { n: 26, tengah: (t, w) => 640 - 330 * t ** 1.6 + 60 * sin(t * 7 - w * .45), lebar: (t, w) => 3 + 26 * t * sin(t * 4.2 + .5 + .4 * sin(w * .3)) },
    kartu:  { n: 22, tengah: (t, w) => 360 + 170 * sin(t * 5 + 1 - w * .4), lebar: (t, w) => 24 * sin(t * 5 + .6 + w * .25) },
    kontak: { n: 20, tengah: (t, w) => 430 + 130 * sin(t * 5.4 + 2.4 - w * .4), lebar: (t, w) => 20 * cos(t * 4 + w * .22) }
  };
  const pita = [...document.querySelectorAll('canvas[data-alur]')].map(kanvas => (
    { kanvas, kuas: kanvas.getContext('2d'), terlihat: true, ...bentuk[kanvas.dataset.alur] }));

  // ombak = kecepatan gulir, kursor = { x, y, kuat }; keduanya dikirim animasi.js
  window.gambarAlur = (w = 0, ombak = 0, kursor = { kuat: 0 }) => {
    for (const p of pita) {
      if (!p.terlihat || !p.lebarPx) continue;
      const { kuas, n, lebarPx: L, tinggiPx: T } = p, garis = n - 1;
      kuas.clearRect(0, 0, L, T);
      kuas.strokeStyle = '#ff7a1a';
      kuas.lineWidth = 1.2;
      const kotak = kursor.kuat > .01 && p.kanvas.getBoundingClientRect();
      const langkah = Math.max(12, L / 70), titik = [];
      for (let x = -langkah; x <= L + langkah * 2; x += langkah) {
        const t = Math.max(x / L, 0);
        titik.push([x, p.tengah(t, w), p.lebar(t, w), t]);
      }
      for (let i = 0; i < n; i++) {
        kuas.globalAlpha = .25 + .7 * i / garis;
        kuas.beginPath();
        let ax, ay;
        for (const [x, c, l, t] of titik) {
          let y = (c + (i - n / 2) * l + ombak * 1.1 * sin(t * 9 + i * .22 - w * 2)) / 700 * T;
          if (kotak) {                       // garis menyibak di sekitar kursor
            const dx = x - (kursor.x - kotak.left), dy = y - (kursor.y - kotak.top);
            y += dy * .75 * kursor.kuat * exp(-(dx * dx + dy * dy) / 16000);
          }
          if (ax === undefined) kuas.moveTo(x, y);
          else kuas.quadraticCurveTo(ax, ay, (ax + x) / 2, (ay + y) / 2);
          ax = x; ay = y;
        }
        kuas.stroke();
      }
    }
  };
  const ukurPita = new ResizeObserver(() => {
    for (const p of pita) {
      const skala = Math.min(devicePixelRatio || 1, 2);
      p.lebarPx = p.kanvas.clientWidth; p.tinggiPx = p.kanvas.clientHeight;
      p.kanvas.width = p.lebarPx * skala; p.kanvas.height = p.tinggiPx * skala;
      p.kuas.setTransform(skala, 0, 0, skala, 0, 0);
    }
    window.gambarAlur(performance.now() / 1000);
  });
  // Pita di luar layar tidak digambar, supaya hemat baterai
  const lihatPita = new IntersectionObserver(daftar => {
    for (const d of daftar) pita.find(p => p.kanvas === d.target).terlihat = d.isIntersecting;
  }, { rootMargin: '80px' });
  pita.forEach(p => { ukurPita.observe(p.kanvas); lihatPita.observe(p.kanvas); });

  // 2. Mode terang / gelap (pilihan diingat di browser pengunjung)
  let dipilih = false;
  const gantiMode = () => {
    dipilih = true;
    akar.dataset.mode = akar.dataset.mode === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('mode', akar.dataset.mode); } catch (e) {}
  };
  ambil('tombolMode').addEventListener('click', e => {
    const diam = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (diam || !document.startViewTransition) return gantiMode();
    const k = e.currentTarget.getBoundingClientRect();
    const x = k.left + k.width / 2, y = k.top + k.height / 2;
    const jari = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(gantiMode).ready.then(() => akar.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${jari}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.6, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
    )).catch(() => {});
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
    if (buka) document.dispatchEvent(new Event('menubuka'));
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
