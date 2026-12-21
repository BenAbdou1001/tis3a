// Every visible Arabic string of the web app, and the only file allowed to hold Arabic text (a test enforces it).
// Keys are `<feature>.<area>.<name>`; read them with `t()` from './t'. A plural entry lists the CLDR forms of
// Arabic (zero, one, two, few, many, other) and receives `{count}`; `other` is required.

// Glossary (identical in web and mobile, guides/frontend/i18n-rtl.md): نقطة (9 نقاط)، فترة، جلسة، مجال، عادة،
// ختام اليوم، مراجعة الأسبوع، إعادة التوازن، يوم راحة، سجلّ. A habit that is done is «أُنجزت».
// Copy rules (C6.1, the Arabic content style guide): buttons, links and menu items use the verbal noun (حفظ، تسجيل
// الدخول، بدء الجلسة); hints, placeholders and error fixes use the imperative (اكتب، اختر). No «تم + مصدر», no
// «الخاص بـ», no «بشكل»، no «يرجى»، no exclamation mark, no «فشل», no blame or score. Errors say what to do next.
// Digits are Latin. The landing CTA «ابدأ الآن» is the one imperative button (marketing).

export type PluralForms = { readonly other: string } & {
  readonly [form in Exclude<Intl.LDMLPluralRule, 'other'>]?: string
}

/** Each language in its own name, whatever the current language (a language switch always reads this way). */
export const LANGUAGE_NAMES = { ar: 'العربية', en: 'English' } as const

interface Dictionary {
  readonly [key: string]: string | PluralForms | Dictionary
}

export const ar = {
  brand: { name: 'تسعة', title: 'تسعة · tis3a' },
  prayers: {
    fajr: 'الفجر',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
  },
  blocks: {
    before_fajr: 'قبل الفجر',
    after_fajr: 'بعد الفجر',
    before_dhuhr: 'قبل الظهر',
    after_dhuhr: 'بعد الظهر',
    before_asr: 'قبل العصر',
    after_asr: 'بعد العصر',
    before_maghrib: 'قبل المغرب',
    after_maghrib: 'بعد المغرب',
    before_isha: 'قبل العشاء',
    after_isha: 'بعد العشاء',
  },
  time: {
    hourUnit: 'س',
    minuteUnit: 'د',
    inMinutes: {
      zero: 'الآن',
      one: 'بعد دقيقة',
      two: 'بعد دقيقتين',
      few: 'بعد {count} دقائق',
      many: 'بعد {count} دقيقة',
      other: 'بعد {count} دقيقة',
    },
  },
  common: {
    cancel: 'إلغاء',
    close: 'إغلاق',
    retry: 'إعادة المحاولة',
    pending: 'جارٍ التنفيذ…',
    listSeparator: '، ',
    // Keyed by weekday number, 0 = Monday … 6 = Sunday.
    weekdays: {
      '0': 'الاثنين',
      '1': 'الثلاثاء',
      '2': 'الأربعاء',
      '3': 'الخميس',
      '4': 'الجمعة',
      '5': 'السبت',
      '6': 'الأحد',
    },
    failed: 'تعذّر إكمال العملية. حاول مرة أخرى.',
    undo: 'تراجع',
    dirty: {
      title: 'تجاهل التغييرات؟',
      description: 'التعديلات التي لم تحفظها ستضيع.',
      confirm: 'تجاهل',
    },
    ringLabel: '{filled} من 9',
    stepper: { decrease: 'إنقاص', increase: 'زيادة' },
    swatches: {
      violet: 'بنفسجي',
      slate: 'أزرق رمادي',
      ochre: 'أصفر ترابي',
      rose: 'وردي',
      forest: 'أخضر داكن',
      teal: 'أخضر مزرق',
      brick: 'قرميدي',
      khaki: 'كاكي',
    },
    unexpected: {
      title: 'حدث خطأ غير متوقع',
      description: 'حاول مرة أخرى بعد لحظات.',
    },
    citySearch: {
      label: 'المدينة',
      placeholder: 'ابحث عن مدينة',
      hint: 'اكتب حرفين على الأقل.',
      pending: 'جارٍ البحث…',
      emptyTitle: 'لم نجد مدينة بهذا الاسم',
      emptyDescription: 'جرّب كتابة اسم المدينة بطريقة أخرى.',
      results: 'نتائج البحث',
    },
  },
  // `errors.<module>.<statusCodeKey>` mirrors the API envelope; anything unknown shows `errors.generic`.
  errors: {
    generic: 'تعذّر إكمال العملية. حاول مرة أخرى.',
    app: {
      unauthorized: 'انتهت جلستك. سجّل الدخول من جديد.',
      forbidden: 'ليست لديك صلاحية لهذا الإجراء.',
      tooManyRequests: 'طلبات كثيرة في وقت قصير. حاول بعد قليل.',
    },
    request: {
      validation: 'راجع ما أدخلته ثم حاول مرة أخرى.',
    },
    auth: {
      invalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      useGoogle: 'هذا الحساب مرتبط بـ Google، فسجّل الدخول بحساب Google.',
      tokenInvalid:
        'انتهت صلاحية هذا الرابط أو لم يعد صالحًا. اطلب رابطًا جديدًا.',
      // `{count}` is the minutes left before the next try.
      tooManyAttempts: {
        zero: 'محاولات كثيرة. حاول بعد قليل.',
        one: 'محاولات كثيرة. حاول بعد دقيقة.',
        two: 'محاولات كثيرة. حاول بعد دقيقتين.',
        few: 'محاولات كثيرة. حاول بعد {count} دقائق.',
        many: 'محاولات كثيرة. حاول بعد {count} دقيقة.',
        other: 'محاولات كثيرة. حاول بعد {count} دقيقة.',
      },
    },
    account: {
      confirmationMismatch: 'العبارة غير مطابقة. اكتبها كما تظهر.',
    },
    users: {
      emailTaken: 'لهذا البريد حساب بالفعل.',
      settingsIncomplete: 'أضف موقعك في الإعدادات لتظهر أوقات الصلاة.',
    },
    insights: {
      rangeTooLong: 'اختر مدة لا تتجاوز 366 يومًا.',
    },
    areas: {
      notFound: 'لم نعثر على هذا المجال.',
      nameTaken: 'لديك مجال بهذا الاسم.',
      hasOpenTasks: 'أنجز مهامه المفتوحة أو انقلها إلى مجال آخر، ثم أرشفه.',
    },
    tasks: {
      notFound: 'لم نعثر على هذه المهمة.',
      areaMismatch: 'هذه الفئة الفرعية من مجال آخر. اختر فئة من هذا المجال.',
    },
    plans: {
      notFound: 'لا توجد خطة لهذا الأسبوع.',
      alreadyExists: 'لهذا الأسبوع خطة بالفعل.',
      pointsNotNine: 'وزّع 9 نقاط بالضبط.',
      goalTooShort: 'اكتب هدفًا من 10 أحرف على الأقل.',
      weekOver: 'انتهى هذا الأسبوع. خطّط للأسبوع الحالي أو القادم.',
      weekInvalid: 'خطّط لهذا الأسبوع أو للأسبوع القادم فقط.',
      rebalanceUnchanged: 'غيّر نقاط مجال واحد على الأقل.',
    },
    sessions: {
      notFound: 'لم نعثر على هذه الجلسة أو مجالها أو مهمتها.',
      overlap: 'تتداخل مع جلسة أخرى مسجّلة.',
      inFuture: 'اجعل نهاية الجلسة الآن أو قبله.',
      outOfWindow: 'سجّل عملًا من هذا الأسبوع فقط، حتى 7 أيام مضت.',
      timerRunning: 'لديك مؤقّت يعمل الآن. أوقفه أولًا.',
      noTimer: 'لا مؤقّت يعمل الآن.',
    },
    reviews: {
      alreadyCompleted: 'أنهيت مراجعة هذا الأسبوع بالفعل.',
      carryInvalid: 'تغيّرت مهام هذا الأسبوع. راجع الترحيل وحاول مرة أخرى.',
    },
    habits: {
      notFound: 'لم نعثر على هذه العادة.',
      alreadyChecked: 'أُنجزت هذه العادة اليوم بالفعل.',
      notToday: 'أنجز العادة أو تراجع عن إنجازها لليوم فقط.',
    },
    closes: {
      notFound: 'لم نعثر على ختام هذا اليوم.',
      alreadyClosed: 'خُتم هذا اليوم بالفعل.',
      locked: 'قُفل اليوم عند الفجر، فلا يتغيّر ختامه بعد الآن.',
      tooEarly: 'يُتاح ختام اليوم بعد العشاء.',
    },
    render: {
      failed: 'تعذّر تجهيز الصورة.',
    },
  },
  auth: {
    layout: { home: 'تسعة، الصفحة الرئيسية' },
    google: 'المتابعة باستخدام Google',
    divider: 'أو بالبريد الإلكتروني',
    fields: {
      name: 'الاسم',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      newPassword: 'كلمة المرور الجديدة',
      confirmPassword: 'تأكيد كلمة المرور',
      showPassword: 'إظهار كلمة المرور',
      hidePassword: 'إخفاء كلمة المرور',
    },
    validation: {
      nameRequired: 'أدخل اسمك.',
      nameTooLong: 'اكتب اسمًا لا يتجاوز 80 حرفًا.',
      emailRequired: 'أدخل بريدك الإلكتروني.',
      emailInvalid: 'اكتب بريدًا صحيحًا، مثل name@example.com.',
      passwordRequired: 'أدخل كلمة المرور.',
      passwordTooShort: 'اكتب كلمة مرور من 10 أحرف على الأقل.',
      passwordTooLong: 'اكتب كلمة مرور لا تتجاوز 128 حرفًا.',
      confirmRequired: 'أعد كتابة كلمة المرور.',
      passwordMismatch: 'كلمتا المرور غير متطابقتين.',
    },
    forgot: {
      title: 'استعادة كلمة المرور',
      subtitle: 'أدخل بريدك الإلكتروني ونرسل لك رابط إعادة التعيين.',
      submit: 'إرسال الرابط',
      sent: 'إن كان لهذا البريد حساب، فسيصله رابط إعادة التعيين.',
      back: 'العودة إلى تسجيل الدخول',
    },
    reset: {
      title: 'كلمة مرور جديدة',
      subtitle: 'اختر كلمة مرور جديدة لحسابك.',
      submit: 'حفظ كلمة المرور',
      invalidTitle: 'الرابط غير صالح',
      requestNew: 'اطلب رابطًا جديدًا',
    },
    verify: {
      pendingTitle: 'جارٍ التحقق من بريدك…',
      successTitle: 'تأكّد بريدك',
      successBody: 'شكرًا لك، صار بريدك الإلكتروني مؤكَّدًا.',
      toToday: 'الانتقال إلى اليوم',
      failedTitle: 'تعذّر التحقق',
      toLogin: 'تسجيل الدخول',
      banner: 'أكّد بريدك الإلكتروني',
      bannerBody: 'أرسلنا رابط التحقق إلى {email}. افتحه لتأكيد حسابك.',
    },
    login: {
      title: 'أهلًا بعودتك',
      subtitle: 'سجّل دخولك لتتابع أسبوعك.',
      submit: 'تسجيل الدخول',
      forgot: 'نسيت كلمة المرور؟',
      noAccount: 'ليس لديك حساب؟',
      toRegister: 'إنشاء حساب',
      googleFailed:
        'تعذّر تسجيل الدخول بحساب Google. حاول مرة أخرى أو سجّل الدخول ببريدك.',
      expired: 'انتهت جلستك. سجّل الدخول من جديد.',
    },
    register: {
      title: 'أنشئ حسابك',
      subtitle: 'حساب واحد، وأسبوع بتسع نقاط.',
      submit: 'إنشاء الحساب',
      hasAccount: 'لديك حساب بالفعل؟',
      toLogin: 'تسجيل الدخول',
      emailTakenLogin: 'تسجيل الدخول بهذا البريد',
      passwordHint: '10 أحرف على الأقل.',
      passwordOk: 'كلمة مرور مناسبة.',
      // `{count}` is how many characters are still missing.
      passwordRemaining: {
        one: 'يبقى حرف واحد.',
        two: 'يبقى حرفان.',
        few: 'تبقّت {count} أحرف.',
        many: 'تبقّى {count} حرفًا.',
        other: 'تبقّى {count} حرفًا.',
      },
    },
  },
  onboarding: {
    // `{current}` and `{total}` are step numbers; the first step is signing in.
    step: '{current} من {total}',
    stepLabel: 'الخطوة {current} من {total}',
    location: {
      title: 'أين أنت؟',
      inCity: 'أنت في {city}',
      explain: 'نستخدم موقعك لحساب مواقيت الصلاة. سيطلب المتصفح إذنك.',
      locating: 'جارٍ تحديد موقعك…',
      // `{date}` is the full date; the method name follows in its own (often Latin) run.
      today: 'مواقيت اليوم · {date} · ',
      timesLabel: 'مواقيت الصلاة اليوم',
      looksRight: 'تأكيد المدينة',
      chooseOther: 'اختيار مدينة أخرى',
      saving: 'جارٍ الحفظ…',
      timesFailed: 'تعذّر تحميل المواقيت.',
      placeFailed: 'تعذّر تحديد مدينتك. ابحث عنها بالاسم.',
    },
    account: {
      method: 'طريقة الحساب',
      weekStart: 'يبدأ أسبوعك يوم',
    },
    methods: {
      isna: 'أمريكا الشمالية (ISNA)',
      mwl: 'رابطة العالم الإسلامي',
      egyptian: 'الهيئة المصرية العامة للمساحة',
      umm_al_qura: 'أم القرى (مكة المكرمة)',
      karachi: 'جامعة العلوم الإسلامية بكراتشي',
      dubai: 'دبي',
      kuwait: 'الكويت',
      qatar: 'قطر',
      singapore: 'سنغافورة',
      turkey: 'رئاسة الشؤون الدينية (تركيا)',
      tehran: 'معهد الجيوفيزياء بطهران',
      moonsighting: 'لجنة رؤية الهلال',
      algeria: 'وزارة الشؤون الدينية (الجزائر)',
    },
    plan: {
      title: 'خطّط أسبوعك الأول',
      description:
        'هدف واحد، والمهام التي تعني إنجازه، و9 نقاط لمجالاتك. العادات تُضاف لاحقًا من اليوم.',
      back: 'رجوع',
      ready: 'أسبوعك جاهز',
      saved: 'خطة هذا الأسبوع محفوظة. أكمل للدخول إلى يومك.',
      finish: 'متابعة',
    },
  },
  settings: {
    title: 'الإعدادات',
    sections: 'أقسام الإعدادات',
    failed: 'تعذّر تحميل الإعدادات.',
    saveFailed: 'تعذّر حفظ التغيير.',
    soon: 'يظهر هذا القسم قريبًا.',
    account: {
      title: 'الحساب',
      // `{methods}` lists how the user signs in.
      signIn: 'طرق الدخول: {methods}',
      google: 'Google',
      password: 'البريد وكلمة المرور',
      theme: 'المظهر',
      themes: { system: 'حسب الجهاز', light: 'فاتح', dark: 'داكن' },
      name: 'الاسم',
      saveName: 'حفظ الاسم',
      nameSaved: 'حُفظ الاسم',
      verified: 'مؤكَّد',
      signOut: 'تسجيل الخروج',
    },
    location: {
      title: 'الموقع ومواقيت الصلاة',
      city: 'المدينة',
      none: 'لم تحدد مدينتك بعد.',
      change: 'تغيير',
      today: 'مواقيت اليوم',
      timesFailed: 'تعذّر تحميل المواقيت.',
      method: 'طريقة الحساب',
      madhab: 'طريقة حساب العصر',
      madhabs: { shafi: 'الشافعي', hanafi: 'الحنفي' },
      highLat: 'قاعدة خطوط العرض العالية',
      highLatRules: {
        middle_of_the_night: 'منتصف الليل',
        seventh_of_the_night: 'سُبع الليل',
        twilight_angle: 'زاوية الشفق',
      },
    },
    day: {
      title: 'يومك',
      intro: 'العادات في الوقت نفسه كل يوم، وبقية كل فترة للتركيز أو للراحة.',
      habits: 'العادات',
      blocks: 'الفترات',
      // `{block}` is the block name, e.g. "قبل الفجر".
      blockLabel: '{block}: استخدم هذا الوقت لـ',
      focus: 'تركيز',
      rest: 'راحة',
      absent: 'لا تأتي اليوم',
      applied: 'يُطبَّق من اليوم',
      alsoInSettings: 'تجده أيضًا في الإعدادات · يومك',
      failed: 'تعذّر تحميل الفترات.',
      empty: 'لا فترات لعرضها اليوم.',
    },
    reminders: { title: 'تذكير الصلاة' },
    week: {
      title: 'الأسبوع',
      start: 'يبدأ الأسبوع يوم',
      startNote: 'إن كان أسبوعك مخطَّطًا، يُطبَّق بعد انتهائه',
      startFrom: 'تبدأ الأسابيع من {day} {date}؛ الأيام قبله أسبوع قصير',
      target: 'الهدف الأسبوعي (ساعات)',
      // `{hours}` is the hours of focus one point is worth, e.g. "2.1".
      perPoint: '~{hours} س لكل نقطة',
      save: 'حفظ الهدف',
      saving: 'جارٍ الحفظ…',
    },
    data: {
      title: 'بياناتك',
      exportJson: 'تصدير JSON',
      exportCsv: 'تصدير CSV',
      export: 'تصدير البيانات',
      exported: 'جُهّز ملف بياناتك',
      delete: 'حذف الحساب',
      deleteHint: 'يُحذف حسابك وكل بياناتك نهائيًا.',
      deleteButton: 'حذف',
      deleteTitle: 'حذف حسابك نهائيًا؟',
      deleteDescription:
        'يُحذف حسابك وكل بياناتك: الخطط والمهام والجلسات والعادات والمراجعات والإعدادات. لا يمكن التراجع عن ذلك.',
      // `{phrase}` is the word to type, "احذف".
      deletePhrase: 'اكتب «{phrase}» للتأكيد',
      deleteConfirm: 'حذف حسابي',
    },
  },
  reminders: {
    master: 'ذكّرني قبل الصلاة',
    prayers: 'الصلوات',
    lead: 'وقت التذكير',
    atAdhan: 'عند الأذان',
    explain: 'ليصلك التذكير والتطبيق مغلق، اسمح لتسعة بإرسال الإشعارات.',
    allow: 'السماح بالإشعارات',
    inAppOnly: 'ستظهر داخل التطبيق فقط',
    iosInstall: 'أضف التطبيق إلى الشاشة الرئيسية',
    iosSteps:
      'ليصلك التذكير على الآيفون والآيباد: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».',
    failed: 'تعذّر تحميل إعدادات التذكير.',
    pushFailed: 'تعذّر تفعيل الإشعارات.',
    // `{prayer}` is the prayer's name, `{minutes}` the minutes left, `{time}` its time ("HH:MM").
    banner: '{prayer} بعد {minutes} د · {time}',
    dismiss: 'إخفاء التذكير',
  },
  areas: {
    editor: {
      createTitle: 'مجال جديد',
      editTitle: 'تعديل المجال',
      description: 'الاسم واللون والفئات الفرعية.',
      name: 'الاسم',
      namePlaceholder: 'مثلًا: العمل',
      swatch: 'لون المجال',
      create: 'إنشاء المجال',
      save: 'حفظ التغييرات',
      saved: 'حُفظ {area}',
      archive: 'أرشفة المجال',
      // `{area}` is the area name.
      archiveTitle: 'أرشفة {area}؟',
      archiveDescription:
        'يختفي المجال من قائمة المجالات ومن الخطط القادمة. تبقى جلساته وتُحسب في الرؤى.',
      archiveConfirm: 'أرشفة',
      archived: 'أُرشف {area}',
      openTasks: 'المهام المفتوحة',
    },
    subs: {
      title: 'الفئات الفرعية',
      count: 'اختيارية · {count}',
      emptyTitle: 'لا فئات فرعية بعد',
      emptyDescription: 'مفيدة حين يضم المجال أكثر من مشروع.',
      itemName: 'اسم الفئة الفرعية {index}',
      newName: 'اسم فئة فرعية جديدة',
      newPlaceholder: 'أضف فئة فرعية…',
      add: 'إضافة',
      moveUp: 'نقل {name} إلى الأعلى',
      moveDown: 'نقل {name} إلى الأسفل',
      remove: 'حذف {name}',
    },
    errors: {
      nameRequired: 'اكتب اسم المجال.',
      nameTooLong: 'اكتب اسمًا لا يتجاوز 40 حرفًا.',
      subNameRequired: 'اكتب اسم الفئة الفرعية.',
      subNameTooLong: 'اكتب اسمًا لا يتجاوز 40 حرفًا.',
    },
  },
  tasks: {
    editor: {
      createTitle: 'مهمة جديدة',
      editTitle: 'تعديل المهمة',
      description: 'العنوان والمجال وموعدها.',
      title: 'العنوان',
      titlePlaceholder: 'ما الذي يلزم إنجازه؟',
      notes: 'ملاحظات (اختيارية)',
      notesPlaceholder: 'سياق، روابط…',
      area: 'المجال',
      subCategory: 'الفئة الفرعية (اختيارية)',
      noSubCategory: 'بلا فئة فرعية',
      thisWeek: 'هذا الأسبوع',
      thisWeekHint: 'مخطّطة لهذا الأسبوع',
      isGoal: 'مهمة الهدف',
      isGoalHint: 'تُحسب ضمن هدف الأسبوع',
      done: 'منجزة',
      create: 'إضافة المهمة',
      save: 'حفظ التغييرات',
      delete: 'حذف المهمة',
      added: 'أُضيفت إلى {area}',
      saved: 'حُفظت المهمة',
      deleted: 'حُذفت المهمة',
      areasFailed: 'تعذّر تحميل المجالات.',
      noAreasTitle: 'لا مجالات بعد',
      noAreasDescription: 'أنشئ مجالًا في خطة الأسبوع، ثم أضف مهامه.',
    },
    errors: {
      titleRequired: 'اكتب عنوان المهمة.',
      titleTooLong: 'اكتب عنوانًا لا يتجاوز 200 حرف.',
      notesTooLong: 'اختصر الملاحظات إلى 2000 حرف أو أقل.',
      areaRequired: 'اختر مجالًا.',
    },
  },
  sessions: {
    // W2.7: the top-bar timer and the finish question.
    timer: {
      // FR-02: the chip's accessible name.
      label: 'جلسة جارية، {area} {time}، الانتقال إلى اليوم',
      focus: 'تركيز',
      stop: 'إيقاف الجلسة',
      // Acceptance: the error state, with retry.
      failed: 'تعذّر تحميل المؤقت',
      // FR-05
      title: '⏱ {time} · تسعة',
      // FR-03
      discarded: 'أقل من 5 دقائق، فلم تُحفظ',
    },
    finish: {
      question: 'هل أنهيت «{task}»؟',
      description: 'حُفظت الجلسة. إن أنجزت المهمة، تظهر التالية.',
      notYet: 'ليس بعد',
      yes: 'نعم، أنجزتها',
    },
    log: {
      open: 'تسجيل عمل سابق',
      title: 'تسجيل عمل',
      description: 'عمل أنجزته هذا الأسبوع ولم توقّته.',
      what: 'على ماذا عملت؟',
      area: 'المجال',
      task: 'المهمة في {area} (اختيارية)',
      noTask: 'بلا مهمة، تُحسب للمجال',
      noOpenTasks: 'لا مهام مفتوحة في {area}',
      when: 'متى؟',
      day: 'التاريخ',
      week: 'أيام هذا الأسبوع · {from} – {to}',
      thisWeek: 'هذا الأسبوع',
      notThisWeek: 'ليست هذا الأسبوع',
      todayDay: 'اليوم · {day}',
      // The summary's day when the log is for today.
      today: 'اليوم',
      ahead: '{day}، لم يأتِ بعد',
      length: 'كم استغرق؟',
      custom: 'وقت مخصّص',
      start: 'وقت البداية',
      end: 'وقت النهاية',
      placeholder: 'HH:MM',
      // FR-05: {area} · {task} · {day} HH:MM–HH:MM ({length}); {day} is "اليوم" for today; no task, no task part.
      summary: '{what} · {day} {range} ({length})',
      submit: 'تسجيل العمل',
      logged: 'سُجّلت {length} · {area}',
      noAreasTitle: 'لا مجالات بعد',
      noAreasDescription: 'أنشئ مجالًا في خطة الأسبوع، ثم سجّل عملك فيه.',
      problems: {
        areaRequired: 'اختر مجالًا.',
        startInvalid: 'اكتب وقت البداية هكذا: 14:05.',
        endInvalid: 'اكتب وقت النهاية هكذا: 15:30.',
        endBeforeStart: 'اجعل النهاية بعد البداية.',
        inFuture: 'تنتهي بعد الآن ({time}). سجّل عملًا انتهى فقط.',
        overlap: 'تتداخل مع جلستك {range}.',
      },
      placement: {
        filed: 'تُحسب في {block} ({range})',
        runsPast: 'تتجاوز نهايتها',
        crosses: 'تعبر {prayers}',
      },
      fixes: {
        endAt: 'إنهاء عند {time}',
        untilNow: 'حتى الآن',
        startAfter: 'البدء بعد {time}',
      },
    },
    session: {
      description: 'تفاصيل جلسة مسجّلة.',
      area: 'المجال',
      task: 'المهمة',
      times: 'الوقت',
      length: 'المدة',
      block: 'الفترة',
      noTask: '—',
      archivedArea: 'مجال مؤرشف',
      delete: 'حذف الجلسة',
      close: 'إغلاق',
      deleted: 'حُذفت الجلسة',
    },
  },
  today: {
    header: {
      morning: 'صباح الخير',
      evening: 'مساء الخير',
      hello: '{greeting}، {name}',
      // FR-02: "العصر 16:30 · بعد 2 س 10 د"
      nextPrayer: '{prayer} {time} · {left}',
      dayComplete: 'اكتمل اليوم',
    },
    inTime: 'بعد {time}',
    focus: {
      label: 'التركيز الآن',
      prayer: '{prayer} · وقت الصلاة',
      nextBlock: 'يبدأ {block} {time}',
      block: '{block} · حتى {time}',
      noPlan: 'لا خطة لهذا الأسبوع بعد',
      noPlanDescription:
        'ضع هدف الأسبوع ووزّع نقاطك التسع، فيظهر هنا ما تعمل عليه.',
      plan: 'تخطيط الأسبوع',
      night: 'لا فترة الآن.',
      // FR-01: the state tag.
      tag: {
        ready: 'جاهز',
        running: 'يعمل',
        paused: 'متوقف',
        saved: 'حُفظ',
        pick: 'اختيارك',
        rest: 'راحة',
        prayer: 'وقت الصلاة',
        habit: 'وقت العادة',
      },
      // FR-05 (W4.1): "{habit} حتى HH:MM" under the "وقت العادة" tag.
      habit: '{habit} حتى {time}',
      habitHint: 'في الوقت نفسه كل يوم.',
      focusInstead: 'التركيز بدلًا من الراحة',
      goalTask: 'مهمة الهدف',
      oneOff: 'لهذه الجلسة فقط',
      focusTime: 'وقت تركيز',
      restTime: 'وقت راحة',
      noTask: 'لا مهمة مخطّطة، فتُسجَّل الجلسة على المجال',
      nothingPlanned: 'لا شيء مخطّط هنا',
      pickHint: 'اختر مجالًا من «تغيير».',
      restHint: 'استرح حتى تنتهي الفترة، أو اختر شيئًا من «تغيير».',
      // FR-03: "{area} لها N من 9 نقاط"
      reason: '{area} لها {points} من 9 نقاط',
      start: 'بدء',
      duration: 'المدة',
      durations: {
        open: 'مفتوح',
        '30': '30د',
        '60': '1س',
        '90': '1س30د',
        '120': '2س',
      },
      change: 'تغيير',
      editTask: 'تعديل المهمة',
      pause: 'إيقاف مؤقت',
      resume: 'استئناف',
      stop: 'إيقاف',
      timer: 'المؤقّت',
      countingUp: 'جلسة مفتوحة · يعدّ تصاعديًا',
      endsAt: 'ينتهي {time}',
      over: 'انتهى الوقت الذي اخترته',
      // FR-06: "حُفظ · 32 د · {area}"
      saved: 'حُفظ · {length} · {area}',
      next: 'التالي',
      // FR-07
      pick: 'على ماذا تعمل؟',
      left: '{area} · {length} متبقية',
      // FR-08
      soon: '{prayer} بعد {minutes} د',
      pastPrayer: 'ينتهي {time}، بعد {prayer} {prayerTime}',
      startNow: 'بدء جلسة الآن',
      discarded: 'أقل من 5 دقائق، فلم تُحفظ',
      // FR-09
      changeDialog: {
        title: 'العمل على شيء آخر',
        description: 'لهذه الجلسة فقط، وتبقى خطتك كما هي.',
        area: 'المجال',
        task: 'المهمة (اختياري)',
        noTasks: 'لا مهام مفتوحة في هذا المجال.',
        done: 'تأكيد',
      },
    },
    agenda: {
      title: 'بقية يومك',
      hint: 'الفترات بين الصلوات · اختر فترة لتسجّل فيها عملًا أو تغيّرها',
      logEarlier: 'تسجيل عمل سابق',
      showEarlier: 'عرض ما سبق اليوم',
      focusTime: 'وقت تركيز',
      rest: 'راحة',
      now: 'الآن {time}',
      // FR-03: "في وقت سابق اليوم · 4 جلسات · 5 س"
      earlier: 'في وقت سابق اليوم · {sessions} · {length}',
      sessions: {
        zero: 'لا جلسات',
        one: 'جلسة واحدة',
        two: 'جلستان',
        few: '{count} جلسات',
        many: '{count} جلسة',
        other: '{count} جلسة',
      },
      session: '{area} · {time} · {length}',
      blockLabel: '{block}، {range}',
      done: 'انتهت فترات اليوم.',
      archivedArea: 'مجال مؤرشف',
      // FR-03 (W4.1): "القرآن · عادة · 30 د"
      habit: '{habit} · عادة · {length}',
    },
    block: {
      description: 'فترة من يومك: سجّل فيها عملًا، واجعلها للتركيز أو للراحة.',
      logHere: 'تسجيل عمل هنا',
      notStarted: 'تبدأ هذه الفترة {time}. سجّل فيها عملًا بعد بدايتها.',
      close: 'إغلاق',
    },
    week: {
      title: 'هذا الأسبوع',
      // FR-06: "الهدف · N من M مهام"; {count} is M.
      goal: {
        zero: 'الهدف · أضف المهام التي تحدّد الإنجاز',
        one: 'الهدف · {done} من مهمة واحدة',
        two: 'الهدف · {done} من مهمتين',
        few: 'الهدف · {done} من {count} مهام',
        many: 'الهدف · {done} من {count} مهمة',
        other: 'الهدف · {done} من {count} مهمة',
      },
      hours: 'تركيز هذا الأسبوع',
      hoursOf: '{done} من {target}',
      today: 'اليوم +{length}',
      nothingToday: 'لم يُسجَّل شيء اليوم بعد',
      goalTasksToday: {
        one: 'مهمة من الهدف تقدّمت اليوم',
        two: 'مهمتان من الهدف تقدّمتا اليوم',
        few: '{count} مهام من الهدف تقدّمت اليوم',
        many: '{count} مهمة من الهدف تقدّمت اليوم',
        other: '{count} مهمة من الهدف تقدّمت اليوم',
      },
      open: 'عرض الأسبوع',
    },
    wrapUp: {
      text: 'ينتهي أسبوعك الليلة. دقيقتان لمراجعته.',
      overdue:
        'لم تراجع الأسبوع الماضي بعد. دقيقتان لمراجعته وبدء هذا الأسبوع.',
      action: 'مراجعة الأسبوع',
    },
  },
  plans: {
    form: {
      loadFailed: 'تعذّر تحميل بيانات الخطة.',
      startFirst: 'بدء الأسبوع',
      startNext: 'بدء الأسبوع {n}',
    },
    goal: {
      title: 'الهدف',
      label: 'هدف الأسبوع',
      placeholder: 'ماذا تريد أن تنجز هذا الأسبوع؟',
      counter: '{count}/200',
      tooShort: 'اكتب 10 أحرف على الأقل.',
      previous: 'هدف هذا الأسبوع: {goal}',
    },
    goalTasks: {
      title: 'مهام الهدف',
      hint: 'حين تُنجز كلها، يتحقق الهدف.',
      search: 'ابحث في مهامك المفتوحة',
      searchPlaceholder: 'اكتب جزءًا من عنوان المهمة',
      pick: 'اختر {title}',
      remove: 'إزالة {title} من الهدف',
      newLabel: 'مهمة هدف جديدة',
      newPlaceholder: 'أو اكتب مهمة جديدة…',
      add: 'إضافة',
      newBadge: 'جديدة',
      emptyTitle: 'لا مهام مفتوحة',
      emptyDescription:
        'اكتب مهمة جديدة، وعند الحفظ تُضاف إلى المجال الأعلى نقاطًا.',
      noMatch: 'لا مهام تطابق البحث.',
    },
    points: {
      title: 'المجالات',
      hint: 'وزّع نقاطك التسع على ما يهمّك هذا الأسبوع. الساعات تتبع النقاط.',
      total: '{total} / 9',
      totalLabel: 'مجموع النقاط',
      hours: '~{hours} س',
      area: 'نقاط {area}',
      thisWeek: 'هذا الأسبوع: {points}',
      addArea: 'إضافة مجال',
      draftName: 'اسم المجال الجديد',
      draftPlaceholder: 'اسم المجال',
      newArea: 'مجال جديد',
      removeDraft: 'حذف المجال الجديد',
      unnamed: 'سمِّ كل مجال جديد قبل الحفظ.',
      notNine: 'وزّع 9 نقاط بالضبط للحفظ.',
      emptyTitle: 'لا مجالات بعد',
      emptyDescription: 'أضف مجالًا لتوزّع عليه نقاطك.',
    },
    schedule: {
      title: 'كيف يُرتَّب الأسبوع؟',
      arrange: 'ترتيب تلقائي',
      own: 'ساعاتي فقط',
      arrangeHint:
        'يضع التطبيق مجالاتك في فترات التركيز حسب النقاط، ويخبرك «اليوم» بما يلي.',
      ownHint: 'لا يُوضع شيء. ترى ساعات كل مجال، وتختار ما تعمل عليه كل مرة.',
      caption: 'توزيع فترات التركيز على أيام الأسبوع',
      day: 'اليوم',
      legend: 'دليل الألوان',
      ownItem: '{area} · ~{hours} س هذا الأسبوع',
      empty: 'امنح مجالاتك نقاطًا لترى الخطة.',
      noFocus: 'لا فترات تركيز في هذا الأسبوع. غيّرها من الإعدادات.',
      free: 'حرة',
    },
    // W3.1 FR-08: the rebalance sheet.
    rebalance: {
      title: 'إعادة توازن الأسبوع',
      // "سجّلت N جلسة · بقي X س · يُطبَّق من اليوم حتى {last day}"
      summary: '{sessions} · بقي {left} · يُطبَّق من اليوم حتى {day}',
      sessions: {
        zero: 'لم تسجّل جلسات بعد',
        one: 'سجّلت جلسة واحدة',
        two: 'سجّلت جلستين',
        few: 'سجّلت {count} جلسات',
        many: 'سجّلت {count} جلسة',
        other: 'سجّلت {count} جلسة',
      },
      was: 'كانت {points}',
      hours: '~{hours} س',
      area: 'نقاط {area}',
      total: '{total} / 9',
      confirm: 'الأيام السابقة تبقى كما هي، ويُحفظ التغيير في سجلّ هذا الأسبوع.',
      apply: 'تطبيق التوازن',
      applied: 'أُعيد التوازن',
    },
  },
  // W3.1: the Week page.
  week: {
    title: 'الأسبوع',
    header: {
      // FR-02: "الأسبوع 27 · 30 يونيو – 6 يوليو"
      label: 'الأسبوع {number} · {from} – {to}',
      previous: 'الأسبوع السابق',
      next: 'الأسبوع التالي',
      current: 'هذا الأسبوع',
    },
    summary: {
      // FR-03: "11 س من 19 س هدف التركيز"
      hours: '{done} من {target} هدف التركيز',
      share: '{pct}٪ من هدف الساعات',
      sessions: {
        zero: 'لا جلسات',
        one: 'جلسة واحدة',
        two: 'جلستان',
        few: '{count} جلسات',
        many: '{count} جلسة',
        other: '{count} جلسة',
      },
      // {count} is the elapsed days; future days never count as inactive.
      active: {
        one: 'أيام نشطة: {active} من يوم واحد حتى الآن',
        two: 'أيام نشطة: {active} من يومين حتى الآن',
        few: 'أيام نشطة: {active} من {count} أيام حتى الآن',
        many: 'أيام نشطة: {active} من {count} يومًا حتى الآن',
        other: 'أيام نشطة: {active} من {count} يوم حتى الآن',
      },
      ahead: {
        one: 'يوم واحد قادم',
        two: 'يومان قادمان',
        few: '{count} أيام قادمة',
        many: '{count} يومًا قادمًا',
        other: '{count} يوم قادم',
      },
    },
    plan: {
      title: 'خطة الأسبوع',
      // "الهدف · N من M مهام"; {count} is M.
      goal: {
        zero: 'الهدف · لا مهام للهدف بعد',
        one: 'الهدف · {done} من مهمة واحدة',
        two: 'الهدف · {done} من مهمتين',
        few: 'الهدف · {done} من {count} مهام',
        many: 'الهدف · {done} من {count} مهمة',
        other: 'الهدف · {done} من {count} مهمة',
      },
      goalAreas: 'مهام الهدف في:',
      hoursOf: '{done} من {planned}',
      rebalance: 'إعادة التوازن',
      edit: 'تعديل',
      editArea: 'تعديل {area}',
      addTask: 'إضافة مهمة',
      addTaskTo: 'إضافة مهمة إلى {area}',
      tasks: {
        zero: 'لا مهام',
        one: 'مهمة واحدة',
        two: 'مهمتان',
        few: '{count} مهام',
        many: '{count} مهمة',
        other: '{count} مهمة',
      },
      notThisWeek: 'ليست هذا الأسبوع ({count})',
      markDone: 'إنجاز «{title}»',
      badges: { goal: 'الهدف', inProgress: 'قيد العمل', parked: 'مؤجلة' },
      // FR-09: "تغييرات هذا الأسبوع · الأربعاء 14:05 العمل 4←6"
      history: 'تغييرات هذا الأسبوع',
      change: '{before}←{after}',
      noPlanTitle: 'لا خطة لهذا الأسبوع',
      noPlanDescription: 'لم تُوزَّع نقاط هذا الأسبوع.',
    },
    habits: {
      title: 'العادات',
      key: '✓ أُنجزت · ✓ بنقطة: متأخرة · × فاتت · متقطّع: لم يأتِ بعد',
      day: '{day}: {state}',
      states: {
        done: 'أُنجزت',
        late: 'أُنجزت متأخرة',
        missed: 'فاتت',
        rest: 'يوم راحة',
        ahead: 'لم يأتِ بعد',
        today: 'اليوم، لم تُنجز بعد',
        none: 'قبل بدء العادة',
      },
      empty: 'لا عادات بعد.',
    },
    focus: {
      title: 'متى تركّز',
      unused: 'لم تُستخدم: {blocks}',
      empty: 'لا جلسات في فترات التركيز هذا الأسبوع.',
    },
    timeLog: {
      title: 'سجلّ الوقت',
      log: 'تسجيل جلسة',
      logDay: 'تسجيل جلسة يوم {day}',
      legend: {
        session: 'جلسة مسجّلة',
        focus: 'فترة تركيز',
        prayer: 'صلاة',
      },
      night: 'الليل',
      today: '{day} · اليوم',
      days: 'أيام الأسبوع',
      ahead: 'قادم',
      nothing: 'لا شيء مسجّل',
      // "العمل · إطلاق الصفحة · 14:00–15:30 · 1 س 30 د"
      session: '{what} · {range} · {length}',
      list: 'الجلسات حسب اليوم',
    },
    wrapUp: {
      // FR-06
      closes: 'مراجعة الأسبوع يوم {day}',
      lastDay: 'ينتهي أسبوعك اليوم. راجعه وخطّط للقادم.',
      action: 'مراجعة الأسبوع',
      notPlanned: 'لم يُخطَّط بعد · تُخطَّط الأسابيع في المراجعة',
      open: 'فتح المراجعة',
    },
  },
  wrapup: {
    title: 'مراجعة الأسبوع {n}',
    eyebrow: 'ثم الأسبوع {n}',
    steps: {
      label: 'خطوات المراجعة',
      recap: 'ملخّص',
      carry: 'ترحيل',
      next: 'الأسبوع القادم',
    },
    recap: {
      hours: 'الساعات مقابل الخطة',
      hoursOf: '{done} من {planned}',
      noAreas: 'لا مجالات في هذا الأسبوع.',
      gap: 'فجوة الأولويات',
      gapHint: 'حصّة النقاط التي خطّطتها مقابل حصّة الساعات التي سجّلتها.',
      gapRow: 'خطّطت {planned}% · سجّلت {actual}%',
      goal: 'الهدف',
      goalTasks: 'مهام الهدف: {done} من {total}',
      verdict: 'هل حقّقت الهدف؟',
      verdictRequired: 'اختر إجابة لتتابع.',
      achieved: 'تحقّق',
      partly: 'جزئيًا',
      not: 'لم يتحقّق',
      mismatchOpen: 'قلتَ إن الهدف تحقّق، وبعض مهامه ما زالت مفتوحة.',
      mismatchDone: 'قلتَ إن الهدف لم يتحقّق، وقد أنجزتَ كل مهامه.',
    },
    carry: {
      title: 'ترحيل',
      hint: 'المهام غير المنجزة تبقى للأسبوع القادم ما لم تُلغِ تحديدها.',
      empty: 'أنجزتَ كل ما خطّطته هذا الأسبوع.',
      task: 'ترحيل «{title}»',
    },
    back: 'رجوع',
    next: 'التالي',
    ready: 'الأسبوع {n} جاهز',
    done: {
      title: 'اكتملت مراجعة الأسبوع {n}',
      description: 'خطة الأسبوع {next} جاهزة. تابع من «اليوم».',
    },
    empty: {
      title: 'لا خطة لهذا الأسبوع',
      description: 'تُراجَع الأسابيع التي لها خطة فقط.',
      action: 'الانتقال إلى اليوم',
    },
  },
  habits: {
    card: {
      title: 'العادات',
      // FR-02: "1 من 3"
      count: '{done} من {total}',
      add: 'إضافة عادة',
      empty: 'لا عادات بعد',
      emptyDescription: 'عادة صغيرة في الوقت نفسه كل يوم.',
      open: 'تعديل {habit}',
    },
    status: {
      now: 'الآن · حتى {time}',
      done: 'أُنجزت',
      late: 'أُنجزت متأخرة',
      missed: 'فات وقتها {time} · أنجزها اليوم',
    },
    check: '{habit} في {time}',
    done: 'أُنجزت',
    settings: {
      // "بعد الفجر · 30 د · 05:15–05:45"
      row: '{block} · {length} · {range}',
      edit: 'تعديل',
      failed: 'تعذّر تحميل العادات.',
    },
    sheet: {
      // "بعد الفجر · يوميًا 05:15–05:45"
      subtitle: '{block} · يوميًا {range}',
      description: 'سلسلة العادة وأسبوعها وسنتها.',
      current: 'السلسلة الحالية',
      best: 'أفضل سلسلة',
      consistency: 'الالتزام',
      percent: '{value}%',
      days: {
        zero: '0 يوم',
        one: 'يوم واحد',
        two: 'يومان',
        few: '{count} أيام',
        many: '{count} يومًا',
        other: '{count} يوم',
      },
      restAvailable: 'يوم راحة متاح',
      restUsed: 'استُخدم يوم الراحة هذا الأسبوع',
      restRule: 'غياب يوم واحد في الأسبوع لا يكسر السلسلة.',
      // FR-01: "في الوقت N من آخر M أيام"; {count} is M.
      onTime: {
        one: 'في الوقت {onTime} من آخر يوم',
        two: 'في الوقت {onTime} من آخر يومين',
        few: 'في الوقت {onTime} من آخر {count} أيام',
        many: 'في الوقت {onTime} من آخر {count} يومًا',
        other: 'في الوقت {onTime} من آخر {count} يوم',
      },
      // FR-02
      slipping: '{habit} تتأخر عن {time}. حافظ على الوقت أو غيّره من الإعدادات.',
      edit: 'تعديل',
      close: 'إغلاق',
      week: 'هذا الأسبوع',
      year: 'آخر سنة',
      less: 'أقل',
      more: 'أكثر',
      rest: 'يوم راحة',
      // FR-03: the heatmap for screen readers.
      summary:
        'آخر 365 يومًا: أيام منجزة {done}، منها متأخرة {late}، وأيام راحة {rest}. أفضل سلسلة {best}.',
      cell: '{date}: {state}',
      empty: 'لا سجلّ لهذه العادة بعد. أول إنجاز يبدأ السلسلة.',
      failed: 'تعذّر تحميل سجلّ العادة.',
    },
    editor: {
      // FR-01: "وقت {habit}"
      editTitle: 'وقت {habit}',
      createTitle: 'عادة جديدة',
      pendingTitle: 'وقت العادة',
      description: 'اسم العادة ولونها ووقتها كل يوم.',
      name: 'الاسم',
      namePlaceholder: 'مثلًا: القرآن',
      swatch: 'اللون',
      block: 'متى',
      blockOption: '{block} · {range}',
      absent: '{block} · لا يوجد اليوم',
      length: 'المدة',
      lengths: { '30': '30 د', '60': '1 س', '90': '1 س 30 د' },
      // FR-01: "يوميًا HH:MM–HH:MM"
      preview: 'يوميًا {range}',
      previewNote: 'إن فاتك وقتها فما زال بإمكانك إنجازها في اليوم نفسه.',
      blocksFailed: 'تعذّر تحميل فترات اليوم.',
      save: 'حفظ التغييرات',
      create: 'إضافة العادة',
      saved: 'حُفظت {habit}',
      errors: {
        nameRequired: 'اكتب اسم العادة.',
        nameTooLong: 'اكتب اسمًا لا يتجاوز 40 حرفًا.',
      },
    },
  },
  close: {
    sessions: {
      zero: 'لا جلسات',
      one: 'جلسة واحدة',
      two: 'جلستان',
      few: '{count} جلسات',
      many: '{count} جلسة',
      other: '{count} جلسة',
    },
    days: {
      zero: '0 يوم',
      one: 'يوم واحد',
      two: 'يومان',
      few: '{count} أيام',
      many: '{count} يومًا',
      other: '{count} يوم',
    },
    review: {
      title: 'مراجعة المساء',
      subtitle: 'بعد المغرب · مراجعة في دقيقتين',
      // "2 س 15 د في 3 جلسات"
      figures: '{duration} في {sessions}',
      noSessions: 'لم تُسجَّل جلسات اليوم بعد',
      openHabits: {
        one: 'عادة واحدة لم تُنجز بعد',
        two: 'عادتان لم تُنجزا بعد',
        few: '{count} عادات لم تُنجز بعد',
        many: '{count} عادة لم تُنجز بعد',
        other: '{count} عادة لم تُنجز بعد',
      },
      allHabits: 'أُنجزت كل العادات',
      openTasks: {
        one: 'مهمة واحدة عملت عليها ولم تنتهِ',
        two: 'مهمتان عملت عليهما ولم تنتهيا',
        few: '{count} مهام عملت عليها ولم تنتهِ',
        many: '{count} مهمة عملت عليها ولم تنتهِ',
        other: '{count} مهمة عملت عليها ولم تنتهِ',
      },
      action: 'ختام اليوم',
      afterIsha: 'بعد العشاء',
      closed: 'خُتم اليوم',
      locked: 'قُفل اليوم عند الفجر.',
      failed: 'تعذّر تحميل ختام اليوم.',
    },
    dialog: {
      title: 'ختام اليوم',
      description: 'جلسات اليوم وعاداته ومهامه، وسطر لنفسك.',
      badge: 'بعد العشاء',
      sessions: 'الجلسات',
      focused: 'ساعات التركيز',
      // "أطول سلسلة · القرآن"
      streak: 'أطول سلسلة · {habit}',
      noStreak: 'لا سلسلة بعد',
      grid: 'ما بنيته اليوم',
      gridLabel: 'خانات اليوم: {filled} من 48 فيها جلسات',
      legendCell: 'كل خانة = 30 د',
      legendEmpty: 'بلا جلسة',
      habits: 'العادات',
      noHabits: 'لا عادات بعد',
      habitDone: '{habit} · أُنجزت',
      unfinished: 'عملت عليها ولم تنتهِ',
      nothingLeft: 'لا شيء معلّق.',
      // Followed by "بعد الفجر 04:45 · العمل · كتابة صفحة الهبوط".
      tomorrow: 'غدًا تبدأ بـ',
      note: 'سطر لنفسك (اختياري)',
      notePlaceholder: 'مثلًا: بداية بطيئة، ثم انطلقت.',
      noteCount: '{count} / {max}',
      noteTooLong: 'السطر أطول من 280 حرفًا.',
      hint: 'بلا نقاط ولا لوم، ختمٌ فقط.',
      quiet: 'ختام اليوم',
      share: 'الختام والمشاركة',
      closedToast: 'خُتم اليوم بهدوء',
    },
    share: {
      title: 'شارك ختام اليوم',
      description: 'اختر شكل الصورة وعاينها ثم شاركها أو احفظها.',
      format: 'شكل الصورة',
      story: 'قصة · 9:16',
      post: 'منشور · 3:4',
      preview: 'معاينة البطاقة',
      // The card's copy, as the server's image prints it.
      focusHours: 'ساعات التركيز',
      sessions: 'الجلسات',
      streak: 'أطول سلسلة',
      day: 'يوم',
      consistency: 'الالتزام',
      prepare: 'تجهيز الصورة',
      preparing: 'جارٍ تجهيز الصورة…',
      failed: 'تعذّر تجهيز الصورة',
      share: 'مشاركة',
      save: 'حفظ',
      copy: 'نسخ الرابط',
      copied: 'نُسخ الرابط',
      // "الرابط صالح 15 دقيقة."
      linkNote: 'الرابط صالح {minutes} دقيقة.',
      done: 'إغلاق',
    },
  },
  insights: {
    title: 'رؤى',
    period: {
      label: 'الفترة',
      week: 'هذا الأسبوع',
      lastWeek: 'الأسبوع الماضي',
      '30d': 'آخر 30 يومًا',
      custom: 'مخصّص',
      from: 'من',
      to: 'إلى',
      // `{max}` is 366.
      tooLong: 'اختر مدة لا تتجاوز {max} يومًا.',
    },
    stats: {
      label: 'نظرة عامة',
      focus: 'وقت التركيز',
      sessions: 'الجلسات',
      activeDays: 'أيام نشطة',
      average: 'متوسط الجلسة',
      // `{delta}` is "+1 س 20 د" or "−3".
      vsPrevious: '{delta} مقارنة بالفترة السابقة',
    },
    planned: {
      title: 'المخطط مقابل الفعلي',
      planned: 'المخطط',
      logged: 'الفعلي',
      noPlan: 'لا خطة أسبوعية لهذه الفترة.',
      // `{logged}` and `{planned}` are durations ("2 س 30 د").
      row: '{logged} من {planned}',
      notPlanned: 'غير مخطّط',
    },
    when: {
      title: 'متى تركّز',
      // `{minutes}` a duration, `{count}` the sessions started there, `{average}` a duration.
      row: {
        zero: '{minutes}، لا جلسات بدأت فيها',
        one: '{minutes}، جلسة واحدة، المتوسط {average}',
        two: '{minutes}، جلستان، المتوسط {average}',
        few: '{minutes}، {count} جلسات، المتوسط {average}',
        other: '{minutes}، {count} جلسة، المتوسط {average}',
      },
    },
    progress: {
      day: 'التقدّم يومًا بيوم',
      week: 'التقدّم أسبوعًا بأسبوع',
      // `{day}` a date, `{minutes}` a duration.
      bar: '{day}: {minutes}',
    },
    observations: { title: 'ملاحظات' },
    distribution: {
      title: 'أين ذهب الوقت',
      // `{name}` an area, `{pct}` a whole percentage.
      share: '{name} {pct}٪',
      idle: 'لا وقت مسجّل: {names}',
    },
    habits: {
      title: 'العادات',
      // `{onTime}` and `{late}` count days.
      split: 'في وقتها {onTime} · متأخرة {late}',
      none: 'لا سجلّ في هذه الفترة',
    },
    noSessions: 'لا جلسات تركيز في هذه الفترة.',
    empty: {
      title: 'لا شيء مسجّل في هذه الفترة',
      description: 'ابدأ جلسة تركيز أو سجّل عادة، وتظهر رؤاك هنا.',
    },
    // `{pct}` a whole percentage.
    percent: '{pct}٪',
    removedArea: 'مجال محذوف',
    removedHabit: 'عادة',
    prayerPeriods: {
      beforeFajr: 'قبل الفجر',
      fajrDhuhr: 'بين الفجر والظهر',
      dhuhrAsr: 'بين الظهر والعصر',
      asrMaghrib: 'بين العصر والمغرب',
      maghribIsha: 'بين المغرب والعشاء',
      afterIsha: 'بعد العشاء',
    },
    // One calm sentence per API observation key; durations print as "2 س 30 د".
    observation: {
      periodShare: 'تركيزك الأقوى {period}: {pct}٪ من وقتك',
      planGapOver: 'أعطيتَ {area} أكثر مما خطّطت: {logged} مقابل {planned}',
      planGapUnder: 'نال {area} أقل مما خطّطت: {logged} من {planned}',
      habitSteady: '{habit} ثابتة: {done} من {days} يومًا',
      habitWeak: '{habit} تحتاج عناية: لم تُنجز في {missed} من {days} يومًا',
      habitLate: '{habit} تأتي متأخرة غالبًا: {late} من {done} مرة',
      changeLonger: 'جلساتك أطول من الفترة السابقة: {average} مقابل {previous}',
      changeShorter:
        'جلساتك أقصر من الفترة السابقة: {average} مقابل {previous}',
    },
    method: {
      title: 'كيف تُحسب',
      focus:
        'وقت التركيز مجموع جلساتك، بالمؤقّت أو المسجّلة يدويًا. إتمام المهام لا يضيف وقتًا.',
      active:
        'اليوم النشط يوم مضى فيه جلسة واحدة على الأقل، ومتوسط الجلسة هو وقت التركيز مقسومًا على عدد الجلسات.',
      planned:
        'الوقت المخطط يأتي من نقاط أسبوعك: ساعات كل مجال موزّعة بالتساوي على سبعة أيام، وإعادة التوازن تسري من يومها.',
      periods:
        'فترات الصلاة تتبع أوقات صلاة كل يوم، والجلسة التي تعبر صلاةً تُقسَم عندها بالدقائق.',
      habits:
        'نسبة العادة تحسب الأيام منذ إنشائها حتى اليوم، واليوم لا يُحسب فائتًا قبل أن ينتهي.',
      compare:
        'المقارنة تظهر فقط حين تكون الفترتان مسجّلتين بالكامل، وتُقطع الفترة السابقة عند المسافة نفسها من اليوم.',
    },
  },
  shell: {
    brand: { home: 'تسعة، الانتقال إلى اليوم' },
    nav: {
      label: 'التنقّل الرئيسي',
      today: 'اليوم',
      week: 'الأسبوع',
      insights: 'رؤى',
    },
    quickAdd: 'إضافة مهمة',
    account: {
      label: 'قائمة الحساب',
      settings: 'الإعدادات',
      signOut: 'تسجيل الخروج',
    },
    theme: {
      label: 'المظهر',
      light: 'فاتح',
      dark: 'داكن',
      auto: 'حسب الجهاز',
      // `{current}` and `{next}` are theme names (فاتح، داكن، حسب الجهاز).
      toggle: 'المظهر: {current}. التبديل إلى {next}',
    },
    language: {
      label: 'اللغة',
      // `{language}` is the other language's own name (see LANGUAGE_NAMES).
      switchTo: 'التبديل إلى {language}',
    },
    pages: {
      today: 'اليوم',
      week: 'الأسبوع',
      insights: 'رؤى',
      settings: 'الإعدادات',
      wrapup: 'مراجعة الأسبوع',
    },
    empty: {
      title: 'لا شيء هنا بعد',
      description: 'يظهر محتوى هذه الصفحة قريبًا.',
    },
  },
  landing: {
    brand: {
      tagline: 'مُتّسَعٌ لما يهمّ',
      latin: 'TIS3A — MAKE ROOM FOR WHAT MATTERS',
    },
    hero: {
      sentence:
        'مخطّط أسبوعي للتركيز، يقسّم يومك عند الصلوات الخمس، ويمنح أسبوعك تسع نقاط فقط.',
    },
    cta: 'ابدأ الآن',
    day: {
      title: 'يومُك يتقسّم عند الصلوات الخمس.',
      body: 'عشر فترات، كلٌّ منها تركيز أو راحة، وبعد كل أذان 30 دقيقة بلا عمل.',
      summary:
        'مثال ليوم واحد: عشر فترات بين الصلوات الخمس، ست منها تركيز وأربع راحة، وبعد كل أذان فجوة من 30 دقيقة.',
      example: 'مثال توضيحي',
      legend: {
        focus: 'تركيز',
        rest: 'راحة',
        gap: '30 دقيقة بعد كل أذان',
      },
    },
    week: {
      title: 'وأسبوعُك له تسع نقاط.',
      body: 'توزّعها على مجالاتك، وتعيد التوازن متى احتجت.',
      areas: { work: 'العمل', study: 'الدراسة', sport: 'الرياضة' },
    },
    close: {
      title: 'وبعد العشاء تُغلق يومك.',
      body: 'ختام قصير لما أنجزتَه، ثم أول فترة تركيز غدًا.',
      moments: { close: 'ختام اليوم', next: 'أول فترة تركيز' },
    },
    principles: {
      title: 'وما يجعله هادئًا',
      habits: {
        title: 'عادات لا تُعاقبك',
        body: 'يوم راحة واحد في الأسبوع لا يكسر سلسلتك.',
      },
      wrapup: {
        title: 'مراجعة الأسبوع',
        body: 'ما أنجزتَه مقابل ما خطّطتَ له، ثم خطّة الأسبوع القادم.',
      },
      reminder: {
        title: 'تذكير قبل الصلاة',
        body: 'تختار أنت كم دقيقة قبل الأذان يصلك التنبيه.',
      },
      private: {
        title: 'خاص بك',
        body: 'بلا إعلانات، ولا نبيع بياناتك.',
      },
    },
    footer: { line: 'تسعة · مُتّسَعٌ لما يهمّ', privacy: 'سياسة الخصوصية' },
    meta: {
      title: 'تسعة · مُتّسَعٌ لما يهمّ',
      description:
        'تسعة مخطّط أسبوعي للتركيز: يقسّم يومك عند الصلوات الخمس ويمنح أسبوعك تسع نقاط.',
      imageAlt: 'تسعة · مُتّسَعٌ لما يهمّ',
    },
  },
  legal: {
    back: 'العودة إلى الصفحة الرئيسية',
    privacy: {
      meta: {
        title: 'سياسة الخصوصية · تسعة',
        description:
          'ما يجمعه تطبيق تسعة من بيانات، ولماذا، وكيف تصدّرها أو تحذفها.',
      },
      title: 'سياسة الخصوصية',
      updated: 'آخر تحديث: 21 ديسمبر 2026',
      intro:
        'تسعة مخطّط أسبوعي للتركيز. توضّح هذه الصفحة ما نجمعه من بيانات حين تستخدم التطبيق، ولماذا نحتاجه، وكيف تتحكّم به.',
      collect: {
        title: 'ما نجمعه',
        account:
          'بيانات الحساب: بريدك الإلكتروني واسمك. إن دخلتَ عبر Google نحفظ أيضًا صورة حسابك ومعرّفه لدى Google. وإن سجّلتَ بالبريد نحفظ كلمة المرور بعد تجزئتها، لا نصّها.',
        location:
          'موقعك: المدينة والدولة والإحداثيات التقريبية والمنطقة الزمنية، لحساب مواقيت الصلاة فقط.',
        content:
          'ما تكتبه في التطبيق: المجالات والمهام والخطط الأسبوعية وجلسات التركيز والعادات وختام اليوم وإعداداتك.',
        push: 'اشتراك الإشعارات في متصفّحك أو هاتفك، إن فعّلتَ تذكيرات الصلاة.',
      },
      use: {
        title: 'كيف نستخدمها',
        body: 'نستخدم بياناتك لتشغيل التطبيق لك وحدك: حساب المواقيت، وعرض أسبوعك ويومك، وإرسال التذكيرات التي اخترتها. لا نعرض إعلانات، ولا نبيع بياناتك، ولا نشاركها لأغراض تسويقية.',
      },
      google: {
        title: 'بيانات Google',
        body: 'حين تدخل عبر Google نطلب اسمك وبريدك وصورة حسابك فقط، ونستخدمها لإنشاء حسابك وتسجيل دخولك. يلتزم استخدامنا للمعلومات الواردة من Google APIs بسياسة بيانات مستخدمي خدمات Google API، بما فيها متطلبات الاستخدام المحدود.',
      },
      services: {
        title: 'خدمات نعتمد عليها',
        hosting: 'Railway: استضافة الخادم وقاعدة البيانات.',
        geocoding:
          'OpenStreetMap Nominatim: تحويل اسم المدينة إلى إحداثيات أو العكس، ويصله اسم المدينة أو الإحداثيات فقط، دون ما يعرّف بك.',
        analytics:
          'PostHog: إحصاءات استخدام محدودة، مثل حفظ خطة أو ختام يوم، دون تسجيل الجلسات ودون التقاط النقرات تلقائيًا.',
        errors:
          'Sentry، حين يكون مفعّلًا: تقارير الأخطاء التقنية، دون بيانات تعرّف بك.',
      },
      cookies: {
        title: 'ملفات تعريف الارتباط',
        body: 'نستخدم ملفات ضرورية لإبقائك مسجّل الدخول وحماية طلباتك وتذكّر لغتك، ومعرّفًا مجهول الهوية لإحصاءات الاستخدام. لا نستخدم ملفات إعلانية.',
      },
      control: {
        title: 'تحكّمك في بياناتك',
        body: 'من صفحة الإعدادات تستطيع تنزيل نسخة من كل بياناتك، أو حذف حسابك. حذف الحساب يمحو بياناتك من قاعدة بياناتنا، ونطلب من PostHog حذف أحداثك.',
      },
      security: {
        title: 'حماية البيانات',
        body: 'تنتقل بياناتك عبر اتصال مشفّر (HTTPS)، وتُحفظ الأسرار مشفّرة، ويقتصر الوصول إلى قاعدة البيانات على من يدير التطبيق.',
      },
      changes: {
        title: 'تغييرات هذه السياسة',
        body: 'إن غيّرنا هذه السياسة نشرنا النسخة الجديدة هنا وحدّثنا تاريخها أعلى الصفحة.',
      },
      contact: {
        title: 'تواصل معنا',
        body: 'لأي سؤال عن خصوصيتك راسلنا على:',
      },
    },
  },
} as const satisfies Dictionary
