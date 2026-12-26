// Yayınlanan sayfanın kilidi. Doğru şifre girilmeden kasa.bin açılamaz:
// anahtar, girilen şifre ile linkin içindeki gizli koddan (#k=...) türetilir. İkisi de depoda yazmaz.
(() => {
  const TUR = 1000000; // paketle.js ile aynı olmalı
  const form = document.getElementById("kilit"), kutu = document.getElementById("sifre");
  const dugme = form.querySelector("button"), durum = document.getElementById("kilitDurum");
  Zemin.gec({ kenar: 0, kure: 1, ky: -0.92, kr: 0.92, tohum: 0.4 });

  // paketle.js ile aynı olmalı: büyük harf, boşluk ve Türkçe karakter farkı sorun çıkarmaz.
  const sadelestir = (s) => s.toLocaleLowerCase("tr").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]/gu, "");

  const kasa = fetch(form.dataset.kasa).then((y) => {
    if (!y.ok) throw new Error("kasa " + y.status);
    return y.arrayBuffer();
  });
  kasa.catch(() => {});

  const coz = async (veri, sifre, kod) => {
    const ham = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${kod}:${sadelestir(sifre)}`), "PBKDF2", false, ["deriveKey"]);
    const anahtar = await crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt: veri.slice(0, 16), iterations: TUR },
      ham, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: veri.slice(16, 28) }, anahtar, veri.slice(28));
  };

  // Doğru açılan linkin kodu bu cihazda kalır, sonraki girişlerde yalnızca şifre yeter.
  const hatirla = (kod) => {
    try {
      if (kod) localStorage.setItem("ozet2026", kod);
      return localStorage.getItem("ozet2026");
    } catch { return null; }
  };

  const calistir = (kod) => {
    const s = document.createElement("script");
    s.textContent = kod;
    document.body.append(s);
  };

  const ac = (duz) => {
    const boy = new DataView(duz).getUint32(0);
    const { icerik, uygulama, dosyalar } = JSON.parse(new TextDecoder().decode(new Uint8Array(duz, 4, boy)));
    const adres = {};
    for (const d of dosyalar)
      adres[d.ad] = URL.createObjectURL(new Blob([new Uint8Array(duz, 4 + boy + d.bas, d.boy)], { type: d.tur }));
    const bagla = (o) => {
      for (const k in o) {
        if (typeof o[k] === "string" && adres[o[k]]) o[k] = adres[o[k]];
        else if (o[k] && typeof o[k] === "object") bagla(o[k]);
      }
    };
    calistir(icerik);
    bagla(window.OZET);
    form.remove();
    calistir(uygulama);
  };

  form.addEventListener("submit", async (o) => {
    o.preventDefault();
    if (!kutu.value.trim()) return kutu.focus();
    const kod = new URLSearchParams(location.hash.slice(1)).get("k") || hatirla();
    if (!kod) { durum.textContent = "Bu cihazda ilk kez açıyorsun. Bir kere sana gönderilen linkten gir, sonra şifre yeter."; return; }
    dugme.disabled = true;
    durum.textContent = "Açılıyor…";
    let veri;
    try { veri = await kasa; }
    catch { durum.textContent = "Yüklenemedi. İnternetini kontrol edip sayfayı yenile."; dugme.disabled = false; return; }
    let duz;
    try { duz = await coz(veri, kutu.value, kod); }
    catch { durum.textContent = "Şifre bu değil, bir daha dene."; dugme.disabled = false; kutu.select(); return; }
    hatirla(kod);
    ac(duz);
  });
})();
