import { TRANSLATIONS } from './translations.js';
import { UI_PHRASE_TRANSLATIONS } from './uiPhraseTranslations.js';
import { SITE_PHRASE_TRANSLATIONS } from './siteTranslations.js';

/**
 * Additional Checkout, Ticket Pass, Placeholder, and Accessible Label Translations
 */
const EXTRA_PHRASE_TRANSLATIONS = {
  'Electronic Pass Not Found': {
    hi: 'इलेक्ट्रॉनिक पास नहीं मिला', bn: 'ইলেকট্রনিক পাস পাওয়া যায়নি', te: 'డిజిటల్ పాస్ కనుగొనబడలేదు', mr: 'डिजिटल पास सापडला नाही', ta: 'மின்னணு பாஸ் கிடைக்கவில்லை',
    fr: 'Passe électronique introuvable', es: 'Pase electrónico no encontrado', de: 'Elektronischer Pass nicht gefunden', ja: '電子パスが見つかりません',
  },
  'Ticket not available. Payment must be completed before accessing your digital ticket.': {
    hi: 'टिकट उपलब्ध नहीं है। डिजिटल टिकट देखने के लिए भुगतान पूरा करना आवश्यक है।', bn: 'টিকিট উপলব্ধ নয়। ডিজিটাল টিকিট দেখতে পেমেন্ট সম্পন্ন করুন।', te: 'టికెట్ అందుబాటులో లేదు. డిజిటల్ టికెట్ పొందడానికి చెల్లింపు పూర్తి చేయాలి.', mr: 'तिकीट उपलब्ध नाही. डिजिटल तिकीट पाहण्यासाठी पेमेंट पूर्ण करणे आवश्यक आहे.', ta: 'டிக்கெட் கிடைக்கவில்லை. கட்டணம் செலுத்திய பிறகே டிஜிட்டல் டிக்கெட்டைப் பெற முடியும்.',
    fr: 'Billet indisponible. Le paiement doit être finalisé pour accéder au billet.', es: 'Boleto no disponible. Completa el pago antes de acceder al pase digital.', de: 'Ticket nicht verfügbar. Die Zahlung muss zuerst abgeschlossen werden.', ja: 'チケットは利用できません。デジタルチケットを表示するには支払いを完了する必要があります。',
  },
  'QR ticket is being generated. Please refresh in a moment.': {
    hi: 'QR टिकट बनाया जा रहा है। कृपया कुछ क्षण बाद रीफ्रेश करें।', bn: 'QR টিকিট তৈরি হচ্ছে। অনুগ্রহ করে কিছুক্ষণ পর রিফ্রেশ করুন।', te: 'QR టికెట్ రూపొందించబడుతోంది. దయచేసి కాసేపటి తర్వాత రిఫ్రెష్ చేయండి.', mr: 'QR तिकीट तयार होत आहे. कृपया काही क्षणांनी रीफ्रेश करा.', ta: 'QR டிக்கெட் உருவாக்கப்படுகிறது. சிறிது நேரம் கழித்துப் புதுப்பிக்கவும்.',
    fr: 'Génération du billet QR en cours. Actualisez dans un instant.', es: 'Generando pase QR. Actualiza en un momento.', de: 'QR-Ticket wird erstellt. Bitte gleich aktualisieren.', ja: 'QRチケットを作成中です。しばらくしてから再読み込みしてください。',
  },
  'QR Code Not Generated': {
    hi: 'QR कोड उपलब्ध नहीं', bn: 'QR কোড তৈরি হয়নি', te: 'QR కోడ్ రూపొందించబడలేదు', mr: 'QR कोड तयार नाही', ta: 'QR குறியீடு இல்லை',
    fr: 'Code QR non généré', es: 'Código QR no generado', de: 'QR-Code nicht erstellt', ja: 'QRコード未生成',
  },
  'Registered Visitor': {
    hi: 'पंजीकृत आगंतुक', bn: 'নিবন্ধিত দর্শনার্থী', te: 'నమోదిత సందర్శకుడు', mr: 'नोंदणीकृत पर्यटक', ta: 'பதிவு செய்த பார்வையாளர்',
    fr: 'Visiteur enregistré', es: 'Visitante registrado', de: 'Registrierter Besucher', ja: '登録済み訪問者',
  },
  'Not Provided': {
    hi: 'उपलब्ध नहीं', bn: 'প্রদান করা হয়নি', te: 'ఇవ్వబడలేదు', mr: 'दिलेले नाही', ta: 'வழங்கப்படவில்லை',
    fr: 'Non fourni', es: 'No proporcionado', de: 'Nicht angegeben', ja: '未登録',
  },
  'Confirmation Unavailable': {
    hi: 'पुष्टिकरण उपलब्ध नहीं', bn: 'নিশ্চিতকরণ উপলব্ধ নয়', te: 'నిర్ధారణ అందుబాటులో లేదు', mr: 'पुष्टीकरण उपलब्ध नाही', ta: 'உறுதிப்படுத்தல் கிடைக்கவில்லை',
    fr: 'Confirmation indisponible', es: 'Confirmación no disponible', de: 'Bestätigung nicht verfügbar', ja: '予約確認情報を読み込めません',
  },
  'Reservation Unavailable': {
    hi: 'आरक्षण उपलब्ध नहीं', bn: 'বুকিং উপলব্ধ নয়', te: 'రిజర్వేషన్ అందుబాటులో లేదు', mr: 'आरक्षण उपलब्ध नाही', ta: 'முன்பதிவு கிடைக்கவில்லை',
    fr: 'Réservation indisponible', es: 'Reserva no disponible', de: 'Reservierung nicht verfügbar', ja: '予約情報を取得できません',
  },
  'Payment Verification Pending': {
    hi: 'भुगतान सत्यापन लंबित', bn: 'পেমেন্ট যাচাই বাকি', te: 'చెల్లింపు ధృవీకరణ పెండింగ్‌లో ఉంది', mr: 'पेमेंट पडताळणी प्रलंबित', ta: 'கட்டணச் சரிபார்ப்பு நிலுவையில்',
    fr: 'Vérification du paiement en attente', es: 'Verificación de pago pendiente', de: 'Zahlungsprüfung ausstehend', ja: '支払い確認待ち',
  },
  'Your booking reservation is created, but payment verification is still in progress.': {
    hi: 'आपका आरक्षण बन गया है, लेकिन भुगतान सत्यापन अभी प्रक्रिया में है।', bn: 'আপনার বুকিং তৈরি হয়েছে, তবে পেমেন্ট যাচাই এখনো চলছে।', te: 'మీ బుకింగ్ సృష్టించబడింది, కానీ చెల్లింపు ధృవీకరణ ఇంకా కొనసాగుతోంది.', mr: 'तुमचे आरक्षण तयार झाले आहे, परंतु पेमेंट पडताळणी सुरू आहे.', ta: 'முன்பதிவு உருவாக்கப்பட்டது; கட்டணச் சரிபார்ப்பு தொடர்ந்து நடைபெறுகிறது.',
    fr: 'Votre réservation est créée, mais la vérification du paiement est en cours.', es: 'Tu reserva está creada, pero la verificación del pago sigue en curso.', de: 'Ihre Reservierung wurde angelegt, aber die Zahlungsprüfung läuft noch.', ja: '予約は作成されましたが、決済確認がまだ完了していません。',
  },
  "What's happening:": {
    hi: 'क्या हो रहा है:', bn: 'বর্তমান অবস্থা:', te: 'ఏమి జరుగుతోంది:', mr: 'सध्याची स्थिती:', ta: 'தற்போதைய நிலை:',
    fr: 'Que se passe-t-il :', es: 'Qué está ocurriendo:', de: 'Aktueller Stand:', ja: '処理状況：',
  },
  'Your payment is being processed. This usually takes a few moments. Once verified, your QR ticket will be generated automatically.': {
    hi: 'आपका भुगतान संसाधित हो रहा है। इसमें कुछ क्षण लगते हैं। सत्यापन होते ही आपका QR टिकट स्वतः बन जाएगा।', bn: 'আপনার পেমেন্ট প্রক্রিয়াধীন। যাচাই হলেই QR টিকিট স্বয়ংক্রিয়ভাবে তৈরি হবে।', te: 'మీ చెల్లింపు ప్రాసెస్ అవుతోంది. ధృవీకరణ తర్వాత మీ QR టికెట్ స్వయంచాలకంగా వస్తుంది.', mr: 'तुमचे पेमेंट प्रक्रियाधीन आहे. पडताळणीनंतर QR तिकीट आपोआप तयार होईल.', ta: 'கட்டணம் செயலாக்கப்படுகிறது. சரிபார்த்தவுடன் QR டிக்கெட் தானாக உருவாகும்.',
    fr: 'Votre paiement est en cours de traitement. Votre billet QR sera généré automatiquement dès validation.', es: 'Tu pago se está procesando. Una vez verificado, tu pase QR se generará automáticamente.', de: 'Ihre Zahlung wird verarbeitet. Sobald bestätigt, wird Ihr QR-Ticket automatisch erstellt.', ja: '決済を処理しています。確認が完了次第、QRチケットが自動発行されます。',
  },
  'Booking Reference': {
    hi: 'बुकिंग संदर्भ', bn: 'বুকিং রেফারেন্স', te: 'బుకింగ్ రిఫరెన్స్', mr: 'बुकिंग संदर्भ', ta: 'முன்பதிவு எண்',
    fr: 'Référence de réservation', es: 'Referencia de reserva', de: 'Buchungsreferenz', ja: '予約番号',
  },
  'Official Booking Reference': {
    hi: 'आधिकारिक बुकिंग संदर्भ', bn: 'সরকারি বুকিং রেফারেন্স', te: 'అధికారిక బుకింగ్ రిఫరెన్స్', mr: 'अधिकृत बुकिंग संदर्भ', ta: 'அதிகாரப்பூர்வ முன்பதிவு எண்',
    fr: 'Référence officielle de réservation', es: 'Referencia oficial de reserva', de: 'Offizielle Buchungsreferenz', ja: '公式予約番号',
  },
  'Refresh Status': {
    hi: 'स्थिति रीफ्रेश करें', bn: 'অবস্থা রিফ্রেশ করুন', te: 'స్థితిని రిఫ్రెష్ చేయండి', mr: 'स्थिती रीफ्रेश करा', ta: 'நிலையைப் புதுப்பி',
    fr: 'Actualiser le statut', es: 'Actualizar estado', de: 'Status aktualisieren', ja: 'ステータス更新',
  },
  'Payment Not Completed': {
    hi: 'भुगतान पूर्ण नहीं हुआ', bn: 'পেমেন্ট সম্পন্ন হয়নি', te: 'చెల్లింపు పూర్తి కాలేదు', mr: 'पेमेंट पूर्ण झाले नाही', ta: 'கட்டணம் முழுமையடையவில்லை',
    fr: 'Paiement non finalisé', es: 'Pago no completado', de: 'Zahlung nicht abgeschlossen', ja: '決済未完了',
  },
  'Your booking reservation exists, but payment was not completed successfully.': {
    hi: 'आपका आरक्षण दर्ज है, किंतु भुगतान सफलतापूर्वक पूरा नहीं हो सका।', bn: 'আপনার বুকিং সংরক্ষিত আছে, তবে পেমেন্ট সম্পন্ন হয়নি।', te: 'మీ బుకింగ్ నమోదైంది, కానీ చెల్లింపు విజయవంతంగా పూర్తి కాలేదు.', mr: 'तुमचे आरक्षण नोंदवले आहे, परंतु पेमेंट पूर्ण होऊ शकले नाही.', ta: 'முன்பதிவு உள்ளது, ஆனால் கட்டணம் வெற்றிகரமாக முடியவில்லை.',
    fr: 'Votre réservation existe, mais le paiement n’a pas abouti.', es: 'Tu reserva existe, pero el pago no se completó correctamente.', de: 'Ihre Reservierung liegt vor, die Zahlung war jedoch nicht erfolgreich.', ja: '予約は登録されていますが、支払いが正常に完了しませんでした。',
  },
  'Retry Payment': {
    hi: 'भुगतान पुनः प्रयास करें', bn: 'পেমেন্ট পুনরায় চেষ্টা করুন', te: 'మళ్ళీ చెల్లించండి', mr: 'पेमेंट पुन्हा प्रयत्न करा', ta: 'கட்டணத்தை மீண்டும் முயற்சிக்கவும்',
    fr: 'Réessayer le paiement', es: 'Reintentar pago', de: 'Zahlung erneut versuchen', ja: '支払いをやり直す',
  },
  'Entry Slot:': {
    hi: 'प्रवेश स्लॉट:', bn: 'প্রবেশ স্লট:', te: 'ప్రవేశ స్లాట్:', mr: 'प्रवेश स्लॉट:', ta: 'நுழைவு நேரம்:',
    fr: 'Créneau d’entrée :', es: 'Franja de entrada:', de: 'Einlassfenster:', ja: '入場枠：',
  },
  'Total Tariff Paid:': {
    hi: 'भुगतान किया गया कुल शुल्क:', bn: 'প্রদত্ত মোট মূল্য:', te: 'చెల్లించిన మొత్తం రుసుము:', mr: 'भरलेले एकूण शुल्क:', ta: 'செலுத்திய மொத்தக் கட்டணம்:',
    fr: 'Montant total payé :', es: 'Total pagado:', de: 'Bezahlter Gesamtbetrag:', ja: '支払い済み合計：',
  },
  'Connecting to secure payment gateway...': {
    hi: 'सुरक्षित भुगतान गेटवे से जुड़ रहा है...', bn: 'নিরাপদ পেমেন্ট গেটওয়ের সাথে সংযোগ হচ্ছে...', te: 'సురక్షిత చెల్లింపు గేట్‌వేకు కనెక్ట్ అవుతోంది...', mr: 'सुरक्षित पेमेंट गेटवेशी जोडत आहे...', ta: 'பாதுகாப்பான கட்டணத் தளத்துடன் இணைகிறது...',
    fr: 'Connexion à la passerelle sécurisée...', es: 'Conectando con la pasarela segura...', de: 'Verbindung zum Zahlungsgateway...', ja: '決済ゲートウェイに接続中...',
  },
  'Connecting to Cashfree Gateway...': {
    hi: 'कैशफ़्री गेटवे से जुड़ रहा है...', bn: 'ক্যাশফ্রি গেটওয়ের সাথে সংযোগ হচ্ছে...', te: 'క్యాష్‌ఫ్రీ గేట్‌వేకు కనెక్ట్ అవుతోంది...', mr: 'कॅशफ्री गेटवेशी जोडत आहे...', ta: 'Cashfree உடன் இணைகிறது...',
    fr: 'Connexion à Cashfree...', es: 'Conectando a Cashfree...', de: 'Verbinde mit Cashfree...', ja: 'Cashfreeへ接続中...',
  },
  'Secured by Cashfree Payments • 256-bit SSL Encryption': {
    hi: 'कैशफ़्री पेमेंट्स द्वारा सुरक्षित • 256-बिट SSL एन्क्रिप्शन', bn: 'ক্যাশফ্রি পেমেন্টস দ্বারা সুরক্ষিত • ২৫৬-বিট SSL এনক্রিপশন', te: 'క్యాష్‌ఫ్రీ ద్వారా సురక్షితం • 256-బిట్ SSL ఎన్‌క్రిప్షన్', mr: 'कॅशफ्री पेमेंट्सद्वारे सुरक्षित • 256-बिट SSL सुरक्षा', ta: 'Cashfree பாதுகாப்பு • 256-பிட் SSL குறியாக்கம்',
    fr: 'Sécurisé par Cashfree • Chiffrement SSL 256 bits', es: 'Protegido por Cashfree • Cifrado SSL 256 bits', de: 'Gesichert durch Cashfree • 256-Bit-SSL', ja: 'Cashfree保護・256ビットSSL暗号化',
  },
  'Payment Notification': {
    hi: 'भुगतान सूचना', bn: 'পেমেন্ট বিজ্ঞপ্তি', te: 'చెల్లింపు సూచన', mr: 'पेमेंट सूचना', ta: 'கட்டண அறிவிப்பு',
    fr: 'Notification de paiement', es: 'Aviso de pago', de: 'Zahlungshinweis', ja: '決済に関するお知らせ',
  },
  'Verifying...': {
    hi: 'सत्यापित किया जा रहा है...', bn: 'যাচাই হচ্ছে...', te: 'ధృవీకరించబడుతోంది...', mr: 'तपासणी सुरू आहे...', ta: 'சரிபார்க்கப்படுகிறது...',
    fr: 'Vérification...', es: 'Verificando...', de: 'Überprüfung...', ja: '確認中...',
  },
  'RESERVATION CANCELLED & VOIDED': {
    hi: 'आरक्षण रद्द एवं अमान्य', bn: 'বুকিং বাতিল ও অকার্যকর', te: 'రిజర్వేషన్ రద్దు చేయబడింది', mr: 'आरक्षण रद्द व अवैध', ta: 'முன்பதிவு ரத்து செய்யப்பட்டது',
    fr: 'RÉSERVATION ANNULÉE ET INVALIDÉE', es: 'RESERVA CANCELADA Y ANULADA', de: 'RESERVIERUNG STORNIERT & UNGÜLTIG', ja: '予約キャンセル済み（無効）',
  },
  'Reserved slot capacity has been restored to the availability pool.': {
    hi: 'आरक्षित स्लॉट क्षमता को पुनः उपलब्धता सूची में बहाल कर दिया गया है।', bn: 'সংরক্ষিত স্লট পুনরায় উন্মুক্ত করা হয়েছে।', te: 'బుక్ చేసిన స్లాట్ తిరిగి అందుబాటులోకి చేర్చబడింది.', mr: 'आरक्षित स्लॉट क्षमता पुन्हा उपलब्ध करून देण्यात आली आहे.', ta: 'முன்பதிவு செய்த இடங்கள் மீண்டும் பொதுப் பட்டியலில் சேர்க்கப்பட்டன.',
    fr: 'La capacité du créneau a été remise à disposition.', es: 'La capacidad de la franja se ha devuelto al inventario.', de: 'Die Kapazität des Zeitfensters wurde wieder freigegeben.', ja: '予約枠の定員は一般在庫に返却されました。',
  },
  'Official Entry:': {
    hi: 'आधिकारिक प्रवेश:', bn: 'সরকারি প্রবেশ:', te: 'అధికారిక ప్రవేశం:', mr: 'अधिकृत प्रवेश:', ta: 'அதிகாரப்பூர்வ நுழைவு:',
    fr: 'Entrée officielle :', es: 'Entrada oficial:', de: 'Offizieller Einlass:', ja: '公式入場要件：',
  },
  'Real-world entry into protected heritage monuments requires valid admission passes obtained exclusively from official ASI counters or approved ministry web portals.': {
    hi: 'संरक्षित धरोहर स्मारकों में वास्तविक प्रवेश हेतु केवल आधिकारिक ASI काउंटर या स्वीकृत मंत्रालय पोर्टल से प्राप्त वैध टिकट आवश्यक है।',
    bn: 'সংরক্ষিত ঐতিহ্যবাহী স্থানে প্রবেশের জন্য সরকারি ASI কাউন্টার বা পোর্টাল থেকে প্রাপ্ত বৈধ টিকিট আবশ্যক।',
    te: 'రక్షిత కట్టడాల్లో ప్రవేశానికి అధికారిక ASI కౌంటర్లు లేదా పోర్టల్ నుండి పొందిన చెల్లుబాటు అయ్యే టికెట్లు తప్పనిసరి.',
    mr: 'संरक्षित वारसा स्थळांवर प्रवेशासाठी अधिकृत ASI केंद्र किंवा पोर्टलवरून घेतलेले वैध तिकीट आवश्यक आहे.',
    ta: 'பாதுகாக்கப்பட்ட தலங்களில் நுழைய ASI அதிகாரப்பூர்வ அனுமதிச்சீட்டு அவசியம்.',
    fr: 'L’accès physique aux monuments nécessite un billet officiel ASI.',
    es: 'El acceso físico requiere entradas válidas de taquillas o portales oficiales de ASI.',
    de: 'Für den Besuch vor Ort sind gültige offizielle ASI-Tickets erforderlich.',
    ja: '実際の保護遺跡への入場には、公式ASI窓口または公認ポータルで取得した有効な入場券が必要です。',
  },
  'Original Identity Proof:': {
    hi: 'मूल पहचान पत्र:', bn: 'আসল পরিচয়পত্র:', te: 'అసలు గుర్తింపు కార్డు:', mr: 'मूळ ओळखपत्र:', ta: 'அசல் அடையாள அட்டை:',
    fr: 'Pièce d’identité originale :', es: 'Documento de identidad original:', de: 'Originaler Lichtbildausweis:', ja: '原本の身分証明書：',
  },
  'At physical monuments, visitors must present valid government photo identification (Aadhaar, Passport, Driving Licence, or Voter ID).': {
    hi: 'स्मारक परिसर में आगंतुकों को वैध सरकारी फोटो पहचान पत्र (आधार, पासपोर्ट, ड्राइविंग लाइसेंस या मतदाता पहचान पत्र) प्रस्तुत करना होगा।',
    bn: 'দর্শনার্থীদের বৈধ সরকারি ফটো আইডি (আধার, পাসপোর্ট, ড্রাইভিং লাইসেন্স বা ভোটার আইডি) দেখাতে হবে।',
    te: 'సందర్శకులు గుర్తింపు కార్డు (ఆధార్, పాస్‌పోర్ట్, డ్రైవింగ్ లైసెన్స్ లేదా ఓటర్ ID) తప్పనిసరిగా చూపించాలి.',
    mr: 'पर्यटकांनी मूळ सरकारी ओळखपत्र (आधार, पासपोर्ट, वाहन परवाना किंवा मतदार ओळखपत्र) सादर करणे आवश्यक आहे.',
    ta: 'பார்வையாளர்கள் அரசு புகைப்பட அடையாள அட்டை (ஆதார், பாஸ்போர்ட் போன்றவை) காண்பிக்க வேண்டும்.',
    fr: 'Les visiteurs doivent présenter une pièce d’identité officielle avec photo sur place.',
    es: 'Los visitantes deben presentar una identificación oficial con foto en el monumento.',
    de: 'Vor Ort muss ein gültiger amtlicher Lichtbildausweis vorgelegt werden.',
    ja: '現地では有効な公的写真付き身分証明書（Aadhaar、パスポート、運転免許証など）の提示が必要です。',
  },
  'Conservation Rules:': {
    hi: 'संरक्षण नियम:', bn: 'সংরক্ষণ নিয়মাবলি:', te: 'సంరక్షణ నియమాలు:', mr: 'संवर्धन नियम:', ta: 'பாதுகாப்பு விதிகள்:',
    fr: 'Règles de conservation :', es: 'Normas de conservación:', de: 'Schutzvorschriften:', ja: '保存規定：',
  },
  'Do not touch, deface, or lean on ancient stone carvings or inscribed monuments. Defacing heritage property is an offence under the AMASR Act.': {
    hi: 'प्राचीन पत्थर की नक्काशी या शिलालेखों को न छुएं, न विरूपित करें और न ही उन पर टिकें। धरोहर को नुकसान पहुंचाना AMASR अधिनियम के तहत अपराध है।',
    bn: 'প্রাচীন পাথরের ভাস্কর্য বা শিলালিপি স্পর্শ বা ক্ষতি করবেন না। এটি AMASR আইনে দণ্ডনীয় অপরাধ।',
    te: 'ప్రాచీన రాతి శిల్పాలు లేదా శాసనాలను తాకవద్దు లేదా పాడుచేయవద్దు. ఇది AMASR చట్టం ప్రకారం నేరం.',
    mr: 'प्राचीन कोरीव काम किंवा शिलालेखांना स्पर्श करू नका किंवा नुकसान करू नका. AMASR कायद्यांतर्गत हा गुन्हा आहे.',
    ta: 'பழமையான கல் சிற்பங்கள் அல்லது கல்வெட்டுகளைத் தொடவோ சேதப்படுத்தவோ கூடாது. இது AMASR சட்டப்படி குற்றம்.',
    fr: 'Ne touchez pas et ne dégradez pas les sculptures anciennes. Toute dégradation est sanctionnée par la loi.',
    es: 'No toque ni dañe los relieves antiguos o inscripciones. Dañar el patrimonio es delito bajo la Ley AMASR.',
    de: 'Berühren oder beschädigen Sie keine antiken Reliefs oder Inschriften (strafbar nach AMASR-Gesetz).',
    ja: '古代の石彫や碑文に触れたり損傷させたりしないでください。文化財の毀損はAMASR法で罰せられます。',
  },
  'Payment Pending:': {
    hi: 'भुगतान लंबित:', bn: 'পেমেন্ট বাকি:', te: 'చెల్లింపు పెండింగ్:', mr: 'पेमेंट प्रलंबित:', ta: 'கட்டணம் நிலுவையில்:',
    fr: 'Paiement en attente :', es: 'Pago pendiente:', de: 'Zahlung ausstehend:', ja: '支払い未了：',
  },
  'This pass is only valid for entry after payment has been confirmed. Unpaid reservations will not be honoured at the gate.': {
    hi: 'यह पास केवल भुगतान की पुष्टि के बाद ही प्रवेश के लिए मान्य है। बिना भुगतान वाले आरक्षण प्रवेश द्वार पर स्वीकार नहीं किए जाएंगे।',
    bn: 'পেমেন্ট নিশ্চিত হওয়ার পরেই এই পাসটি বৈধ হবে। অপূর্ণ বুকিং গেটে গ্রহণ করা হবে না।',
    te: 'చెల్లింపు నిర్ధారించబడిన తర్వాత మాత్రమే ఈ పాస్ చెల్లుబాటు అవుతుంది. చెల్లించని పాసులు అనుమతించబడవు.',
    mr: 'पेमेंट निश्चित झाल्यानंतरच हा पास वैध राहील. न भरलेले आरक्षण प्रवेशद्वारावर ग्राह्य धरले जाणार नाही.',
    ta: 'கட்டணம் உறுதிசெய்யப்பட்ட பின்னரே இந்தப் பாஸ் செல்லுபடியாகும்.',
    fr: 'Ce passe n’est valable qu’après confirmation du paiement.',
    es: 'Este pase solo es válido tras confirmarse el pago.',
    de: 'Dieser Pass ist erst nach bestätigter Zahlung gültig.',
    ja: 'このパスは決済確認後にのみ有効となります。未決済の予約では入場できません。',
  },

  // Placeholders & Aria Labels
  'Search by monument name, city, or architecture...': {
    hi: 'स्मारक का नाम, शहर या वास्तुकला से खोजें...', bn: 'স্মৃতিসৌধ, শহর বা স্থাপত্য লিখে খুঁজুন...', te: 'కట్టడం పేరు, నగరం లేదా శైలి ద్వారా శోధించండి...', mr: 'स्मारकाचे नाव, शहर किंवा स्थापत्य शोधा...', ta: 'தலத்தின் பெயர், நகரம் அல்லது கட்டிடக்கலை மூலம் தேடுக...',
    fr: 'Rechercher par monument, ville ou style...', es: 'Buscar por monumento, ciudad o estilo...', de: 'Nach Denkmal, Stadt oder Stil suchen...', ja: '遺跡名、都市、建築様式で検索...',
  },
  'e.g. Aarav Sharma': {
    hi: 'उदा. आरव शर्मा', bn: 'যেমন: আরভ শর্মা', te: 'ఉదా. ఆరవ్ శర్మ', mr: 'उदा. आरव शर्मा', ta: 'எ.கா. ஆரவ் சர்மா',
    fr: 'ex. Aarav Sharma', es: 'ej. Aarav Sharma', de: 'z. B. Aarav Sharma', ja: '例：Aarav Sharma',
  },
  'Hide password': {
    hi: 'पासवर्ड छिपाएं', bn: 'পাসওয়ার্ড লুকান', te: 'పాస్‌వర్డ్ దాచండి', mr: 'पासवर्ड लपवा', ta: 'கடவுச்சொல்லை மறை',
    fr: 'Masquer le mot de passe', es: 'Ocultar contraseña', de: 'Passwort verbergen', ja: 'パスワードを隠す',
  },
  'Show password': {
    hi: 'पासवर्ड दिखाएं', bn: 'পাসওয়ার্ড দেখান', te: 'పాస్‌వర్డ్ చూపండి', mr: 'पासवर्ड दाखवा', ta: 'கடவுச்சொல்லைக் காட்டு',
    fr: 'Afficher le mot de passe', es: 'Mostrar contraseña', de: 'Passwort anzeigen', ja: 'パスワードを表示',
  },
  'Hide passwords': {
    hi: 'पासवर्ड छिपाएं', bn: 'পাসওয়ার্ড লুকান', te: 'పాస్‌వర్డ్‌లు దాచండి', mr: 'पासवर्ड लपवा', ta: 'கடவுச்சொற்களை மறை',
    fr: 'Masquer les mots de passe', es: 'Ocultar contraseñas', de: 'Passwörter verbergen', ja: 'パスワードを隠す',
  },
  'Show passwords': {
    hi: 'पासवर्ड दिखाएं', bn: 'পাসওয়ার্ড দেখান', te: 'పాస్‌వర్డ్‌లు చూపండి', mr: 'पासवर्ड दाखवा', ta: 'கடவுச்சொற்களைக் காட்டு',
    fr: 'Afficher les mots de passe', es: 'Mostrar contraseñas', de: 'Passwörter anzeigen', ja: 'パスワードを表示',
  },
  'Standard Visiting Hours': {
    hi: 'सामान्य दर्शन समय', bn: 'স্বাভাবিক ভ্রমণের সময়', te: 'సాధారణ సందర్శన వేళలు', mr: 'नेहमीची भेट वेळ', ta: 'பார்வை நேரம்',
    fr: 'Horaires de visite habituels', es: 'Horario habitual de visita', de: 'Reguläre Besuchszeiten', ja: '通常開館時間',
  },
  'Close navigation menu': {
    hi: 'नेविगेशन मेनू बंद करें', bn: 'নেভিগেশন মেনু বন্ধ করুন', te: 'నావిగేশন మెనూ మూసివేయండి', mr: 'नेव्हिगेशन मेनू बंद करा', ta: 'வழிசெலுத்தல் பட்டியை மூடு',
    fr: 'Fermer le menu', es: 'Cerrar el menú', de: 'Navigationsmenü schließen', ja: 'メニューを閉じる',
  },
};

// Build combined phrase lookup including all keys from lib/translations.js
export const PHRASE_TRANSLATIONS = {
  ...UI_PHRASE_TRANSLATIONS,
  ...SITE_PHRASE_TRANSLATIONS,
  ...EXTRA_PHRASE_TRANSLATIONS,
};

if (TRANSLATIONS?.en) {
  Object.keys(TRANSLATIONS.en).forEach((key) => {
    const enPhrase = TRANSLATIONS.en[key];
    if (!enPhrase || PHRASE_TRANSLATIONS[enPhrase]) return;
    const entry = {};
    for (const lang of ['hi', 'bn', 'te', 'mr', 'ta', 'fr', 'es', 'de', 'ja']) {
      if (TRANSLATIONS[lang]?.[key]) {
        entry[lang] = TRANSLATIONS[lang][key];
      }
    }
    if (Object.keys(entry).length > 0) {
      PHRASE_TRANSLATIONS[enPhrase] = entry;
    }
  });
}

const TEMPLATE_TERMS = {
  Sites: { hi: 'स्थल', bn: 'স্থান', te: 'ప్రదేశాలు', mr: 'स्थळे', ta: 'தலங்கள்', fr: 'sites', es: 'sitios', de: 'Stätten', ja: '箇所' },
  Site: { hi: 'स्थल', bn: 'স্থান', te: 'ప్రదేశం', mr: 'स्थळ', ta: 'தலம்', fr: 'site', es: 'sitio', de: 'Stätte', ja: '箇所' },
  allStatesMonuments: {
    hi: (n) => `सभी राज्य (${n} स्मारक)`, bn: (n) => `সকল রাজ্য (${n} স্মৃতিসৌধ)`, te: (n) => `అన్ని రాష్ట్రాలు (${n} కట్టడాలు)`,
    mr: (n) => `सर्व राज्ये (${n} स्मारके)`, ta: (n) => `அனைத்து மாநிலங்களும் (${n} தலங்கள்)`,
    fr: (n) => `Tous les États (${n} monuments)`, es: (n) => `Todos los estados (${n} monumentos)`, de: (n) => `Alle Bundesstaaten (${n} Stätten)`, ja: (n) => `すべての州（${n}件）`,
  },
  allMonuments: {
    hi: (n) => `सभी स्मारक (${n})`, bn: (n) => `সব স্মৃতিসৌধ (${n})`, te: (n) => `అన్ని కట్టడాలు (${n})`,
    mr: (n) => `सर्व स्मारके (${n})`, ta: (n) => `அனைத்துத் தலங்கள் (${n})`,
    fr: (n) => `Tous les monuments (${n})`, es: (n) => `Todos (${n})`, de: (n) => `Alle Denkmäler (${n})`, ja: (n) => `すべて (${n})`,
  },
  seatsLeft: {
    hi: (n) => `${n} सीटें शेष`, bn: (n) => `${n}টি আসন বাকি`, te: (n) => `${n} సీట్లు మిగిలాయి`,
    mr: (n) => `${n} जागा शिल्लक`, ta: (n) => `${n} இடங்கள் உள்ளன`,
    fr: (n) => `${n} places restantes`, es: (n) => `${n} plazas disponibles`, de: (n) => `Noch ${n} Plätze frei`, ja: (n) => `残り${n}席`,
  },
  persons: {
    hi: (n) => `${n} व्यक्ति`, bn: (n) => `${n} জন`, te: (n) => `${n} మంది`,
    mr: (n) => `${n} व्यक्ती`, ta: (n) => `${n} நபர்(கள்)`,
    fr: (n) => `${n} personne(s)`, es: (n) => `${n} persona(s)`, de: (n) => `${n} Person(en)`, ja: (n) => `${n}名`,
  },
  admittedTotal: {
    hi: (n) => `स्वीकृत आगंतुक (कुल ${n})`, bn: (n) => `মোট দর্শনার্থী (${n} জন)`, te: (n) => `సందర్శకులు (మొత్తం ${n})`,
    mr: (n) => `प्रवेशित पर्यटक (एकूण ${n})`, ta: (n) => `பார்வையாளர்கள் (மொத்தம் ${n})`,
    fr: (n) => `Visiteurs admis (${n} au total)`, es: (n) => `Visitantes admitidos (${n} total)`, de: (n) => `Zugelassene Besucher (${n} gesamt)`, ja: (n) => `入場者（計${n}名）`,
  },
  payViaCashfree: {
    hi: (amt) => `Cashfree द्वारा ${amt} भुगतान करें`, bn: (amt) => `Cashfree দিয়ে ${amt} পেমেন্ট করুন`, te: (amt) => `Cashfree ద్వారా ${amt} చెల్లించండి`,
    mr: (amt) => `Cashfree द्वारे ${amt} भरा`, ta: (amt) => `Cashfree வழியாக ${amt} செலுத்தவும்`,
    fr: (amt) => `Payer ${amt} via Cashfree`, es: (amt) => `Pagar ${amt} con Cashfree`, de: (amt) => `${amt} über Cashfree zahlen`, ja: (amt) => `Cashfreeで ${amt} を支払う`,
  },
  backToSiteOverview: {
    hi: (site) => `${site} अवलोकन पर लौटें`, bn: (site) => `${site} বিবরণে ফিরে যান`, te: (site) => `${site} వివరాలకు తిరిగి వెళ్ళండి`,
    mr: (site) => `${site} माहितीकडे परत जा`, ta: (site) => `${site} விவரத்திற்குத் திரும்புக`,
    fr: (site) => `Retour à la fiche : ${site}`, es: (site) => `Volver al resumen de ${site}`, de: (site) => `Zurück zur Übersicht: ${site}`, ja: (site) => `${site} の概要へ戻る`,
  },
  availableSlotsFor: {
    hi: (date) => `${date} के लिए उपलब्ध प्रवेश स्लॉट`, bn: (date) => `${date} তারিখের উপলব্ধ স্লট`, te: (date) => `${date} తేదీకి అందుబాటులో ఉన్న స్లాట్‌లు`,
    mr: (date) => `${date} साठी उपलब्ध प्रवेश स्लॉट`, ta: (date) => `${date} அன்று கிடைக்கும் நேரங்கள்`,
    fr: (date) => `Créneaux disponibles pour le ${date}`, es: (date) => `Franjas disponibles para ${date}`, de: (date) => `Verfügbare Zeitfenster für ${date}`, ja: (date) => `${date} の予約可能時間枠`,
  },
  visitingHoursLine: {
    hi: (h, n) => `स्मारक खुलने का समय: ${h} • ${n}`, bn: (h, n) => `খোলার সময়: ${h} • ${n}`, te: (h, n) => `సందర్శన వేళలు: ${h} • ${n}`,
    mr: (h, n) => `भेट देण्याची वेळ: ${h} • ${n}`, ta: (h, n) => `பார்வை நேரம்: ${h} • ${n}`,
    fr: (h, n) => `Horaires de visite : ${h} • ${n}`, es: (h, n) => `Horario de visita: ${h} • ${n}`, de: (h, n) => `Öffnungszeiten: ${h} • ${n}`, ja: (h, n) => `開館時間：${h} • ${n}`,
  },
  capacityLabel: {
    hi: (v) => `क्षमता: ${v}`, bn: (v) => `ধারণক্ষমতা: ${v}`, te: (v) => `సామర్థ్యం: ${v}`,
    mr: (v) => `क्षमता: ${v}`, ta: (v) => `கொள்ளளவு: ${v}`,
    fr: (v) => `Capacité : ${v}`, es: (v) => `Aforo: ${v}`, de: (v) => `Kapazität: ${v}`, ja: (v) => `定員：${v}`,
  },
  statusPrefix: {
    hi: (s) => `स्थिति: ${s}`, bn: (s) => `অবস্থা: ${s}`, te: (s) => `స్థితి: ${s}`,
    mr: (s) => `स्थिती: ${s}`, ta: (s) => `நிலை: ${s}`,
    fr: (s) => `Statut : ${s}`, es: (s) => `Estado: ${s}`, de: (s) => `Status: ${s}`, ja: (s) => `ステータス：${s}`,
  },
  eraPrefix: {
    hi: (s) => `काल: ${s}`, bn: (s) => `সময়কাল: ${s}`, te: (s) => `కాలం: ${s}`,
    mr: (s) => `कालखंड: ${s}`, ta: (s) => `காலம்: ${s}`,
    fr: (s) => `Époque : ${s}`, es: (s) => `Época: ${s}`, de: (s) => `Epoche: ${s}`, ja: (s) => `時代：${s}`,
  },
  refPrefix: {
    hi: (s) => `संदर्भ: ${s}`, bn: (s) => `রেফ: ${s}`, te: (s) => `రిఫరెన్స్: ${s}`,
    mr: (s) => `संदर्भ: ${s}`, ta: (s) => `எண்: ${s}`,
    fr: (s) => `Réf. : ${s}`, es: (s) => `Ref.: ${s}`, de: (s) => `Ref.: ${s}`, ja: (s) => `参照番号：${s}`,
  },
  verifiedPrefix: {
    hi: (d) => `सत्यापित: ${d}`, bn: (d) => `যাচাইকৃত: ${d}`, te: (d) => `ధృవీకరించబడిన తేదీ: ${d}`,
    mr: (d) => `सत्यापित: ${d}`, ta: (d) => `சரிபார்க்கப்பட்டது: ${d}`,
    fr: (d) => `Vérifié le : ${d}`, es: (d) => `Verificado: ${d}`, de: (d) => `Geprüft: ${d}`, ja: (d) => `確認日：${d}`,
  },
  monumentIdPrefix: {
    hi: (s) => `स्मारक ID: ${s}`, bn: (s) => `স্মৃতিসৌধ ID: ${s}`, te: (s) => `కట్టడం ID: ${s}`,
    mr: (s) => `स्मारक ID: ${s}`, ta: (s) => `தல அடையாள எண்: ${s}`,
    fr: (s) => `ID Monument : ${s}`, es: (s) => `ID Monumento: ${s}`, de: (s) => `Denkmal-ID: ${s}`, ja: (s) => `遺跡ID：${s}`,
  },
  refundedPrefix: {
    hi: (a) => `रिफंड पूर्ण (${a})`, bn: (a) => `রিফান্ড সম্পন্ন (${a})`, te: (a) => `రిఫండ్ పూర్తయింది (${a})`,
    mr: (a) => `परतावा जमा (${a})`, ta: (a) => `பணம் திரும்பப் பெறப்பட்டது (${a})`,
    fr: (a) => `Remboursé (${a})`, es: (a) => `Reembolsado (${a})`, de: (a) => `Erstattet (${a})`, ja: (a) => `返金済み (${a})`,
  },
  submittedOn: {
    hi: (d) => `${d} को प्रस्तुत`, bn: (d) => `${d} তারিখে জমা দেওয়া হয়েছে`, te: (d) => `${d} న సమర్పించబడింది`,
    mr: (d) => `${d} रोजी सादर`, ta: (d) => `${d} அன்று சமர்ப்பிக்கப்பட்டது`,
    fr: (d) => `Soumis le ${d}`, es: (d) => `Enviada el ${d}`, de: (d) => `Eingereicht am ${d}`, ja: (d) => `${d} 提出`,
  },
  visitPermitSecured: {
    hi: (site) => `${site} के लिए आपका प्रवेश पास सुनिश्चित स्लॉट आवंटन के साथ सुरक्षित कर दिया गया है।`,
    bn: (site) => `${site}-এ আপনার ভ্রমণ পাস নিশ্চিত স্লটসহ সংরক্ষিত হয়েছে।`,
    te: (site) => `${site} సందర్శనకు మీ అనుమతి పత్రం ఖరారు చేయబడింది.`,
    mr: (site) => `${site} साठी तुमचा प्रवेश पास निश्चित वेळ-स्लॉटसह सुरक्षित करण्यात आला आहे.`,
    ta: (site) => `${site} செல்வதற்கான உங்கள் நுழைவு அனுமதி உறுதிசெய்யப்பட்டுள்ளது.`,
    fr: (site) => `Votre permis de visite pour ${site} a été confirmé avec créneau garanti.`,
    es: (site) => `Tu permiso de visita para ${site} ha sido asegurado con horario garantizado.`,
    de: (site) => `Ihr Besuchsausweis für ${site} wurde mit garantiertem Einlassfenster gesichert.`,
    ja: (site) => `${site} の入場パスと時間枠が確実に確保されました。`,
  },
  exploreGuidelineAria: {
    hi: (site) => `${site} के लिए विवरण और आगंतुक दिशानिर्देश देखें`, bn: (site) => `${site}-এর বিস্তারিত ও নির্দেশিকা দেখুন`, te: (site) => `${site} వివరాలు మరియు నియమాలు చూడండి`,
    mr: (site) => `${site} साठी तपशील व नियम पहा`, ta: (site) => `${site} விவரங்கள் மற்றும் விதிகளைப் பார்க்க`,
    fr: (site) => `Voir les détails et consignes pour ${site}`, es: (site) => `Explorar detalles y normas para ${site}`, de: (site) => `Details und Besucherregeln für ${site} ansehen`, ja: (site) => `${site} の詳細とガイドラインを見る`,
  },
  occupancyAria: {
    hi: (p) => `भीड़ स्तर: ${p}`, bn: (p) => `উপস্থিতির হার: ${p}`, te: (p) => `రద్దీ స్థాయి: ${p}`,
    mr: (p) => `गर्दीची पातळी: ${p}`, ta: (p) => `நெரிசல் அளவு: ${p}`,
    fr: (p) => `Niveau d’occupation : ${p}`, es: (p) => `Nivel de ocupación: ${p}`, de: (p) => `Auslastung: ${p}`, ja: (p) => `混雑率：${p}`,
  },
  verificationCodePrefix: {
    hi: (c) => `सत्यापन कोड: ${c}`, bn: (c) => `যাচাইকরণ কোড: ${c}`, te: (c) => `ధృవీకరణ కోడ్: ${c}`,
    mr: (c) => `पडताळणी कोड: ${c}`, ta: (c) => `சரிபார்ப்புக் குறியீடு: ${c}`,
    fr: (c) => `Code de vérification : ${c}`, es: (c) => `Código de verificación: ${c}`, de: (c) => `Prüfcode: ${c}`, ja: (c) => `認証コード：${c}`,
  },
  starsTitle: {
    hi: (r, rev) => `5 में से ${r} स्टार (${rev})`, bn: (r, rev) => `৫-এর মধ্যে ${r} স্টার (${rev})`, te: (r, rev) => `5 లో ${r} స్టార్లు (${rev})`,
    mr: (r, rev) => `५ पैकी ${r} तारे (${rev})`, ta: (r, rev) => `5-க்கு ${r} நட்சத்திரங்கள் (${rev})`,
    fr: (r, rev) => `${r} sur 5 étoiles (${rev})`, es: (r, rev) => `${r} de 5 estrellas (${rev})`, de: (r, rev) => `${r} von 5 Sternen (${rev})`, ja: (r, rev) => `5段階中 ${r}（${rev}）`,
  },
};

function lookupExact(lang, core) {
  if (!core || !PHRASE_TRANSLATIONS[core]) return null;
  return PHRASE_TRANSLATIONS[core][lang] || null;
}

function translateCommaSeparatedPlace(lang, text) {
  if (!text.includes(',')) return null;
  const parts = text.split(',').map((p) => p.trim());
  if (parts.length < 2 || parts.length > 3) return null;
  const translated = parts.map((p) => lookupExact(lang, p));
  if (translated.some((t) => t !== null)) {
    return parts.map((p, i) => translated[i] || p).join(', ');
  }
  return null;
}

function translateDynamicCore(lang, core) {
  // 1. Exact phrase lookup
  const exact = lookupExact(lang, core);
  if (exact) return exact;

  // 2. Surround smart or straight quotes preservation: “...” / "..."
  if ((core.startsWith('“') && core.endsWith('”')) || (core.startsWith('"') && core.endsWith('"'))) {
    const open = core[0];
    const close = core[core.length - 1];
    const inner = core.slice(1, -1);
    const trInner = lookupExact(lang, inner);
    if (trInner) return `${open}${trInner}${close}`;
  }

  // 3. Bullet prefix `• ...`
  if (core.startsWith('• ')) {
    const rest = core.slice(2);
    const trRest = translateDynamicCore(lang, rest);
    if (trRest && trRest !== rest) return `• ${trRest}`;
  }

  // 4. Parenthesized suffix patterns, e.g. `Taj Mahal (Agra)` or `Proceed to Checkout (₹250)`
  let m;
  if ((m = core.match(/^(\d+)\s+(Sites?)$/))) {
    const unit = TEMPLATE_TERMS[m[2]]?.[lang];
    if (unit) return `${m[1]} ${unit}`;
  }
  if ((m = core.match(/^All States\s*\((\d+)\s+monuments\)$/i))) {
    const fn = TEMPLATE_TERMS.allStatesMonuments[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^All Monuments\s*\((\d+)\)$/i))) {
    const fn = TEMPLATE_TERMS.allMonuments[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^(Low|Moderate|High)\s*\((\d+)\)$/i))) {
    const trLvl = lookupExact(lang, m[1].toLowerCase()) || m[1];
    return `${trLvl} (${m[2]})`;
  }
  if ((m = core.match(/^(\d+)\s+seats left$/i))) {
    const fn = TEMPLATE_TERMS.seatsLeft[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^(\d+)\s+(?:Person\(s\)|Visitor\(s\)|Visitor Pass\(es\))$/i))) {
    const fn = TEMPLATE_TERMS.persons[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Admitted Visitors\s*\((\d+)\s+Total\)$/i))) {
    const fn = TEMPLATE_TERMS.admittedTotal[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Pay\s+(₹[\d,]+)\s+via Cashfree$/i))) {
    const fn = TEMPLATE_TERMS.payViaCashfree[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Back to\s+(.+)\s+Overview$/i))) {
    const trSite = lookupExact(lang, m[1]) || m[1];
    const fn = TEMPLATE_TERMS.backToSiteOverview[lang];
    if (fn) return fn(trSite);
  }
  if ((m = core.match(/^Available Entry Slots for\s+(.+)$/i))) {
    const fn = TEMPLATE_TERMS.availableSlotsFor[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Monument visiting hours:\s*([^•]+?)\s*•\s*(.+)$/i))) {
    const trNote = lookupExact(lang, m[2].trim()) || m[2].trim();
    const fn = TEMPLATE_TERMS.visitingHoursLine[lang];
    if (fn) return fn(m[1].trim(), trNote);
  }
  if ((m = core.match(/^Capacity:\s*(.+)$/i))) {
    const fn = TEMPLATE_TERMS.capacityLabel[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Status:\s*(.+)$/i))) {
    const trVal = lookupExact(lang, m[1].trim()) || lookupExact(lang, m[1].trim().toLowerCase()) || m[1].trim();
    const fn = TEMPLATE_TERMS.statusPrefix[lang];
    if (fn) return fn(trVal);
  }
  if ((m = core.match(/^Era:\s*(.+)$/i))) {
    const trVal = lookupExact(lang, m[1].trim()) || m[1].trim();
    const fn = TEMPLATE_TERMS.eraPrefix[lang];
    if (fn) return fn(trVal);
  }
  if ((m = core.match(/^Ref:\s*(.+)$/i))) {
    const fn = TEMPLATE_TERMS.refPrefix[lang];
    if (fn) return fn(m[1].trim());
  }
  if ((m = core.match(/^Verified:\s*(.+)$/i))) {
    const fn = TEMPLATE_TERMS.verifiedPrefix[lang];
    if (fn) return fn(m[1].trim());
  }
  if ((m = core.match(/^Monument ID:\s*(.+)$/i))) {
    const fn = TEMPLATE_TERMS.monumentIdPrefix[lang];
    if (fn) return fn(m[1].trim());
  }
  if ((m = core.match(/^Refunded\s*\(([^)]+)\)$/i))) {
    const fn = TEMPLATE_TERMS.refundedPrefix[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Submitted on\s+(.+)$/i))) {
    const fn = TEMPLATE_TERMS.submittedOn[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Verification Code:\s*(.+)$/i))) {
    const fn = TEMPLATE_TERMS.verificationCodePrefix[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Your visit permit to\s+(.+)\s+has been secured with guaranteed entry slot allocation\.$/i))) {
    const trSite = lookupExact(lang, m[1].trim()) || m[1].trim();
    const fn = TEMPLATE_TERMS.visitPermitSecured[lang];
    if (fn) return fn(trSite);
  }
  if ((m = core.match(/^Occupancy level:\s*(\d+%)$/i))) {
    const fn = TEMPLATE_TERMS.occupancyAria[lang];
    if (fn) return fn(m[1]);
  }
  if ((m = core.match(/^Explore details and visitor guidelines for\s+(.+)$/i))) {
    const trSite = lookupExact(lang, m[1].trim()) || m[1].trim();
    const fn = TEMPLATE_TERMS.exploreGuidelineAria[lang];
    if (fn) return fn(trSite);
  }
  if ((m = core.match(/^([\d.]+) out of 5 stars\s*\(([^)]+)\)$/i))) {
    const fn = TEMPLATE_TERMS.starsTitle[lang];
    if (fn) return fn(m[1], m[2]);
  }
  if ((m = core.match(/^(.+?)\s*\(([^()]+)\)$/))) {
    const left = lookupExact(lang, m[1].trim()) || m[1].trim();
    const rightRaw = m[2].trim();
    const right = lookupExact(lang, rightRaw) || translateCommaSeparatedPlace(lang, rightRaw) || rightRaw;
    if (left !== m[1].trim() || right !== rightRaw) {
      return `${left} (${right})`;
    }
  }

  // 5. City, State comma pairs (`Agra, Uttar Pradesh`, `Chhatrapati Sambhaji Nagar, Maharashtra`)
  const place = translateCommaSeparatedPlace(lang, core);
  if (place) return place;

  return null;
}

/**
 * Translates any English UI or monument text string into the requested language.
 * Preserves surrounding whitespace and skips numeric/currency/email/ID-only tokens.
 *
 * @param {string} lang
 * @param {string} rawText
 * @returns {string}
 */
export function translateDynamicText(lang, rawText) {
  if (!lang || lang === 'en' || typeof rawText !== 'string' || !rawText) {
    return rawText;
  }

  // Fast skip numeric / currency / time ranges / punctuation / pure codes / emails
  if (/^[\s\d₹$€¥%.,:;–—+\-/()•|]*$/.test(rawText)) {
    return rawText;
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawText.trim())) {
    return rawText;
  }
  if (/^(?:ANV|REF|TKT|ANVAYA)-[A-Z0-9-]+$/i.test(rawText.trim())) {
    return rawText;
  }

  const wsMatch = rawText.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!wsMatch) return rawText;
  const [, leading, core, trailing] = wsMatch;
  if (!core) return rawText;

  // Normalize non-breaking whitespace in multi-word strings for matching
  const normalized = core.replace(/\s+/g, ' ');
  const translated = translateDynamicCore(lang, core) || translateDynamicCore(lang, normalized);

  if (translated && translated !== core) {
    return `${leading}${translated}${trailing}`;
  }

  return rawText;
}
