// Aynı Kafa soru desteleri. Tüm sorular bu proje için sıfırdan yazıldı.
// {ad} yerine hedef kişinin adı gelir; ad her zaman cümlenin öznesidir,
// bu yüzden ek almaz (Türkçe ses uyumu sorunu çıkmaz).
//
// Biçim: ['b', soru, seçenek1, seçenek2]   ikili seçim
//        ['c', soru, [4 seçenek]]           çoktan seçmeli
//        ['f', soru]                        serbest cevap
//
// ÖNEMLİ: Soru kimlikleri sıraya göre verilir (temel-1, temel-2 ...).
// Defter kayıtları bu kimliklere bağlı. Yeni soru eklerken listenin SONUNA ekle,
// araya ekleme ya da silme yapma; çıkarmak istediğin soruyu `null` yap.

const RAW = {
  temel: [
    ['b', '{ad} uyanınca ilk ne yapar?', 'Telefona bakar', 'Yataktan hemen kalkar'],
    ['b', '{ad} çay mı sever, kahve mi?', 'Çay', 'Kahve'],
    ['b', '{ad} tatilde deniz mi ister, dağ mı?', 'Deniz', 'Dağ'],
    ['b', '{ad} filmi evde mi izlemeyi sever, sinemada mı?', 'Evde', 'Sinemada'],
    ['b', '{ad} sabah insanı mı, gece kuşu mu?', 'Sabah insanı', 'Gece kuşu'],
    ['b', '{ad} bir küslükten sonra ilk adımı atar mı?', 'Hemen atar', 'Karşısını bekler'],
    ['b', '{ad} bir davette köşede mi durur, ortamın ortasında mı?', 'Köşede', 'Ortada'],
    ['b', '{ad} mesajlara hemen mi cevap verir, saatler sonra mı?', 'Hemen', 'Saatler sonra'],
    ['b', '{ad} yemekten sonra tatlı mı ister, bir şey daha tuzlu mu?', 'Tatlı', 'Tuzlu'],
    ['b', '{ad} kedi mi sever, köpek mi?', 'Kedi', 'Köpek'],
    ['b', '{ad} yolculukta cam kenarı mı ister, koridor mu?', 'Cam kenarı', 'Koridor'],
    ['b', '{ad} markete listeyle mi gider, aklına geleni mi alır?', 'Listeyle', 'Aklına geleni'],
    ['b', '{ad} hediyeyi son dakikada mı alır, haftalar önceden mi?', 'Son dakikada', 'Önceden'],
    ['b', '{ad} soğukta mı daha çok zorlanır, sıcakta mı?', 'Soğukta üşür', 'Sıcakta bunalır'],
    ['b', '{ad} şarkı söylerken sözleri bilir mi, uydurur mu?', 'Bilir', 'Uydurur'],
    ['b', '{ad} bir diziyi tek gecede mi bitirir, yayarak mı izler?', 'Tek gecede', 'Yayarak'],
    ['b', '{ad} yolu kaybedince birine mi sorar, haritaya mı bakar?', 'Birine sorar', 'Haritaya bakar'],
    ['b', '{ad} korku filminde gözünü kapatır mı?', 'Kapatır', 'Sonuna kadar izler'],
    ['b', '{ad} ananaslı pizzaya ne der?', 'Olur, yerim', 'Asla'],
    ['b', '{ad} doğum gününde sürpriz parti ister mi?', 'Bayılır', 'Hiç istemez'],
    ['b', '{ad} uçakta uyuyabilir mi?', 'Rahatça uyur', 'Gözünü kırpmaz'],
    ['b', '{ad} yemeği tarifteki ölçüyle mi yapar, göz kararı mı?', 'Ölçüyle', 'Göz kararı'],
    ['b', '{ad} dağınıklığa katlanabilir mi?', 'Katlanır', 'Hemen toplar'],
    ['b', '{ad} okunmamış bildirimleri biriktirir mi?', 'Biriktirir', 'Hepsini temizler'],
    ['b', '{ad} hasta olunca ilgi mi ister, yalnız kalmak mı?', 'İlgi ister', 'Yalnız kalmak ister'],
    ['b', '{ad} buluşmalara geç mi kalır, erken mi gelir?', 'Geç kalır', 'Erken gelir'],
    ['b', '{ad} zor bir günün ardından konuşmak mı ister, susmak mı?', 'Konuşmak', 'Susmak'],
    ['b', '{ad} spor salonunu mu seçer, uzun bir yürüyüşü mü?', 'Spor salonu', 'Yürüyüş'],
    ['b', '{ad} film seçerken kararsız mı kalır, hemen mi seçer?', 'Kararsız kalır', 'Hemen seçer'],
    ['b', '{ad} bir tartışmada haklı çıkmak için sonuna kadar gider mi?', 'Sonuna kadar gider', 'Kısa keser'],
    ['b', '{ad} kitabı kâğıttan mı okur, ekrandan mı?', 'Kâğıttan', 'Ekrandan'],
    ['b', '{ad} kahvaltıda menemen mi ister, peynir zeytin mi?', 'Menemen', 'Peynir zeytin'],
    ['b', '{ad} menemeni nasıl sever?', 'Soğanlı', 'Soğansız'],
    ['b', '{ad} fotoğraf çekilmeyi sever mi?', 'Sever', 'Kaçar'],
    ['b', '{ad} not alırken kâğıda mı yazar, telefona mı?', 'Kâğıda', 'Telefona'],
    ['b', '{ad} acılı yemeğe dayanabilir mi?', 'Acıya bayılır', 'Hiç dayanamaz'],
    ['b', '{ad} bir sırrı saklayabilir mi?', 'Mezar gibidir', 'Ağzından kaçırır'],
    ['b', '{ad} yeni bir şehre gidince plan mı yapar, akışa mı bırakır?', 'Plan yapar', 'Akışa bırakır'],
    ['b', '{ad} yanında şemsiye taşır mı?', 'Taşır', 'Islanmayı göze alır'],
    ['b', '{ad} müziği yüksek sesle mi dinler?', 'Sonuna kadar açar', 'Kısık dinler'],
    ['b', '{ad} duşta şarkı söyler mi?', 'Söyler', 'Söylemez'],
    ['b', '{ad} indirimleri takip eder mi?', 'Hiç kaçırmaz', 'Umursamaz'],
    ['b', '{ad} telefonda uzun konuşur mu?', 'Saatlerce konuşur', 'Kısa keser'],
    ['b', '{ad} kesme çiçek mi sever, saksı bitkisi mi?', 'Kesme çiçek', 'Saksı bitkisi'],
    ['b', '{ad} bayram sabahı erken kalkmayı sever mi?', 'Sever', 'Uyumayı seçer'],

    ['c', '{ad} hafta sonunu en çok nasıl geçirmek ister?', ['Evde dinlenerek', 'Arkadaşlarla dışarıda', 'Şehir dışında', 'İşlerini halledip']],
    ['c', '{ad} en çok hangi mevsimi sever?', ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış']],
    ['c', '{ad} canı sıkılınca ne yapar?', ['Bir şeyler yer', 'Uyur', 'Birini arar', 'Telefonda gezinir']],
    ['c', '{ad} bir süper güç seçse hangisini seçer?', ['Uçmak', 'Görünmez olmak', 'Zihin okumak', 'Zamanı durdurmak']],
    ['c', '{ad} sinirlenince ne yapar?', ['Sesini yükseltir', 'Susar', 'Dışarı çıkar', 'Hemen unutur']],
    ['c', '{ad} büyük ikramiye kazansa ilk ne yapar?', ['Ev alır', 'Dünyayı gezer', 'İşi bırakır', 'Kimseye söylemez']],
    ['c', '{ad} hangi yemekten en zor vazgeçer?', ['Mantı', 'Lahmacun', 'Kuru fasulye pilav', 'Hamburger']],
    ['c', '{ad} en çok hangi tür film sever?', ['Komedi', 'Aksiyon', 'Romantik', 'Gerilim']],
    ['c', '{ad} ıssız bir adaya hangisini götürür?', ['Bir kitap', 'Müzik çalar', 'Çakmak', 'Fotoğraf makinesi']],
    ['c', '{ad} en çok hangi hediyeye sevinir?', ['Elle yapılmış bir şey', 'Teknolojik bir alet', 'Bir gezi ya da deneyim', 'Kıyafet ya da aksesuar']],
    ['c', '{ad} kendini hangi hayvana benzetir?', ['Kedi', 'Köpek', 'Baykuş', 'Sincap']],
    ['c', '{ad} en rahat nerede çalışır?', ['Sessiz bir odada', 'Kafede', 'Müzik açıkken', 'Son dakika baskısıyla']],
    ['c', '{ad} en çok neye para harcar?', ['Yemek', 'Kıyafet', 'Teknoloji', 'Gezi']],
    ['c', '{ad} bir yarışmaya katılsa hangisini seçer?', ['Bilgi yarışması', 'Yemek yarışması', 'Dans yarışması', 'Hayatta kalma yarışması']],
    ['c', '{ad} çocukken en çok ne oynardı?', ['Saklambaç', 'Bilgisayar oyunları', 'Top oyunları', 'Hayali oyunlar']],
    ['c', '{ad} kendini tek kelimeyle nasıl anlatır?', ['Sakin', 'Enerjik', 'Meraklı', 'İnatçı']],
    ['c', '{ad} lokantada ne sipariş eder?', ['Hep aynı yemeği', 'Hiç denemediği bir şeyi', 'Garsonun önerisini', 'Başkasının tabağından tadar']],
    ['c', '{ad} günün hangi saatinde en verimlidir?', ['Sabah erken', 'Öğleden sonra', 'Akşam', 'Gece yarısından sonra']],
    ['c', '{ad} telefonda en çok nerede vakit geçirir?', ['Mesajlaşma', 'Video', 'Sosyal medya', 'Oyun']],
    ['c', '{ad} uzun bir yolculukta hangi aracı seçer?', ['Uçak', 'Araba', 'Tren', 'Otobüs']],
    ['c', '{ad} tatlı olarak hangisini seçer?', ['Baklava', 'Sütlaç', 'Çikolatalı pasta', 'Dondurma']],
    ['c', '{ad} stresle en çok nasıl başa çıkar?', ['Spor yapar', 'Müzik dinler', 'Konuşur', 'Yemek pişirir']],
    ['c', '{ad} en çok hangi ev işinden kaçar?', ['Bulaşık', 'Çamaşır', 'Ütü', 'Süpürge']],
    ['c', '{ad} bir mekâna girince ilk neye bakar?', ['Müziğe', 'Işığa ve dekora', 'İnsanlara', 'Menüye']],
    ['c', '{ad} en çok hangi tatili sever?', ['Her şey dahil otel', 'Kamp', 'Şehir turu', 'Köy evi']],
    ['c', '{ad} kahvesini nasıl içer?', ['Türk kahvesi', 'Sütlü', 'Sade filtre', 'Hiç içmez']],
    ['c', '{ad} hangi dönemde yaşamak isterdi?', ['Yüz yıl önce', '70\'ler', '90\'lar', 'Gelecekte']],
    ['c', '{ad} sabah alarmı kaç kez erteler?', ['Hiç', 'Bir kez', 'İki üç kez', 'Sayamayacağı kadar']],
    ['c', '{ad} bir partide en çok ne yapar?', ['Dans eder', 'Müziği seçer', 'Yemeklerin başında durur', 'Yeni insanlarla tanışır']],
    ['c', '{ad} yağmurlu bir günde ne yapmak ister?', ['Battaniye ve film', 'Yağmurda yürüyüş', 'Uyku', 'Kafede oturmak']],

    ['f', '{ad} en çok hangi yemeği sever?'],
    ['f', '{ad} hangi ünlüyle bir gün geçirmek isterdi?'],
    ['f', '{ad} şu sıralar en çok hangi şarkıyı dinliyor?'],
    ['f', '{ad} hangi şehirde yaşamak isterdi?'],
    ['f', '{ad} hangi kelimeyi ağzından düşürmez?'],
    ['f', '{ad} hangi diziyi tekrar tekrar izleyebilir?'],
    ['f', '{ad} en çok neyden korkar?'],
    ['f', '{ad} hangi ülkeyi görmeyi en çok ister?'],
    ['f', '{ad} kendini en mutlu nerede hisseder?'],
    ['f', '{ad} başka bir hayatta hangi mesleği yapardı?'],
    ['f', '{ad} hangi yemeği asla yemez?'],
    ['f', '{ad} en çok hangi rengi sever?'],
    ['f', '{ad} kendini hangi çizgi film karakterine benzetir?'],
    ['f', '{ad} en son neye kahkahayla güldü?'],
    ['f', '{ad} bir günlüğüne görünmez olsa nereye giderdi?'],
    ['f', '{ad} en çok hangi kokuyu sever?'],
    ['f', '{ad} hangi alışkanlığından vazgeçemez?'],
    ['f', '{ad} hangi şeyi herkesten iyi yapar?'],
    ['f', '{ad} hangi uygulamayı silmek ister ama silemez?'],
    ['f', '{ad} kaç yaşında olmak isterdi?'],
    ['f', '{ad} kendine bir hediye alsa ne alırdı?'],
    ['f', '{ad} hangi konuda saatlerce konuşabilir?'],
    ['f', '{ad} herkese hangi filmi ya da kitabı önerir?'],
    ['f', '{ad} canı sıkılınca hangi yemeği ister?'],
    ['f', '{ad} bu yıl en çok neyi başarmak istiyor?'],
  ],

  'ev-hali': [
    ['b', '{ad} bulaşığı hemen mi yıkar, biriktirir mi?', 'Hemen yıkar', 'Biriktirir'],
    ['b', '{ad} yatağı her sabah toplar mı?', 'Toplar', 'Öyle bırakır'],
    ['b', '{ad} evde müzik mi ister, sessizlik mi?', 'Müzik', 'Sessizlik'],
    ['b', '{ad} kumandayı paylaşır mı?', 'Paylaşır', 'Elinden bırakmaz'],
    ['b', '{ad} çamaşırları renklerine göre ayırır mı?', 'Ayırır', 'Hepsini birden atar'],
    ['b', '{ad} misafir ağırlamayı sever mi?', 'Bayılır', 'Yorulur'],
    ['b', '{ad} yatağın hangi tarafında yatmak ister?', 'Pencere tarafı', 'Kapı tarafı'],
    ['b', '{ad} pencere açık mı uyur, kapalı mı?', 'Açık', 'Kapalı'],
    ['c', '{ad} evde en çok nerede vakit geçirir?', ['Koltukta', 'Mutfakta', 'Yatakta', 'Balkonda']],
    ['c', '{ad} bir eşyayı bulamayınca ne yapar?', ['Evi altüst eder', 'Birine sorar', 'Yenisini alır', 'Kendiliğinden çıkar diye bekler']],
    ['c', '{ad} akşam yemeği için ne yapmayı seçer?', ['Kendisi pişirir', 'Sipariş verir', 'Dışarı çıkar', 'Atıştırır']],
    ['c', '{ad} evde hangi sıcaklıkta rahat eder?', ['Serin', 'Ilık', 'Sıcak', 'Fark etmez']],
    ['c', '{ad} buzdolabında hep neyi bulundurur?', ['Peynir', 'Yoğurt', 'Çikolata', 'Soslar']],
    ['c', '{ad} ev temizliğini ne zaman yapar?', ['Hafta sonu sabahı', 'Her gün biraz', 'Misafir gelmeden önce', 'Hep erteler']],
    ['f', '{ad} evde hangi eşyadan asla vazgeçmez?'],
    ['f', '{ad} evde en çok neye söylenir?'],
    ['f', '{ad} hayalindeki evde hangi oda kesin olurdu?'],
    ['f', '{ad} evde en çok hangi yemeği yapar?'],
    ['f', '{ad} evde hangi işi kimseye bırakmaz?'],
    ['f', '{ad} bir pazar sabahı evde ilk ne yapar?'],
  ],

  gelecek: [
    ['b', '{ad} şehirde mi yaşlanmak ister, kasabada mı?', 'Şehirde', 'Kasabada'],
    ['b', '{ad} yurt dışında yaşamayı düşünür mü?', 'Düşünür', 'Asla'],
    ['b', '{ad} kendi işini kurmak ister mi?', 'İster', 'Düzenli maaşı seçer'],
    ['b', '{ad} önce ev mi alır, araba mı?', 'Ev', 'Araba'],
    ['b', '{ad} emekliliğini deniz kenarında mı hayal eder, dağ evinde mi?', 'Deniz kenarı', 'Dağ evi'],
    ['b', '{ad} büyük bir düğün mü ister, küçük bir tören mi?', 'Büyük düğün', 'Küçük tören'],
    ['b', '{ad} birikim mi yapar, anı mı yaşar?', 'Birikim yapar', 'Anı yaşar'],
    ['c', '{ad} on yıl sonra kendini nerede görür?', ['Aynı şehirde', 'Başka bir şehirde', 'Yurt dışında', 'Hiç bilmiyor']],
    ['c', '{ad} bir yıl izin alsa ne yapar?', ['Dünyayı gezer', 'Yeni bir şey öğrenir', 'Dinlenir', 'Bir iş kurar']],
    ['c', '{ad} kaç evcil hayvan ister?', ['Hiç', 'Bir', 'İki', 'Bir hayvanat bahçesi']],
    ['c', '{ad} hayalindeki ev nasıl?', ['Şehirde bir daire', 'Bahçeli bir ev', 'Deniz manzaralı bir yer', 'Doğanın içinde küçük bir ev']],
    ['c', '{ad} gelecek yıl hangi alışkanlığı edinmek ister?', ['Düzenli spor', 'Erken kalkmak', 'Kitap okumak', 'Yeni bir dil']],
    ['c', '{ad} yaşlanınca en çok ne yapmak ister?', ['Bahçeyle uğraşmak', 'Seyahat etmek', 'Torun sevmek', 'Yazmak ya da üretmek']],
    ['f', '{ad} bir gün mutlaka ne yapmak ister?'],
    ['f', '{ad} hangi ülkede bir yıl yaşamak isterdi?'],
    ['f', '{ad} beş yıl sonra hangi işi yapıyor olmak ister?'],
    ['f', '{ad} hep ertelediği hangi şeyi öğrenmek ister?'],
    ['f', '{ad} hayalindeki tatil için nereye gider?'],
    ['f', '{ad} bir evcil hayvana hangi adı verirdi?'],
    ['f', '{ad} bir yıl sonraki kendine ne söylemek ister?'],
  ],

  yilbasi: [
    ['b', '{ad} yılbaşını evde mi geçirmek ister, dışarıda mı?', 'Evde', 'Dışarıda'],
    ['b', '{ad} yeni yıl kararlarına uyar mı?', 'Uyar', 'Ocak bitmeden unutur'],
    ['b', '{ad} yılbaşı bileti alır mı?', 'Alır', 'Almaz'],
    ['b', '{ad} gece yarısına kadar uyanık kalabilir mi?', 'Kalır', 'Erken uyur'],
    ['b', '{ad} yılbaşında kırmızı giymeye özen gösterir mi?', 'Gösterir', 'Umursamaz'],
    ['b', '{ad} hediyeleri nasıl paketler?', 'Özenle', 'Poşete koyar'],
    ['b', '{ad} evi yılbaşı için süsler mi?', 'Süsler', 'Gerek görmez'],
    ['c', '{ad} yılbaşı sofrasında en çok neyi bekler?', ['Fırında et ya da tavuk', 'Mezeler', 'Tatlılar', 'Kuruyemiş ve meyve']],
    ['c', '{ad} yılbaşı gecesi ne izler?', ['Televizyon programı', 'Bir film', 'Hiçbir şey, sohbet eder', 'Havai fişek']],
    ['c', '{ad} yeni yılda en çok neyi değiştirmek ister?', ['İşini', 'Yaşadığı yeri', 'Alışkanlıklarını', 'Hiçbir şeyi']],
    ['c', '{ad} yılbaşı hediyesi olarak en çok neye sevinir?', ['Kitap', 'Atkı ya da bere', 'Bir gezi', 'Bir sürpriz']],
    ['c', '{ad} gece yarısı ilk ne yapar?', ['Sarılır', 'Dilek tutar', 'Fotoğraf çeker', 'Herkese mesaj atar']],
    ['c', '{ad} yılbaşını en çok kiminle geçirmek ister?', ['Ailesiyle', 'Arkadaşlarıyla', 'Sadece partneriyle', 'Yalnız']],
    ['f', '{ad} bu yıl en çok neye sevindi?'],
    ['f', '{ad} yeni yılda ilk ne yapmak ister?'],
    ['f', '{ad} hiç unutamadığı yılbaşını nerede geçirdi?'],
    ['f', '{ad} bu yıla 10 üzerinden kaç verir?'],
    ['f', '{ad} geçen yıldan hangi alışkanlığı geride bırakmak ister?'],
    ['f', '{ad} gece yarısı hangi dileği tutar?'],
    ['f', '{ad} bu yılı tek kelimeyle nasıl anlatır?'],
  ],
};

export const DECK_INFO = [
  { id: 'temel', name: 'Temel deste', blurb: 'Gündelik alışkanlıklar, küçük tercihler, tatlı itiraflar.', free: true, color: '#e4572e' },
  { id: 'ev-hali', name: 'Ev Hali', blurb: 'Bulaşık, kumanda, yatağın hangi tarafı. Aynı evi paylaşanlara.', free: false, price: 49, color: '#3d5a98' },
  { id: 'gelecek', name: 'Gelecek Planları', blurb: 'On yıl sonra nerede, hangi evde, kaç kediyle?', free: false, price: 49, color: '#8a4fa3' },
  { id: 'yilbasi', name: 'Yılbaşı', blurb: 'Sofra, dilekler ve yeni yıl kararları. Sezonluk deste.', free: false, price: 39, color: '#b8323a', seasonal: true },
];

export const PRICES = {
  plusMonthly: 89,
  plusYearly: 549,
  plusLifetime: 1299,
  allPacks: 199,
};

function build() {
  const decks = {};
  for (const info of DECK_INFO) {
    const list = [];
    RAW[info.id].forEach((row, i) => {
      if (!row) return;
      const id = `${info.id}-${i + 1}`;
      if (row[0] === 'b') list.push({ id, deck: info.id, type: 'b', text: row[1], options: [row[2], row[3]] });
      else if (row[0] === 'c') list.push({ id, deck: info.id, type: 'c', text: row[1], options: row[2] });
      else list.push({ id, deck: info.id, type: 'f', text: row[1] });
    });
    decks[info.id] = { ...info, questions: list };
  }
  return decks;
}

export const DECKS = build();

export function findQuestion(id) {
  const deckId = id.slice(0, id.lastIndexOf('-'));
  return DECKS[deckId]?.questions.find((q) => q.id === id) || null;
}
