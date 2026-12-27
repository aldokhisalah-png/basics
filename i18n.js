// English and Arabic. The English text is the key; Arabic is looked up here.
const saved = (() => { try { return localStorage.getItem('basics.lang'); } catch { return null; } })();
export const lang = saved === 'ar' || saved === 'en' ? saved : /^ar\b/i.test(navigator.language || '') ? 'ar' : 'en';
export const ar = lang === 'ar';
export function setLang(l) {
  try { localStorage.setItem('basics.lang', l); } catch { /* private mode: nothing to remember it with */ }
  location.reload();
}

const AR = {
  // page furniture
  'basics. Clothing for men and women': 'basics. ملابس للرجال والنساء',
  'Skip to the content': 'انتقل إلى المحتوى',
  'basics, home': 'basics، الصفحة الرئيسية',
  'Main': 'القائمة الرئيسية',
  'Home': 'الرئيسية', 'Men': 'رجال', 'Women': 'نساء', 'Outfit': 'تنسيق', 'Store': 'المتجر',
  'Bag': 'الحقيبة', 'Shop for': 'تسوّق لـ', 'Everything': 'الكل', 'Show': 'اعرض',
  '1 piece': 'قطعة واحدة', '{n} pieces': '{n} قطعة',
  'Pay when it arrives, in Kuwaiti dinar. We call to confirm every order before it leaves.': 'الدفع عند الاستلام بالدينار الكويتي. نتصل بك لتأكيد كل طلب قبل خروجه.',
  'This shop needs JavaScript to show the clothes and take orders. Turn it on and reload.': 'يحتاج المتجر إلى JavaScript لعرض الملابس واستقبال الطلبات. فعّله ثم أعد تحميل الصفحة.',

  // home
  'What you wear every day.': 'ما تلبسه كل يوم.',
  'Walk the rack': 'تصفّح العلّاقة',
  'Plain clothes, cut well.': 'ملابس بسيطة، بقصّة مضبوطة.',
  'Look closely.': 'انظر عن قرب.',
  'Nine colours that go together.': 'تسعة ألوان تليق ببعضها.',
  'Own less. Wear it more.': 'اقتنِ أقل. والبسه أكثر.',
  'For him': 'له', 'For her': 'لها',
  'Pay when it arrives. Kuwait.': 'الدفع عند الاستلام. الكويت.',
  'A rail of basics in a sunlit white room': 'علّاقة من القطع الأساسية في غرفة بيضاء مشمسة',
  'Close view of a cable knit sweater': 'لقطة قريبة لكنزة بنسيج مضفّر',
  'Nine T-shirts in nine colours on one rail': 'تسعة قمصان بتسعة ألوان على علّاقة واحدة',
  'A jacket hanging on a white wall': 'جاكيت معلّق على جدار أبيض',

  // product and cards
  '{name} in {colour}': '{name}، {colour}',
  'front': 'من الأمام', 'back': 'من الخلف', 'close up': 'لقطة قريبة',
  'Front': 'الأمام', 'Back': 'الخلف', 'Close up': 'عن قرب', 'View': 'العرض', 'Pictures': 'الصور',
  'Back to {who} {cat}': 'العودة إلى {cat} {who}',
  'Colour': 'اللون', 'Size': 'المقاس', 'Waist': 'الخصر', 'Feet': 'القدم', 'One size': 'مقاس واحد',
  'Add to bag, {price}': 'أضف إلى الحقيبة، {price}', 'Add to bag': 'أضف إلى الحقيبة',
  'Choose a size': 'اختر المقاس', 'Added': 'تمت الإضافة', '{size} chosen': 'تم اختيار {size}',
  'Compare with one you own': 'قارن بقطعة عندك',
  'Lay yours flat and measure straight across the {at}. The tape on the picture shows the difference.': 'ضع قطعتك على سطح مستوٍ وقس {at} بخط مستقيم. الشريط على الصورة يبيّن الفرق.',
  'Yours measures': 'قياس قطعتك', 'Measurements': 'القياسات', '{at}, flat': '{at} (مفرود)', 'Length': 'الطول',
  'Chest': 'الصدر', 'Hem': 'الحافة', 'Leg': 'الساق', 'Hips': 'الورك', 'Cuff': 'الطرف', 'Width': 'العرض', 'Foot': 'القدم', 'Band': 'الخصر',
  'Same as our {size}.': 'مطابق لمقاس {size} عندنا.',
  'Closest is {size} at {w}, {d} wider than yours.': 'الأقرب {size} بعرض {w}، أوسع من قطعتك بـ {d}.',
  'Closest is {size} at {w}, {d} narrower than yours.': 'الأقرب {size} بعرض {w}، أضيق من قطعتك بـ {d}.',
  'Choose {size}': 'اختر {size}',
  'Fabric and delivery': 'القماش والتوصيل',
  'Pay when it arrives. We call to confirm before it leaves.': 'الدفع عند الاستلام. نتصل للتأكيد قبل خروج الطلب.',
  'Wear it with': 'البسها مع',

  // outfit
  'Build an outfit': 'نسّق إطلالة', 'Outfit for': 'تنسيق لـ', 'Bottoms': 'القطع السفلية', 'Tops and layers': 'القطع العلوية',
  'Previous top': 'القطعة العلوية السابقة', 'Next top': 'القطعة العلوية التالية', 'Previous bottoms': 'القطعة السفلية السابقة', 'Next bottoms': 'القطعة السفلية التالية',
  'Kind of top': 'نوع القطعة العلوية', 'Kind of bottoms': 'نوع القطعة السفلية', 'Top': 'العلوية',
  'Add outfit, {price}': 'أضف الإطلالة، {price}', 'Your sizes': 'مقاساتك', 'Close': 'إغلاق',
  'We’ll remember these on this device.': 'سنحفظها على هذا الجهاز.', 'Add outfit to bag': 'أضف الإطلالة إلى الحقيبة',

  // the rack
  'The rack': 'العلّاقة', 'Kind of clothing': 'نوع الملابس', 'Hanging the clothes': 'نعلّق الملابس',
  'Drag to browse. Tap a piece to take it off the rail.': 'اسحب للتصفّح. اضغط على قطعة لتأخذها من العلّاقة.',
  'The clothing rack. Use the arrow keys to move along it and Enter to take a piece off.': 'علّاقة الملابس. استخدم مفاتيح الأسهم للتنقّل ومفتاح Enter لأخذ قطعة.',
  'Previous piece': 'القطعة السابقة', 'Next piece': 'القطعة التالية', 'Details': 'التفاصيل', 'Turn it around': 'اقلبها',
  'Drag the piece to turn it': 'اسحب القطعة لتدويرها',
  'The rack couldn’t open on this device. The Men and Women pages have everything.': 'تعذّر فتح العلّاقة على هذا الجهاز. ستجد كل القطع في صفحتي الرجال والنساء.',

  // bag and checkout
  '{line}, added to bag': '{line}، أُضيفت إلى الحقيبة',
  'Back to bag': 'العودة للحقيبة', 'Order placed': 'تم الطلب',
  'That’s your order number. We’ll call {phone} to confirm, then you pay {total} when it arrives.': 'هذا رقم طلبك. سنتصل على {phone} للتأكيد، ثم تدفع {total} عند الاستلام.',
  'Keep looking': 'واصل التصفّح', 'Nothing in here yet. Start with a tee.': 'الحقيبة فارغة. ابدأ بتيشيرت.', 'See the T-shirts': 'شاهد التيشيرتات',
  'Women’s': 'نسائي', 'Men’s': 'رجالي', 'One fewer': 'أنقص واحدة', 'Remove': 'احذف', 'One more': 'زد واحدة',
  'Total': 'المجموع', 'Check out': 'إتمام الطلب', 'Delivery': 'التوصيل', 'Name': 'الاسم', 'Mobile number': 'رقم الهاتف', '8 digits': '8 أرقام',
  'Area': 'المنطقة', 'Salmiya': 'السالمية', 'Block, street and house': 'القطعة والشارع والمنزل',
  'Anything the driver should know (optional)': 'ملاحظات للسائق (اختياري)', 'Pay on delivery': 'الدفع عند الاستلام', 'Place order': 'أرسل الطلب', 'Placing order': 'جارٍ إرسال الطلب',
  'Enter a Kuwaiti mobile number with 8 digits.': 'أدخل رقم هاتف كويتي من 8 أرقام.',
  'Check your name, area and address, then try again.': 'تحقّق من الاسم والمنطقة والعنوان ثم حاول مجددًا.',
  'Something in your bag is no longer sold in that size or colour. Go back to the bag and change it.': 'إحدى قطع الحقيبة لم تعد متوفرة بهذا المقاس أو اللون. ارجع للحقيبة وغيّرها.',
  'Too many orders from this number in the last hour. Try again later.': 'طلبات كثيرة من هذا الرقم خلال الساعة الماضية. حاول لاحقًا.',
  'Enter your name.': 'أدخل اسمك.', 'Enter your area.': 'أدخل منطقتك.', 'Enter your block, street and house number.': 'أدخل القطعة والشارع ورقم المنزل.',
  'The order didn’t go through. Check your connection and try again. Your bag is saved.': 'لم يُرسل الطلب. تحقّق من الاتصال وحاول مجددًا. حقيبتك محفوظة.',
  'KD': 'د.ك', 'cm': 'سم',
};
export const t = (s, v) => {
  let out = ar && AR[s] !== undefined ? AR[s] : s;
  if (v) for (const [k, x] of Object.entries(v)) out = out.split(`{${k}}`).join(x);
  return out;
};

/* names of things in the catalogue */
const CATS_AR = { tees: 'تيشيرتات', longsleeves: 'أكمام طويلة', tanks: 'فانيلات', polos: 'بولو', shirts: 'قمصان', sweatshirts: 'سويت شيرت', hoodies: 'هوديات', halfzips: 'بنصف سحّاب', knitwear: 'تريكو', overshirts: 'أوفرشيرت', leather: 'جاكيتات جلد', jackets: 'جاكيتات', dresses: 'فساتين', skirts: 'تنانير', jeans: 'جينز', trousers: 'بناطيل', joggers: 'بناطيل رياضية', leggings: 'ليقنز', shorts: 'شورتات', underwear: 'ملابس داخلية', socks: 'جوارب', hats: 'قبعات' };
const DYES_AR = { white: 'أبيض', grey: 'رمادي', black: 'أسود', navy: 'كحلي', sky: 'سماوي', olive: 'زيتي', sand: 'رملي', wine: 'خمري', brown: 'بني' };
const FABRIC_AR = { 'Cotton jersey': 'جيرسيه قطني', 'Heavyweight cotton jersey': 'جيرسيه قطني ثقيل', 'Waffle-knit cotton': 'قطن بنسيج الوافل', 'Ribbed cotton': 'قطن مضلّع', 'Heavyweight cotton': 'قطن ثقيل', 'Cotton piqué': 'قطن بيكيه', 'Cotton oxford': 'قطن أكسفورد', 'Washed linen': 'كتان مغسول', 'Brushed cotton flannel': 'فلانيل قطني ممشّط', 'Brushed cotton fleece': 'فليس قطني ممشّط', 'Heavyweight fleece': 'فليس ثقيل', 'Ribbed cotton knit': 'تريكو قطني مضلّع', 'Stretch nylon': 'نايلون مطّاط', 'Merino wool': 'صوف ميرينو', 'Chunky cotton knit': 'تريكو قطني سميك', 'Fine-rib knit': 'تريكو بضلع ناعم', 'Cotton twill': 'قطن تويل', 'Cotton corduroy': 'قطن كوردروي', 'Brushed wool blend': 'مزيج صوف ممشّط', 'Full-grain leather': 'جلد طبيعي كامل الحبيبات', 'Soft lambskin': 'جلد غنم ناعم', 'Rigid denim': 'دنيم متماسك', 'Padded nylon': 'نايلون مبطّن', 'Quilted nylon': 'نايلون محشو', 'Cotton denim': 'دنيم قطني', 'Stretch denim': 'دنيم مطّاط', 'Wool blend': 'مزيج صوف', 'Stretch cotton': 'قطن مطّاط', 'Cotton poplin': 'قطن بوبلين', 'Satin': 'ساتان', 'Ribbed modal': 'مودال مضلّع', 'Stretch fleece': 'فليس مطّاط', 'Ribbed wool blend': 'مزيج صوف مضلّع', 'Soft wool blend': 'مزيج صوف ناعم', 'Lambskin': 'جلد غنم', 'Ribbed knit': 'تريكو مضلّع', 'Twill': 'تويل', 'Stretch jersey': 'جيرسيه مطّاط', 'Cotton': 'قطن', 'Chunky rib knit': 'تريكو بضلع سميك' };
const P = {
  tee: ['تيشيرت برقبة دائرية', 'أول ما تمدّ يدك إليه. رقبة مضلّعة وقصّة مستقيمة وأكمام إلى منتصف الذراع.'],
  'tee-boxy': ['تيشيرت ثقيل واسع', 'قماش أسمك، وجسم أعرض، وكتف منسدل.'],
  'tee-pocket': ['تيشيرت بجيب', 'تيشيرت الرقبة الدائرية مع جيب واحد على الصدر.'],
  longsleeve: ['تيشيرت بأكمام طويلة', 'بأكمام كاملة وأساور مضلّعة تبقى حيث ترفعها.'],
  henley: ['هنلي', 'أكمام طويلة وثلاثة أزرار عند الرقبة.'],
  'ls-waffle': ['أكمام طويلة وافل', 'نسيج مربّعات يحفظ قليلًا من الدفء.'],
  tank: ['فانيلة مضلّعة', 'قريبة من الجسم بحواف مكفوفة. تُلبس وحدها أو تحت أي شيء.'],
  'tank-athletic': ['فانيلة رياضية', 'فتحة ذراع عميقة كي لا يعيقك شيء.'],
  'tank-square': ['فانيلة ثقيلة', 'حمالات عريضة ورقبة مرتفعة وجسم مريح.'],
  polo: ['بولو', 'ثلاثة أزرار وياقة تريكو وأكمام مضلّعة. أناقة بلا تكلّف.'],
  'polo-long': ['بولو بأكمام طويلة', 'البولو بأكمام كاملة وأساور مضلّعة.'],
  'polo-zip': ['بولو بسحّاب', 'سحّاب قصير بدل الأزرار وحافة مضلّعة.'],
  shirt: ['قميص أكسفورد', 'قميص بأزرار وجيب على الصدر وحافة منحنية، يليق مُدخلًا أو خارجًا.'],
  'shirt-linen': ['قميص كتان صيفي', 'أكمام قصيرة وياقة مفتوحة لأشهر الحر.'],
  'shirt-flannel': ['قميص فلانيل مربّعات', 'ناعم ومربّع النقشة ودافئ بما يكفي ليُلبس مفتوحًا.'],
  sweatshirt: ['سويت شيرت', 'تضليع عند الرقبة والأساور والحافة. ناعم من الداخل وبسيط من الخارج.'],
  'sweat-boxy': ['سويت شيرت واسع', 'قصير وعريض بكتف منسدل.'],
  'sweat-raglan': ['سويت شيرت راجلان', 'درزات من الرقبة إلى الإبط تمنح الكتف حرية الحركة.'],
  hoodie: ['هودي', 'قلنسوة عميقة ورباط وجيب يتّسع لليدين.'],
  'hoodie-zip': ['هودي بسحّاب', 'سحّاب كامل ورباط وجيبان.'],
  'hoodie-boxy': ['هودي ثقيل', 'هودي سميك وقصير بلا رباط.'],
  halfzip: ['سويت شيرت بنصف سحّاب', 'ياقة واقفة بسحّاب حتى الصدر.'],
  'halfzip-knit': ['تريكو مضلّع بنصف سحّاب', 'تضليع ناعم يرفع من أناقة الجينز.'],
  'halfzip-tech': ['تدريب بنصف سحّاب', 'خفيف وأملس، بجيب بسحّاب للمفاتيح.'],
  'knit-crew': ['كنزة صوف', 'تريكو بسيط برقبة دائرية يُلبس تحت الجاكيت.'],
  'knit-cable': ['كنزة مجدولة', 'جدائل في المقدمة وأساور مضلّعة عميقة.'],
  'knit-turtle': ['كنزة برقبة عالية', 'رقبة مطوية وقصّة ضيقة.'],
  overshirt: ['أوفرشيرت', 'أثقل من القميص وأخف من الجاكيت. جيبان بأزرار على الصدر.'],
  'overshirt-cord': ['أوفرشيرت كوردروي', 'كوردروي عريض بجيبين بغطاء.'],
  'overshirt-wool': ['جاكيت قميص صوف', 'قميص دافئ بجيبين عند الخصر.'],
  'leather-biker': ['جاكيت بايكر', 'سحّاب مائل وصدر عريض وحافة بحزام.'],
  'leather-bomber': ['بومبر جلد', 'ياقة وأساور وحافة مضلّعة حول جلد ناعم.'],
  'leather-racer': ['جاكيت ريسر', 'جاكيت جلد بخطوط نظيفة وياقة قصيرة.'],
  'jacket-denim': ['جاكيت جينز', 'القصّة الكلاسيكية: جيبان بغطاء وأزرار معدنية.'],
  'jacket-bomber': ['جاكيت بومبر', 'حشوة خفيفة وحواف مضلّعة وسحّاب على الكم.'],
  'jacket-puffer': ['جاكيت منفوخ', 'خطوط محشوّة مخيطة وياقة عالية.'],
  jeans: ['جينز مستقيم', 'خمسة جيوب وساق مستقيمة وخياطة بارزة وبهتان خفيف عند الفخذ.'],
  'jeans-slim': ['جينز ضيق', 'ملاصق عند الفخذ وضيق عند الكاحل.'],
  'jeans-wide': ['جينز واسع', 'خصر أعلى وساق تبقى واسعة حتى الأرض.'],
  chinos: ['تشينو', 'ساق مستقيمة وجيوب مائلة ومقدمة نظيفة. يأخذ طابع ما تلبسه فوقه.'],
  'trousers-tailored': ['بنطلون بكسرات', 'كسرتان وخط مكويّ للأيام التي تستدعي ذلك.'],
  'trousers-cargo': ['بنطلون كارجو', 'ساق أوسع وجيب بزر على كل فخذ.'],
  joggers: ['بنطلون رياضي', 'خصر مطاطي ورباط وكاحل مضلّع. النصف الآخر للسويت شيرت.'],
  'joggers-straight': ['بنطلون رياضي مستقيم', 'الخصر الناعم نفسه مع كاحل مستقيم مريح.'],
  'joggers-cargo': ['رياضي كارجو', 'بنطلون رياضي بجيوب فخذ تُغلق بأزرار.'],
  shorts: ['شورت مطاطي', 'خصر مطاطي برباط، طوله فوق الركبة بقليل.'],
  'shorts-denim': ['شورت جينز', 'جينز بخمسة جيوب مقصوص فوق الركبة.'],
  'shorts-sweat': ['شورت رياضي ناعم', 'شورت ناعم للنادي وللبيت.'],
  boxers: ['بوكسر ضيق', 'خصر ناعم ومقدمة مشكّلة وساق أطول.'],
  trunks: ['ترانك', 'البوكسر الضيق بساق أقصر.'],
  'boxers-loose': ['بوكسر منسوج', 'واسع وخفيف بخصر مطاطي.'],
  'w-tee': ['تيشيرت ضيق', 'تيشيرت برقبة دائرية وأكمام قصيرة.'],
  'w-tee-baby': ['بيبي تي', 'قصير وضيق بأكمام صغيرة.'],
  'w-tee-over': ['تيشيرت واسع', 'اتساع مستعار من خزانته، بكتف منسدل.'],
  'w-tank': ['توب مضلّع', 'تضليع ملاصق برقبة مقوّرة.'],
  'w-cami': ['كامي ساتان', 'حمالات رفيعة ولمعة ناعمة.'],
  'w-tank-high': ['توب قصير برقبة عالية', 'كتف مكشوف وخصر قصير.'],
  'w-ls': ['بأكمام طويلة ضيق', 'تضليع نحيف يُلبس تحت أي شيء.'],
  'w-ls-crop': ['قصير بأكمام طويلة', 'رقبة واسعة وجسم قصير.'],
  'w-ls-turtle': ['توب برقبة عالية', 'رقبة مطوية على توب كأنه جلد ثانٍ.'],
  'w-shirt': ['قميص مفصّل', 'قميص بأزرار وقصّة مشكّلة وحافة منحنية.'],
  'w-shirt-over': ['قميص واسع', 'طويل ومريح وسهل فوق التوب.'],
  'w-shirt-linen': ['قميص كتان قصير', 'واسع بأكمام قصيرة ومنعش.'],
  'w-sweat': ['سويت شيرت', 'مريح ومضلّع وناعم.'],
  'w-sweat-crop': ['سويت شيرت قصير', 'أكمام راجلان وحافة عند الخصر.'],
  'w-sweat-over': ['سويت شيرت واسع', 'الكبير، طويل بما يكفي مع الليقنز.'],
  'w-hoodie': ['هودي', 'قلنسوة عميقة وجيب أمامي.'],
  'w-hoodie-crop': ['هودي قصير', 'ينتهي عند الخصر.'],
  'w-hoodie-zip': ['هودي بسحّاب', 'طبقة مفصّلة بسحّاب كامل.'],
  'w-halfzip': ['سويت شيرت بنصف سحّاب', 'ياقة واقفة بسحّاب حتى الصدر.'],
  'w-halfzip-knit': ['تريكو بنصف سحّاب', 'تضليع ناعم وياقة مرتبة بسحّاب.'],
  'w-halfzip-crop': ['تدريب بنصف سحّاب', 'قصير وأملس للجري.'],
  'w-knit': ['كنزة مجدولة', 'جدائل وكتف منسدل.'],
  'w-knit-turtle': ['كنزة مضلّعة برقبة عالية', 'ملاصقة ودافئة وطويلة الأكمام.'],
  'w-cardigan': ['كارديغان', 'رقبة V وأزرار وجيبان.'],
  'w-leather-biker': ['جاكيت بايكر', 'قصير بحزام وقصّة ملاصقة.'],
  'w-leather-bomber': ['بومبر جلد', 'بومبر جلد مريح بحواف مضلّعة.'],
  'w-leather-racer': ['جاكيت ريسر', 'خطوط بسيطة وياقة قصيرة.'],
  'w-jacket-denim': ['جاكيت جينز', 'جاكيت قصير بأزرار معدنية.'],
  'w-jacket-puffer': ['جاكيت منفوخ', 'قصير ومحشو وخفيف.'],
  'w-blazer': ['بليزر مفصّل', 'بليزر مشكّل بزرين وجيوب بغطاء.'],
  'w-dress-tee': ['فستان تيشيرت', 'تيشيرت طويل يكفي إطلالة كاملة.'],
  'w-dress-slip': ['فستان سليب', 'حمالات رفيعة وتنورة طويلة انسيابية.'],
  'w-dress-knit': ['فستان ميدي مضلّع', 'تضليع ملاصق من رقبة عالية إلى منتصف الساق.'],
  'w-skirt-denim': ['تنورة جينز قصيرة', 'خمسة جيوب وقصّة A قصيرة.'],
  'w-skirt-pleat': ['تنورة بليسيه', 'كسرات حادّة تتحرك معك.'],
  'w-skirt-slip': ['تنورة ساتان ميدي', 'ساتان بقصّة مائلة ينسدل إلى منتصف الساق.'],
  'w-jeans': ['جينز مستقيم', 'خصر عالٍ وساق مستقيمة.'],
  'w-jeans-skinny': ['جينز سكيني', 'ملاصق من الورك إلى الكاحل.'],
  'w-jeans-wide': ['جينز بساق واسعة', 'خصر عالٍ وانسدال عريض.'],
  'w-trousers': ['بنطلون واسع مفصّل', 'كسرات عند الخصر وساق عريضة مكويّة.'],
  'w-trousers-cargo': ['بنطلون كارجو', 'واسع بجيوب على الفخذ.'],
  'w-trousers-linen': ['بنطلون كتان برباط', 'خصر مريح للأيام الدافئة.'],
  'w-leggings': ['ليقنز', 'خصر عريض وطول كامل.'],
  'w-leggings-capri': ['ليقنز كابري', 'ينتهي تحت الركبة.'],
  'w-leggings-flare': ['ليقنز فلير', 'ملاصق حتى الركبة ثم يتّسع.'],
  'w-shorts-denim': ['شورت جينز', 'شورت بخصر عالٍ وخمسة جيوب.'],
  'w-shorts-tailored': ['شورت مفصّل', 'بكسرات، إلى منتصف الفخذ، وأنيق.'],
  'w-shorts-bike': ['شورت دراجة', 'شورت ملاصق للنادي أو تحت تيشيرت طويل.'],
  socks: ['جوارب كرو', 'زوج واحد. ساق مضلّعة وقدم ملساء وكعب ومقدمة مشكّلان.'],
  'socks-ankle': ['جوارب كاحل', 'زوج واحد، ينتهي فوق الحذاء مباشرة.'],
  'socks-sport': ['جوارب رياضية', 'زوج واحد بخطين في الأعلى.'],
  beanie: ['قبعة صوف', 'تضليع عميق وحافة مطوية.'],
  'beanie-short': ['قبعة الصيّاد', 'قصيرة وسميكة تُلبس فوق الأذنين.'],
  'beanie-bobble': ['قبعة بكرة', 'قبعة صوف تعلوها كرة.'],
};

/** A catalogue row with its Arabic words, when Arabic is chosen. */
export const localise = p => !ar ? p : { ...p, fabricEn: p.fabric, name: P[p.id]?.[0] || p.name, about: P[p.id]?.[1] || p.about, fabric: FABRIC_AR[p.fabric] || p.fabric };
export function localiseShared(CATS, DYES) {
  if (!ar) return;
  for (const k in CATS) CATS[k] = CATS_AR[k] || CATS[k];
  for (const k in DYES) DYES[k].name = DYES_AR[k] || DYES[k].name;
}

/** Puts the document itself into the chosen language: direction, title, and every element marked data-t. */
export function localisePage() {
  document.documentElement.lang = lang;
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  if (!ar) return;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-ta]')) el.setAttribute('aria-label', t(el.dataset.ta));
  for (const el of document.querySelectorAll('[data-alt]')) el.alt = t(el.dataset.alt);
}
