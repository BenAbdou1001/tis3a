// Every visible Arabic string of the web app, and the only file allowed to hold Arabic text (a test enforces it).
// Keys are `<feature>.<area>.<name>`; read them with `t()` from './t'. A plural entry lists the CLDR forms of
// Arabic (zero, one, two, few, many, other) and receives `{count}`; `other` is required.

export type PluralForms = { readonly other: string } & {
  readonly [form in Exclude<Intl.LDMLPluralRule, 'other'>]?: string
}

interface Dictionary {
  readonly [key: string]: string | PluralForms | Dictionary
}

export const ar = {
  brand: { name: 'تسعة' },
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
    retry: 'إعادة المحاولة',
    pending: 'جارٍ التنفيذ…',
    listSeparator: '، ',
    failed: 'لم تنجح العملية',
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
      emptyTitle: 'لا توجد نتائج',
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
    },
    request: {
      validation: 'تحقّق من البيانات المُدخلة وحاول مرة أخرى.',
    },
    auth: {
      invalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      useGoogle: 'هذا الحساب مرتبط بـ Google. ادخل بزر Google.',
      tokenInvalid: 'هذا الرابط غير صالح أو انتهت صلاحيته.',
      // `{count}` is the minutes left before the next try.
      tooManyAttempts: {
        zero: 'محاولات كثيرة. جرّب بعد قليل.',
        one: 'محاولات كثيرة. جرّب بعد دقيقة.',
        two: 'محاولات كثيرة. جرّب بعد دقيقتين.',
        few: 'محاولات كثيرة. جرّب بعد {count} دقائق.',
        many: 'محاولات كثيرة. جرّب بعد {count} دقيقة.',
        other: 'محاولات كثيرة. جرّب بعد {count} دقيقة.',
      },
    },
    users: {
      emailTaken: 'هذا البريد مسجّل بالفعل.',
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
      nameTooLong: 'الاسم أطول من 80 حرفًا.',
      emailRequired: 'أدخل بريدك الإلكتروني.',
      emailInvalid: 'صيغة البريد الإلكتروني غير صحيحة.',
      passwordRequired: 'أدخل كلمة المرور.',
      passwordTooShort: 'كلمة المرور أقصر من 10 أحرف.',
      passwordTooLong: 'كلمة المرور أطول من 128 حرفًا.',
      confirmRequired: 'أعد كتابة كلمة المرور.',
      passwordMismatch: 'كلمتا المرور غير متطابقتين.',
    },
    forgot: {
      title: 'استعادة كلمة المرور',
      subtitle: 'أدخل بريدك الإلكتروني ونرسل لك رابط إعادة التعيين.',
      submit: 'إرسال الرابط',
      sent: 'إن كان البريد مسجلًا فستصلك رسالة.',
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
      successTitle: 'تم التحقق من بريدك',
      successBody: 'شكرًا لك، بريدك الإلكتروني مؤكَّد الآن.',
      toToday: 'الانتقال إلى اليوم',
      failedTitle: 'تعذّر التحقق',
      toLogin: 'تسجيل الدخول',
      banner: 'تحقق من بريدك',
      bannerBody: 'أرسلنا رابط التحقق إلى {email}. افتحه لتأكيد حسابك.',
    },
    login: {
      title: 'أهلًا بعودتك',
      subtitle: 'سجّل دخولك لتتابع أسبوعك.',
      submit: 'تسجيل الدخول',
      forgot: 'نسيت كلمة المرور؟',
      noAccount: 'ليس لديك حساب؟',
      toRegister: 'أنشئ حسابًا',
      googleFailed:
        'تعذّر الدخول عبر Google. جرّب مرة أخرى أو ادخل ببريدك الإلكتروني.',
      expired: 'انتهت جلستك. سجّل الدخول من جديد.',
    },
    register: {
      title: 'أنشئ حسابك',
      subtitle: 'حساب واحد، وأسبوع بتسع نقاط.',
      submit: 'إنشاء الحساب',
      hasAccount: 'لديك حساب بالفعل؟',
      toLogin: 'سجّل الدخول',
      emailTakenLogin: 'سجّل دخولك',
      passwordHint: 'عشرة أحرف على الأقل.',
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
      looksRight: 'تبدو صحيحة',
      chooseOther: 'اختر مدينة أخرى',
      saving: 'جارٍ الحفظ…',
      timesFailed: 'تعذّر تحميل المواقيت.',
      placeFailed: 'تعذّر تحديد مدينتك. ابحث عنها بالاسم.',
    },
    account: {
      method: 'طريقة الحساب',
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
      description: 'تظهر هذه الخطوة قريبًا.',
    },
  },
  settings: {
    title: 'الإعدادات',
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
    },
    location: {
      title: 'الموقع ومواقيت الصلاة',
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
      absent: 'لا يوجد اليوم',
      applied: 'يُطبَّق من اليوم',
      failed: 'تعذّر تحميل الفترات.',
      empty: 'لا فترات لعرضها اليوم.',
    },
    reminders: { title: 'تذكير الصلاة' },
    week: {
      title: 'الأسبوع',
      start: 'يبدأ الأسبوع يوم',
      startNote: 'يُطبَّق من الأسبوع القادم',
      // Keyed by weekday number, 0 = Monday … 6 = Sunday.
      days: {
        '0': 'الاثنين',
        '1': 'الثلاثاء',
        '2': 'الأربعاء',
        '3': 'الخميس',
        '4': 'الجمعة',
        '5': 'السبت',
        '6': 'الأحد',
      },
      target: 'الهدف الأسبوعي (ساعات)',
      // `{hours}` is the hours of focus one point is worth, e.g. "2.1".
      perPoint: '~{hours} س لكل نقطة',
      save: 'حفظ الهدف',
      saving: 'جارٍ الحفظ…',
    },
    data: { title: 'بياناتك' },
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
    footer: { line: 'تسعة · مُتّسَعٌ لما يهمّ' },
    meta: {
      title: 'تسعة · مُتّسَعٌ لما يهمّ',
      description:
        'تسعة مخطّط أسبوعي للتركيز: يقسّم يومك عند الصلوات الخمس ويمنح أسبوعك تسع نقاط.',
      imageAlt: 'تسعة · مُتّسَعٌ لما يهمّ',
    },
  },
} as const satisfies Dictionary
