# הגשה ל-App Store — צ'ק-ליסט ל-therapy-sim

נכתב 27.10.2026. כל מה שלא מסומן אחרת נבדק מול מקור ראשוני ב-`developer.apple.com`.
גרסת ה-App Review Guidelines שנבדקה מסומנת בעמוד עצמו **Last updated October 16, 2026**.

**איך לקרוא את המסמך**

| סימון | משמעות |
|---|---|
| 🔴 **חוסם** | בלי זה אי אפשר להגיש, או שהדחייה כמעט ודאית |
| 🟡 **סיכון** | אפשר להגיש בלי זה, אבל זו סיבת דחייה מוכרת |
| 🟢 | שיפור, לא חוסם |
| ⚠️ **לא אומת** | לא הצלחתי לאמת מול מקור ראשוני. לבדוק לפני שמסתמכים |

העמדה שנקבעה ולא נפתחת כאן מחדש: **משחק סימולציה, קטגוריית Games, עברית בלבד,
חינם, ללא IAP.** כל מה שלמטה מניח את זה.

---

## 0. דברים עם זמן המתנה — להתחיל היום

אלה לא חוסמים בעבודה, הם חוסמים בזמן. כל השאר אפשר לעשות במקביל.

| # | פריט | סטטוס | הערה |
|---|---|---|---|
| 0.1 | 🔴 **הרשמה ל-Apple Developer Program** | לא התחיל | 99 USD לשנה, ליחיד ולארגון כאחד. אפל **לא מפרסמת** לוח זמנים לאימות. ⚠️ בפורומים של אפל מדווחים על שבועיים עד חודשים ב-2026, חלקם תקועים. זה המקור היחיד שמצאתי — התייחס אליו כאנקדוטי, אבל אל תתכנן על שבוע |
| 0.2 | 🔴 **שרת ייצור ב-HTTPS ציבורי** | לא קיים | Guideline 2.1: הבקנד חייב להיות חי בזמן הביקורת. `app.json` מצביע היום על פורט לוקאלי |
| 0.3 | 🔴 **מדיניות פרטיות מתארחת בכתובת קבועה** | לא קיימת | נדרשת גם ב-App Store Connect וגם בתוך האפליקציה. GitHub Pages מספיק |
| 0.4 | 🔴 **מסך הסכמה מפורשת לשליחת הטקסט ל-AI צד-שלישי** | לא קיים | Guideline 5.1.2(i). ראה סעיף 4 |
| 0.5 | 🔴 **אייקון ומסך פתיחה משלך** | ברירת מחדל של Expo | ראה סעיף 5. ברירת המחדל היא גם נכס של Expo — ראה 4.1(c) |
| 0.6 | 🟡 **כתובת תמיכה שעונה** | לא קיימת | Guideline 1.5 |
| 0.7 | 🟡 **שם לאפליקציה שאינו `therapy-sim`** | — | עד 30 תווים, ו"therapy" בשם מושך את הביקורת לכיוון רפואי |

---

## 1. App Review Guidelines שנוגעים לאפליקציה הזאת

### 1.4.1 — Medical apps. הסיכון הגדול ביותר

הטקסט המלא:

> **1.4.1** Medical apps that could provide inaccurate data or information, or that
> could be used for diagnosing or treating patients may be reviewed with greater
> scrutiny. […] clearly disclose data and methodology to support accuracy claims.
> […] your app should remind users to check with a doctor in addition to using the
> app and before making any medical decisions.

**למה זה בוער.** האפליקציה מריצה אינטייק שבנוי על PHQ-9 ועל C-SSRS, כולל הערכת
סיכון אובדני, ומחזירה לשחקן **ציון** על איכות ההערכה. בוחן שקורא את זה בלי
ההקשר רואה כלי הערכה קלינית. מצאתי דיווח בפורום הרשמי של אפל
([thread/772732](https://developer.apple.com/forums/thread/772732)) על אפליקציית
צ'אט AI לתמיכה נפשית שנדחתה שוב ושוב תחת 1.4.1, בנימוק שהיא מספקת
"medical advice or treatment without appropriate regulatory approval" — והדוגמה
שהבוחן הביא הייתה משפט פתיחה תומך. ⚠️ זה מקור משני (פורום), לא פסיקה רשמית,
אבל הוא מראה את רוחב הפרשנות.

**מה עושים:**

| # | פעולה | חוסם |
|---|---|---|
| 1.4.1-a | אפס טענות דיוק בכל מקום — תיאור, צילומי מסך, בתוך האפליקציה. "מבוסס על PHQ-9" זה תיאור תוכן; "מדויק קלינית" או "מלמד להעריך סיכון" זה טענת דיוק שתחייב אותך לספק data and methodology | 🔴 |
| 1.4.1-b | להעביר את `SOURCES.md` לתוך האפליקציה כמסך קריא (כבר ב-mobile-plan כ-4.3). זה בדיוק ה-disclosure של methodology שהסעיף מבקש, והוא ההוכחה הכי טובה שהמספרים הומצאו ואינם קליניים | 🟡 |
| 1.4.1-c | מסך ה-Disclaimer כבר אומר "לא כלי סינון, אין להשתמש כדי להעריך אדם אמיתי" — טוב. חסר בו המשפט שהסעיף מבקש במפורש: פנייה לאיש מקצוע. להוסיף שורה כזאת | 🟡 |
| 1.4.1-d | בתיאור בחנות: המילה "משחק" ו"דמויות בדיוניות" **בשורה הראשונה**, לפני הקיפול | 🔴 |

### 1.1 / 1.1.2 — תוכן מטריד ואלימות

> **1.1** […] should not include content that is offensive, insensitive, upsetting,
> intended to disgust, in exceptionally poor taste, or just plain creepy.
>
> **1.1.2 Violence** Realistic portrayals of people or animals being killed, maimed,
> tortured, or abused, or content that encourages violence.

באפליקציה אין תיאור של מעשה אלים. יש דיאלוג על רצון למות. ⚠️ **באפל אין סעיף
מפורש על אובדנות או פגיעה עצמית** — חיפשתי בכל מסמך ה-Guidelines ולא מצאתי את
המילים suicide או self-harm. המשמעות: אין כלל שאפשר לעמוד בו, יש שיקול דעת של
בוחן תחת 1.1. זה בדיוק מה שמסך המצוקה הקיים אמור לנטרל.

נקודה ספציפית בתוכן: ב-`packages/engine/src/content/patients/noa/session.ts`
שורה 564 נועה מתארת שהיא שומרת כדורי שינה שהיא לא לוקחת. זו שאלת **אמצעים**
קלאסית בהערכת סיכון, והיא גם הפרט היחיד במשחק שנקרא כתיאור שיטה. אל תוציא אותו
מהמשחק — אבל אל תשים אותו בצילום מסך, ותזכיר אותו בעצמך ב-review notes לפני
שהבוחן ימצא אותו.

### 1.1.6 — "for entertainment purposes" לא מציל אותך

> **1.1.6** False information and features […] Stating that the app is "for
> entertainment purposes" won't overcome this guideline.

🟡 זה הסעיף שהופך את `SOURCES.md` מהגינות למגננה. הדיסקליימר לבדו לא מכשיר הצגה
של מספרים מומצאים כידע קליני. מה שכן עובד: להגיד איפה המספרים הומצאו, בתוך
האפליקציה, בשפה שהמשתמש קורא.

### 1.2 — AI content creation apps

> This includes social media, user-generated content platforms, and **AI content
> creation apps**. […] apps with user-generated content […] must include: a method
> for filtering objectionable material […] a mechanism to report offensive content
> […] the ability to block abusive users […] published contact information.

⚠️ **לא ודאי שהסעיף חל.** הוא נכתב לתוכן שמשתמשים מפרסמים זה לזה, ואצלך אין
משתמש שני. אבל "AI content creation apps" כתוב במפורש, ואצלך מודל מנסח מחדש
טקסט שמוצג למשתמש. מה שזול לעשות בלי לשנות את המוצר:

- 🟡 **filtering** — יש לך כבר: המנוע בוחר את השורה, והמודל מנסח אותה מחדש בלבד ואסור לו להוסיף עובדה. **תאר את האילוץ הזה ב-review notes.** זו התשובה שלך ל-1.2
- 🟡 **report** — כפתור "דיווח על תשובה לא תקינה" במסך הפגישה. שורת קוד, מונע ויכוח
- 🟢 **block abusive users** — לא רלוונטי, אין משתמשים אחרים
- 🔴 **published contact information** — כתובת התמיכה (גם 1.5)

הסעיף הסמוך, **4.7** (Mini Apps, […] **Chatbots**, […]), עלול גם הוא להישלף. ⚠️
לקריאתי הוא מדבר על תוכנה שאינה מוטמעת בבינארי ושאינה שלך, ולכן לא חל — אבל
הכותרת מזכירה chatbots, אז אל תופתע אם הוא מופיע בדחייה.

### 2.3.8 — המטא-דאטה חייבת להתאים ל-4+ גם אם האפליקציה 16+

> **2.3.8** Metadata, including icons and screenshots, must suit a 4+ rating
> regardless of the app's actual rating.

🔴 זה הסעיף הכי קל להיכשל בו כאן, והוא לא אינטואיטיבי. **צילומי המסך והתיאור
אסור שיכילו את הדיאלוג האובדני.** לא את שאלות ה-C-SSRS, לא את התשובות של נועה
על רצון למות, לא את הכדורים. גם אם האפליקציה תדורג 16+ או 18+ — החנות מציגה את
הצילומים לכולם.

מה כן אפשר לצלם: מסך הדיסקליימר, מסך בחירת מקרה, תיבת הטקסט החופשי, מסך הסיכום,
מסך המצוקה (טוב מאוד להראות אותו), דיאלוג ניטרלי מהקשת של איתי.

### 2.3.3 — צילומי מסך חייבים להראות את האפליקציה בשימוש

> **2.3.3** Screenshots should show the app in use, and not merely the title art,
> login page, or splash screen.

🟡 מכיוון שהמסך הראשון בכל הפעלה הוא דיסקליימר, יש פיתוי להפוך אותו לצילום
הראשון. אל תעשה את זה — הצילום הראשון צריך להיות משחק. שים את הדיסקליימר שני או
שלישי.

### 2.3.9 / 5.2.1 — זכויות. C-SSRS שייך לאוניברסיטת קולומביה

> **5.2.1** Don't use protected third-party material such as trademarks, copyrighted
> works, or patented ideas in your app without permission.

🔴 לפי `SOURCES.md`, PHQ-9 הוא נחלת הכלל ומותר לשכפל; **C-SSRS מוגן בזכויות יוצרים
של אוניברסיטת קולומביה**. מכאן:

- אסור לשחזר ניסוחי פריטים מה-C-SSRS מילה במילה בתוך המשחק, גם לא בתרגום
- אל תשתמש ב-"C-SSRS" או ב-"Columbia" כמילת מפתח או בשם — 2.3.7 אוסר דחיסת סימנים
  מסחריים למטא-דאטה
- מבנה קליני (סולם חמש דרגות, לוגיקת הסתעפות) אינו מוגן. **ניסוח** מוגן
- ⚠️ לא בדקתי את תנאי הרישוי של קולומביה עצמם, רק את מה שכתוב ב-`SOURCES.md`.
  לפני הגשה — לקרוא את תנאי השימוש באתר הרשמי

### סעיפים נוספים, בקצרה

| סעיף | מה הוא דורש | רלוונטיות |
|---|---|---|
| **1.5** Developer Information | כתובת תמיכה עובדת, דרך קלה ליצור קשר | 🔴 חובה למלא Support URL |
| **2.1** App Completeness | בלי placeholder, הבקנד חי, נבדק על מכשיר | 🔴 אייקון ברירת מחדל + שרת לוקאלי = שתי הפרות |
| **2.3.1** | לתאר פיצ'רים חדשים/לא רגילים ב-review notes | 🔴 ראה סעיף 7 |
| **2.3.5** | לבחור את הקטגוריה הנכונה | Games. תת-קטגוריות מוצעות: Simulation + Role Playing |
| **2.3.6** | לענות ביושר על שאלון הגיל | ראה סעיף 3 |
| **2.3.7** | שם ייחודי, 30 תווים, בלי keyword stuffing | 🔴 `therapy-sim` אינו שם לחנות |
| **4.1(c)** (חדש, 13.11.2025) | אסור להשתמש באייקון, מותג או שם מוצר של מפתח אחר באייקון או בשם שלך | 🔴 אייקון ברירת המחדל של Expo הוא בדיוק זה |
| **5.1.1(ix)** | שירותים בתחומים מפוקחים (healthcare ביניהם) **צריכים להיות מוגשים על ידי ישות משפטית, לא על ידי מפתח יחיד** | 🟡 ההגנה שלך היא שזה משחק ולא שירות בריאות. אם בוחן מסווג את האפליקציה כ-healthcare, ההרשמה כיחיד הופכת לבעיה. סיבה נוספת לא לתת לשום דבר במוצר להיקרא כשירות |
| **5.1.3** Health and Health Research | כללים מיוחדים לנתוני בריאות, HealthKit, מחקר בבני אדם | 🟢 לא חל — אין HealthKit, אין איסוף נתוני בריאות של המשתמש, אין מחקר. אל תוסיף HealthKit ואל תתאר את האפליקציה כמחקר |
| **5.6.2** | ייצוג מדויק של עצמך ושל המוצר | 🟡 גוזר את אותה מסקנה: אל תמכור את זה כהכשרה |

---

## 2. AI — מה אפל דורשת לגלות

**העדכון הרלוונטי: 13 בנובמבר 2025** ([Apple Developer News](https://developer.apple.com/news/?id=ey6d8onl)).
הנוסח המלא של 5.1.2(i) היום:

> **5.1.2(i)** Unless otherwise permitted by law, you may not use, transmit, or share
> someone's personal data without first obtaining their permission. You must provide
> access to information about how and where the data will be used. **You must clearly
> disclose where personal data will be shared with third parties, including with
> third-party AI, and obtain explicit permission before doing so.** […]

🔴 **זה חוסם, והאפליקציה היום לא עומדת בו.** מסך ה-Disclaimer הקיים לא מזכיר
בכלל שהטקסט שהשחקן כותב יוצא מהמכשיר.

מה נדרש בפועל:

| # | פעולה | חוסם |
|---|---|---|
| 2-a | **הסכמה מפורשת לפני השליחה הראשונה** — לא שורה בתוך הדיסקליימר הכללי, אלא פעולה נפרדת. הניסוח צריך לכלול: שהטקסט שאתה כותב נשלח לשרת שלנו, ומשם ל-Anthropic (Claude API), לצורך הפעלת המשחק בלבד | 🔴 |
| 2-b | **לנקוב בשם הספק.** ⚠️ אפל לא כותבת במפורש "name the provider" — זו פרשנות של כמה מדריכים משניים. אבל "clearly disclose where" קשה לקיים בלי שם, וזה זול | 🟡 |
| 2-c | **דרך לחזור בך** (5.1.1(ii): "an easily accessible and understandable way to withdraw consent"). מזל: למשחק כבר יש מצב בלי מפתח — מסווג מקומי, תשובה כתובה כפי שהיא. זה בדיוק מתג ה-opt-out, בחינם. הפוך אותו להגדרה גלויה | 🔴 |
| 2-d | אותו גילוי במדיניות הפרטיות ובתווית ה-App Privacy | 🔴 |

**מה אפל *לא* דורשת, נכון להיום:** ⚠️ לא מצאתי שום שדה מטא-דאטה, תיבת סימון או
הצהרה ייעודית בסגנון "האפליקציה הזאת משתמשת ב-AI" ב-App Store Connect, ולא דרישה
לסמן תוכן שנוצר ב-AI בחנות. הדרישות היחידות שמצאתי הן 5.1.2(i) ו-1.2. אם משהו
כזה נוסף אחרי אוקטובר 2026 — לא אתפוס אותו.

---

## 3. דירוג גיל — מה לענות בפועל

אפל החליפה את המערכת ב-2025 ([הודעה מ-24.7.2025](https://developer.apple.com/news/?id=ks775ehf)):
הדרגות היום הן **4+ / 9+ / 13+ / 16+ / 18+**. **12+ ו-17+ כבר לא קיימים** —
ההערה ב-`docs/mobile-plan.md` שאומרת "17+" התיישנה. המועד למילוי השאלון המעודכן
היה 31.1.2026 וחלף; בלי מילוי אי אפשר להגיש.

השאלון מחולק לפרקים: In-App Controls, Capabilities, Mature Themes,
Medical or Wellness, Violence, Sexuality or Nudity, Chance-Based Activities.
להלן התשובות שהייתי נותן, לפי הערכים הרשמיים בעמוד
[Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions).

| פרק | פריט | תשובה | נימוק |
|---|---|---|---|
| In-App Controls | Parental controls / Age assurance | **לא** | אין |
| Capabilities | Advertising | **לא** | אין |
| Capabilities | Messaging and chat / Social media | **לא** | אין משתמש שני. הטקסט החופשי הוא קלט למנוע, לא הודעה לאדם |
| Capabilities | User-generated content | **לא** ⚠️ | שיקול דעת. התוכן נכתב על ידי המשתמש אבל לא מוצג לאיש מלבדו. זה פריט ברמת 4+ — תשובה "כן" לא מעלה את הדירוג, אז אם מתלבטים, "כן" הוא הצד הבטוח |
| Capabilities | **Unrestricted web access** | **לא** | ⚠️ חשוב: הפריט הזה לבדו מקפיץ ל-**16+**. `Crisis.tsx` פותח את `sahar.org.il` דרך `Linking.openURL`, כלומר בספארי ולא בדפדפן מוטמע, ולרשימה סגורה של יעדים. לדעתי זה לא "unrestricted". אם תוסיף WebView פתוח — התשובה משתנה |
| Mature Themes | Profanity and crude humor | **לא** | אין בתוכן הנוכחי |
| Mature Themes | Horror or fear themes | **לא** ⚠️ | דיכאון ואובדנות אינם "אימה". לקריאתי הפריט מכוון לז'אנר, לא לכובד הנושא |
| Mature Themes | Alcohol, tobacco, or drug use or references | **Infrequent** | שתי התייחסויות לתרופות מרשם בתיק של נועה (`noa/session.ts` שורות 321, 564). Infrequent → 13+ |
| **Medical or Wellness** | Health and wellness topics | **כן** | 9+ |
| **Medical or Wellness** | **Medical or treatment information** | **Frequent** | 🔴 **זה הפריט שקובע.** כל המקרה של נועה הוא אינטייק קליני עם מבנה PHQ-9 ו-C-SSRS. "Infrequent" כאן היא תשובה שקשה להגן עליה. **Frequent → 16+** |
| Violence | Cartoon / fantasy violence, guns or weapons | **לא** | אין |
| Violence | Realistic violence | **לא** ⚠️ | אין תיאור של מעשה אלים; יש דיבור על רצון למות. לקריאתי לא "realistic violence", אבל זו הפרשנות הכי פתוחה בשאלון כולו |
| Sexuality or Nudity | הכל | **לא** | |
| Chance-Based | Gambling / simulated gambling / loot boxes / contests | **לא** | ה-RNG במנוע אינו הימור |

**התוצאה המחושבת: 16+**, מונעת על ידי Frequent medical or treatment information.

🟡 **האם להעלות ל-18+ ידנית?** המסך האחרון בשאלון הוא
*Age Categories and Override*, ושם יש *Override to Higher Age Rating*. שיקולים:

- בעד: אין לאפל שום דסקריפטור שמתאר אובדנות, ולכן 16+ "מחושב" לא משקף את התוכן.
  דירוג גבוה יותר הוא הצהרה שהבנת את זה
- נגד: 18+ מצמצם הגעה, ואין חובה פורמלית
- **חובה** להעלות רק אם יהיה לך EULA עם גיל מינימום גבוה מהדירוג המחושב
- המלצתי: 16+ מספיק ומגובה בתשובות. אם אתה רוצה שמרנות — העלה ל-18+, זה לא יגרור
  שאלות. מה שכן יגרור שאלות הוא 13+

⚠️ לא הצלחתי לשלוף את הנוסח המדויק של שאלות השאלון מעמוד רשמי של אפל — הרשימה
לעיל נבנתה מהערכים הרשמיים (עמוד ה-definitions) ולא מהשאלון עצמו. ייתכן שהניסוח
על המסך שונה מעט.

---

## 4. פרטיות

### 4.1 מדיניות פרטיות — 🔴 חוסם

Guideline 5.1.1(i) מחייב קישור **גם ב-App Store Connect וגם בתוך האפליקציה**.
שדה *Privacy Policy URL* נדרש לאפליקציות iOS. מה שהמדיניות חייבת לכלול לפי
הסעיף:

1. אילו נתונים נאספים, איך, ולאיזו מטרה
2. שכל צד שלישי שיש לו גישה לנתונים — כולל **Anthropic** — מספק הגנה שוות ערך
3. מדיניות שמירה ומחיקה
4. איך המשתמש מבטל הסכמה או מבקש מחיקה

דרישות ספציפיות ל-therapy-sim: לכתוב במפורש שהטקסט החופשי נשלח לשרת ומשם ל-Claude
API; לכתוב **כמה זמן** הוא נשמר (אם התשובה "לא נשמר כלל" — אמור אותה, היא ההגנה
הטובה ביותר שלך); לכתוב איזה מזהה משמש למכסה למשתמש; להתריע שאין לכתוב בטקסט
החופשי מידע מזהה על אדם אמיתי. בעברית. אנגלית במקביל עוזרת לבוחן.

### 4.2 תווית App Privacy — 🔴 חוסם

ההגדרה של אפל: *"'Collect' refers to transmitting data off the device in a way
that allows you and/or your third-party partners to access it for a period longer
than what is necessary to service the transmitted request in real time."*

יש ארבעה תנאים ל-**optional disclosure** וצריך לעמוד **בכולם**; אחד מהם הוא
*"Collection of the data occurs only in infrequent cases that are not part of your
app's primary functionality."* אצלך הטקסט החופשי **הוא** הפונקציונליות המרכזית,
ולכן הפטור לא חל. חייבים להצהיר.

| Data Type | להצהיר? | Linked to user? | Tracking? | Purpose |
|---|---|---|---|---|
| **User Content → Other User Content** (הטקסט שהשחקן כותב) | 🔴 **כן** | ראה למטה | לא | App Functionality |
| **Identifiers → Device ID** או **User ID** | 🔴 **כן, אם יש מכסה למשתמש** | כן | לא | App Functionality |
| Health & Fitness → Health | **לא** ⚠️ | — | — | הטקסט הוא משחק תפקיד, לא נתוני הבריאות של המשתמש. אם תתחיל לשמור אותו ולנתח — לחשוב מחדש |
| Sensitive Info | **לא** | — | — | ההגדרה של אפל סגורה (מוצא, נטייה מינית, הריון, מוגבלות, אמונה, דעה פוליטית, איגוד, גנטי, ביומטרי) ובריאות נפש אינה ברשימה |
| Diagnostics → Crash Data | רק אם תוסיף Sentry/analytics | | | |

**ההצלבה שקל לפספס:** "the owner funds the backend with a per-user quota" —
מכסה למשתמש מחייבת מזהה כלשהו. מהרגע שיש מזהה, התוכן שנשלח הוא **Linked to the
User**, ואפל אומרת במפורש *"Data collected from an app is often linked to the
user's identity, unless specific privacy protections are put in place before
collection to de-identify or anonymize it."* אם המכסה מבוססת על מזהה אקראי
שנוצר במכשיר ולא נשמר לצד הטקסט — אפשר להצהיר Not Linked. **החלטה ארכיטקטונית
בשרת שמשנה את התווית.** תחליט לפני שתמלא.

### 4.3 PrivacyInfo.xcprivacy — 🔴 כן, אתה צריך אחד

לא בגלל ה-AI אלא בגלל **required reason APIs**. Expo מתעדת את זה ב-
[apple-privacy](https://docs.expo.dev/guides/apple-privacy/): חבילות Expo
מביאות קובץ PrivacyInfo משלהן, אבל *"Apple doesn't parse all of these from static
CocoaPods dependencies"* — ולכן צריך להצהיר בעצמך ב-app config.

הדרך ב-Expo היא שדה `expo.ios.privacyManifests` ב-`app.json`:

```jsonc
"ios": {
  "privacyManifests": {
    "NSPrivacyAccessedAPITypes": [
      { "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategoryUserDefaults",
        "NSPrivacyAccessedAPITypeReasons": ["CA92.1"] },
      { "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategoryFileTimestamp",
        "NSPrivacyAccessedAPITypeReasons": ["C617.1"] },
      { "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategorySystemBootTime",
        "NSPrivacyAccessedAPITypeReasons": ["35F9.1"] },
      { "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategoryDiskSpace",
        "NSPrivacyAccessedAPITypeReasons": ["E174.1"] }
    ]
  }
}
```

⚠️ **הרשימה הזאת היא הערכה, לא ממצא.** ארבע הקטגוריות הן אלה שאפליקציית
React Native עם `@react-native-async-storage/async-storage` נוגעת בהן בדרך כלל,
אבל לא אימתתי מול ה-`PrivacyInfo.xcprivacy` של החבילות שאתה באמת מתקין. שתי דרכים
לאמת, שתיהן מומלצות ב-Expo: לקרוא `node_modules/<lib>/ios/PrivacyInfo.xcprivacy`
בכל ספרייה, ולהעלות build ל-TestFlight — **אפל שולחת מייל תוך דקות עם הקטגוריות
החסרות.** עשה את ההעלאה הראשונה מוקדם רק בשביל המייל הזה.

`NSPrivacyTracking` → `false`. `NSPrivacyTrackingDomains` → ריק. אין ATT ואין
צורך ב-`expo-tracking-transparency`.

### 4.4 הסכמה ומזעור

- 5.1.1(ii): הסכמה לפני איסוף, ודרך נגישה לבטל אותה. ראה 2-c
- 5.1.1(v): *"If your app doesn't include significant account-based features, let
  people use it without a login."* 🟢 אין חשבונות — אתה בסדר, **ואל תוסיף**.
  הוספת חשבונות תגרור חובת מחיקת חשבון מתוך האפליקציה
- 5.1.1(iii) מזעור: אל תשלח לשרת יותר מהטקסט והמינימום לניהול המכסה

---

## 5. נכסים ומטא-דאטה

### 5.1 אייקון

| פריט | דרישה | מצב |
|---|---|---|
| App Store icon | 1024×1024 px, PNG, **ריבוע מדויק**, **בלי שקיפות / ערוץ אלפא**, **בלי פינות מעוגלות מראש** (iOS מחיל מסכה) | 🔴 היום `assets/icon.png` הוא ברירת המחדל של Expo |
| שאר הגדלים | EAS Build מייצר אותם מה-1024 בפרויקטים שנוצרו ב-`create-expo-app`. הגודל הגדול ביותר שהוא מייצר הוא 1024 | 🟢 |

Expo מדגישה: *"a 1023x1024 icon is not valid"*. ⚠️ המפרט המדויק (1024, בלי אלפא,
בלי פינות) מופיע בעמוד ה-HIG של אפל שלא הצלחתי למשוך את גופו — הוא מקובל ויציב,
אבל סמן אותו כבדוק-שוב-לפני-העלאה.

🔴 סיבה נוספת להחליף: **4.1(c)**, סעיף חדש מ-13.11.2025, אוסר שימוש באייקון או
במותג של מפתח אחר. האייקון הכחול של Expo הוא נכס של Expo.

### 5.2 מסך פתיחה

🔴 `app.json` הנוכחי **לא מגדיר בכלל** את `expo-splash-screen` — אין רשומת
`plugins`. ב-SDK 58 המסך מוגדר דרך הפלאגין:

```jsonc
"plugins": [
  ["expo-splash-screen", {
    "image": "./assets/splash-icon.png",
    "backgroundColor": "#ffffff",
    "imageWidth": 200,
    "dark": { "image": "./assets/splash-icon.png", "backgroundColor": "#000000" }
  }]
]
```

`splash-icon.png` צריך להיות PNG שקוף 1024×1024. פורמט אחר **מפיל את ה-production
build**. שים לב ש-`userInterfaceStyle` כבר `automatic`, אז כדאי להגדיר גם `dark`.

### 5.3 צילומי מסך — המספרים השתנו

⚠️ **ההערה ב-`mobile-plan.md` על "6.7 ו-6.5 חובה" התיישנה.** לפי
[Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications):

| גודל תצוגה | פיקסלים (portrait) | סטטוס |
|---|---|---|
| **iPhone Dynamic Island (medium)** | **1179×2556 או 1206×2622** | 🔴 **חובה — לפחות אחד** |
| iPhone Face ID (large) | 1284×2778 / 1242×2688 | חובה רק אם לא סיפקת Dynamic Island (large) |
| **iPad 13"** | **2064×2752 או 2048×2732** | 🔴 **חובה אם האפליקציה רצה על iPad** |
| iPhone Duo (outer/inner) | 1398×2034 / 2007×2853 | אופציונלי היום; **חובה לאפליקציות שנבנות עם iOS 27.1 SDK ומעלה החל מאפריל 2027** |
| כל השאר | | אופציונלי, App Store Connect מקטין מגודל גדול יותר |

- 1 עד 10 צילומים לכל גודל, לכל שפה. PNG או JPEG, **בלי ערוץ אלפא**
- 🔴 **`app.json` מגדיר `"supportsTablet": true`** — וזה לבדו הופך את צילומי
  ה-iPad 13" לחובה, ומוסיף לך מסלול בדיקה שלם. אם v1 היא אייפון בלבד כפי שנאמר,
  **שנה ל-`false`** ותחסוך את כל הענף הזה. אם תשאיר `true`, אתה חייב גם לוודא
  שה-RTL והפריסה עובדים שם
- צילומים בעברית, ובכפוף ל-2.3.8 ו-2.3.3 לעיל
- ⚠️ אין לי מכשיר. את הצילומים חייבים לייצר מסימולטור iOS (דורש מק) או ממכשיר
  פיזי. זו משימה שאינה קיימת היום בתוכנית ואין לה דרך לעקוף מ-Windows

### 5.4 טקסטים ושדות

| שדה | מגבלה | חובה | הערה |
|---|---|---|---|
| App Name | 2–30 תווים | 🔴 | מאומת מול עמוד App Information של אפל. `therapy-sim` לא מתאים. שם עברי שנשמע כמו משחק |
| Subtitle | עד 30 תווים | 🟢 | מאומת. המקום הטוב ביותר למילה "סימולציה" |
| Description | ⚠️ 4,000 תווים | 🔴 | **לא אימתתי מול עמוד רשמי** — עמוד ה-reference של אפל לא מפרט מגבלות לשדה הזה |
| Keywords | ⚠️ 100 תווים, מופרדים בפסיק | 🟢 | **לא אומת** מאותה סיבה. בלי "C-SSRS", בלי "Columbia", בלי "PHQ-9" כסימן מסחרי, בלי "therapy" כהבטחה |
| Promotional Text | ⚠️ 170 תווים | 🟢 | **לא אומת** |
| **Support URL** | — | 🔴 | Guideline 1.5 |
| Marketing URL | — | 🟢 | |
| **Privacy Policy URL** | — | 🔴 | נדרש ל-iOS |
| Copyright | — | 🔴 | |
| Primary Category | — | 🔴 | **Games** |
| **Content Rights** | — | 🔴 | שאלה בטופס: האם האפליקציה מכילה תוכן של צד שלישי. בגלל C-SSRS ו-PHQ-9 — תענה בכובד ראש |
| **Regulated Medical Devices** | — | 🔴 אם רלוונטי | שדה קיים ב-App Store Connect, נדרש לאפליקציות העונות לקריטריונים באיחוד האירופי/בריטניה/ארה"ב. אצלך התשובה **לא** — אבל אל תדלג עליו בלי לקרוא, זה בדיוק השדה שהופך "משחק" ל"מכשיר רפואי" אם תענה שגוי |
| **DSA Trader Status** | — | 🔴 להפצה באיחוד האירופי | ⚠️ לא מצאתי עמוד רשמי של אפל בחיפוש; מקורות משניים מדווחים שאפל הסירה עשרות אלפי אפליקציות מחנויות האיחוד ב-2025 בגלל סטטוס סוחר חסר. אם אינך מפיץ לאיחוד — לא רלוונטי |

### 5.5 מה Expo לא מייצר בשבילך

- 🔴 **`eas.json`** — לא קיים בריפו. נוצר ב-`eas build:configure`
- 🔴 **`extra.eas.projectId`** — נוסף אוטומטית בהרצה הראשונה
- 🔴 **`ios.buildNumber`** — חייב לעלות בכל העלאה ל-TestFlight.
  הגדר `"autoIncrement": true` בפרופיל ה-production ב-`eas.json`
- 🔴 **`ios.config.usesNonExemptEncryption`** — חסר ב-`app.json`. בלעדיו App Store
  Connect יעצור כל build בשאלת export compliance. האפליקציה משתמשת ב-HTTPS בלבד,
  כלומר בהצפנה פטורה: `"ios": { "config": { "usesNonExemptEncryption": false } }`.
  ⚠️ המיפוי מהשדה הזה ל-`ITSAppUsesNonExemptEncryption` מתועד אצל Expo אבל ראיתי
  דיווחים ישנים על כך שהוא לא נתפס; ודא בהעלאה הראשונה שהשאלה נעלמה
- 🔴 **צילומי מסך, אייקון אמיתי, טקסטים, מדיניות פרטיות** — כולם ידניים
- 🟢 `version` ב-`app.json` הוא `0.1.0`; ל-App Store זה בסדר, אבל `1.0.0` קריא יותר
- 🟢 `CFBundleLocalizations: ["he","en"]` מוגדר. אם v1 עברית בלבד, הסר `en` —
  אחרת החנות עשויה להציע שפה שאין לה תוכן

---

## 6. נתיב הבנייה מ-Windows

Expo קובעת מפורשות: *"EAS Submit works on macOS, Linux, and Windows, so you don't
need a Mac to ship iOS builds."* הבנייה עצמה רצה על שרתי macOS של EAS. **הדבר
היחיד שבאמת דורש מק הוא ייצור צילומי מסך בסימולטור** — ואת זה אפשר לעקוף עם
מכשיר פיזי.

סדר הפעולות:

| # | שלב | פקודה / מקום | תלות |
|---|---|---|---|
| 1 | הרשמה ל-Apple Developer Program, 99 USD/שנה | developer.apple.com | **מתחילים כאן. אין לזה SLA מפורסם** |
| 2 | פריסת השרת ל-HTTPS ציבורי, עדכון `extra.apiBase` | — | עצמאי מ-1 |
| 3 | `npm install --global eas-cli` ואז `eas login` | Windows | — |
| 4 | `eas build:configure` → נוצר `eas.json` | Windows | — |
| 5 | תיקוני `app.json` מסעיף 5.5 | — | — |
| 6 | רישום ה-Bundle ID `com.aviel.therapysim` ויצירת רשומת אפליקציה ב-App Store Connect | App Store Connect | **דורש 1** |
| 7 | `eas build --platform ios --profile production` | EAS CLI מייצר תעודה ו-provisioning profile אחרי כניסה לחשבון אפל | דורש 1 |
| 8 | `eas submit --platform ios` — ידרוש `ascAppId` בפרופיל ה-submit | | דורש 6, 7 |
| 9 | עיבוד ב-App Store Connect, בערך 10–15 דקות, ואז הבילד ב-TestFlight | | |
| 10 | **לקרוא את מייל ה-missing privacy manifest reasons של אפל** | | דורש 9 |
| 11 | מילוי שאלון גיל, App Privacy, מטא-דאטה, צילומים | App Store Connect | |
| 12 | Submit for Review | | |

קיצור: `eas build --platform ios --auto-submit` מאחד את 7 ו-8.

לאוטומציה בהמשך — App Store Connect API Key דרך `eas credentials --platform ios`,
או `EXPO_APPLE_APP_SPECIFIC_PASSWORD`. לא נחוץ לסבב הראשון.

**על "After You Submit" כותבת אפל:** אפליקציות מורכבות, או אפליקציות שנדחות שוב
ושוב על אותו סעיף, *"will take longer to complete"*. תכנן לפחות שני-שלושה סבבים.

---

## 7. App Review Notes — הטקסט שהכי משתלם לכתוב

🔴 זה לא פורמליות, זו ההגנה המרכזית שלך, והיא חינם. Guideline 2.3.1 מחייב לתאר
פיצ'רים לא שגרתיים בהערות. שני טיעונים נוספים ספציפיים לך: **הבוחן כנראה לא קורא
עברית**, ו-**התוכן נראה קליני עד שמסבירים אותו**.

מה חייב להיות שם, באנגלית:

1. **מה זה**: משחק סימולציה. השחקן משחק מטפל; כל המטופלים דמויות בדיוניות; כל
   הדיאלוג כתוב מראש על ידי המחבר
2. **אזהרת תוכן מראש**: אחד המקרים הוא אינטייק של דיכאון שכולל שאלות על מחשבות
   אובדניות. **תגיד את זה אתה, בשורה הראשונה, לפני שהבוחן מגלה את זה**
3. **מה האפליקציה אינה**: אינה מאבחנת, אינה מטפלת, אינה סורקת, אינה נותנת שום
   פלט על המשתמש עצמו. הציון הוא על הפער בין ההערכה של השחקן לבין מצב אמת
   בדיוני שנכתב מראש — לא הערכה של אדם
4. **הדיסקליימר**: מסך חסימה בכל הפעלה, ותרגום שלו לאנגלית בגוף ההערות
5. **מסך המצוקה**: מד"א 101, ער"ן 1201, סה"ר, נט"ל — נגיש מכל מסך, מספרים חיים
6. **התפקיד של ה-AI**: המודל **מנסח מחדש** שורה שהמנוע כבר בחר. אסור לו להוסיף
   עובדה, לשנות מידת חשיפה, או לענות על שאלה שהשורה לא עונה עליה. בלי מפתח
   המשחק רץ מקומית. זו התשובה שלך ל-1.2 וגם ל-1.4.1
7. **מה נשלח לשרת ולאן**: הטקסט החופשי → השרת שלך → Anthropic Claude API. היכן
   מופיע מסך ההסכמה
8. **מסלול הדגמה בעברית**: מסך אחר מסך, עם תרגום של כל כפתור — "לחץ על הכפתור
   הימני שכתוב 'הבנתי, להתחיל'". בלי זה הבוחן יתקע בעברית וידחה תחת 2.1
9. **מקורות**: PHQ-9 נחלת הכלל; C-SSRS שימש כמבנה בלבד ולא שוכפל מילולית

---

## 8. סיכום לפי סדר ביצוע

**עכשיו (זמן המתנה):** 0.1 הרשמה · 0.2 שרת · 0.3 מדיניות פרטיות

**בעבודה, במקביל:** 0.4 מסך הסכמה ל-AI · 0.5 אייקון + splash · 4.3 privacy
manifest · 5.5 תיקוני `app.json` (`usesNonExemptEncryption`, `supportsTablet`,
`buildNumber`, `plugins`) · 1.4.1-b העברת SOURCES לאפליקציה · 1.4.1-c שורת
"פנה לאיש מקצוע"

**אחרי שיש חשבון:** eas.json → build → TestFlight → **מייל ה-privacy manifest**

**לפני ההגשה:** צילומי מסך (4+ בלבד!) · שאלון גיל · App Privacy · טקסטים ·
review notes באנגלית

---

## נספח: מקורות

ראשוניים (developer.apple.com):
[App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) ·
[עדכון 13.11.2025](https://developer.apple.com/news/?id=ey6d8onl) ·
[עדכון דירוגי גיל 24.7.2025](https://developer.apple.com/news/?id=ks775ehf) ·
[Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions) ·
[Set an app age rating](https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating) ·
[App privacy details](https://developer.apple.com/app-store/app-privacy-details/) ·
[Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications) ·
[App information](https://developer.apple.com/help/app-store-connect/reference/app-information) ·
[Apple Developer Program enrollment](https://developer.apple.com/programs/enroll/)

תיעוד Expo (ראשוני לכלי, לא לאפל):
[EAS Submit iOS](https://docs.expo.dev/submit/ios/) ·
[EAS Build setup](https://docs.expo.dev/build/setup/) ·
[Apple privacy manifests](https://docs.expo.dev/guides/apple-privacy/) ·
[Splash screen and app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)

משניים, מסומנים ככאלה בגוף המסמך:
[פורום אפל — דחיות 1.4.1 חוזרות](https://developer.apple.com/forums/thread/772732) ·
[פורום אפל — זמני הרשמה 2026](https://developer.apple.com/forums/thread/822540)
