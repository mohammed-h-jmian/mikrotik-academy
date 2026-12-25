# queue | تحديد السرعة بـ Simple Queue | 30 | تعطي كل مستخدم سرعته وتفهم Burst والأولوية بالأرقام.
```
/queue simple add name=ahmad target=192.168.88.50/32 max-limit=5M/20M
```
الترتيب دائمًا **رفع/تنزيل** من وجهة نظر المستخدم. هنا الرفع 5M والتنزيل 20M.
## المفاتيح الثلاثة
- **max-limit**: السقف عندما يكون الخط فارغًا.
- **limit-at**: المضمون عندما يزدحم الخط. مجموعها يجب ألا يتجاوز سعة الأب.
- **priority**: من 1 إلى 8، والأصغر أهم. تعمل على ما بعد limit-at، وللأبناء تحت أب واحد.
## مثال: شركة بخط 100M
```
/queue simple
add name=TOTAL target=bridge max-limit=95M/95M
add name=managers parent=TOTAL target=192.168.88.0/27 limit-at=30M/30M max-limit=95M/95M priority=2/2
add name=staff parent=TOTAL target=192.168.88.64/26 limit-at=40M/40M max-limit=95M/95M priority=5/5
add name=guests parent=TOTAL target=192.168.88.128/25 limit-at=10M/10M max-limit=30M/30M priority=8/8
```
لماذا 95 وليس 100؟ يجب أن يكون الازدحام داخل راوترك، لا في مودم المزود. عندها فقط تتحكم بمن ينتظر.
## Burst بالأرقام
يعطي سرعة أعلى مؤقتًا، فتفتح الصفحات بسرعة:
```
/queue simple set ahmad max-limit=5M/20M burst-limit=10M/40M burst-threshold=4M/15M burst-time=16s/16s
```
الراوتر يحسب **متوسط** السرعة خلال burst-time. ما دام المتوسط أقل من threshold يسمح بـ 40M. إذا بدأ من الصفر بسرعة 40M، يصل المتوسط إلى 15M بعد `16 × 15 / 40` أي 6 ثوانٍ تقريبًا. إذن المدة الفعلية ليست 16 ثانية.
!> الطوابير تُقرأ من الأعلى بالترتيب. طابور عام على الشبكة كلها قبل طابور أحمد سيأخذ ترافيكه أولًا. وتذكر أن FastTrack يتجاوز الطوابير.
> زبائنك يشكون من ارتفاع ping مع التحميل؟ هذا Bufferbloat. جرّب نوع الطابور `fq-codel` أو `cake` في v7 مع حد أقل قليلًا من سعة الخط.
@@ اضبط السرعة
- على R1 حدد R2 بسرعة 512k رفع و800k تنزيل، لأن CHR المجاني محدود بـ 1Mbps لكل واجهة.
- قس السرعة بأداة bandwidth-test بين الراوترين مؤقتًا أو بتنزيل ملف.
- أضف burst واحسب مدته قبل القياس.
- شغّل FastTrack، وقس من جديد، ثم فسّر.
@= لون الطابور في WinBox يصبح أحمر عند بلوغ الحد.
@= حسابك لمدة burst قريب من القياس، أو فسرت الفرق.
!! حدد 192.168.88.50 برفع 5M وتنزيل 20M باسم ahmad => /queue simple add name=ahmad target=192.168.88.50/32 max-limit=5M/20M
?? في max-limit=5M/20M، ما الرقم الأول؟
+ رفع المستخدم
- تنزيل المستخدم
- المضمون
= الترتيب upload/download بالنسبة إلى target.
?? لماذا نضبط الحد الكلي أقل قليلًا من سعة الخط؟
- لتوفير المال
+ ليحدث الانتظار عندنا فتعمل الأولويات
- لأن الراوتر يخطئ الحساب
= إذا حدث الازدحام عند المزود فلا قرار لنا فيه.
?? burst-limit=40M وthreshold=15M والزمن 16s. كم يستمر من الصفر تقريبًا؟
- 16 ثانية
+ 6 ثوانٍ
- 40 ثانية
= 16 × 15 ÷ 40 = 6.

# qtree | PCQ وQueue Tree | 30 | توزع الخط بالتساوي على مئات المستخدمين بطابورين فقط.
إنشاء طابور لكل مستخدم بين 500 مستخدم متعب. **PCQ** نوع طابور يقسم نفسه تلقائيًا إلى قنوات، قناة لكل عنوان.
```
/queue type add name=pcq-down kind=pcq pcq-rate=10M pcq-classifier=dst-address
/queue type add name=pcq-up kind=pcq pcq-rate=3M pcq-classifier=src-address
/queue simple add name=all-users target=192.168.88.0/24 max-limit=95M/95M queue=pcq-up/pcq-down
```
كل مستخدم له 10M تنزيل و3M رفع كحد أقصى. وإذا ازدحم الخط يُقسم الموجود بالتساوي. القيمة `pcq-rate=0` تعني بلا سقف فردي، مع قسمة عادلة.
## لماذا dst-address للتنزيل؟
في التنزيل الحزمة متجهة إلى المستخدم، فالمستخدم هو الوجهة. وفي الرفع هو المصدر.
## Queue Tree
يعمل اعتمادًا على packet-mark، وفيه كل اتجاه مستقل. مناسب للتحكم بنوع الترافيك:
```
/ip firewall mangle
add chain=forward connection-state=new protocol=udp dst-port=3478-3481 action=mark-connection new-connection-mark=voip passthrough=yes
add chain=forward connection-mark=voip action=mark-packet new-packet-mark=voip-p passthrough=no
add chain=forward connection-mark=no-mark action=mark-packet new-packet-mark=other-p passthrough=no
/queue tree
add name=DOWN parent=bridge max-limit=95M
add name=d-voip parent=DOWN packet-mark=voip-p limit-at=10M max-limit=95M priority=1
add name=d-other parent=DOWN packet-mark=other-p limit-at=80M max-limit=95M priority=8 queue=pcq-down
```
| | Simple Queue | Queue Tree |
| الاتجاهان | في سطر واحد | سطر لكل اتجاه |
| يحتاج mangle | لا | نعم |
| الترتيب مهم | نعم | لا |
| مناسب لـ | سرعة المشترك | أولوية الخدمات |
!> لا تضع حدين على نفس الترافيك في المكانين بلا قصد. الأقل هو الذي سيحكم، وستبحث طويلًا عن السبب.
@@ قسمة عادلة
- على R2 أضف عنوانًا ثانيًا ليمثل مستخدمًا آخر.
- طبّق PCQ على شبكة LAN بسقف كلي 800k.
- شغّل تنزيلًا من العنوان الأول وحده، ثم من الاثنين معًا.
@= المستخدم وحده يأخذ السقف كاملًا إذا كان pcq-rate=0.
@= مع اثنين صارت الحصة نحو النصف لكل واحد.
!! أنشئ نوع PCQ للتنزيل باسم pcq-down بسرعة 10M لكل مستخدم => /queue type add name=pcq-down kind=pcq pcq-rate=10M pcq-classifier=dst-address
?? أي مصنّف PCQ لترافيك الرفع؟
+ src-address
- dst-address
- dst-port
= المستخدم هو المصدر عند الرفع.
?? ماذا تعني pcq-rate=0؟
- منع الترافيك
+ لا سقف لكل مستخدم، والقسمة بالتساوي
- سرعة 1M
= الحد الوحيد هو max-limit للطابور.
?? تريد أولوية للمكالمات على كل الشبكة. ما الأنسب؟
- DHCP
+ Queue Tree مع mangle
- Hotspot
= التصنيف حسب الخدمة يحتاج علامات.

# pppoe | خادم PPPoE للمشتركين | 35 | تدير المشتركين باسم مستخدم وكلمة سر وسرعة لكل باقة.
PPPoE هو الأشهر عند المزودين الصغار: لكل مشترك حساب، وجلسة، وسرعة، ومحاسبة. ولا يحتاج عنوان IP على واجهة المشتركين.
%% المشترك;PPPoE client ~طبقة ثانية~ R1;PPPoE server ~WAN~ الإنترنت
```
/ip pool add name=ppp-pool ranges=10.20.0.10-10.20.3.250
/ppp profile add name=plan-10M local-address=10.20.0.1 remote-address=ppp-pool dns-server=10.20.0.1 rate-limit=3M/10M only-one=yes change-tcp-mss=yes
/ppp secret add name=user001 password="كلمة-سر" service=pppoe profile=plan-10M comment="Ahmad, Building 4"
/interface pppoe-server server add service-name=isp interface=ether3 default-profile=plan-10M authentication=mschap2 one-session-per-host=yes disabled=no
```
## شرح rate-limit
الصيغة من وجهة نظر الراوتر `rx/tx`، وتساوي **رفع/تنزيل** للمشترك. والصيغة الكاملة:
```
# الحد ثم burst ثم threshold ثم الزمن
rate-limit="3M/10M 5M/20M 2M/8M 16/16"
```
عند دخول المشترك يضيف النظام طابورًا ديناميكيًا باسم `<pppoe-user001>`.
## إدارة الجلسات
```
/ppp active print
/ppp active remove [find name=user001]
/log print where topics~"pppoe"
```
تغيير الباقة لا يطبق على جلسة مفتوحة. افصل المشترك ليعود بالسرعة الجديدة.
!> لا تضع عنوان IP ولا DHCP على واجهة المشتركين، وإلا دخل بعضهم بلا حساب. واعزل المشتركين عن بعضهم على السويتشات والأكسس بوينت بـ horizon أو client isolation، وإلا قد يشغّل أحدهم PPPoE server مزيفًا.
## أعطال متكررة
| الرسالة أو العرض | السبب |
| لا يجد الخادم | VLAN أو كابل أو واجهة خاطئة |
| authentication failed | الاسم أو كلمة السر أو service |
| يتصل ولا يتصفح | NAT أو forward أو DNS |
| بعض المواقع لا تفتح | MTU، افحص change-tcp-mss |
| يفصل كل دقائق | إشارة لاسلكية ضعيفة أو كابل |
@@ مزود مصغر
- شغّل PPPoE server على ether3 في R1. أخرج ether3 من bridge أولًا.
- أنشئ باقتين وثلاثة مشتركين.
- على R2 أضف pppoe-client وتصفح.
- انقل المشترك لباقة أخرى، واثبت أن السرعة تغيرت.
- جرّب الدخول بنفس الحساب من مكانين.
@= الأمر `/ppp active print` يعرض المشترك وعنوانه.
@= الطابور الديناميكي ظهر بالسرعة الصحيحة.
!! أنشئ باقة plan-10M برفع 3M وتنزيل 10M والعنوان المحلي 10.20.0.1 والنطاق ppp-pool => /ppp profile add name=plan-10M local-address=10.20.0.1 remote-address=ppp-pool rate-limit=3M/10M
!! افصل جلسة المشترك user001 => /ppp active remove [find name=user001]
?? غيّرت باقة المشترك وبقيت سرعته القديمة. لماذا؟
- الرخصة
+ الجلسة مفتوحة، ويجب فصلها لتطبق الباقة
- DNS
= تُقرأ الباقة عند بداية الجلسة.
?? المشترك متصل لكن مواقع محددة لا تفتح. ما الأرجح؟
+ مشكلة MTU وMSS
- كلمة سر خاطئة
- pool فارغ
= فعّل change-tcp-mss=yes في الباقة.
?? كيف تمنع استخدام الحساب من بيتين؟
- تقصير كلمة السر
+ only-one=yes في الباقة
- إلغاء DNS
= مع RADIUS يتحكم خادم المصادقة أيضًا بعدد الجلسات.

# hotspot | Hotspot للمقاهي والفنادق | 30 | تبني صفحة دخول وكروت وتستثني الأجهزة المهمة.
Hotspot يعترض أول تصفح ويطلب تسجيل الدخول. مناسب للزوار لأنه لا يحتاج إعدادًا على جهاز الزائر.
```
/ip hotspot setup
```
المعالج يسأل عن الواجهة والعنوان والنطاق وDNS. ضع Hotspot على VLAN الضيوف فقط، وليس على شبكة الموظفين.
## الباقات والمستخدمون
```
/ip hotspot user profile add name=1hour rate-limit=2M/5M shared-users=1 session-timeout=1h idle-timeout=10m
/ip hotspot user add name=card001 password=7391 profile=1hour limit-uptime=1h comment="Batch 1"
/ip hotspot active print
```
الفرق مهم: `session-timeout` يحدد الجلسة الواحدة ثم يستطيع الدخول ثانية، و`limit-uptime` رصيد إجمالي ينتهي نهائيًا.
## الاستثناءات
```
# مواقع قبل الدخول
/ip hotspot walled-garden add dst-host=*.example.com action=allow
# جهاز يمر بلا تسجيل، مثل طابعة أو نقطة بيع
/ip hotspot ip-binding add mac-address=AA:BB:CC:DD:EE:FF type=bypassed comment="POS"
```
## لماذا لا تظهر صفحة الدخول؟
- الزائر يفتح موقع HTTPS. لا يمكن تحويله بلا تحذير شهادة. الهواتف الحديثة تفحص عنوان HTTP خاصًا وتظهر الصفحة، فاطلب إعادة الاتصال بالشبكة.
- DNS عند الزائر لا يصل إلى الراوتر.
- الجهاز موجود في ip-binding أو جلسته ما زالت فعالة.
!> الاعتماد على MAC فقط ضعيف لأن تغييره سهل، والهواتف الحديثة تستخدم MAC عشوائيًا لكل شبكة. واستخدم login-by=http-chap أو HTTPS بشهادة صحيحة، ولا ترسل كلمات السر مكشوفة.
## تخصيص الصفحة
ملفات الصفحة في مجلد hotspot داخل Files. عدّل `login.html` بشعارك، وأبقِ المتغيرات مثل `$(link-login-only)` كما هي.
@@ مقهى
- أنشئ Hotspot على واجهة VLAN 20 أو على ether3 بعد نسخ احتياطي.
- أنشئ باقة ساعة وباقة يوم، وخمس كروت لكل منهما.
- استثنِ جهازًا بعنوان MAC.
- إذا كان لديك جهاز عميل بمتصفح، صوّر صفحة الدخول. وإلا استخدم fetch من R2 نحو موقع HTTP واقرأ الرد.
@= الجهاز غير المسجل يُحوّل إلى صفحة الدخول.
@= الجهاز المستثنى يتصفح مباشرة.
!! استثنِ الجهاز AA:BB:CC:DD:EE:FF من تسجيل الدخول => /ip hotspot ip-binding add mac-address=AA:BB:CC:DD:EE:FF type=bypassed
!! اعرض المستخدمين المتصلين الآن في Hotspot => /ip hotspot active print
?? تريد كرتًا رصيده ساعة استخدام إجمالية حتى لو تقطعت. ما الخيار؟
- session-timeout
+ limit-uptime
- idle-timeout
= session-timeout يعيد العد مع كل دخول.
?? طابعة على شبكة Hotspot لا تستطيع تسجيل الدخول. ما الحل؟
+ ip-binding بنوع bypassed
- walled-garden
- إلغاء Hotspot
= الاستثناء هنا للجهاز، وwalled-garden للمواقع.
?? لماذا قد لا تظهر الصفحة عند فتح موقع HTTPS مباشرة؟
- لأن HTTPS بطيء
+ لأن المتصفح يرفض تغيير وجهة اتصال مشفر
- لأن الرخصة منتهية
= الهاتف يكتشف الصفحة عبر طلب HTTP خاص.

# radius | RADIUS وUser Manager | 35 | تدير المشتركين من مكان مركزي لعدة راوترات.
عند وجود خمسة راوترات لا تكرر الحسابات على كل واحد. **RADIUS** خادم مركزي يجيب ثلاثة أسئلة: من أنت، وماذا يحق لك، وكم استهلكت. الاختصار **AAA**.
%% المشترك ~PPPoE أو Hotspot~ R1;NAS ~UDP 1812/1813~ RADIUS;قاعدة البيانات
## User Manager في v7
حزمة منفصلة من MikroTik تنزلها ضمن Extra packages بنفس إصدار ومعمارية جهازك.
```
/user-manager set enabled=yes
/user-manager router add name=r1 address=127.0.0.1 shared-secret="سر-مشترك-طويل"
/user-manager limitation add name=10M rate-limit-rx=3M rate-limit-tx=10M
/user-manager profile add name=monthly-10M validity=30d
/user-manager profile-limitation add profile=monthly-10M limitation=10M
/user-manager user add name=user001 password="كلمة-سر"
/user-manager user-profile add user=user001 profile=monthly-10M
```
## ربط الراوتر بالخادم
```
/radius add service=ppp,hotspot address=127.0.0.1 secret="سر-مشترك-طويل" timeout=3s
/ppp aaa set use-radius=yes accounting=yes interim-update=5m
/ip hotspot profile set [find] use-radius=yes
/radius incoming set accept=yes port=3799
```
الخيار الأخير يفعّل **CoA**: يفصل الخادم المشترك أو يغيّر سرعته فورًا بدون انتظار.
## كيف تصل السرعة من خادم خارجي؟
خادم مثل FreeRADIUS يرسل خاصية `Mikrotik-Rate-Limit` بقيمة مثل `3M/10M`. وخاصية `Framed-Pool` تحدد نطاق العناوين. هذه هي الفكرة خلف كل لوحات إدارة المشتركين.
## التشخيص
```
/radius monitor 0 once
/log print where topics~"radius"
```
| العرض | السبب |
| timeouts يزيد | العنوان أو الجدار الناري أو الخادم متوقف |
| bad-replies يزيد | السر المشترك مختلف |
| rejects يزيد | الاسم أو كلمة السر أو الاشتراك منتهٍ |
!> الحساب المحلي في `/ppp secret` يُفحص قبل RADIUS. حساب قديم منسي قد يسمح بالدخول رغم انتهاء الاشتراك في النظام المركزي.
> لا تمرر RADIUS عبر الإنترنت بلا نفق. استخدم WireGuard بين الراوتر والخادم.
@@ مصادقة مركزية
- ثبّت User Manager على R1 بنفس إصدار النظام.
- أنشئ باقتين ومشتركين، واربط بهما خادم PPPoE من المختبر السابق.
- احذف الحسابات المحلية، وتأكد أن الدخول من RADIUS.
- غيّر السر المشترك عمدًا، واقرأ العدادات، ثم أصلحه.
@= المشترك يدخل بلا أي سجل في `/ppp secret`.
@= عرفت العطل من العداد قبل أن تصلحه.
!! أضف خادم RADIUS على 127.0.0.1 لخدمتي ppp وhotspot بالسر MySecret => /radius add service=ppp,hotspot address=127.0.0.1 secret=MySecret
!! اجعل PPP يستخدم RADIUS => /ppp aaa set use-radius=yes
?? ماذا يعني ازدياد bad-replies؟
+ السر المشترك غير متطابق
- المشترك منتهٍ
- الخادم مطفأ
= الرد وصل، لكن توقيعه لا يطابق.
?? تريد قطع مشترك فور انتهاء اشتراكه. ماذا تحتاج؟
- زيادة timeout
+ CoA / Disconnect عبر المنفذ 3799
- NAT
= بدونها يبقى حتى تنتهي جلسته.
?? مشترك منتهٍ في RADIUS وما زال يدخل. ما أول شيء تفحصه؟
- سرعة الخط
+ وجود حساب محلي بنفس الاسم
- MTU
= المحلي يُفحص أولًا.
