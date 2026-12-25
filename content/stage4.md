# flow | رحلة الحزمة وتتبع الاتصال | 25 | تعرف أي سلسلة تكتب فيها القاعدة قبل أن تكتبها.
قبل أي قاعدة اسأل سؤالًا واحدًا: **إلى أين تذهب الحزمة؟**
| الحالة | السلسلة | مثال |
| إلى الراوتر نفسه | input | دخول WinBox أو ping على الراوتر |
| تعبر الراوتر | forward | موظف يتصفح الإنترنت |
| خارجة من الراوتر | output | الراوتر يسأل DNS |
%% دخول ~prerouting~ قرار التوجيه ~forward~ خروج;postrouting
جرّب [رحلة الحزمة التفاعلية](#/tools) الآن، وستثبت الصورة في ذهنك.
## Connection Tracking
الراوتر يسجل كل محادثة، ويعطي كل حزمة حالة:
- **new**: أول حزمة في محادثة.
- **established**: تابعة لمحادثة معروفة.
- **related**: محادثة جديدة مرتبطة بأخرى، مثل رسالة خطأ ICMP.
- **invalid**: لا تنتمي لشيء معروف، والأفضل إسقاطها.
- **untracked**: استثنيتها في جدول raw.
```
/ip firewall connection print count-only
/ip firewall connection print where dst-address~":443"
/ip firewall connection tracking print
```
## لماذا الترتيب مهم؟
القواعد تُقرأ من الأعلى للأسفل، وتتوقف عند أول فعل نهائي مثل accept أو drop. الفعل `log` والفعل `passthrough` لا يوقفان القراءة. وإذا لم تطابق الحزمة أي قاعدة فالنتيجة هي **السماح**.
!> السماح الافتراضي في النهاية هو سبب وجوب قاعدة drop أخيرة. راوتر بلا قواعد هو راوتر مفتوح.
## FastTrack
```
/ip firewall filter add chain=forward action=fasttrack-connection connection-state=established,related hw-offload=yes
/ip firewall filter add chain=forward action=accept connection-state=established,related
```
يمرر الاتصالات المعروفة بطريق مختصر فيخف المعالج كثيرًا. الثمن أن الحزم تتجاوز Simple Queue وQueue Tree على global وكثيرًا من mangle. إذا كنت تحدد السرعات فاستثنِ ذلك الترافيك أو أوقف FastTrack.
@@ راقب الحالات
- من R2 افتح اتصالات مختلفة: ping، وطلب DNS، والأمر `/tool fetch`.
- على R1 اعرض الاتصالات، وصف كل واحد: المصدر والوجهة والبروتوكول والحالة.
- أضف قاعدة log في forward لحالة new فقط، وراقب السجل، ثم احذفها.
@= ظهر كل اتصال مرة واحدة في السجل مع أنه نقل حزمًا كثيرة.
@= شرحت السبب.
!! أسقط الحزم invalid في forward => /ip firewall filter add chain=forward connection-state=invalid action=drop
!! اعرض عدد الاتصالات الحالية فقط => /ip firewall connection print count-only
?? تريد منع الموظفين من موقع خارجي. أي سلسلة؟
- input
+ forward
- output
= الحزمة تعبر الراوتر ولا تنتهي عنده.
?? ماذا يحدث لحزمة لم تطابق أي قاعدة filter؟
- تُسقط
+ تمر
- تُسجل وتُسقط
= الافتراضي accept، لذلك نضع drop في النهاية.
?? فعّلت FastTrack فتوقف تحديد السرعة في Simple Queue. لماذا؟
+ لأن الحزم المسرّعة تتجاوز الطوابير
- لأن الرخصة انتهت
- لأن NAT توقف
= استثنِ الترافيك المطلوب أو عطّل القاعدة.

# filter | بناء جدار ناري كامل | 40 | تكتب قواعد input وforward جاهزة للعمل وتشرح كل سطر.
هذه القواعد أساس ممتاز لأي مكتب. افهم كل سطر، ثم اكتبها من ذاكرتك.
## حماية الراوتر: input
```
/ip firewall filter
add chain=input connection-state=established,related,untracked action=accept comment="in: known"
add chain=input connection-state=invalid action=drop comment="in: invalid"
add chain=input protocol=icmp action=accept comment="in: icmp"
add chain=input in-interface-list=LAN action=accept comment="in: LAN"
add chain=input action=drop comment="in: drop all"
```
لماذا نسمح ICMP؟ لأن Path MTU Discovery ورسائل الأخطاء تعتمد عليه. منعه كليًا يسبب مواقع لا تفتح ومشاكل يصعب تفسيرها.
## حماية الشبكة: forward
```
/ip firewall filter
add chain=forward action=fasttrack-connection connection-state=established,related comment="fw: fasttrack"
add chain=forward connection-state=established,related,untracked action=accept comment="fw: known"
add chain=forward connection-state=invalid action=drop comment="fw: invalid"
add chain=forward in-interface-list=LAN out-interface-list=WAN action=accept comment="fw: LAN to WAN"
add chain=forward connection-nat-state=dstnat in-interface-list=WAN action=accept comment="fw: port forwards"
add chain=forward action=drop comment="fw: drop all"
```
القاعدة الخامسة تعني: اسمح لما قمت أنا بنشره في dstnat فقط. بهذا يكفيك إدارة النشر من مكان واحد.
## تشديد الإدارة
في الشبكات الأكبر لا تسمح لكل LAN بإدارة الراوتر:
```
/ip firewall address-list add list=ADMINS address=10.10.99.0/24
/ip firewall filter
add chain=input src-address-list=ADMINS protocol=tcp dst-port=8291,22 action=accept
add chain=input in-interface-list=LAN protocol=udp dst-port=53,67,123 action=accept
add chain=input in-interface-list=LAN protocol=tcp dst-port=53 action=accept
```
وتستبدل بها قاعدة السماح العامة لـ LAN.
!> طبّق القواعد وأنت في Safe Mode، وضع قواعد السماح قبل drop. وتأكد أن واجهتك الحالية داخل قائمة LAN. أكثر من نصف حالات القفل سببها قائمة ناقصة.
## قراءة العدادات
```
/ip firewall filter print stats
/ip firewall filter reset-counters-all
```
قاعدة known يجب أن تحمل أغلب الحزم. إذا كان عداد drop الأخير يرتفع من داخل الشبكة فأنت تمنع شيئًا يحتاجه أحد.
> للتشخيص أضف `log=yes log-prefix="DROP-IN"` مؤقتًا على قاعدة المنع. لا تتركها دائمًا على خط عام لأن السجل سيمتلئ.
@@ جدارك الأول
- طبّق السلسلتين على R1 في Safe Mode.
- أضف ether2 إلى LAN حتى تبقى الإدارة ممكنة.
- من R2 جرّب الإنترنت.
- امنع R2 وحده من الوصول إلى WinBox، واترك له الإنترنت وDNS.
- الصق القواعد كاملة، واشرح سبب ترتيبها.
@= R2 يتصفح، ولا يستطيع فتح TCP 8291 على R1. جرّب `/system telnet 192.168.88.1 port=8291`.
@= أنت ما زلت تدخل من ويندوز.
!! اسمح بالاتصالات المعروفة في input: established وrelated وuntracked => /ip firewall filter add chain=input connection-state=established,related,untracked action=accept
!! أسقط كل ما تبقى في input => /ip firewall filter add chain=input action=drop
!! اسمح في forward لما تم نشره بـ dstnat من WAN => /ip firewall filter add chain=forward connection-nat-state=dstnat in-interface-list=WAN action=accept
?? لماذا نضع قاعدة established أولًا؟
+ لأن أغلب الحزم تطابقها فيخف العمل على المعالج
- لأنها إلزامية من النظام
- حتى تُسجل
= كل حزمة تطابق القاعدة الأولى لا تمر على البقية.
?? منعت ICMP كليًا وصارت بعض المواقع لا تفتح عبر PPPoE. ما السبب؟
- DNS
+ تعطل Path MTU Discovery
- FastTrack
= المرسل لا يعرف أن حزمته كبيرة، فتضيع بصمت.
?? ما فائدة connection-nat-state=dstnat؟
- إنشاء NAT
+ السماح تلقائيًا لما نشرته عمدًا فقط
- منع النشر
= لا تحتاج قاعدة forward لكل منفذ تنشره.

# nat2 | NAT متقدم وHairpin | 25 | تنشر عدة خدمات وتحل مشكلة فتح السيرفر من داخل الشبكة.
## عدة خدمات بعنوان واحد
```
/ip firewall nat
add chain=dstnat dst-address=203.0.113.10 protocol=tcp dst-port=80,443 action=dst-nat to-addresses=192.168.88.10
add chain=dstnat dst-address=203.0.113.10 protocol=tcp dst-port=8443 action=dst-nat to-addresses=192.168.88.11 to-ports=443
```
عند نقل عدة منافذ كما هي، لا تكتب `to-ports`.
## نشر لعناوين محددة فقط
```
/ip firewall address-list add list=PARTNERS address=198.51.100.7
/ip firewall nat add chain=dstnat in-interface-list=WAN src-address-list=PARTNERS protocol=tcp dst-port=5432 action=dst-nat to-addresses=192.168.88.12
```
## مشكلة Hairpin
السيرفر يفتح من الخارج، وموظف داخل الشبكة يكتب نفس الاسم فلا يفتح. لماذا؟
1. جهاز الموظف 192.168.88.50 يرسل إلى العنوان العام.
2. الراوتر يحول الوجهة إلى 192.168.88.10.
3. السيرفر يرى المصدر 192.168.88.50 من نفس شبكته، فيرد عليه **مباشرة** بدون الراوتر.
4. الجهاز ينتظر ردًا من العنوان العام، فيرفض الرد الغريب.
**الحل الأول، وهو الأنظف**: سجل DNS داخلي يشير مباشرة إلى السيرفر.
```
/ip dns static add name=shop.example.com address=192.168.88.10
```
**الحل الثاني**: Hairpin NAT يجبر الرد على المرور بالراوتر.
```
/ip firewall nat add chain=srcnat src-address=192.168.88.0/24 dst-address=192.168.88.10 protocol=tcp dst-port=443 out-interface=bridge action=masquerade comment="Hairpin"
```
ويشترط أن تطابق قاعدة dstnat على `dst-address` العام وليس `in-interface-list=WAN`، لأن الموظف يدخل من LAN. وعيبه أن السيرفر يرى عنوان الراوتر بدل عنوان الموظف.
## netmap ونقل شبكات كاملة
عندما يكون لفرعين نفس الشبكة 192.168.1.0/24، تستخدم `action=netmap` لتعطي كل فرع عناوين بديلة واحدًا لواحد.
> خطة تشخيص النشر: هل العنوان عام؟ هل يزيد عداد dstnat؟ هل يزيد عداد forward؟ هل يرد السيرفر، وهل بوابته هي الراوتر؟
@@ انشر خدمة
- فعّل خدمة www على R2 فقط من أجل المختبر، على 192.168.88.50.
- من ويندوز نفسه صل إلى R2 عبر عنوان R1 على شبكة الإدارة، على منفذ 8080 يتحول إلى 80.
- هذا الترافيك يدخل من LAN وليس من WAN، فأضف قاعدة forward مؤقتة: `connection-nat-state=dstnat in-interface=ether2 action=accept` قبل قاعدة المنع.
- نفّذ Hairpin من جهاز داخل نفس الشبكة، أو اشرحه بالرسم إذا لم يتوفر جهاز ثالث.
- عطّل www بعد الانتهاء.
@= فتحت صفحة R2 من المتصفح على المنفذ 8080.
@= عداد قاعدة dstnat زاد.
!! حوّل TCP 8443 على العنوان 203.0.113.10 إلى 192.168.88.11 منفذ 443 => /ip firewall nat add chain=dstnat dst-address=203.0.113.10 protocol=tcp dst-port=8443 action=dst-nat to-addresses=192.168.88.11 to-ports=443
?? لماذا يفشل الوصول الداخلي بالعنوان العام بدون Hairpin؟
+ لأن السيرفر يرد مباشرة فيختلف عنوان الرد عن المتوقع
- لأن DNS معطل
- لأن الراوتر لا يدعم NAT الداخلي
= masquerade يجعل السيرفر يرد على الراوتر، فيكتمل الاتصال.
?? أنظف حل لمشكلة Hairpin هو:
- فتح كل المنافذ
+ سجل DNS داخلي يشير إلى عنوان السيرفر الخاص
- تعطيل الجدار الناري
= لا يمر الترافيك عبر الراوتر أصلًا، ويبقى المصدر الحقيقي ظاهرًا.
?? عداد dstnat يزيد لكن الخدمة لا تفتح. ما الخطوة التالية؟
- تغيير المزود
+ فحص عداد forward ثم بوابة السيرفر وجداره الناري
- حذف القاعدة
= التحويل حصل، إذن المشكلة بعده.

# mangle | Mangle وRaw والقوائم الذكية | 25 | تضع علامات على الترافيك وتحظر بأقل كلفة على المعالج.
## Mangle لا يمنع، بل يعلّم
العلامات ثلاث: على الاتصال، وعلى الحزمة، وعلى التوجيه. الطريقة الموفرة: علّم الاتصال مرة، ثم علّم حزمه اعتمادًا على علامته.
```
/ip firewall mangle
add chain=forward protocol=udp dst-port=3478-3481 connection-state=new action=mark-connection new-connection-mark=voip-conn passthrough=yes comment="VoIP"
add chain=forward connection-mark=voip-conn action=mark-packet new-packet-mark=voip-pkt passthrough=no
```
الخيار `passthrough=yes` يعني أكمل القراءة، لأن القاعدة التالية تحتاج العلامة. و`no` يعني انتهينا.
## إصلاح MTU
أشهر استخدام عملي لـ mangle: مواقع لا تفتح عبر PPPoE أو VPN.
```
/ip firewall mangle add chain=forward out-interface-list=WAN protocol=tcp tcp-flags=syn action=change-mss new-mss=clamp-to-pmtu passthrough=yes
```
## القوائم الديناميكية
القاعدة تضيف العنوان إلى قائمة لمدة محددة:
```
/ip firewall filter add chain=input in-interface-list=WAN protocol=tcp psd=21,3s,3,1 action=add-src-to-address-list address-list=scanners address-list-timeout=1d comment="Port scan"
```
القاعدة ترصد فقط. المنع في السطر التالي.
## Raw: المنع المبكر
```
/ip firewall raw add chain=prerouting src-address-list=scanners in-interface-list=WAN action=drop
```
يعمل قبل تتبع الاتصال، فيوفر المعالج والذاكرة وقت الهجوم.
!> القوائم التلقائية سلاح ذو حدين. المهاجم يستطيع تزوير عنوان المصدر ليجعلك تحظر عنوانًا مهمًا. ضع قائمة سماح لعناوين الإدارة قبل قاعدة الحظر.
## قوائم بأسماء النطاقات
```
/ip firewall address-list add list=blocked address=example.com
/ip firewall filter add chain=forward in-interface-list=LAN dst-address-list=blocked action=reject
```
الراوتر يحول الاسم إلى عناوين ويجددها. الطريقة محدودة مع المواقع الكبيرة، لأنها تغير عناوينها وتشاركها مع غيرها.
@@ صائد المسح
- أضف قاعدة رصد Port scan على R1 من جهة LAN للتجربة.
- من R2 حاول فتح اتصالات على عدة منافذ متتالية في R1، بالأمر telnet مع منافذ مختلفة.
- أضف قاعدة raw تمنع القائمة لمدة 5 دقائق.
- تأكد أن منفذ الإدارة ether2 مستثنى.
@= ظهر عنوان R2 في القائمة مع عداد زمني.
@= توقف وصول R2 ثم رجع وحده.
!! أسقط في raw كل ما يأتي من القائمة scanners => /ip firewall raw add chain=prerouting src-address-list=scanners action=drop
!! أضف العنوان 10.10.99.0/24 إلى القائمة ADMINS => /ip firewall address-list add list=ADMINS address=10.10.99.0/24
?? ما ميزة raw على filter في صد الهجمات؟
- يفهم أسماء المواقع
+ يسقط الحزمة قبل تتبع الاتصال
- يعمل بعد NAT
= لا يستهلك الهجوم جدول الاتصالات.
?? علّمت الاتصال بـ passthrough=no، والقاعدة التالية لتعليم الحزم لا تعمل لأول حزمة. لماذا؟
+ لأن القراءة توقفت قبلها
- لأن العلامات ممنوعة
- لأن forward لا يدعم mangle
= استخدم passthrough=yes مع تعليم الاتصال.
?? بعض المواقع لا تفتح عبر PPPoE فقط. أي قاعدة تجرب؟
- drop invalid
+ change-mss مع clamp-to-pmtu
- redirect
= PPPoE ينقص MTU ثمانية بايت، فتضيع الحزم الكبيرة.

# harden | صد الهجمات وقائمة التحصين | 25 | تراجع أي راوتر وتكتب تقريرًا أمنيًا عنه.
## الهجمات التي ستراها فعلًا
| الهجوم | العلامة | الدفاع |
| تخمين كلمات السر | login failure متكرر | إغلاق الإدارة من WAN واستخدام VPN |
| استغلال ثغرة قديمة | إعدادات غريبة أو سكربتات | تحديث وإغلاق الخدمات |
| DNS مفتوح | رفع مرتفع على UDP 53 | قواعد input |
| SYN flood | آلاف الاتصالات new | raw وSYN cookies والمزود |
```
/ip settings set tcp-syncookies=yes rp-filter=loose
/log print where topics~"account"
```
هجوم يملأ الخط نفسه لا يحله الراوتر، لأن الترافيك وصل وانتهى. تواصل مع المزود.
## حظر المخمنين تدريجيًا
إذا اضطررت لفتح SSH من الخارج مؤقتًا:
```
/ip firewall filter
add chain=input protocol=tcp dst-port=22 src-address-list=ssh_black action=drop
add chain=input protocol=tcp dst-port=22 connection-state=new src-address-list=ssh_s2 action=add-src-to-address-list address-list=ssh_black address-list-timeout=1d
add chain=input protocol=tcp dst-port=22 connection-state=new src-address-list=ssh_s1 action=add-src-to-address-list address-list=ssh_s2 address-list-timeout=1m
add chain=input protocol=tcp dst-port=22 connection-state=new action=add-src-to-address-list address-list=ssh_s1 address-list-timeout=1m
```
القواعد مكتوبة من الأخير إلى الأول، حتى لا ينتقل العنوان عبر كل المراحل بحزمة واحدة. وتوضع قبل قاعدة السماح لـ SSH.
## هل الراوتر مخترق؟
```
/user print
/system scheduler print
/system script print
/ip socks print
/ip proxy print
/ip dns static print
/ppp secret print
/ip firewall nat print
```
ابحث عن مستخدم لا تعرفه، أو مهمة مجدولة تحمل ملفًا من الإنترنت، أو socks مفعّل. إذا وجدت دليلًا فلا تكتفِ بالحذف: افصل الجهاز، وثبّت النظام عبر Netinstall، وأعد الإعداد من نسخة نصية راجعتها، وغيّر كل الأسرار.
## قائمة التحصين
- النظام محدث والمستخدم admin معطل.
- الخدمات غير المستخدمة مغلقة.
- قاعدة drop أخيرة في input وforward.
- الإدارة من VLAN خاصة أو VPN.
- نسخ احتياطية خارج الجهاز.
- السجلات ترسل إلى خادم خارجي.
- في v7 راجع `/system device-mode print`، فهو يمنع ميزات خطرة من التفعيل عن بعد.
!> طبّق أدوات المسح والتجارب الهجومية على مختبرك أو على شبكات لديك إذن مكتوب بفحصها فقط.
@@ تقرير تدقيق أمني
- خذ export من R1 كما هو الآن.
- افحصه ببنود قائمة التحصين بندًا بندًا.
- اكتب جدولًا: البند، الحالة، الخطورة، الإصلاح.
- نفّذ الإصلاحات، وأرفق الأوامر.
@= كل بند له دليل من ناتج أمر، وليس انطباعًا.
@= لا يوجد منفذ إدارة متاح من WAN.
!! اعرض الخدمات المفتوحة على الراوتر => /ip service print
!! فعّل SYN cookies => /ip settings set tcp-syncookies=yes
?? وجدت سكربتًا مجهولًا يحمل ملفًا كل ساعة. ما الإجراء الأسلم؟
- حذفه والمتابعة
+ عزل الجهاز وإعادة تثبيته من مصدر نظيف وتغيير الأسرار
- تغيير اسم الراوتر
= لا تعرف ماذا غيّر المهاجم غير السكربت.
?? هجوم 2Gbps على خط سعته 1Gbps. هل تحله قاعدة raw؟
- نعم
+ لا، الخط امتلأ قبل الراوتر
- فقط مع FastTrack
= الحل عند المزود، مثل blackhole أو خدمة تنظيف.
?? ما أفضل طريقة لإدارة راوتر عن بعد؟
- فتح 8291 بكلمة سر قوية
- تغيير رقم المنفذ فقط
+ VPN مثل WireGuard ثم WinBox داخله
= تغيير المنفذ يقلل الضجيج، ولا يحمي من فحص كامل.
