// Oda sunucusunun hata kodları -> oyuncuya gösterilecek metin (web ve uygulama ortak)
export const ERRORS = {
  oda_yok: 'Bu kodla açık bir oda yok. Kodu kontrol et.',
  oda_dolu: 'Oda dolu.',
  oyun_basladi: 'Bu odada oyun başlamış, artık katılınamıyor.',
  surum_farkli: 'Uygulamanın sürümü farklı. Sayfayı yenileyip tekrar dene.',
  ad_kullaniliyor: 'Bu ad odada kullanılıyor, başka bir ad yaz.',
  ad_gecersiz: 'Ad 1 ile 20 karakter arasında olmalı.',
  odadan_cikarildin: 'Oda sahibi seni odadan çıkardı.',
  cok_fazla_deneme: 'Çok fazla yanlış kod denendi. Birkaç dakika sonra tekrar dene.',
  cok_fazla_oda: 'Son bir saatte çok fazla oda açıldı. Biraz sonra tekrar dene.',
  oyuncu_az: 'Başlamak için en az 2 kişi gerekiyor.',
  yalniz_oda_sahibi: 'Bunu yalnız oda sahibi yapabilir.',
  zaten_cevapladin: 'Cevabın zaten gönderildi.',
  sira_gecti: 'Bu soru geçti, ekran yenileniyor.',
  pas_gecilemez: 'Cevap verildikten sonra pas geçilemez.',
  henuz_erken: 'Beklemeden açmak için 60 saniye geçmeli.',
  karar_verildi: 'Karar zaten verildi.',
  odada_degilsin: 'Artık bu odada değilsin.',
  giris_gerekli: 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.',
};
export function errorText(err) {
  const code = String(err?.message || err || '').trim();
  return ERRORS[code] || 'Bir şeyler ters gitti. İnternetini kontrol edip tekrar dene.';
}

