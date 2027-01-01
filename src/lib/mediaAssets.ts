import type { StoreSettings } from '../types/store';

export const BRAND_IMAGES = {
  hero: '/src/assets/images/hero_botanical_showcase_1798812347778.jpg',
  herbal_medicine: '/src/assets/images/category_herbal_medicine_1798812347531.jpg',
  beauty_skincare: '/src/assets/images/category_beauty_skincare_1798812347868.jpg',
  perfumes_fragrances: '/src/assets/images/category_perfumes_fragrances_1798812346710.jpg',
  about: '/src/assets/images/about_brand_editorial_1798812349441.jpg',
  prod_herbal_tea: '/src/assets/images/prod_herbal_tea_tin_1798814578947.jpg',
  prod_black_soap: '/src/assets/images/prod_black_soap_jar_1798814577822.jpg',
  prod_shea_butter: '/src/assets/images/prod_shea_body_butter_1798814578418.jpg',
  prod_body_oil: '/src/assets/images/prod_botanical_body_oil_1798814578370.jpg',
  prod_perfume_oil: '/src/assets/images/prod_oud_perfume_oil_1798814578984.jpg',
  prod_herbal_capsules: '/src/assets/images/prod_herbal_capsules_bottle_1798814578387.jpg',
  hero_dew_foliage: '/src/assets/images/hero_dew_foliage_1798815303737.jpg',
  vessel_sunlight_shadow: '/src/assets/images/vessel_sunlight_shadow_1798815303147.jpg',
  editorial_stone_apothecary: '/src/assets/images/editorial_stone_apothecary_1798815306180.jpg',
  ritual_raw_ingredients: '/src/assets/images/ritual_raw_ingredients_1798815307104.jpg',
  texture_macro_leaf: '/src/assets/images/texture_macro_leaf_1798815305355.jpg',
} as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandName: 'TJ HERBS',
  announcementEnabled: true,
  announcementText: 'Nationwide delivery available across Nigeria · Direct WhatsApp support for order enquiries',
  heroHeadline: "Nature's Goodness. Beauty's Elegance. The TJ HERBS Experience.",
  heroSubtext:
    'Discover a thoughtfully curated world of herbal wellness, beauty essentials, and captivating fragrances.',
  heroImageUrl: BRAND_IMAGES.hero_dew_foliage,
  categoryImages: {
    herbal_medicine: BRAND_IMAGES.herbal_medicine,
    beauty_skincare: BRAND_IMAGES.beauty_skincare,
    perfumes_fragrances: BRAND_IMAGES.perfumes_fragrances,
  },
  aboutTitle: 'Rooted in Nature, Presented with Elegance',
  aboutBody:
    'TJ HERBS brings together herbal wellness preparations, thoughtfully selected beauty and skincare essentials, body oils, and fine fragrances under one refined online destination.\n\nEach product listing supports transparent size options, pricing, ingredients, usage guidance, and regulatory details managed directly by our team.\n\nAdministrators can update this section inside Admin Dashboard → Website Content with TJ HERBS’ verified company story and contact information.',
  aboutImageUrl: BRAND_IMAGES.editorial_stone_apothecary,
  whatsappNumber: '',
  contactEmail: '',
  contactPhone: '',
  businessAddress: '',
  businessHours: 'Monday – Saturday, 9:00 AM – 6:00 PM (WAT)',
  instagramUrl: '',
  facebookUrl: '',
  tiktokUrl: '',
  shippingPolicy:
    'Delivery options and fees are configured directly by TJ HERBS inside the Admin Dashboard based on your state and delivery zone. Estimated delivery timelines and pickup options are shown before order confirmation.\n\nAdministrators can edit this policy in Admin Dashboard → Settings.',
  returnsPolicy:
    'For hygiene and safety, opened herbal preparations, skincare products, and fragrances cannot be returned unless damaged in transit or dispatched incorrectly. Please contact TJ HERBS support within 48 hours of delivery with your order number.\n\nAdministrators can edit this policy in Admin Dashboard → Settings.',
  privacyPolicy:
    'TJ HERBS collects only the details needed to process your order, arrange delivery, provide customer support, and manage your optional account. Online payments are processed via Paystack when enabled and are never stored on our servers.\n\nAdministrators can edit this policy in Admin Dashboard → Settings.',
  termsPolicy:
    'Researched market suggestions display proposed Nigerian Naira pricing until approved and published by the TJ HERBS administrator. Herbal and wellness products are not presented as cures or treatments for any disease unless supported by official regulatory authorization.\n\nAdministrators can edit these terms in Admin Dashboard → Settings.',
  bankTransferInstructions:
    'To pay by bank transfer or confirm availability prior to Paystack activation, submit your order to receive a formal order number and contact TJ HERBS via WhatsApp.',
  analyticsConsentText:
    'We use essential storage for your shopping bag and optional anonymous shopping analytics (product views, add-to-cart, checkout steps) to improve your experience.',
};

export const NIGERIAN_STATES = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT - Abuja',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

export const FAQ_ITEMS = [
  {
    q: 'How do I choose the right size or packaging option?',
    a: 'Every product page displays available sizes, measurements, prices, and stock status. Select your preferred size option before adding the item to your bag.',
  },
  {
    q: 'Are proposed market prices final?',
    a: 'When TJ HERBS imports researched Nigerian-market products, proposed prices are flagged for administrator review and approval. Once confirmed by TJ HERBS, those listings reflect live selling prices.',
  },
  {
    q: 'Do I need an account to shop?',
    a: 'No. Guest checkout is supported so you can place an order quickly. Creating an account lets you save delivery addresses, sync your wishlist, and view full order history.',
  },
  {
    q: 'How are online payments verified?',
    a: 'Paystack transactions are verified strictly on our backend server using official verification APIs and HMAC-SHA512 webhook signatures. Orders are never marked paid from a browser redirect alone.',
  },
  {
    q: 'Can I enquire about a product on WhatsApp?',
    a: 'Yes. Every product page and the floating support button allow you to share the exact product name and chosen size with TJ HERBS via WhatsApp.',
  },
  {
    q: 'Are medical cure claims made for herbal products?',
    a: 'No. TJ HERBS never publishes unsupported medical or disease-treatment claims. Verified ingredients, directions, precautions, and regulatory numbers are added only after admin confirmation.',
  },
];
