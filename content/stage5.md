# static | جدول التوجيه والمسارات الثابتة | 30 | تقرأ جدول التوجيه وتربط فرعين ببعضهما.
الراوتر يختار المسار بخطوتين: أولًا **الأكثر تحديدًا**، ثم **الأقل distance** إذا تساوى التحديد. المسار `10.1.1.0/24` يفوز على `10.0.0.0/8`، وكلاهما يفوز على `0.0.0.0/0`.
%% R1;LAN 192.168.88.0/24 ~10.0.0.0/30~ R2;LAN 192.168.2.0/24
```
# على R1
/ip address add address=10.0.0.1/30 interface=ether4
/ip route add dst-address=192.168.2.0/24 gateway=10.0.0.2
# على R2
/ip address add address=10.0.0.2/30 interface=ether2
/ip route add dst-address=192.168.88.0/24 gateway=10.0.0.1
```
!> المسار باتجاهين. نسيان مسار الرجوع أشهر خطأ في التوجيه: الطلب يصل والرد يضيع.
## قراءة الجدول
```
/ip route print detail
/routing route print where dst-address=192.168.2.0/24
```
| الرمز | المعنى |
| A | فعّال ومستخدم الآن |
| D | ديناميكي |
| C | شبكة متصلة مباشرة |
| S | ثابت |
| o / b | قادم من OSPF أو BGP |
## قيم distance المعتادة
المتصل 0، والثابت 1، وeBGP 20، وOSPF 110، وiBGP 200. الأقل أفضل، وهي مقارنة بين **مصادر** المسار لنفس الشبكة.
## Blackhole
```
/ip route add dst-address=10.0.0.0/8 blackhole
```
يسقط ما لا مسار أدق له. يفيد في منع الحلقات وعند إعلان شبكة في BGP.
> مع NAT: لا تطبق masquerade بين الفروع. قائمة WAN تحل ذلك إذا كانت الواجهة بين الفرعين خارجها.
@@ فرعان
- أضف واجهة رابعة إلى R1 وثانية إلى R2 على شبكة داخلية اسمها `link12`.
- أنشئ على R2 واجهة bridge باسم `lo-lan` بعنوان 192.168.2.1/24 لتمثل شبكة الفرع.
- اربط الشبكتين بمسارات ثابتة.
- احذف مسار الرجوع، وراقب بأداة torch أو sniffer أين تصل الحزمة وأين تضيع.
@= من R1 ينجح `/ping 192.168.2.1 src-address=192.168.88.1`.
@= كتبت ما رأيته بعد حذف مسار الرجوع.
!! أضف مسارًا إلى 192.168.2.0/24 عبر 10.0.0.2 => /ip route add dst-address=192.168.2.0/24 gateway=10.0.0.2
!! أسقط كل ما يتجه إلى 10.0.0.0/8 بلا مسار أدق => /ip route add dst-address=10.0.0.0/8 blackhole
?? يوجد مسار 10.1.0.0/16 بقيمة distance=1 ومسار 10.1.5.0/24 بقيمة distance=110. أيهما يستخدم للعنوان 10.1.5.9؟
- الأول لأن distance أقل
+ الثاني لأنه أكثر تحديدًا
- الاثنان معًا
= distance تُقارن فقط عندما تكون الشبكة نفسها بنفس القناع.
?? الطلب يصل إلى الفرع والرد لا يعود. ما أول احتمال؟
+ مسار الرجوع مفقود على الراوتر الثاني
- كلمة السر خاطئة
- الرخصة
= أو جدار ناري على الطرف الثاني.
?? مسار ثابت يظهر بلا حرف A. ماذا يعني؟
- محذوف
+ غير مستخدم، لأن بوابته لا تصل أو لأن غيره أفضل
- ديناميكي
= افحص الواجهة والبوابة وdistance.

# failover | خطان وFailover ذكي | 30 | ينتقل الإنترنت للخط الثاني تلقائيًا حتى لو كان العطل داخل المزود.
## الطريقة البسيطة
```
/ip route add dst-address=0.0.0.0/0 gateway=192.0.2.1 distance=1 check-gateway=ping comment="ISP1"
/ip route add dst-address=0.0.0.0/0 gateway=198.51.100.1 distance=2 comment="ISP2"
```
الخيار `check-gateway=ping` يفحص البوابة كل 10 ثوانٍ، ويعتبرها ميتة بعد محاولتين فاشلتين.
**المشكلة**: مودم المزود يرد حتى لو كان الإنترنت خلفه مقطوعًا. فيبقى الراوتر على خط ميت.
## الطريقة الاحترافية: Recursive
نفحص عنوانًا على الإنترنت بدل المودم. نجعل الوصول إليه من خط محدد، ثم نجعله هو البوابة.
```
# عنوان الفحص لكل خط
/ip route add dst-address=8.8.8.8/32 gateway=192.0.2.1 scope=10
/ip route add dst-address=9.9.9.9/32 gateway=198.51.100.1 scope=10
# المسار الافتراضي عبر عنوان الفحص
/ip route add dst-address=0.0.0.0/0 gateway=8.8.8.8 target-scope=11 distance=1 check-gateway=ping comment="ISP1"
/ip route add dst-address=0.0.0.0/0 gateway=9.9.9.9 target-scope=11 distance=2 check-gateway=ping comment="ISP2"
```
الراوتر يبحث عن بوابة البوابة: 8.8.8.8 تصل عبر 192.0.2.1. لو كان `target-scope` أقل من `scope` للمسار المساعد، لن يقبل الحل ويبقى المسار غير فعّال.
!> عنوان الفحص يصبح مربوطًا بخط واحد. لا تجعل 8.8.8.8 خادم DNS الوحيد لشبكتك، لأنه سيتوقف مع الخط الأول.
## لا تنس بعد التحويل
- أضف الخطين إلى قائمة WAN حتى يعمل NAT على كليهما.
- مع DHCP client اجعل `add-default-route=no`، وإلا نافس المسار الديناميكي مساراتك.
- الاتصالات القديمة تبقى بعنوان الخط الميت. المكالمات قد تحتاج إعادة اتصال.
```
/ip dhcp-client set [find interface=ether1] add-default-route=no
```
@@ اقطع الخط
- أضف إلى R1 واجهة إنترنت ثانية من VirtualBox. استخدم Bridged أو NAT Network حتى تختلف الشبكة.
- نفّذ Failover البسيط ثم Recursive.
- أبقِ ping من R2 مستمرًا إلى 1.1.1.1.
- محاكاة عطل داخل المزود: امنع الراوتر من الوصول إلى 8.8.8.8 بقاعدة output، والمودم ما زال يعمل.
@= الطريقة البسيطة لم تكتشف العطل الداخلي، والثانية اكتشفته.
@= سجلت عدد الثواني حتى التحويل وحتى الرجوع.
!! مسار افتراضي عبر 192.0.2.1 بأولوية 1 مع فحص ping => /ip route add dst-address=0.0.0.0/0 gateway=192.0.2.1 distance=1 check-gateway=ping
!! اجعل الوصول إلى 8.8.8.8 عبر 192.0.2.1 مع scope=10 => /ip route add dst-address=8.8.8.8/32 gateway=192.0.2.1 scope=10
?? متى يفشل check-gateway البسيط؟
- عند فصل الكابل
+ عندما يعمل المودم والإنترنت خلفه مقطوع
- عند انقطاع الكهرباء عن المودم
= لذلك نفحص هدفًا بعيدًا بطريقة recursive.
?? المسار عبر 8.8.8.8 غير فعّال رغم أن 8.8.8.8 تصل. ماذا تفحص؟
+ قيمتي scope وtarget-scope
- اسم الراوتر
- نوع الكابل
= يجب أن تكون target-scope للمسار الافتراضي كافية لقبول المسار المساعد.
?? انتقل المسار للخط الثاني لكن الأجهزة بلا إنترنت. ما المنسي؟
- DHCP pool
+ NAT على الخط الثاني
- VLAN
= أضف واجهة الخط الثاني إلى WAN.

# pcc | توزيع الحمل بـ PCC | 40 | تستفيد من خطين معًا بدون كسر المواقع البنكية.
الهدف توزيع **الاتصالات** على الخطين، وليس توزيع حزم الاتصال الواحد.
## كيف يعمل PCC؟
يأخذ قيمًا من الحزمة، مثل العنوانين، ويحسب hash ثم باقي القسمة. الباقي 0 للخط الأول، و1 للثاني. نفس الزوج يعطي دائمًا نفس الخط، فتبقى الجلسات مستقرة.
| المصنّف | التوزيع | الاستقرار |
| src-address | كل مستخدم على خط ثابت | الأعلى |
| both-addresses | حسب المستخدم والموقع | جيد، وهو الاختيار المعتاد |
| both-addresses-and-ports | أدق توزيع | قد يكسر مواقع بنكية |
## التطبيق الكامل
```
/routing table add name=to-isp1 fib
/routing table add name=to-isp2 fib
/ip route add dst-address=0.0.0.0/0 gateway=192.0.2.1 routing-table=to-isp1 check-gateway=ping
/ip route add dst-address=0.0.0.0/0 gateway=198.51.100.1 routing-table=to-isp2 check-gateway=ping
# مسارات الاحتياط في الجدول الرئيسي
/ip route add dst-address=0.0.0.0/0 gateway=192.0.2.1 distance=1 check-gateway=ping
/ip route add dst-address=0.0.0.0/0 gateway=198.51.100.1 distance=2 check-gateway=ping

/ip firewall address-list add list=LOCAL address=192.168.0.0/16
/ip firewall mangle
# 1. الداخل من خط يخرج ردّه من نفس الخط
add chain=prerouting in-interface=ether1 connection-mark=no-mark action=mark-connection new-connection-mark=c-isp1
add chain=prerouting in-interface=ether5 connection-mark=no-mark action=mark-connection new-connection-mark=c-isp2
# 2. توزيع الاتصالات الجديدة من LAN
add chain=prerouting in-interface-list=LAN connection-mark=no-mark dst-address-list=!LOCAL dst-address-type=!local per-connection-classifier=both-addresses:2/0 action=mark-connection new-connection-mark=c-isp1
add chain=prerouting in-interface-list=LAN connection-mark=no-mark dst-address-list=!LOCAL dst-address-type=!local per-connection-classifier=both-addresses:2/1 action=mark-connection new-connection-mark=c-isp2
# 3. من علامة الاتصال إلى جدول التوجيه
add chain=prerouting in-interface-list=LAN connection-mark=c-isp1 action=mark-routing new-routing-mark=to-isp1 passthrough=no
add chain=prerouting in-interface-list=LAN connection-mark=c-isp2 action=mark-routing new-routing-mark=to-isp2 passthrough=no
# 4. ردود الراوتر نفسه
add chain=output connection-mark=c-isp1 action=mark-routing new-routing-mark=to-isp1 passthrough=no
add chain=output connection-mark=c-isp2 action=mark-routing new-routing-mark=to-isp2 passthrough=no
```
!> FastTrack يتجاوز mangle، فتخرج حزم من الخط الخطأ. عطّل القاعدة، أو احصرها بالخيار `connection-mark=no-mark`.
## خطوط غير متساوية
خط 100 وآخر 50؟ استخدم المقسوم عليه 3: الباقي `3/0` و`3/1` للأول، و`3/2` للثاني.
> تثبيت موقع بنكي على خط واحد: أضف عنوانه في address-list، وضع قاعدة mark-connection له قبل قواعد PCC.
@@ وزّع الحمل
- نفّذ PCC على R1 مع الخطين من المختبر السابق.
- من R2 افتح اتصالات إلى عشرة عناوين مختلفة.
- اقطع الخط الأول، وتأكد أن كل شيء تحول.
- ثبّت العنوان 1.1.1.1 على الخط الثاني دائمًا.
@= الأمر `/ip firewall connection print where connection-mark=c-isp2` يعرض جزءًا من الاتصالات.
@= عدادا القاعدتين 2/0 و2/1 متقاربان.
!! أنشئ جدول توجيه باسم to-isp2 يدخل في FIB => /routing table add name=to-isp2 fib
!! أضف مسارًا افتراضيًا عبر 198.51.100.1 في جدول to-isp2 => /ip route add dst-address=0.0.0.0/0 gateway=198.51.100.1 routing-table=to-isp2
?? خطان كل واحد 50Mbps مع PCC. كم سرعة تنزيل ملف واحد باتصال واحد؟
- 100Mbps
+ حتى 50Mbps
- 25Mbps
= PCC يوزع الاتصالات ولا يدمج الخطوط.
?? موقع بنكي يخرج المستخدم باستمرار مع PCC. ما الحل؟
+ مصنّف src-address أو تثبيت الموقع على خط واحد
- زيادة سرعة الخط
- تعطيل NAT
= البنك يرى عنوانين مختلفين لنفس الجلسة فيغلقها.
?? لماذا نعلّم الاتصالات الداخلة من كل WAN؟
- للإحصاء فقط
+ حتى يخرج الرد من نفس الخط الذي دخل منه الطلب
- لمنعها
= بدونها قد يخرج الرد من الخط الآخر بعنوان مختلف.

# ospf | OSPF للشبكات المتوسطة | 35 | تتبادل الراوترات المسارات تلقائيًا وتتعافى من الأعطال.
مع عشرة راوترات تصبح المسارات الثابتة عبئًا. **OSPF** يجعل كل راوتر يخبر الباقين بما عنده، فيبني الكل نفس الخريطة ويحسب أقصر طريق.
## المفاهيم
- **Router ID**: اسم فريد لكل راوتر بشكل عنوان IP.
- **Area**: منطقة. المنطقة 0.0.0.0 هي العمود الفقري، وكل المناطق تتصل بها.
- **Cost**: كلفة الرابط. الأقل مجموعًا يفوز.
- **DR/BDR**: منسق على شبكات البث. على رابط بين راوترين استخدم `ptp` وتجنب الانتخاب.
## الإعداد في v7
```
# على كل راوتر، وغيّر router-id
/interface bridge add name=lo
/ip address add address=1.1.1.1/32 interface=lo
/routing ospf instance add name=ospf1 version=2 router-id=1.1.1.1
/routing ospf area add name=backbone area-id=0.0.0.0 instance=ospf1
/routing ospf interface-template add area=backbone networks=10.0.0.0/30 type=ptp cost=10
/routing ospf interface-template add area=backbone networks=192.168.88.0/24 passive
/routing ospf interface-template add area=backbone networks=1.1.1.1/32 passive
```
الخيار `passive` يعلن الشبكة بدون إرسال Hello إلى أجهزة المستخدمين.
## الفحص
```
/routing ospf neighbor print
/routing route print where ospf
```
الحالة المطلوبة `Full`. إذا علقت العلاقة:
| الحالة | السبب المعتاد |
| لا جيران | جدار ناري يمنع البروتوكول 89، أو area مختلفة، أو hello مختلف |
| ExStart / Exchange | اختلاف MTU بين الطرفين |
| 2-Way على شبكة بث | طبيعي بين راوترين ليسا DR ولا BDR |
## إعلان الإنترنت
```
/routing ospf instance set ospf1 originate-default=if-installed
```
!> اسمح بـ OSPF في input: `/ip firewall filter add chain=input protocol=ospf in-interface=ether4 action=accept`. وأضف مصادقة على الروابط التي لا تتحكم بها كاملة.
> سر الشبكات السريعة: العناوين /32 على loopback ثابتة لا تسقط مع أي منفذ. استخدمها للإدارة وiBGP.
@@ مثلث OSPF
- أنشئ R3، واربط الراوترات الثلاثة بشكل مثلث بشبكات /30.
- شغّل OSPF على الجميع مع loopback لكل واحد.
- احذف كل المسارات الثابتة بينها.
- اقطع الرابط المباشر بين R1 وR3 أثناء ping مستمر.
@= كل راوتر عنده جاران بحالة Full.
@= بعد القطع مر الترافيك عبر R2، وأثبت ذلك بـ traceroute.
!! أنشئ OSPF instance باسم ospf1 للإصدار 2 بمعرّف 1.1.1.1 => /routing ospf instance add name=ospf1 version=2 router-id=1.1.1.1
!! أضف الشبكة 10.0.0.0/30 إلى backbone كرابط ptp => /routing ospf interface-template add area=backbone networks=10.0.0.0/30 type=ptp
!! اعرض جيران OSPF => /routing ospf neighbor print
?? جاران عالقان في ExStart. ما السبب الأكثر شهرة؟
- كلمة سر WinBox
+ اختلاف MTU
- اختلاف الاسم
= تبادل قاعدة البيانات يفشل عند اختلاف MTU.
?? لماذا نجعل شبكة المستخدمين passive؟
+ نعلنها بدون فتح علاقة جوار مع أي جهاز فيها
- حتى لا تظهر في الجدول
- لتسريع الإنترنت
= تمنع أيضًا جهازًا دخيلًا من حقن مسارات.
?? متى نستخدم type=ptp؟
- على سويتش فيه خمسة راوترات
+ على رابط بين راوترين فقط
- مع الأجهزة العادية
= لا حاجة لانتخاب DR، والتعافي أسرع.

# bgp | BGP للمزودين | 35 | تفهم BGP وتقيم جلسة مع مزود وتفلتر المسارات بأمان.
**BGP** بروتوكول الإنترنت بين الشركات. كل شبكة لها رقم **AS**. الفرق عن OSPF: لا يبحث عن الأسرع، بل ينفذ **سياسة** تختارها.
- **eBGP**: بين AS مختلفين، مثل شركتك والمزود.
- **iBGP**: داخل نفس الـ AS. لا يعيد إعلان ما تعلمه من iBGP إلى iBGP آخر، لذلك يحتاج شبكة كاملة أو Route Reflector.
%% شركتك;AS 65001 ~eBGP 10.255.0.0/30~ المزود;AS 65000
## جلسة أساسية في v7
```
# الشبكة التي نملكها ونعلنها، ويجب أن يكون لها مسار
/ip route add dst-address=203.0.113.0/24 blackhole
/ip firewall address-list add list=bgp-out address=203.0.113.0/24
/routing bgp connection add name=isp-a as=65001 router-id=1.1.1.1 local.role=ebgp remote.address=10.255.0.1 remote.as=65000 output.network=bgp-out input.filter=isp-in output.filter-chain=isp-out
```
!> من الإصدار 7.20 أصبح `as` و`router-id` ضمن `/routing bgp instance`، وتربط الاتصال بها بالخيار `instance`. اكتب `/routing bgp connection add` ثم اضغط Tab لترى الخيارات في إصدارك.
## الفلاتر إلزامية
```
/routing filter rule add chain=isp-in rule="if (dst == 0.0.0.0/0) { accept } else { reject }"
/routing filter rule add chain=isp-out rule="if (dst == 203.0.113.0/24) { accept } else { reject }"
```
الأول يقبل المسار الافتراضي فقط. الثاني يعلن شبكتنا فقط. بلا فلتر خروج قد تعلن مسارات مزود لمزود آخر، وتصبح ممرًا للإنترنت بينهما. هذا **Route Leak** وقد يوقف خدمتك.
## كيف يختار BGP؟
بالترتيب المختصر: weight ثم local-pref الأعلى، ثم أقصر AS-path، ثم origin، ثم MED الأقل، ثم eBGP قبل iBGP.
- لتفضيل خط في **الخروج**: ارفع local-pref للمسارات القادمة منه.
- لتخفيف **الدخول** من خط: طوّل AS-path عليه بالـ prepend.
## الفحص
```
/routing bgp session print
/routing route print where bgp
```
الحالة المطلوبة established. إذا لم تقم: افحص TCP 179، ورقم AS، والعناوين، ومسار الوصول بين الطرفين.
@@ مزودان مصغران
- اجعل R1 شركتك AS 65001، وR2 مزودًا AS 65000، وR3 مزودًا AS 65010.
- أعلن 203.0.113.0/24 للاثنين، واستقبل المسار الافتراضي منهما.
- فضّل R2 في الخروج.
- أثبت أن R2 لا يتعلم مسارات R3 منك.
@= الجلستان established.
@= على R2 يظهر من شركتك شبكة واحدة فقط.
@= عند قطع R2 يخرج الترافيك من R3.
!! اعرض جلسات BGP => /routing bgp session print
!! اعرض مسارات BGP => /routing route print where bgp
?? ما خطر غياب فلتر الخروج مع مزودين؟
+ إعلان مسارات مزود للآخر، فتصبح ممرًا بينهما
- بطء WinBox
- توقف DHCP
= Route Leak خطأ مشهور تسبب بأعطال كبيرة على الإنترنت.
?? تريد أن يخرج ترافيكك من المزود A. ماذا تعدّل؟
- prepend
+ local-pref أعلى لمسارات A
- MED على شبكتك
= local-pref قرار داخلي للخروج، وprepend يؤثر على الدخول.
?? أعلنت الشبكة في address-list ولم تظهر عند المزود. ما الناقص غالبًا؟
- NAT
+ مسار مطابق في الجدول، مثل blackhole
- DNS
= BGP يعلن ما له مسار موجود، ثم يمر على فلتر الخروج.
