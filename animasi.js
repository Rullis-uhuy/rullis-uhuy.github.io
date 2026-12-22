/* Animasi website portofolio
   ---------------------------------------------------------------
   Lenis  : gulir halus di seluruh halaman
   GSAP   : animasi saat halaman dibuka dan saat digulir
   Motion : respons pegas untuk tombol, kartu kontak, dan menu HP
   Bila pustaka gagal dimuat, atau pengunjung memilih "kurangi gerakan"
   di perangkatnya, website tetap tampil lengkap tanpa animasi. */

document.addEventListener('DOMContentLoaded', () => {
  const akar = document.documentElement;
  const tampilkan = () => akar.classList.remove('tunggu');
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) return tampilkan();

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'power3.out', duration: 1 });

  const mm = gsap.matchMedia();
  mm.add('screen and (prefers-reduced-motion: no-preference)', () => {
    const bersih = [gulirHalus(), alurHidup(), linimasa(), navbar(), isiBagian()];
    hero();
    judulBagian();
    proyek();
    return () => bersih.forEach(f => f && f());
  });
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) pegas();
  // Selalu buka tirai, apa pun setelan geraknya
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) tampilkan();

  /* ---------- 1. LENIS: gulir halus ---------- */
  function gulirHalus() {
    if (!window.Lenis) return;
    const lenis = new Lenis({ lerp: .1 });
    window.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const detak = waktu => lenis.raf(waktu * 1000);
    gsap.ticker.add(detak);
    gsap.ticker.lagSmoothing(0);

    // Tautan menu (#tentang dan lainnya) ikut meluncur halus
    const klik = e => {
      const a = e.target.closest('a[href^="#"]');
      const tujuan = a && document.querySelector(a.hash);
      if (!tujuan || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const y = a.hash === '#beranda' ? 0 : tujuan.getBoundingClientRect().top + scrollY - 30;
      lenis.scrollTo(y, { duration: 1.3, easing: t => 1 - Math.pow(1 - t, 4) });
      history.replaceState(null, '', a.hash);
      tujuan.tabIndex = -1;
      tujuan.focus({ preventScroll: true });
    };
    document.addEventListener('click', klik);
    return () => {
      document.removeEventListener('click', klik);
      gsap.ticker.remove(detak);
      lenis.destroy();
      window.lenis = null;
    };
  }

  /* ---------- 2. Garis oranye mengalir, ikut gerak kursor dan kecepatan gulir ---------- */
  function alurHidup() {
    const kursor = { x: 0, y: 0, kuat: 0 };
    const gerak = e => {
      if (e.pointerType !== 'mouse') return;
      gsap.to(kursor, { x: e.clientX, y: e.clientY, kuat: 1, duration: .8, overwrite: true });
    };
    const pergi = () => gsap.to(kursor, { kuat: 0, duration: 1.2, overwrite: true });
    let ombak = 0;
    const detak = waktu => {
      const cepat = window.lenis ? gsap.utils.clamp(-40, 40, window.lenis.velocity) : 0;
      ombak += (cepat - ombak) * .06;
      window.gambarAlur(waktu, ombak, kursor);
    };
    gsap.ticker.add(detak);
    addEventListener('pointermove', gerak, { passive: true });
    akar.addEventListener('pointerleave', pergi);
    return () => {
      gsap.ticker.remove(detak);
      removeEventListener('pointermove', gerak);
      akar.removeEventListener('pointerleave', pergi);
      window.gambarAlur(0);
    };
  }

  /* ---------- 3. Hero ---------- */
  function hero() {
    const mulai = () => {
      SplitText.create('h1', {
        type: 'lines', mask: 'lines', linesClass: 'baris', autoSplit: true,
        onSplit: s => gsap.from(s.lines, { yPercent: 115, duration: 1.2, ease: 'power4.out', stagger: .1 })
      });
      gsap.timeline()
        .from('.profesi, .tagline, .hero .aksi', { y: 28, opacity: 0, stagger: .1 }, .35)
        .fromTo('.potret img', { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.12 },
          { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.4, ease: 'power4.inOut', clearProps: 'all' }, 0)
        .fromTo('.potret', { '--geser': '0px', '--tepi': 0 }, { '--geser': '16px', '--tepi': 1, duration: 1 }, 1);
      tampilkan();
    };
    // Tunggu huruf siap (maksimal 1 detik) agar baris judul tidak terpotong salah
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1000))]).then(mulai);

    // Foto dan teks bergerak dengan kecepatan berbeda saat digulir
    const gulir = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
    gsap.to('.potret', { yPercent: 12, ease: 'none', scrollTrigger: gulir });
    gsap.to('.hero .alur', { yPercent: 14, ease: 'none', scrollTrigger: { ...gulir } });
  }

  /* ---------- 4. Judul setiap bagian ---------- */
  function judulBagian() {
    gsap.utils.toArray('h2').forEach(h => SplitText.create(h, {
      type: 'lines', mask: 'lines', linesClass: 'baris', autoSplit: true,
      onSplit: s => gsap.from(s.lines, {
        yPercent: 115, duration: 1.1, ease: 'power4.out', stagger: .1,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true }
      })
    }));
  }

  /* ---------- 5. Isi setiap bagian ---------- */
  function isiBagian() {
    const muncul = (sasaran, pemicu, lain) => gsap.from(sasaran, {
      y: 34, opacity: 0, stagger: .08, clearProps: 'transform,opacity', ...lain,
      scrollTrigger: { trigger: pemicu, start: 'top 82%', once: true }
    });
    muncul('.tentang p', '.tentang p', { stagger: .14 });
    muncul('.fakta > div', '.fakta', { stagger: .14 });

    // Keahlian: garis judul memanjang, lalu barisnya menyusul
    gsap.utils.toArray('.kelompok > div').forEach((kolom, i) => {
      gsap.fromTo(kolom.querySelector('h3'), { '--panjang': 0 }, {
        '--panjang': 1, duration: 1.2, delay: i * .12, ease: 'power3.inOut',
        scrollTrigger: { trigger: kolom, start: 'top 82%', once: true }
      });
      muncul(kolom.querySelectorAll('li'), kolom, { y: 20, delay: .15 + i * .12, stagger: .07 });
    });

    gsap.utils.toArray('.kelok > li').forEach(li => muncul(li.children, li, { y: 24 }));
    muncul('.ajakan', '.ajakan');
    muncul('.akun > li', '.akun', { y: 44, stagger: .1 });

    // IPK menghitung naik
    const ipk = document.querySelector('.besar'), akhir = ipk.textContent;
    const angka = { n: 0 }, nilai = parseFloat(akhir.replace(',', '.'));
    gsap.to(angka, {
      n: nilai, duration: 1.6, ease: 'power2.out',
      onUpdate: () => { ipk.textContent = angka.n.toFixed(2).replace('.', ','); },
      onComplete: () => { ipk.textContent = akhir; },
      scrollTrigger: { trigger: ipk, start: 'top 85%', once: true }
    });
    return () => { ipk.textContent = akhir; };
  }

  /* ---------- 6. Garis waktu tergambar mengikuti gulir ---------- */
  function linimasa() {
    const pengukur = [];
    document.querySelectorAll('.kelok').forEach(ol => {
      const bungkus = document.createElement('div');
      bungkus.className = 'jalur';
      ol.before(bungkus);
      bungkus.innerHTML = '<svg aria-hidden="true"><path class="dasar"/><path class="terang"/></svg>';
      bungkus.append(ol);
      ol.classList.add('digambar');
      const [dasar, terang] = bungkus.querySelectorAll('path');
      const butir = [...ol.children];
      const kini = { p: 0 };
      let total = 0, contoh = [], titik = [];

      const ukur = () => {
        const r = parseFloat(getComputedStyle(ol).getPropertyValue('--r')) - 1;
        let d = '';
        butir.forEach((li, i) => {
          const kiri = i % 2 === 0;
          const x = kiri ? li.offsetLeft + 1 : li.offsetLeft + li.offsetWidth - 1;
          const bawah = li.offsetTop + li.offsetHeight - 1;
          if (!i) d = `M${x} ${li.offsetTop}`;
          if (i === butir.length - 1) { d += `V${bawah}`; return; }
          const n = butir[i + 1];
          const x2 = kiri ? n.offsetLeft + n.offsetWidth - 1 : n.offsetLeft + 1;
          const s = kiri ? 1 : -1, a = kiri ? 0 : 1;
          d += `V${bawah - r}A${r} ${r} 0 0 ${a} ${x + s * r} ${bawah}H${x2 - s * r}A${r} ${r} 0 0 ${1 - a} ${x2} ${bawah + r}`;
        });
        dasar.setAttribute('d', d);
        terang.setAttribute('d', d);
        total = terang.getTotalLength();
        contoh = Array.from({ length: 201 }, (_, i) => terang.getPointAtLength(total * i / 200).y);
        titik = butir.map(li => total * Math.max(0, contoh.findIndex(y => y >= li.offsetTop + 39)) / 200);
        terang.style.strokeDasharray = total;
        gambar();
      };
      const gambar = () => {
        terang.style.strokeDashoffset = total - kini.p;
        butir.forEach((li, i) => li.classList.toggle('lewat', kini.p >= titik[i]));
      };
      const kejar = st => {
        const y = st.progress * ol.offsetHeight;
        let i = contoh.findIndex(v => v > y);
        if (st.progress > .995 || i < 0) i = 200;
        gsap.to(kini, { p: total * i / 200, duration: .9, ease: 'power2.out', overwrite: true, onUpdate: gambar });
      };
      ukur();
      const st = ScrollTrigger.create({ trigger: ol, start: 'top 70%', end: 'bottom 70%', onUpdate: kejar, onRefresh: kejar });
      const ro = new ResizeObserver(() => { ukur(); kejar(st); });
      ro.observe(ol);
      pengukur.push(() => { ro.disconnect(); ol.classList.remove('digambar'); bungkus.replaceWith(ol); });
    });
    return () => pengukur.forEach(f => f());
  }

  /* ---------- 7. Proyek: ponsel mengembang seperti kipas ---------- */
  function proyek() {
    gsap.from('.unggulan', { y: 70, opacity: 0, duration: 1.2, clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.unggulan', start: 'top 88%', once: true } });
    gsap.fromTo('.layar', { '--buka': 0 }, { '--buka': 1, duration: 1.6, ease: 'elastic.out(1, .75)',
      scrollTrigger: { trigger: '.layar', start: 'top 60%', once: true } });
  }

  /* ---------- 8. Navbar menyingkir saat turun, kembali saat naik ---------- */
  function navbar() {
    const kepala = document.querySelector('header'), menu = document.getElementById('menu');
    const geser = gsap.quickTo(kepala, 'yPercent', { duration: .5, ease: 'power3.out' });
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: st => {
        const sembunyi = st.direction === 1 && st.scroll() > 320 && !menu.classList.contains('buka');
        geser(sembunyi ? -120 : 0);
      }
    });
    const lihat = () => geser(0);
    kepala.addEventListener('focusin', lihat);
    return () => kepala.removeEventListener('focusin', lihat);
  }

  /* ---------- 9. MOTION: pegas saat disentuh ---------- */
  function pegas() {
    if (!window.Motion) return;
    const { animate, hover, press, stagger } = Motion;
    const lentur = { type: 'spring', stiffness: 320, damping: 18 };

    // Tombol sedikit tertarik ke arah kursor
    document.querySelectorAll('.tombol').forEach(el => {
      hover(el, () => {
        const ikut = e => {
          const k = el.getBoundingClientRect();
          animate(el, { x: (e.clientX - k.left - k.width / 2) * .18, y: (e.clientY - k.top - k.height / 2) * .3 }, lentur);
        };
        el.addEventListener('pointermove', ikut);
        return () => { el.removeEventListener('pointermove', ikut); animate(el, { x: 0, y: 0 }, lentur); };
      });
    });
    document.querySelectorAll('.akun a').forEach(el => {
      const logo = el.querySelector('.lingkar');
      hover(el, () => {
        animate(el, { y: -5 }, lentur);
        animate(logo, { rotate: -10, scale: 1.1 }, lentur);
        return () => { animate(el, { y: 0 }, lentur); animate(logo, { rotate: 0, scale: 1 }, lentur); };
      });
    });
    document.querySelectorAll('.tombol, .akun a, .ikon').forEach(el => press(el, () => {
      animate(el, { scale: .95 }, lentur);
      return () => animate(el, { scale: 1 }, lentur);
    }));
    document.querySelectorAll('.layar').forEach(el => hover(el.closest('.kartu'), () => {
      const buka = n => gsap.to(el, { '--buka': n, duration: .8, ease: 'power3.out', overwrite: true });
      buka(1.14);
      return () => buka(1);
    }));
    document.addEventListener('menubuka', () => {
      animate('#menu', { opacity: [0, 1], y: [-14, 0] }, { type: 'spring', stiffness: 260, damping: 24 });
      animate('#menu a', { opacity: [0, 1], x: [-14, 0] }, { delay: stagger(.04), duration: .35 });
    });
  }
});
