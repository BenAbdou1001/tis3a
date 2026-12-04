// All visible words of the app shell. Moves to the i18n catalogue when W0.2 lands (TR-03).
export const copy = {
  brand: { name: 'تسعة', home: 'تسعة، الانتقال إلى اليوم' },
  nav: {
    label: 'التنقّل الرئيسي',
    today: 'اليوم',
    week: 'الأسبوع',
    insights: 'رؤى',
  },
  quickAdd: 'إضافة مهمة',
  account: { label: 'قائمة الحساب', settings: 'الإعدادات' },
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
} as const
