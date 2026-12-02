# Template detail for mobile (M) issues: derived from the web twin, with mobile-specific overrides.
import os, runpy
_web = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'detail_web.py'))['D']

def _m(text):
    return (text.replace('on the web', 'on mobile').replace('web app', 'mobile app').replace('page', 'screen')
                .replace('dialog', 'sheet').replace('Dialog', 'Sheet').replace('top bar', 'header'))

D = {}
for wid, d in _web.items():
    mid = 'M' + wid[1:]
    D[mid] = dict(type=d['type'], ctx=_m(d['ctx']), cur=_m(d['cur']), exp=_m(d['exp']), obj=_m(d['obj']),
                  ins=[_m(x) for x in d['ins']], ac=[_m(x) for x in d['ac']], tr=list(d['tr']), notes=list(d['notes']),
                  tests=['jest-expo + RNTL tests of the screen states'] + [t for t in d['tests'] if 'Lighthouse' not in t and 'axe' not in t],
                  rel=[wid] + [r for r in d['rel'] if not r.startswith('M')])

def o(mid, **kw):
    D[mid] = {**D.get(mid, {}), **kw}

o('M0.1', ctx="The mobile app has Expo Router tabs from the scaffold. The prototype's places are Today, Week and Insights, with Settings and Sign out under the avatar; the owner chose the same on mobile.",
  cur="The scaffold has an index and a settings tab; no shared header.", exp="Three tabs and a shared header with the lockup, timer chip, quick add and the avatar menu; Settings opens as a pushed screen.",
  obj="Give the mobile app its permanent shell.",
  ins=["Three tabs (Today, Week, Insights)", "Shared header with timer slot, quick add, avatar", "Settings as a pushed screen", "Forced RTL check"],
  ac=["Given the tab bar, when rendered, then exactly three tabs appear in RTL order.",
      "Given the avatar, when tapped, then the menu offers Settings (pushed screen with back) and Sign out.",
      "Given a notched device, when rendered, then the header and tab bar respect safe areas."])
o('M0.5', ctx="Mobile authenticates with bearer tokens stored only in SecureStore (backend auth guide).",
  cur="The client has no auth header, refresh or secure storage.", exp="Tokens live in SecureStore, requests carry the bearer token, and a 401 triggers one shared refresh then sign-out.",
  obj="A secure, resilient mobile API client.",
  ins=["`secure-store.ts`", "Bearer header", "Single shared refresh on 401", "Typed `ApiError`"],
  ac=["Given three concurrent 401s, when handled, then exactly one refresh request is sent.",
      "Given a failed refresh, when handled, then the session is cleared and login shows.",
      "Given the codebase, when checked, then no token touches AsyncStorage."])
o('M1.1', ctx="Mobile signs in with Google through expo-auth-session (PKCE) or with email (D-02).",
  cur="There is no way to sign in on mobile.", exp="Users sign in with Google or email; tokens are stored in SecureStore and the app routes to onboarding or tabs.",
  ins=["Login screen", "Google via expo-auth-session", "Email/password form", "Public client ids in `.env.example`"],
  ac=["Given the Google sheet cancelled, when back on login, then no error is shown.",
      "Given the keyboard open, when typing, then the submit button stays visible.",
      "Given a successful sign-in, when routed, then new users reach onboarding and returning users the tabs."])
o('M1.7', ctx="Prayer reminders are P0 (E14). Mobile uses expo-notifications and the Expo push service.",
  exp="Users enable reminders with a clear permission flow, the device registers its Expo token, and taps open Today.",
  ins=["Reminders row", "Permission flow with explanation", "Expo push token registration", "Android channel", "Deep link to Today"],
  ac=["Given the master switch, when turned on, then the explanation appears before the system prompt.",
      "Given a staging push on iOS and Android devices, when tapped, then Today opens.",
      "Given reminders disabled, when saved, then the server subscription is deleted."])
o('M2.9', ins=["Notification category with pause/stop actions", "Response listener posting the action token"],
  ac=["Given a reminder with a running timer, when Stop is tapped, then the session is saved (device check recorded)."])
o('M6.3', type='Feature', ctx="Phones lose connectivity; Today and habits should stay readable (mobile offline guide).",
  cur="Without network the app shows errors.", exp="The last data stays readable offline with a banner; habit checks and timer stops are retried on reconnect.",
  obj="Usable offline reading and safe retries.",
  ins=["Query persister (7 days, selected keys)", "Online manager + OfflineBanner", "Paused mutations for habit check and timer stop"],
  ac=["Given airplane mode on cold start, when the app opens, then the last Today shows read-only with the banner.",
      "Given a habit checked offline, when back online, then the check reaches the server."],
  tr=["AsyncStorage only in the query persister (checker)."], notes=[], tests=["jest-expo tests with a mocked network state"], rel=[])
o('M6.4', type='Infra', ctx="The app ships through EAS to the App Store and Google Play (mobile release guide).",
  cur="No EAS project, store listings or privacy forms exist.", exp="Preview builds reach testers and production builds pass store review.",
  obj="Release the app to the stores.",
  ins=["EAS project and credentials", "Arabic store listings and screenshots", "Privacy labels and data safety", "Preview track first"],
  ac=["Given a preview build, when installed by testers, then it runs on both platforms.",
      "Given a production build, when submitted by the owner, then it passes review."],
  tr=["Production EAS commands need the owner (shell guard)."], notes=[], tests=["Manual verification on devices"], rel=['C0.3'])
