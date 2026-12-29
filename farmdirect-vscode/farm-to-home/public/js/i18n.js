/**
 * Multilingual support for FarmDirect covering English + all 22 Scheduled Languages of India.
 */

export const INDIAN_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as', label: 'অসমীয়া (Assamese)' },
  { code: 'ur', label: 'اردو (Urdu)' },
  { code: 'mai', label: 'मैथिली (Maithili)' },
  { code: 'sa', label: 'संस्कृतम् (Sanskrit)' },
  { code: 'kok', label: 'कोंकणी (Konkani)' },
  { code: 'ne', label: 'नेपाली (Nepali)' },
  { code: 'doi', label: 'डोगरी (Dogri)' },
  { code: 'mni', label: 'মৈতৈলোন্ (Manipuri)' },
  { code: 'brx', label: 'बड़ो (Bodo)' },
  { code: 'sat', label: 'ᱥᱟᱱᱛᱟᱲᱤ (Santali)' },
  { code: 'ks', label: 'कॉशुर / کٲشُر (Kashmiri)' },
  { code: 'sd', label: 'سنڌي / सिन्धी (Sindhi)' }
];

const EN = {
  brandSub: 'Farm to Home',
  landingTitle: 'Fresh Harvest, Direct From Farm to Home',
  landingSubtitle:
    'Direct communication between farmers and customers across India — no middlemen, fair farmer pricing, and dawn-fresh delivery.',
  farmer: 'Farmer',
  customer: 'Customer',
  farmerCardDesc:
    'List your produce, set your own prices, manage stock, fulfill orders, and chat directly with buyers.',
  customerCardDesc:
    'Discover nearby farms across India, chat directly with farmers, and schedule home delivery or pickup.',
  farmerSignIn: 'Farmer Sign In →',
  customerSignIn: 'Customer Sign In →',
  navDiscover: 'Discover Farms',
  navChat: 'Direct Chat',
  navOrders: 'My Orders',
  navFarmer: 'Farmer Dashboard',
  basket: 'Basket',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  mobileFarms: 'Farms',
  mobileChat: 'Chat',
  mobileOrders: 'Orders',
  mobileFarm: 'Farm',
  heroEyebrow: '🌱 Direct from local farmers · Zero middlemen',
  heroHeading: 'Talk directly to nearby growers & get dawn-harvested produce at home.',
  heroSub:
    "Ask farmers about today's harvest, reserve your farm pickup or doorstep delivery slot, and pay securely online or on delivery.",
  searchPlaceholder: 'Search tomatoes, A2 milk, mangoes, or farm name...',
  searchFresh: 'Search Fresh',
  allDistances: 'All distances',
  chatFarmer: '💬 Chat Farmer',
  visitStorefront: 'Visit Storefront',
  createAccount: 'Create Account',
  password: 'Password',
  mailId: 'Mail ID',
  chooseLocation: 'Choose Your Location (All India)',
  useGps: '📍 Use My Current GPS Location',
  notServicingTitle: '🚫 We are not servicing in this area',
  notServicingSub: 'FarmDirect currently serves locations across India only.',
  chooseIndiaLoc: 'Choose Location in India',
  language: 'Language'
};

const TRANSLATIONS = {
  en: EN,
  ta: {
    brandSub: 'பண்ணையிலிருந்து வீட்டிற்கு',
    landingTitle: 'புதிய அறுவடை, பண்ணையிலிருந்து நேரடியாக வீட்டிற்கு',
    landingSubtitle:
      'இந்தியா முழுவதும் விவசாயிகளுக்கும் வாடிக்கையாளர்களுக்கும் நேரடித் தொடர்பு — இடைத்தரகர்கள் இல்லை, நியாயமான விலை.',
    farmer: 'விவசாயி (Farmer)',
    customer: 'வாடிக்கையாளர் (Customer)',
    farmerCardDesc:
      'உங்கள் விளைபொருட்களைச் சேர்க்கவும், விலையை நீங்களே நிர்ணயிக்கவும், ஆர்டர்களை நிர்வகிக்கவும், வாங்குபவர்களுடன் நேரடியாகப் பேசவும்.',
    customerCardDesc:
      'அருகிலுள்ள பண்ணைகளைக் கண்டறியவும், விவசாயிகளுடன் நேரடியாகப் பேசவும், வீட்டு விநியோகம் அல்லது பண்ணை பிக்அப் பதிவு செய்யவும்.',
    farmerSignIn: 'விவசாயி உள்நுழைவு →',
    customerSignIn: 'வாடிக்கையாளர் உள்நுழைவு →',
    navDiscover: 'பண்ணைகள்',
    navChat: 'நேரடி உரையாடல்',
    navOrders: 'என் ஆர்டர்கள்',
    navFarmer: 'விவசாயி டாஷ்போர்டு',
    basket: 'கூடை',
    signIn: 'உள்நுழைக',
    signOut: 'வெளியேறு',
    mobileFarms: 'பண்ணைகள்',
    mobileChat: 'உரையாடல்',
    mobileOrders: 'ஆர்டர்கள்',
    mobileFarm: 'பண்ணை',
    heroEyebrow: '🌱 உள்ளூர் விவசாயிகளிடமிருந்து நேரடியாக · இடைத்தரகர் இல்லை',
    heroHeading: 'அருகிலுள்ள விவசாயிகளுடன் நேரடியாகப் பேசி புதிய விளைபொருட்களைப் பெறுங்கள்.',
    heroSub:
      'இன்றைய அறுவடை குறித்து விவசாயிகளிடம் கேளுங்கள், டெலிவரி அல்லது பிக்அப் நேரத்தைத் தேர்ந்தெடுங்கள்.',
    searchPlaceholder: 'தக்காளி, A2 பால், மாம்பழம் அல்லது பண்ணை பெயரைத் தேடுங்கள்...',
    searchFresh: 'தேடுங்கள்',
    allDistances: 'அனைத்து தூரங்களும்',
    chatFarmer: '💬 விவசாயியுடன் பேசு',
    visitStorefront: 'கடையைப் பார்',
    createAccount: 'புதிய கணக்கு',
    password: 'கடவுச்சொல்',
    mailId: 'மின்னஞ்சல் ID',
    chooseLocation: 'உங்கள் இடத்தைத் தேர்ந்தெடுக்கவும் (இந்தியா முழுவதும்)',
    useGps: '📍 எனது தற்போதைய GPS இடத்தைப் பயன்படுத்து',
    notServicingTitle: '🚫 இந்தப் பகுதியில் எங்கள் சேவை இல்லை',
    notServicingSub: 'FarmDirect தற்போது இந்தியா முழுவதும் மட்டுமே சேவை வழங்குகிறது.',
    chooseIndiaLoc: 'இந்தியாவில் இடத்தைத் தேர்ந்தெடுக்கவும்',
    language: 'மொழி'
  },
  hi: {
    brandSub: 'खेत से सीधे घर तक',
    landingTitle: 'ताज़ा फसल, सीधे खेत से आपके घर तक',
    landingSubtitle:
      'पूरे भारत में किसानों और ग्राहकों के बीच सीधा संवाद — कोई बिचौलिया नहीं, किसान द्वारा तय उचित दाम।',
    farmer: 'किसान (Farmer)',
    customer: 'ग्राहक (Customer)',
    farmerCardDesc:
      'अपनी उपज जोड़ें, खुद कीमत तय करें, स्टॉक और ऑर्डर संभालें, और खरीदारों से सीधे चैट करें।',
    customerCardDesc:
      'भारत भर में नजदीकी खेत खोजें, किसानों से सीधे बात करें और होम डिलीवरी या पिकअप शेड्यूल करें।',
    farmerSignIn: 'किसान लॉगिन →',
    customerSignIn: 'ग्राहक लॉगिन →',
    navDiscover: 'खेत खोजें',
    navChat: 'सीधी चैट',
    navOrders: 'मेरे ऑर्डर',
    navFarmer: 'किसान डैशबोर्ड',
    basket: 'टोकरी',
    signIn: 'लॉगिन',
    signOut: 'लॉगआउट',
    mobileFarms: 'खेत',
    mobileChat: 'चैट',
    mobileOrders: 'ऑर्डर',
    mobileFarm: 'फार्म',
    heroEyebrow: '🌱 स्थानीय किसानों से सीधे · कोई बिचौलिया नहीं',
    heroHeading: 'नजदीकी किसानों से सीधे बात करें और सुबह की ताज़ा उपज घर पाएं।',
    heroSub: 'आज की फसल के बारे में पूछें, डिलीवरी या पिकअप स्लॉट चुनें और सुरक्षित भुगतान करें।',
    searchPlaceholder: 'टमाटर, A2 दूध, आम या खेत का नाम खोजें...',
    searchFresh: 'ताज़ा खोजें',
    allDistances: 'सभी दूरियाँ',
    chatFarmer: '💬 किसान से चैट करें',
    visitStorefront: 'दुकान देखें',
    createAccount: 'नया खाता बनाएं',
    password: 'पासवर्ड',
    mailId: 'ईमेल आईडी',
    chooseLocation: 'अपना स्थान चुनें (पूरा भारत)',
    useGps: '📍 मेरी वर्तमान GPS लोकेशन उपयोग करें',
    notServicingTitle: '🚫 हम इस क्षेत्र में सेवा नहीं दे रहे हैं',
    notServicingSub: 'FarmDirect वर्तमान में केवल भारत के भीतर सेवा प्रदान करता है।',
    chooseIndiaLoc: 'भारत में स्थान चुनें',
    language: 'भाषा'
  },
  te: {
    brandSub: 'పొలం నుండి ఇంటికి',
    landingTitle: 'తాజా పంట, పొలం నుండి నేరుగా ఇంటికి',
    landingSubtitle: 'భారతదేశం అంతటా రైతులు మరియు వినియోగదారుల మధ్య ప్రత్యక్ష సంభాషణ — మధ్యవర్తులు లేరు.',
    farmer: 'రైతు (Farmer)',
    customer: 'వినియోగదారుడు (Customer)',
    farmerCardDesc: 'మీ పంటను జోడించండి, ధర మీరే నిర్ణయించండి, ఆర్డర్లను నిర్వహించండి.',
    customerCardDesc: 'సమీప పొలాలను కనుగొనండి, రైతులతో నేరుగా చాట్ చేయండి, డెలివరీ షెడ్యూల్ చేయండి.',
    farmerSignIn: 'రైతు సైన్ ఇన్ →',
    customerSignIn: 'కస్టమర్ సైన్ ఇన్ →',
    navDiscover: 'పొలాలు',
    navChat: 'ప్రత్యక్ష చాట్',
    navOrders: 'నా ఆర్డర్లు',
    navFarmer: 'రైతు డాష్‌బోర్డ్',
    basket: 'బుట్ట',
    signIn: 'సైన్ ఇన్',
    signOut: 'సైన్ అవుట్',
    searchFresh: 'వెతకండి',
    allDistances: 'అన్ని దూరాలు',
    chatFarmer: '💬 రైతుతో చాట్',
    visitStorefront: 'స్టోర్ చూడండి',
    chooseLocation: 'మీ ప్రాంతాన్ని ఎంచుకోండి (భారతదేశం)',
    useGps: '📍 ప్రస్తుత GPS లొకేషన్ ఉపయోగించండి',
    notServicingTitle: '🚫 ఈ ప్రాంతంలో మా సేవ లేదు',
    notServicingSub: 'FarmDirect ప్రస్తుతం భారతదేశంలో మాత్రమే సేవలు అందిస్తోంది.'
  },
  kn: {
    brandSub: 'ಹೊಲದಿಂದ ಮನೆಗೆ',
    landingTitle: 'ತಾಜಾ ಬೆಳೆ, ಹೊಲದಿಂದ ನೇರವಾಗಿ ಮನೆಗೆ',
    landingSubtitle: 'ಭಾರತದಾದ್ಯಂತ ರೈತರು ಮತ್ತು ಗ್ರಾಹಕರ ನಡುವೆ ನೇರ ಸಂಪರ್ಕ — ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದೆ ನ್ಯಾಯಯುತ ಬೆಲೆ.',
    farmer: 'ರೈತ (Farmer)',
    customer: 'ಗ್ರಾಹಕ (Customer)',
    farmerCardDesc: 'ನಿಮ್ಮ ಬೆಳೆಯನ್ನು ಸೇರಿಸಿ, ಬೆಲೆಯನ್ನು ನೀವೇ ನಿಗದಿಪಡಿಸಿ ಮತ್ತು ಖರೀದಿದಾರರೊಂದಿಗೆ ನೇರವಾಗಿ ಮಾತನಾಡಿ.',
    customerCardDesc: 'ಹತ್ತಿರದ ತೋಟಗಳನ್ನು ಹುಡುಕಿ, ರೈತರೊಂದಿಗೆ ಚಾಟ್ ಮಾಡಿ ಮತ್ತು ಡೆಲಿವರಿ ಅಥವಾ ಪಿಕಪ್ ಬುಕ್ ಮಾಡಿ.',
    farmerSignIn: 'ರೈತ ಸೈನ್ ಇನ್ →',
    customerSignIn: 'ಗ್ರಾಹಕ ಸೈನ್ ಇನ್ →',
    navDiscover: 'ತೋಟಗಳು',
    navChat: 'ನೇರ ಚಾಟ್',
    navOrders: 'ನನ್ನ ಆರ್ಡರ್‌ಗಳು',
    navFarmer: 'ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    basket: 'ಬುಟ್ಟಿ',
    signIn: 'ಸೈನ್ ಇನ್',
    signOut: 'ಸೈನ್ ಔಟ್',
    searchFresh: 'ಹುಡುಕಿ',
    allDistances: 'ಎಲ್ಲಾ ದೂರಗಳು',
    chatFarmer: '💬 ರೈತರೊಂದಿಗೆ ಚಾಟ್',
    visitStorefront: 'ಅಂಗಡಿ ನೋಡಿ',
    chooseLocation: 'ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ (ಭಾರತ)',
    useGps: '📍 ನನ್ನ ಪ್ರಸ್ತುತ GPS ಸ್ಥಳ ಬಳಸಿ',
    notServicingTitle: '🚫 ಈ ಪ್ರದೇಶದಲ್ಲಿ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ',
    notServicingSub: 'FarmDirect ಪ್ರಸ್ತುತ ಭಾರತದೊಳಗೆ ಮಾತ್ರ ಸೇವೆ ನೀಡುತ್ತದೆ.'
  },
  ml: {
    brandSub: 'കൃഷിയിടത്തിൽ നിന്ന് വീട്ടിലേക്ക്',
    landingTitle: 'പുതിയ വിളവ്, കൃഷിയിടത്തിൽ നിന്ന് നേരിട്ട് വീട്ടിലേക്ക്',
    landingSubtitle: 'ഇന്ത്യയിലുടനീളം കർഷകരും ഉപഭോക്താക്കളും തമ്മിൽ നേരിട്ടുള്ള ആശയവിനിമയം — ഇടനിലക്കാരില്ല.',
    farmer: 'കർഷകൻ (Farmer)',
    customer: 'ഉപഭോക്താവ് (Customer)',
    farmerSignIn: 'കർഷകൻ ലോഗിൻ →',
    customerSignIn: 'ഉപഭോക്താവ് ലോഗിൻ →',
    navDiscover: 'കൃഷിയിടങ്ങൾ',
    navChat: 'നേരിട്ടുള്ള ചാറ്റ്',
    navOrders: 'എന്റെ ഓർഡറുകൾ',
    navFarmer: 'കർഷക ഡാഷ്ബോർഡ്',
    basket: 'കൊട്ട',
    signIn: 'ലോഗിൻ',
    signOut: 'ലോഗൗട്ട്',
    notServicingTitle: '🚫 ഈ പ്രദേശത്ത് സേവനം ലഭ്യമല്ല'
  },
  mr: {
    brandSub: 'शेतातून थेट घरी',
    landingTitle: 'ताजे पीक, शेतातून थेट तुमच्या घरी',
    landingSubtitle: 'संपूर्ण भारतात शेतकरी आणि ग्राहकांमध्ये थेट संवाद — कोणतेही मध्यस्थ नाहीत.',
    farmer: 'शेतकरी (Farmer)',
    customer: 'ग्राहक (Customer)',
    farmerSignIn: 'शेतकरी लॉगिन →',
    customerSignIn: 'ग्राहक लॉगिन →',
    navDiscover: 'शेत शोधा',
    navChat: 'थेट चॅट',
    navOrders: 'माझ्या ऑर्डर',
    navFarmer: 'शेतकरी डॅशबोर्ड',
    basket: 'टोपली',
    signIn: 'लॉगिन',
    signOut: 'लॉगआउट',
    notServicingTitle: '🚫 या भागात आमची सेवा उपलब्ध नाही'
  },
  bn: {
    brandSub: 'খামার থেকে সরাসরি বাড়িতে',
    landingTitle: 'টাটকা ফসল, খামার থেকে সরাসরি আপনার বাড়িতে',
    landingSubtitle: 'সারা ভারতে কৃষক ও ক্রেতার মধ্যে সরাসরি যোগাযোগ — কোনো মধ্যস্বত্বভোগী নেই।',
    farmer: 'কৃষক (Farmer)',
    customer: 'ক্রেতা (Customer)',
    farmerSignIn: 'কৃষক সাইন ইন →',
    customerSignIn: 'ক্রেতা সাইন ইন →',
    navDiscover: 'খামার খুঁজুন',
    navChat: 'সরাসরি চ্যাট',
    navOrders: 'আমার অর্ডার',
    navFarmer: 'কৃষক ড্যাশবোর্ড',
    basket: 'ঝুড়ি',
    signIn: 'সাইন ইন',
    signOut: 'সাইন আউট',
    notServicingTitle: '🚫 এই এলাকায় আমাদের পরিষেবা নেই'
  },
  gu: {
    brandSub: 'ખેતરથી સીધું ઘરે',
    landingTitle: 'તાજો પાક, ખેતરથી સીધો તમારા ઘરે',
    landingSubtitle: 'સમગ્ર ભારતમાં ખેડૂતો અને ગ્રાહકો વચ્ચે સીધો સંપર્ક — કોઈ વચેટિયા નહીં.',
    farmer: 'ખેડૂત (Farmer)',
    customer: 'ગ્રાહક (Customer)',
    farmerSignIn: 'ખેડૂત લોગિન →',
    customerSignIn: 'ગ્રાહક લોગિન →',
    navDiscover: 'ખેતરો શોધો',
    navChat: 'સીધી ચેટ',
    navOrders: 'મારા ઓર્ડર',
    navFarmer: 'ખેડૂત ડેશબોર્ડ',
    basket: 'ટોપલી',
    signIn: 'લોગિન',
    signOut: 'લોગઆઉટ',
    notServicingTitle: '🚫 આ વિસ્તારમાં અમારી સેવા ઉપલબ્ધ નથી'
  },
  pa: {
    brandSub: 'ਖੇਤ ਤੋਂ ਸਿੱਧਾ ਘਰ',
    landingTitle: 'ਤਾਜ਼ੀ ਫ਼ਸਲ, ਖੇਤ ਤੋਂ ਸਿੱਧਾ ਤੁਹਾਡੇ ਘਰ',
    landingSubtitle: 'ਪੂਰੇ ਭਾਰਤ ਵਿੱਚ ਕਿਸਾਨਾਂ ਅਤੇ ਗਾਹਕਾਂ ਵਿਚਕਾਰ ਸਿੱਧਾ ਸੰਪਰਕ — ਕੋਈ ਵਿਚੋਲਾ ਨਹੀਂ।',
    farmer: 'ਕਿਸਾਨ (Farmer)',
    customer: 'ਗਾਹਕ (Customer)',
    farmerSignIn: 'ਕਿਸਾਨ ਲੌਗਇਨ →',
    customerSignIn: 'ਗਾਹਕ ਲੌਗਇਨ →',
    navDiscover: 'ਖੇਤ ਲੱਭੋ',
    navChat: 'ਸਿੱਧੀ ਗੱਲਬਾਤ',
    navOrders: 'ਮੇਰੇ ਆਰਡਰ',
    navFarmer: 'ਕਿਸਾਨ ਡੈਸ਼ਬੋਰਡ',
    basket: 'ਟੋਕਰੀ',
    signIn: 'ਲੌਗਇਨ',
    signOut: 'ਲੌਗਆਉਟ',
    notServicingTitle: '🚫 ਅਸੀਂ ਇਸ ਖੇਤਰ ਵਿੱਚ ਸੇਵਾ ਨਹੀਂ ਦੇ ਰਹੇ'
  },
  or: {
    brandSub: 'କ୍ଷେତରୁ ସିଧା ଘରକୁ',
    landingTitle: 'ତାଜା ଫସଲ, କ୍ଷେତରୁ ସିଧାସଳଖ ଘରକୁ',
    farmer: 'କୃଷକ (Farmer)',
    customer: 'ଗ୍ରାହକ (Customer)',
    farmerSignIn: 'କୃଷକ ସାଇନ୍ ଇନ୍ →',
    customerSignIn: 'ଗ୍ରାହକ ସାଇନ୍ ଇନ୍ →',
    navDiscover: 'ଫାର୍ମ ଖୋଜନ୍ତୁ',
    navChat: 'ସିଧା ଚାଟ୍',
    navOrders: 'ମୋ ଅର୍ଡର',
    navFarmer: 'କୃଷକ ଡ୍ୟାଶବୋର୍ଡ',
    basket: 'ଝୁଡ଼ି',
    signIn: 'ସାଇନ୍ ଇନ୍',
    signOut: 'ସାଇନ୍ ଆଉଟ୍',
    notServicingTitle: '🚫 ଏହି ଅଞ୍ଚଳରେ ଆମର ସେବା ନାହିଁ'
  },
  as: {
    brandSub: 'খেতিপথাৰৰ পৰা পোনে পোনে ঘৰলৈ',
    landingTitle: 'সতেজ শস্য, খেতিপথাৰৰ পৰা পোনে পোনে ঘৰলৈ',
    farmer: 'কৃষক (Farmer)',
    customer: 'গ্ৰাহক (Customer)',
    farmerSignIn: 'কৃষক ছাইন ইন →',
    customerSignIn: 'গ্ৰাহক ছাইন ইন →',
    navDiscover: 'ফাৰ্ম বিচাৰক',
    navChat: 'পোনপটীয়া বাৰ্তা',
    navOrders: 'মোৰ অৰ্ডাৰ',
    navFarmer: 'কৃষক ডেশ্বব’ৰ্ড',
    basket: 'খৰাহি',
    signIn: 'ছাইন ইন',
    signOut: 'ছাইন আউট',
    notServicingTitle: '🚫 এই অঞ্চলত আমাৰ সেৱা উপলব্ধ নহয়'
  },
  ur: {
    brandSub: 'کھیت سے براہِ راست گھر تک',
    landingTitle: 'تازہ فصل، کھیت سے براہِ راست آپ کے گھر',
    farmer: 'کسان (Farmer)',
    customer: 'گاہک (Customer)',
    farmerSignIn: 'کسان سائن ان →',
    customerSignIn: 'گاہک سائن ان →',
    navDiscover: 'فارمز تلاش کریں',
    navChat: 'براہِ راست چیٹ',
    navOrders: 'میرے آرڈرز',
    navFarmer: 'کسان ڈیش بورڈ',
    basket: 'ٹوکری',
    signIn: 'سائن ان',
    signOut: 'سائن آؤٹ',
    notServicingTitle: '🚫 ہم اس علاقے میں سروس فراہم نہیں کر رہے'
  },
  mai: {
    brandSub: 'खेत सँ सोझ घर धरि',
    landingTitle: 'ताजा फसल, खेत सँ सोझ अहाँक घर धरि',
    farmer: 'किसान (Farmer)',
    customer: 'ग्राहक (Customer)',
    farmerSignIn: 'किसान लॉगिन →',
    customerSignIn: 'ग्राहक लॉगिन →'
  },
  sa: {
    brandSub: 'क्षेत्रात् गृहं प्रति',
    landingTitle: 'नवीनं सस्यम्, क्षेत्रात् साक्षात् गृहं प्रति',
    farmer: 'कृषकः (Farmer)',
    customer: 'ग्राहकः (Customer)',
    farmerSignIn: 'कृषकः प्रवेशः →',
    customerSignIn: 'ग्राहकः प्रवेशः →'
  },
  kok: {
    brandSub: 'शेतांतल्यान सरळ घरांत',
    landingTitle: 'ताजें पीक, शेतांतल्यान सरळ तुमच्या घरांत',
    farmer: 'शेतकरी (Farmer)',
    customer: 'ग्राहक (Customer)',
    farmerSignIn: 'शेतकरी लॉगिन →',
    customerSignIn: 'ग्राहक लॉगिन →'
  },
  ne: {
    brandSub: 'खेतबाट सिधै घरमा',
    landingTitle: 'ताजा बाली, खेतबाट सिधै तपाईंको घरमा',
    farmer: 'किसान (Farmer)',
    customer: 'ग्राहक (Customer)',
    farmerSignIn: 'किसान लगइन →',
    customerSignIn: 'ग्राहक लगइन →'
  },
  doi: {
    brandSub: 'खेतै थमां सिद्धा घर',
    landingTitle: 'ताज़ा फसल, खेतै थमां सिद्धा तुंʼदे घर',
    farmer: 'करसान (Farmer)',
    customer: 'ग्राहक (Customer)',
    farmerSignIn: 'करसान लॉगइन →',
    customerSignIn: 'ग्राहक लॉगइन →'
  },
  mni: {
    brandSub: 'লৌবুক্তগী হকথেংননা য়ুমদা',
    landingTitle: 'অহিংবা মহৈ-মরোং, লৌবুক্তগী য়ুমদা',
    farmer: 'লৌমী (Farmer)',
    customer: 'লৈবা মী (Customer)',
    farmerSignIn: 'লৌমী লোগিন →',
    customerSignIn: 'কষ্টমর লোগিন →'
  },
  brx: {
    brandSub: 'आबादनिफ्राय थोंजों न’सिम',
    landingTitle: 'गोदान फसल, आबादनिफ्राय थोंजों न’सिम',
    farmer: 'आबादारी (Farmer)',
    customer: 'बायग्रा (Customer)',
    farmerSignIn: 'आबादारी लगिन →',
    customerSignIn: 'बायग्रा लगिन →'
  },
  sat: {
    brandSub: 'ᱠᱷᱮᱛ ᱠᱷᱚᱱ ᱥᱚᱡᱷᱮ ᱚᱲᱟᱜ',
    landingTitle: 'ᱱᱟᱣᱟ ᱪᱟᱥ, ᱠᱷᱮᱛ ᱠᱷᱚᱱ ᱥᱚᱡᱷᱮ ᱚᱲᱟᱜ ᱛᱮ',
    farmer: 'ᱪᱟᱹᱥᱤ (Farmer)',
    customer: 'ᱠᱤᱨᱤᱧᱤᱡ (Customer)',
    farmerSignIn: 'ᱪᱟᱹᱥᱤ ᱞᱚᱜᱤᱱ →',
    customerSignIn: 'ᱠᱤᱨᱤᱧᱤᱡ ᱞᱚᱜᱤᱱ →'
  },
  ks: {
    brandSub: 'ज़मीन प्यठ सीधा घर',
    landingTitle: 'ताज़ा फ़सल, ज़मीन प्यठ सीधा तौहन्दि घर',
    farmer: 'ज़मींदार (Farmer)',
    customer: 'ग्राहक (Customer)',
    farmerSignIn: 'ज़मींदार लॉगिन →',
    customerSignIn: 'ग्राहक लॉगिन →'
  },
  sd: {
    brandSub: 'ٻنيءَ کان سڌو گهر تائين',
    landingTitle: 'تازو فصل، ٻنيءَ کان سڌو توهان جي گهر',
    farmer: 'هاري (Farmer)',
    customer: 'گراهڪ (Customer)',
    farmerSignIn: 'هاري سائن ان →',
    customerSignIn: 'گراهڪ سائن ان →'
  }
};

const LANG_KEY = 'farmdirect_lang_v1';

export function getSavedLanguage() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved && INDIAN_LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function saveLanguage(code) {
  if (!INDIAN_LANGUAGES.some((l) => l.code === code)) return 'en';
  try {
    localStorage.setItem(LANG_KEY, code);
  } catch {
    // ignore storage errors
  }
  document.documentElement.lang = code;
  return code;
}

export function t(key, lang = getSavedLanguage()) {
  const dict = TRANSLATIONS[lang] || EN;
  return dict[key] || EN[key] || key;
}

export function renderLanguageOptionsHtml(selectedLang) {
  return INDIAN_LANGUAGES.map(
    (l) =>
      `<option value="${l.code}" ${l.code === selectedLang ? 'selected' : ''}>🌐 ${l.label}</option>`
  ).join('');
}
