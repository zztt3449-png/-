// صور أغراض قائمة التجهيز — كل صورة تُربط باسم الغرض الذي يكتبه الكهربائي.
// The lookup is forgiving: hamza forms, ة/ه and ى/ي and extra spaces all match,
// so "بوري كهرباء" typed slightly differently still shows its picture.

const IMG = 'https://api.whacka.app/storage/v1/object/public/app-images/platform/chat/image/b60a8554-f700-4d7d-b25c-40fa62d0278b'

export const SETUP_IMAGES = {
  'بوري كهرباء': `${IMG}/b9cfae92-b2c3-4e11-8fae-3f88aeb82111.jpeg`,
  'بور كهرباء': `${IMG}/b9cfae92-b2c3-4e11-8fae-3f88aeb82111.jpeg`,
  'بوري كهرباء 25 ملم': `${IMG}/b9cfae92-b2c3-4e11-8fae-3f88aeb82111.jpeg`,
  'ربطة بوري': `${IMG}/cb1808eb-73e7-45ed-bab7-eb39d9f0c9ab.jpeg`,
  'ربطه بوري': `${IMG}/cb1808eb-73e7-45ed-bab7-eb39d9f0c9ab.jpeg`,
  'ربطة بوري كهرباء': `${IMG}/b2aa8eff-684d-470b-9a96-243700ff6b3e.jpeg`,
  'ربطة بور كهرباء': `${IMG}/b2aa8eff-684d-470b-9a96-243700ff6b3e.jpeg`,
  'توصالة بوري كهرباء': `${IMG}/fb9c80e8-dcf9-4b28-a70a-5f873c7bfcfe.jpeg`,
  'توصاله بوري كهرباء': `${IMG}/fb9c80e8-dcf9-4b28-a70a-5f873c7bfcfe.jpeg`,
  'توصالة بور كهرباء': `${IMG}/fb9c80e8-dcf9-4b28-a70a-5f873c7bfcfe.jpeg`,
  'توصالة بوري': `${IMG}/fb9c80e8-dcf9-4b28-a70a-5f873c7bfcfe.jpeg`,
  'جكشن رباعي': `${IMG}/baf8aba0-9fc3-4164-b040-22feb08a91d7.jpeg`,
  'جكشن رباعى': `${IMG}/baf8aba0-9fc3-4164-b040-22feb08a91d7.jpeg`,
  'جكشن رباعية': `${IMG}/baf8aba0-9fc3-4164-b040-22feb08a91d7.jpeg`,
  'جكشن 4 واط': `${IMG}/baf8aba0-9fc3-4164-b040-22feb08a91d7.jpeg`,
  'جكشن ٤ واط': `${IMG}/baf8aba0-9fc3-4164-b040-22feb08a91d7.jpeg`,
  'جكشن اج': `${IMG}/30ad4937-9c36-4585-8418-b505069b51f0.jpeg`,
  'جكشن اتش': `${IMG}/30ad4937-9c36-4585-8418-b505069b51f0.jpeg`,
  'جكشن H': `${IMG}/30ad4937-9c36-4585-8418-b505069b51f0.jpeg`,
  'جكشن أي': `${IMG}/30ad4937-9c36-4585-8418-b505069b51f0.jpeg`,
  'بوكس احادي عميق': `${IMG}/b3c86323-971a-4c68-9cc4-1cb4567b8522.jpeg`,
  'بوكس احادي': `${IMG}/b3c86323-971a-4c68-9cc4-1cb4567b8522.jpeg`,
  'بوكس عميق': `${IMG}/b3c86323-971a-4c68-9cc4-1cb4567b8522.jpeg`,
  'بوكس احادى عميق': `${IMG}/b3c86323-971a-4c68-9cc4-1cb4567b8522.jpeg`,
  'بوكس احادي عميق معدني': `${IMG}/b3c86323-971a-4c68-9cc4-1cb4567b8522.jpeg`,
  'بوكس ثنائي عميق': `${IMG}/2d054647-d5d5-49fb-b411-43074f2da13a.jpeg`,
  'بوكس ثنائى عميق': `${IMG}/2d054647-d5d5-49fb-b411-43074f2da13a.jpeg`,
  'بوكس ثنائي': `${IMG}/2d054647-d5d5-49fb-b411-43074f2da13a.jpeg`,
  'بوكس مزدوج عميق': `${IMG}/2d054647-d5d5-49fb-b411-43074f2da13a.jpeg`,
  'بوكس ثنائي عميق معدني': `${IMG}/2d054647-d5d5-49fb-b411-43074f2da13a.jpeg`,
  'بوكس ثلاثي عميق': `${IMG}/75736aab-26b8-40d1-8485-587514c0a75b.jpeg`,
  'بوكس ثلاثى عميق': `${IMG}/75736aab-26b8-40d1-8485-587514c0a75b.jpeg`,
  'بوكس ثلاثي': `${IMG}/75736aab-26b8-40d1-8485-587514c0a75b.jpeg`,
  'بوكس ثلاثى': `${IMG}/75736aab-26b8-40d1-8485-587514c0a75b.jpeg`,
  'بوكس ثلاثي عميق معدني': `${IMG}/75736aab-26b8-40d1-8485-587514c0a75b.jpeg`,
  'بوكس تلاتي عميق': `${IMG}/75736aab-26b8-40d1-8485-587514c0a75b.jpeg`,
  'بوكس رباعي عميق': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'بوكس رباعى عميق': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'بوكس رباعي': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'بوكس رباعى': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'بوكس اربعي عميق': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'بوكس اربع عميق': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'بوكس 4 عميق': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'بوكس رباعي عميق معدني': `${IMG}/96885c28-4d05-4ecd-8f2a-f9a9c4fe190a.jpeg`,
  'شريط لاسق عريض': `${IMG}/1270412b-602c-4af0-8f4b-00589b619faa.jpeg`,
  'شريط لاصق عريض': `${IMG}/1270412b-602c-4af0-8f4b-00589b619faa.jpeg`,
  'شريط لاسق': `${IMG}/1270412b-602c-4af0-8f4b-00589b619faa.jpeg`,
  'شريط لاصق': `${IMG}/1270412b-602c-4af0-8f4b-00589b619faa.jpeg`,
  'لاسق عريض': `${IMG}/1270412b-602c-4af0-8f4b-00589b619faa.jpeg`,
  'حامل كيبل 25 mm': `${IMG}/b36bb798-f304-4f21-b228-22e558db2589.jpeg`,
  'حامل كيبل ٢٥ mm': `${IMG}/b36bb798-f304-4f21-b228-22e558db2589.jpeg`,
  'حامل كيبل 25mm': `${IMG}/b36bb798-f304-4f21-b228-22e558db2589.jpeg`,
  'حامل كيبل 25 ام ام': `${IMG}/b36bb798-f304-4f21-b228-22e558db2589.jpeg`,
  'حامل كيبل 25': `${IMG}/b36bb798-f304-4f21-b228-22e558db2589.jpeg`,
  'بورد كامرات': `${IMG}/8624abd9-d71c-482f-a3a6-e01149a8c6d5.jpeg`,
  'بورد كاميرات': `${IMG}/8624abd9-d71c-482f-a3a6-e01149a8c6d5.jpeg`,
  'بورد كاميرا': `${IMG}/8624abd9-d71c-482f-a3a6-e01149a8c6d5.jpeg`,
  'بورد كمرات': `${IMG}/8624abd9-d71c-482f-a3a6-e01149a8c6d5.jpeg`,
  'جكنت بوري كهرباء': `${IMG}/1033a8d3-73b8-4f33-a8a6-ad649e2bcf93.jpeg`,
  'جكنت بور كهرباء': `${IMG}/1033a8d3-73b8-4f33-a8a6-ad649e2bcf93.jpeg`,
  'جكنت بوري': `${IMG}/1033a8d3-73b8-4f33-a8a6-ad649e2bcf93.jpeg`,
  'جكشن بوري كهرباء': `${IMG}/1033a8d3-73b8-4f33-a8a6-ad649e2bcf93.jpeg`,
  'كب بوري كهرباء': `${IMG}/840c8f52-3dbd-48fb-a3ce-ab3104e67ff2.jpeg`,
  'كب بور كهرباء': `${IMG}/840c8f52-3dbd-48fb-a3ce-ab3104e67ff2.jpeg`,
  'كب بوري': `${IMG}/840c8f52-3dbd-48fb-a3ce-ab3104e67ff2.jpeg`,
  'كتب بوري كهرباء': `${IMG}/840c8f52-3dbd-48fb-a3ce-ab3104e67ff2.jpeg`,
  'ترانجت': `${IMG}/13e783d4-d52f-4fe9-b10b-170f2e1091cf.jpeg`,
  'جكشن مروحه': `${IMG}/4ceccff4-3d98-4736-a4ba-6fd9a762f26e.png`,
  'جكشن مروحة': `${IMG}/4ceccff4-3d98-4736-a4ba-6fd9a762f26e.png`,
  'جكشن مروحه سقف': `${IMG}/4ceccff4-3d98-4736-a4ba-6fd9a762f26e.png`,
  'جكشن 3 واط': `${IMG}/81f0fa93-99a1-4ab3-b2c5-398c65ad4936.jpeg`,
  'جكشن ٣ واط': `${IMG}/81f0fa93-99a1-4ab3-b2c5-398c65ad4936.jpeg`,
  'جكشن 3 واط سقف': `${IMG}/81f0fa93-99a1-4ab3-b2c5-398c65ad4936.jpeg`,
  'جكشن 3 واطه': `${IMG}/81f0fa93-99a1-4ab3-b2c5-398c65ad4936.jpeg`,
  'جكشن 6 واط': `${IMG}/4212387d-af84-419d-82dd-b6490fb59d19.jpeg`,
  'جكشن ٦ واط': `${IMG}/4212387d-af84-419d-82dd-b6490fb59d19.jpeg`,
  'جكشن 6 واطه': `${IMG}/4212387d-af84-419d-82dd-b6490fb59d19.jpeg`,
  'جكشن 6 واط سقف': `${IMG}/4212387d-af84-419d-82dd-b6490fb59d19.jpeg`,
  'جكشن 12 واط': `${IMG}/c93f3831-f9bd-4e9d-a9c0-e99b58bacff2.jpeg`,
  'جكشن ١٢ واط': `${IMG}/c93f3831-f9bd-4e9d-a9c0-e99b58bacff2.jpeg`,
  'جكشن 12 واطه': `${IMG}/c93f3831-f9bd-4e9d-a9c0-e99b58bacff2.jpeg`,
  'جكشن 12 واط سقف': `${IMG}/c93f3831-f9bd-4e9d-a9c0-e99b58bacff2.jpeg`,
  'لاسق شفاف عريض': `${IMG}/bbfad849-0d47-46ac-85b9-78ece34bed60.jpeg`,
  'لاصق شفاف عريض': `${IMG}/bbfad849-0d47-46ac-85b9-78ece34bed60.jpeg`,
  'شريط لاصق': `${IMG}/bbfad849-0d47-46ac-85b9-78ece34bed60.jpeg`,
  'حامل كيبل 25 ملم': `${IMG}/ec803cea-6d94-409b-806a-0bc6d04e51ae.jpeg`,
  'حامل كيبل ٢٥ ملم': `${IMG}/ec803cea-6d94-409b-806a-0bc6d04e51ae.jpeg`,
  'حامل كيبل': `${IMG}/ec803cea-6d94-409b-806a-0bc6d04e51ae.jpeg`,
  'حامل كابل 25 ملم': `${IMG}/ec803cea-6d94-409b-806a-0bc6d04e51ae.jpeg`,
  'فوم علبة صغيرة': `${IMG}/9c361197-1357-4842-9906-9975fe025ff5.jpeg`,
  'فوم علبه صغيره': `${IMG}/9c361197-1357-4842-9906-9975fe025ff5.jpeg`,
  'فوم علبة دبل': `${IMG}/4e7b0ae4-3f7d-489d-81da-09c0c72ebd13.jpeg`,
  'فوم علبه دبل': `${IMG}/4e7b0ae4-3f7d-489d-81da-09c0c72ebd13.jpeg`,
  'فوم دبل': `${IMG}/4e7b0ae4-3f7d-489d-81da-09c0c72ebd13.jpeg`,
  'فوم': `${IMG}/9c361197-1357-4842-9906-9975fe025ff5.jpeg`,
  'بوري 4 انج 1 متر': `${IMG}/5f89c4ec-c4d5-4580-b7c6-c166796a6f7f.jpeg`,
  'بوري 4 انش 1 متر': `${IMG}/5f89c4ec-c4d5-4580-b7c6-c166796a6f7f.jpeg`,
  'بوري 3 انج 1 متر': `${IMG}/5f89c4ec-c4d5-4580-b7c6-c166796a6f7f.jpeg`,
  'بوري 3 انش 1 متر': `${IMG}/5f89c4ec-c4d5-4580-b7c6-c166796a6f7f.jpeg`,
  'بوري 2 انج 1 متر': `${IMG}/5f89c4ec-c4d5-4580-b7c6-c166796a6f7f.jpeg`,
  'بوري 2 انش 1 متر': `${IMG}/5f89c4ec-c4d5-4580-b7c6-c166796a6f7f.jpeg`,
  'بوري 4 انج': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري 4 انش': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري ٤ انج': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري 3 انج': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري 3 انش': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري ٣ انج': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري 2 انج': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري 2 انش': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'بوري ٢ انج': `${IMG}/6c364128-da2a-4b1b-ba6b-f686c36b1765.jpeg`,
  'توصالة 4 انج': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصاله 4 انج': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصالة 4 انش': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصالة 3 انج': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصاله 3 انج': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصالة 3 انش': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصالة 2 انج': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصاله 2 انج': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'توصالة 2 انش': `${IMG}/da1d4442-83bc-4883-b79a-82d83558b010.jpeg`,
  'عكس 4 انج': `${IMG}/6b39a51e-f409-43b6-a09b-2213df3c71d3.jpeg`,
  'عكس 4 انش': `${IMG}/6b39a51e-f409-43b6-a09b-2213df3c71d3.jpeg`,
  'عكس ٤ انج': `${IMG}/6b39a51e-f409-43b6-a09b-2213df3c71d3.jpeg`,
  'عكس 4': `${IMG}/6b39a51e-f409-43b6-a09b-2213df3c71d3.jpeg`,
  'عكس بوري 4 انج': `${IMG}/6b39a51e-f409-43b6-a09b-2213df3c71d3.jpeg`,
  'مساكة بوري 4 انج': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكة بوري 4 انش': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكة بوري 3 انج': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكة بوري 3 انش': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكة بوري 2 انج': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكة بوري 2 انش': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكة بوري': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكه بوري': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'مساكة بور': `${IMG}/b49c58a2-1909-4f78-82b4-5f801ae51dab.webp`,
  'سيركت عدد جوزه': `${IMG}/99bf6aed-9758-4e4c-b37d-38d9144ab728.jpeg`,
  'سيركت عدد جوزة': `${IMG}/99bf6aed-9758-4e4c-b37d-38d9144ab728.jpeg`,
  'سيركت عدد جوز': `${IMG}/99bf6aed-9758-4e4c-b37d-38d9144ab728.jpeg`,
  'سيركت جوزه': `${IMG}/99bf6aed-9758-4e4c-b37d-38d9144ab728.jpeg`,
  'سركت عدد جوزه': `${IMG}/99bf6aed-9758-4e4c-b37d-38d9144ab728.jpeg`,
  'سيركت': `${IMG}/99bf6aed-9758-4e4c-b37d-38d9144ab728.jpeg`,
  'بنل بلاستك': `${IMG}/31ec8204-0868-4994-9d88-71bf555fc0d8.jpeg`,
  'بنل بلاستيك': `${IMG}/31ec8204-0868-4994-9d88-71bf555fc0d8.jpeg`,
  'بنل بلاستك ابيض': `${IMG}/31ec8204-0868-4994-9d88-71bf555fc0d8.jpeg`,
  'بنل بلاستك ابيض باب': `${IMG}/31ec8204-0868-4994-9d88-71bf555fc0d8.jpeg`,
  'بنل': `${IMG}/31ec8204-0868-4994-9d88-71bf555fc0d8.jpeg`,
}

const AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' }

export function normalizeItemName(raw) {
  return String(raw || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => AR_DIGITS[d] || d)
    .replace(/\s+/g, ' ')
    .trim()
}

const BY_KEY = {}
const SEEN_URLS = new Set()

for (const [name, url] of Object.entries(SETUP_IMAGES)) {
  BY_KEY[normalizeItemName(name)] = url
}

/** Distinct products that share one photo — each stays its own quick-add choice. */
const SHARED_PHOTO_NAMES = [
  'بوري 4 انج',
  'بوري 3 انج',
  'بوري 2 انج',
  'توصالة 4 انج',
  'توصالة 3 انج',
  'توصالة 2 انج',
]

/** Names that already have a picture — offered as quick-add choices (one per picture). */
export const IMAGED_NAMES = Object.keys(SETUP_IMAGES).filter((name) => {
  const url = SETUP_IMAGES[name]
  if (SHARED_PHOTO_NAMES.includes(name)) return true
  if (SEEN_URLS.has(url)) return false
  SEEN_URLS.add(url)
  return true
})

/** The picture of one item, or '' when the item has none yet. */
export function setupImage(name) {
  return BY_KEY[normalizeItemName(name)] || ''
}
