export type Lang = "tr" | "en";

export const dict = {
  en: {
    title: "IndexNow",
    subtitle: "Create keys and submit URLs through IndexNow.",
    footer: "by WaweUp",
    backAria: "Back to waweup.com",
    langAria: "Language",
    themeToDark: "Switch to dark theme",
    themeToLight: "Switch to light theme",
    privacyLink: "Privacy",
    privacyTitle: "Privacy",
    privacy1:
      "Keys are generated locally in your browser. Verification fetches your key file once from the WaweUp server; submissions are relayed to the official api.indexnow.org endpoint with exactly the data you entered.",
    privacy2:
      "Nothing is stored by WaweUp. Requests are rate-limited and SSRF-protected. No accounts, no analytics cookies, no tracking.",
    privacy3: "Your key is only ever sent to your own site's key file check and to the official IndexNow endpoint.",
    // Steps
    step1Title: "1 · Key",
    step2Title: "2 · Install & verify",
    step3Title: "3 · Submit URLs",
    generateKey: "Generate key",
    keyLabel: "IndexNow key",
    keyFileLabel: "Key file",
    copy: "Copy",
    copied: "Copied",
    download: "Download",
    installInstructions:
      "Upload a plain-text file named {key}.txt containing exactly the key to your site root:",
    hostLabel: "Host (your site)",
    hostPlaceholder: "example.com",
    verify: "Verify key file",
    verifying: "Verifying…",
    verifyOk: "Key file found and its content matches the key.",
    verifyMismatch: "The key file responded with status {status} but its content does not match.",
    verifyMissing: "The key file could not be fetched (status {status}).",
    verifyUnreachable: "The key file could not be fetched.",
    errBadHost: "Please enter a valid host.",
    errBadKey: "The key must be 8–128 characters (a–z, A–Z, 0–9, dashes).",
    errNoUrls: "Enter at least one URL on the host.",
    errTooMany: "Maximum 100 URLs per submission.",
    errRateLimited: "Too many requests — please wait a moment and try again.",
    errNetwork: "The request failed.",
    urlsLabel: "URLs — one per line (same host, max 100)",
    urlsPlaceholder: "https://example.com/new-post\n/updated-page",
    submit: "Submit to IndexNow",
    submitting: "Submitting…",
    resultAccepted: "Submission accepted (HTTP {status}). {count} URLs were submitted.",
    resultBadRequest: "The endpoint rejected the submission as invalid (HTTP {status}).",
    resultInvalidKey: "The endpoint rejected the key (HTTP {status}) — verify the key file is reachable.",
    resultRateLimited: "The endpoint rate-limited the submission (HTTP {status}).",
    resultError: "The endpoint responded with HTTP {status}.",
    skippedNote: "Skipped (different host or invalid): {list}",
    responseLabel: "API response",
    honestyNote:
      "\"Submission accepted\" means the IndexNow endpoint accepted the request — it never means the URLs are indexed. Indexing decisions belong to each search engine.",
    // FAQ
    faqTitle: "Frequently asked questions",
    faqQ1: "What is IndexNow?",
    faqA1:
      "An open protocol (used by Bing, Seznam, Naver, Yandex and others) that lets sites notify search engines immediately when URLs are added, updated or deleted — instead of waiting for a crawl.",
    faqQ2: "How does key verification work?",
    faqA2:
      "You place a text file named {key}.txt containing exactly the key at your site root. When you submit URLs, the search engine fetches that file to confirm you control the host.",
    faqQ3: "Does an accepted submission mean my URL is indexed?",
    faqA3:
      "No — and this tool will never claim that. HTTP 200/202 means the notification was accepted. Whether and when a URL gets crawled and indexed remains each engine's own decision.",
    faqQ4: "Does Google support IndexNow?",
    faqA4:
      "As of early 2026, Google does not use IndexNow; it relies on sitemaps and its own crawl scheduling. IndexNow reaches Bing, Yandex, Seznam, Naver and partners that share the protocol.",
    faqQ5: "Is this tool free?",
    faqA5:
      "Yes. It is a free tool by WaweUp — no sign-up, no limits, and no data collection.",
  },
  tr: {
    title: "IndexNow",
    subtitle: "IndexNow ile anahtar oluşturun ve URL gönderin.",
    footer: "WaweUp tarafından",
    backAria: "waweup.com'a geri dön",
    langAria: "Dil",
    themeToDark: "Koyu temaya geç",
    themeToLight: "Açık temaya geç",
    privacyLink: "Gizlilik",
    privacyTitle: "Gizlilik",
    privacy1:
      "Anahtarlar tarayıcınızda yerel olarak üretilir. Doğrulama, anahtar dosyanızı WaweUp sunucusundan bir kez getirir; gönderimler tam olarak girdiğiniz veriyle resmi api.indexnow.org uç noktasına iletilir.",
    privacy2:
      "WaweUp hiçbir şey saklamaz. İstekler hız sınırına tabidir ve SSRF korumalıdır. Hesap yok, analitik çerez yok, takip yok.",
    privacy3: "Anahtarınız yalnızca kendi sitenizin anahtar dosyası kontrolüne ve resmi IndexNow uç noktasına gönderilir.",
    // Steps
    step1Title: "1 · Anahtar",
    step2Title: "2 · Kur ve doğrula",
    step3Title: "3 · URL gönder",
    generateKey: "Anahtar oluştur",
    keyLabel: "IndexNow anahtarı",
    keyFileLabel: "Anahtar dosyası",
    copy: "Kopyala",
    copied: "Kopyalandı",
    download: "İndir",
    installInstructions:
      "Site kökünüze, içeriği tam olarak anahtar olan {key}.txt adında düz metin bir dosya yükleyin:",
    hostLabel: "Host (siteniz)",
    hostPlaceholder: "example.com",
    verify: "Anahtar dosyasını doğrula",
    verifying: "Doğrulanıyor…",
    verifyOk: "Anahtar dosyası bulundu ve içeriği anahtarla eşleşiyor.",
    verifyMismatch: "Anahtar dosyası {status} durumu döndürdü ancak içeriği eşleşmiyor.",
    verifyMissing: "Anahtar dosyası getirilemedi (durum {status}).",
    verifyUnreachable: "Anahtar dosyası getirilemedi.",
    errBadHost: "Lütfen geçerli bir host girin.",
    errBadKey: "Anahtar 8–128 karakter olmalı (a–z, A–Z, 0–9, tire).",
    errNoUrls: "Host üzerinde en az bir URL girin.",
    errTooMany: "Gönderim başına en fazla 100 URL.",
    errRateLimited: "Çok fazla istek — lütfen biraz bekleyip tekrar deneyin.",
    errNetwork: "İstek başarısız oldu.",
    urlsLabel: "URL'ler — her satıra bir tane (aynı host, en fazla 100)",
    urlsPlaceholder: "https://example.com/yeni-yazi\n/guncellenen-sayfa",
    submit: "IndexNow'a gönder",
    submitting: "Gönderiliyor…",
    resultAccepted: "Gönderim kabul edildi (HTTP {status}). {count} URL gönderildi.",
    resultBadRequest: "Uç nokta gönderimi geçersiz olarak reddetti (HTTP {status}).",
    resultInvalidKey: "Uç nokta anahtarı reddetti (HTTP {status}) — anahtar dosyasının erişilebilir olduğunu doğrulayın.",
    resultRateLimited: "Uç nokta gönderimi hız sınırına takdı (HTTP {status}).",
    resultError: "Uç nokta HTTP {status} döndürdü.",
    skippedNote: "Atlananlar (farklı host veya geçersiz): {list}",
    responseLabel: "API yanıtı",
    honestyNote:
      "\"Gönderim kabul edildi\", IndexNow uç noktasının isteği kabul ettiği anlamına gelir — URL'lerin dizine eklendiği anlamına asla gelmez. Dizinleme kararı her arama motorunun kendisine aittir.",
    // FAQ
    faqTitle: "Sıkça sorulan sorular",
    faqQ1: "IndexNow nedir?",
    faqA1:
      "Sitelerin URL'ler eklendiğinde, güncellendiğinde veya silindiğinde arama motorlarını -taramayı beklemeden- anında bilgilendirmesini sağlayan açık bir protokoldür (Bing, Seznam, Naver, Yandex ve diğerleri kullanır).",
    faqQ2: "Anahtar doğrulaması nasıl çalışır?",
    faqA2:
      "Site kökünüze, içeriği tam olarak anahtar olan {key}.txt adında bir metin dosyası koyarsınız. URL gönderdiğinizde arama motoru, host'u kontrol ettiğinizi doğrulamak için bu dosyayı getirir.",
    faqQ3: "Kabul edilen gönderim URL'imin dizine eklendiği anlamına mı gelir?",
    faqA3:
      "Hayır — ve bu araç bunu asla iddia etmez. HTTP 200/202, bildirimin kabul edildiği anlamına gelir. Bir URL'nin taranıp dizine eklenip eklenmeyeceği ve zamanı her motorun kendi kararıdır.",
    faqQ4: "Google IndexNow'u destekliyor mu?",
    faqA4:
      "2026 başı itibarıyla Google IndexNow kullanmıyor; site haritalarına ve kendi tarama planlamasına güveniyor. IndexNow; Bing, Yandex, Seznam, Naver ve protokolü paylaşan ortaklara ulaşır.",
    faqQ5: "Bu araç ücretsiz mi?",
    faqA5:
      "Evet. WaweUp tarafından sunulan ücretsiz bir araçtır — kayıt yok, sınır yok, veri toplama yok.",
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type DictKey = keyof (typeof dict)["en"];

export const FAQ_ITEMS: { q: DictKey; a: DictKey }[] = [
  { q: "faqQ1", a: "faqA1" },
  { q: "faqQ2", a: "faqA2" },
  { q: "faqQ3", a: "faqA3" },
  { q: "faqQ4", a: "faqA4" },
  { q: "faqQ5", a: "faqA5" },
];

export const PRIVACY_KEYS: DictKey[] = ["privacy1", "privacy2", "privacy3"];
