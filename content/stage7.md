# wg | WireGuard: أسرع VPN | 30 | تدخل شبكتك من أي مكان وتربط هاتفك بأمان.
كل طرف له مفتاحان: خاص لا يغادر الجهاز، وعام تعطيه للطرف الآخر. لا يوجد اسم مستخدم ولا جلسة تقليدية.
%% هاتفك;10.10.10.2 ~UDP 13231 مشفّر~ R1;10.10.10.1 ~bridge~ شبكة المكتب;192.168.88.0/24
## على الراوتر
```
/interface wireguard add name=wg0 listen-port=13231
/ip address add address=10.10.10.1/24 interface=wg0
/interface wireguard peers add interface=wg0 name=phone public-key="مفتاح-الهاتف-العام" allowed-address=10.10.10.2/32
/ip firewall filter add chain=input in-interface-list=WAN protocol=udp dst-port=13231 action=accept comment="WireGuard" place-before=[find comment="in: drop all"]
/interface list member add list=LAN interface=wg0
# المفتاح العام للراوتر تضعه في الهاتف
/interface wireguard print
```
## على الهاتف أو ويندوز
```
[Interface]
PrivateKey = المفتاح الخاص للجهاز
Address = 10.10.10.2/32
DNS = 192.168.88.1

[Peer]
PublicKey = المفتاح العام للراوتر
Endpoint = vpn.example.com:13231
AllowedIPs = 192.168.88.0/24, 10.10.10.0/24
PersistentKeepalive = 25
```
## افهم AllowedIPs
لها معنيان معًا: عند الإرسال هي **جدول توجيه** يحدد أي عناوين تذهب لهذا الطرف. وعند الاستقبال هي **فلتر** يحدد أي مصادر مقبولة منه. على الراوتر ضع لكل جهاز عنوانه /32 فقط. وعلى الهاتف `0.0.0.0/0` تعني كل الإنترنت عبر المكتب.
!> جهازان بنفس allowed-address يخطف أحدهما ترافيك الآخر. ولا تستخدم نفس المفتاح على جهازين.
## لا يعمل؟
- انظر إلى `last-handshake` في `/interface wireguard peers print detail`. فارغ يعني أن الحزم لا تصل: منفذ أو جدار ناري أو CGNAT أو مفتاح خاطئ.
- المصافحة موجودة ولا يوجد وصول؟ المشكلة AllowedIPs أو forward أو التوجيه.
- WireGuard صامت عمدًا، ولا يعطي خطأ عند مفتاح خاطئ.
> عنوانك متغير؟ فعّل `/ip cloud set ddns-enabled=yes` واستخدم الاسم الناتج في Endpoint.
@@ VPN بين راوترين
- أنشئ نفق WireGuard بين R1 وR2 فوق الرابط بينهما.
- مرر شبكة 192.168.2.0/24 عبر النفق بدل المسار القديم.
- غيّر حرفًا في مفتاح أحد الطرفين، وسجل الأعراض، ثم أصلحه.
@= ظهر last-handshake بقيمة أقل من دقيقتين.
@= الأمر traceroute يمر من عنوان النفق.
@= لم تنسخ أي مفتاح خاص في إجابتك.
!! أنشئ واجهة wg0 على المنفذ 13231 => /interface wireguard add name=wg0 listen-port=13231
!! اسمح في input بـ UDP 13231 => /ip firewall filter add chain=input protocol=udp dst-port=13231 action=accept
?? أي مفتاح ترسله للطرف الآخر؟
- الخاص
+ العام
- الاثنان
= الخاص لا يغادر الجهاز الذي أنشأه.
?? المصافحة ناجحة ولا تصل إلى شبكة المكتب. ما الأرجح؟
- المنفذ مغلق
+ AllowedIPs أو قاعدة forward
- المفتاح خاطئ
= لو كان المنفذ أو المفتاح خاطئًا لما حصلت مصافحة.
?? ما فائدة PersistentKeepalive=25؟
+ إبقاء NAT مفتوحًا للجهاز الذي خلفه
- زيادة التشفير
- مضاعفة السرعة
= بدونها يغلق NAT الجلسة بعد فترة صمت.

# l2tp | L2TP/IPsec والأنفاق القديمة | 25 | تخدم أجهزة بلا تطبيق وتعرف ما الذي يجب ألا تستخدمه.
| النوع | الأمان | متى |
| WireGuard | قوي وسريع | الخيار الأول |
| IKEv2 | قوي | عملاء مدمجون وشهادات |
| L2TP/IPsec | جيد بسر قوي | أجهزة قديمة بلا تطبيق |
| SSTP | جيد بشهادة صحيحة | شبكات تسمح بـ 443 فقط |
| OpenVPN | جيد | توافق مع أنظمة موجودة |
| PPTP | مكسور | لا تستخدمه |
## خادم L2TP/IPsec
```
/ip pool add name=vpn-pool ranges=10.30.0.10-10.30.0.50
/ppp profile add name=l2tp local-address=10.30.0.1 remote-address=vpn-pool dns-server=192.168.88.1 change-tcp-mss=yes
/ppp secret add name=sara password="كلمة-طويلة" service=l2tp profile=l2tp
/interface l2tp-server server set enabled=yes use-ipsec=required ipsec-secret="سر-طويل-عشوائي" default-profile=l2tp authentication=mschap2
/ip firewall filter
add chain=input in-interface-list=WAN protocol=udp dst-port=500,4500 action=accept
add chain=input in-interface-list=WAN protocol=ipsec-esp action=accept
add chain=input in-interface-list=WAN protocol=udp dst-port=1701 ipsec-policy=in,ipsec action=accept
```
السطر الأخير مهم: يقبل L2TP فقط إذا جاء داخل IPsec. لا تفتح 1701 مكشوفًا. وضع القواعد قبل drop العامة.
!> استخدم `use-ipsec=required` وليس `yes`. القيمة yes تسمح باتصال بلا تشفير إذا لم يستخدمه العميل.
## أعطال مشهورة
- ويندوز خلف NAT مع خادم خلف NAT: يحتاج تعديل سجل معروف باسم AssumeUDPEncapsulationContextOnSendRule.
- مستخدمان من نفس البيت: مشكلة قديمة في L2TP/IPsec خلف NAT واحد. الحل العملي WireGuard.
- الوصول إلى الشبكة الداخلية يحتاج مسارًا على العميل، أو إرسال كل الترافيك عبر VPN.
## إذا أردت وصول العميل كأنه داخل LAN
الأفضل شبكة مستقلة للـ VPN مع توجيه وقواعد. البديل أن تعطيه عنوانًا من نفس LAN مع `arp=proxy-arp` على bridge، وهو أقل ترتيبًا.
@@ عميل ويندوز
- شغّل L2TP/IPsec على R1.
- من ويندوز أنشئ اتصال VPN نحو عنوان R1 على شبكة الإدارة.
- تأكد أن الاتصال بدون IPsec مرفوض.
- احذف الإعداد من ويندوز بعد الانتهاء.
@= الأمر `/ppp active print` يعرض المستخدم مع encoding فيه AES.
@= الأمر `/ip ipsec active-peers print` يعرض جلسة established.
!! شغّل خادم L2TP مع إلزام IPsec بالسر MySecret => /interface l2tp-server server set enabled=yes use-ipsec=required ipsec-secret=MySecret
?? لماذا لا نستخدم PPTP؟
+ لأن مصادقته وتشفيره مكسوران
- لأنه بطيء فقط
- لأنه مدفوع
= بيانات الدخول يمكن استخراجها من التقاط الترافيك.
?? ما فرق use-ipsec=yes عن required؟
- لا فرق
+ yes قد يقبل اتصالًا غير مشفر، وrequired يرفضه
- required أسرع
= اختر required دائمًا.
?? أي منافذ يحتاجها L2TP/IPsec؟
- TCP 443
+ UDP 500 و4500 مع ESP
- TCP 1723
= و1701 يكون داخل IPsec.

# s2s | ربط الفروع بـ IPsec والأنفاق | 35 | تربط مكتبين بأمان وتختار النفق المناسب.
## أي نفق؟
| النفق | الطبقة | مشفر؟ | الاستخدام |
| WireGuard | 3 | نعم | أسهل ربط بين جهازي MikroTik |
| IPsec IKEv2 | 3 | نعم | مع أجهزة شركات أخرى |
| GRE / IPIP | 3 | لا وحده | مع IPsec عند الحاجة لـ OSPF |
| EoIP | 2 | لا وحده | تمديد شبكة طبقة ثانية، خاص بـ MikroTik |
| VXLAN | 2 | لا وحده | مراكز البيانات |
## IPsec IKEv2 بين فرعين
%% الفرع A;192.168.88.0/24 ~203.0.113.10 مع 198.51.100.20~ الفرع B;192.168.2.0/24
```
# على الفرع A، وعلى B تعكس العناوين
/ip ipsec profile add name=p1 hash-algorithm=sha256 enc-algorithm=aes-256 dh-group=modp2048 dpd-interval=30s
/ip ipsec proposal add name=p2 auth-algorithms=sha256 enc-algorithms=aes-256-cbc pfs-group=modp2048
/ip ipsec peer add name=branch-b address=198.51.100.20/32 profile=p1 exchange-mode=ike2
/ip ipsec identity add peer=branch-b auth-method=pre-shared-key secret="سر-عشوائي-طويل"
/ip ipsec policy add peer=branch-b tunnel=yes src-address=192.168.88.0/24 dst-address=192.168.2.0/24 proposal=p2
```
## الخطأ رقم واحد: NAT
قاعدة masquerade تغير المصدر قبل أن تراه policy، فلا يدخل النفق. الحل قاعدة استثناء **في أول** srcnat:
```
/ip firewall nat add chain=srcnat src-address=192.168.88.0/24 dst-address=192.168.2.0/24 action=accept comment="No NAT for VPN" place-before=0
```
كذلك FastTrack يتجاوز معالجة IPsec. استثنِ ترافيك الفروع قبله:
```
/ip firewall filter
add chain=forward ipsec-policy=in,ipsec action=accept place-before=0
add chain=forward ipsec-policy=out,ipsec action=accept place-before=0
```
## الفحص
```
/ip ipsec active-peers print
/ip ipsec installed-sa print
/ip ipsec policy print
```
المرحلة الأولى تنجح والثانية تفشل؟ قارن proposal والشبكات على الطرفين. يجب أن تكون معكوسة تمامًا.
!> لا تمدد الطبقة الثانية بين الفروع بـ EoIP إلا لحاجة حقيقية. البث والحلقات وDHCP ستنتقل كلها عبر الإنترنت.
@@ فرعان بنفق
- نفّذ IPsec بين R1 وR2 مع الاستثناءات.
- قارن: احذف قاعدة No NAT وسجل ماذا يحدث، ثم أرجعها.
- أعد نفس الربط بـ WireGuard.
- اكتب أيهما تختار لزبون عنده جهاز MikroTik في كل فرع ولماذا.
@= عدادات installed-sa تزيد في الاتجاهين.
@= ping بين الشبكتين يعمل من عناوين LAN.
!! استثنِ من NAT الترافيك من 192.168.88.0/24 إلى 192.168.2.0/24 => /ip firewall nat add chain=srcnat src-address=192.168.88.0/24 dst-address=192.168.2.0/24 action=accept
!! أنشئ peer باسم branch-b على 198.51.100.20/32 بنمط IKEv2 => /ip ipsec peer add name=branch-b address=198.51.100.20/32 exchange-mode=ike2
?? النفق established ولا يمر ترافيك من LAN. ما أول شيء تفحصه؟
+ قاعدة استثناء NAT وترتيبها
- اسم المستخدم
- سرعة الخط
= masquerade يغيّر المصدر فلا يطابق policy.
?? تريد OSPF بين الفروع فوق نفق مشفر. ما المناسب؟
- IPsec policy فقط
+ WireGuard أو GRE فوق IPsec
- PPTP
= OSPF يحتاج واجهة، وIPsec بالسياسات لا ينشئ واجهة.
?? متى تختار EoIP؟
- دائمًا
+ عندما تحتاج نفس شبكة الطبقة الثانية في الموقعين
- لتسريع الإنترنت
= غير ذلك استخدم التوجيه، فهو أبسط وأكثر استقرارًا.

# wifi | اللاسلكي: من القناة إلى الإعداد | 35 | تصمم تغطية جيدة وتضبط WiFi الجديد في v7.
أكثر مشاكل WiFi سببها الهواء وليس الإعداد.
## الترددات
| النطاق | الميزة | العيب |
| 2.4GHz | مدى أبعد | ثلاث قنوات غير متداخلة فقط: 1 و6 و11 |
| 5GHz | سرعة وقنوات أكثر | مدى أقل، وبعض القنوات DFS |
| 6GHz | نظيف وسريع | أجهزة حديثة ومدى قصير |
## عرض القناة
في 2.4GHz استخدم 20MHz دائمًا. في 5GHz استخدم 40 أو 80MHz حسب الازدحام. قناة أعرض تعني سرعة أعلى لجهاز واحد وتداخلًا أكثر بين الأكسس بوينت.
## قراءة الإشارة
| القيمة | التقييم |
| من -30 إلى -55dBm | ممتازة |
| من -56 إلى -67 | جيدة، وهي هدف المكاتب |
| من -68 إلى -75 | ضعيفة |
| أسوأ من -75 | غير مستقرة |
## الإعداد في v7
الأجهزة الحديثة تستخدم `/interface wifi` مع حزمة wifi-qcom أو wifi-qcom-ac. الأجهزة الأقدم تستخدم `/interface wireless`. تعرف نوعك من `/system package print`.
```
/interface wifi security add name=sec-staff authentication-types=wpa2-psk,wpa3-psk passphrase="كلمة-طويلة" wps=disable
/interface wifi configuration add name=cfg-staff ssid="Office" country="Jordan" security=sec-staff mode=ap
/interface wifi set wifi1 configuration=cfg-staff channel.width=20/40/80mhz disabled=no
/interface wifi set wifi2 configuration=cfg-staff channel.frequency=2412,2437,2462 channel.width=20mhz disabled=no
/interface bridge port add bridge=bridge interface=wifi1
/interface bridge port add bridge=bridge interface=wifi2
```
اختر بلدك الصحيح، لأنه يحدد القنوات والقدرة القانونية.
## شبكة ضيوف
```
/interface wifi security add name=sec-guest authentication-types=wpa2-psk,wpa3-psk passphrase="ضيوف-1234"
/interface wifi add name=wifi-guest master-interface=wifi1 configuration.ssid="Guests" configuration.mode=ap security=sec-guest datapath.client-isolation=yes disabled=no
```
ثم ضعها في VLAN الضيوف.
!> القدرة الأعلى ليست حلًا. الهاتف يسمع الأكسس بوينت القوي، لكن الأكسس بوينت لا يسمع الهاتف الضعيف. الأفضل أجهزة أكثر بقدرة متوسطة.
```
/interface wifi registration-table print
/interface wifi scan wifi1 duration=10s
```
@@ مسح موقع
هذا المختبر لا يحتاج CHR لأنه بلا لاسلكي.
- ارسم مخطط بيتك أو مكتبك.
- قس الإشارة بتطبيق WiFi analyzer على الهاتف في ثماني نقاط.
- سجل القنوات المستخدمة حولك.
- اقترح مكان الأكسس بوينت والقنوات والعرض، مع السبب.
@= لكل نقطة رقم dBm، وليس وصفًا مثل قوي أو ضعيف.
@= خطة القنوات لا تكرر نفس القناة في جهازين متجاورين.
?? ما القنوات غير المتداخلة في 2.4GHz بعرض 20MHz؟
- 1 و2 و3
+ 1 و6 و11
- كل القنوات
= استخدام قنوات بينها يسبب تداخلًا للجميع.
?? إشارة الهاتف -80dBm. ما أفضل حل؟
- رفع القدرة لأقصى حد
+ أكسس بوينت أقرب
- تغيير كلمة السر
= الاتصال باتجاهين، وقدرة الهاتف محدودة.
?? جهاز حديث لا توجد فيه قائمة wireless. أين الإعداد؟
+ في /interface wifi
- في /ip hotspot
- لا يدعم اللاسلكي
= حزم wifi-qcom تستخدم القائمة الجديدة.

# ptp | ربط موقعين بالهواء: LiteBeam وأخواته | 30 | تصمم وصلة لاسلكية خارجية وتحسب إشارتها قبل الصعود إلى السطح.
مبنيان بينهما شارع أو كيلومترات، ولا يوجد كابل. تضع على كل سطح **طبقًا** موجّهًا نحو الآخر، فيصبح بينهما جسر لاسلكي اسمه **Point-to-Point** أو PtP.
%% المبنى A;راوتر وإنترنت ~كابل PoE~ طبق A ~5GHz عبر الهواء~ طبق B ~كابل PoE~ المبنى B
## من يصنع ماذا؟
| الجهاز | الشركة | النظام |
| LiteBeam، PowerBeam، NanoStation | Ubiquiti | airOS |
| LHG، DISC، SXT | MikroTik | RouterOS |
المبدأ واحد، والإعداد مختلف. كثير من المزودين يستخدمون راوتر MikroTik مع وصلات Ubiquiti. وفي وضع Bridge تعمل الوصلة مثل كابل طويل، والراوتر هو الذي يوزع العناوين.
> لا تخلط الشركتين على نفس الوصلة. كل شركة تستخدم بروتوكولها الخاص للأداء الأفضل، فاجعل الطرفين من نفس النوع.
## أشكال الربط
- **PtP**: طبق مقابل طبق.
- **PtMP**: هوائي Sector على برج، ومعه عدة أطباق عند المشتركين.
## خط النظر ومنطقة Fresnel
لا يكفي أن ترى الطرف الآخر. الموجة تحتاج مساحة بشكل بيضة حول الخط، اسمها **Fresnel zone**. يجب أن يبقى 60% من نصف قطرها خاليًا من الأشجار والمباني.
| المسافة على 5.8GHz | نصف القطر في المنتصف | الحد الخالي 60% |
| 1 كم | 3.6 م | 2.2 م |
| 2 كم | 5.1 م | 3.1 م |
| 5 كم | 8.0 م | 4.8 م |
القانون: `17.32 × الجذر(المسافة كم ÷ (4 × التردد GHz))`.
## ميزانية الوصلة
نحسب الإشارة المتوقعة قبل التركيب:
1. خسارة الهواء = `92.45 + 20×log(كم) + 20×log(GHz)`. على 5 كم و5.8GHz نحو 122dB.
2. الإشارة = قدرة الإرسال + كسب الطبق الأول + كسب الطبق الثاني - الخسارة.
3. مثال: `20 + 23 + 23 - 122 = -56dBm`.
الهدف العملي بين -50 و-65dBm. إذا قست بعد التركيب رقمًا أسوأ من الحساب بعشرة أو أكثر، فالمشكلة في التوجيه أو العوائق.
!> القدرة المسموحة والترددات يحددها قانون بلدك. القيمة القانونية تشمل قدرة الإرسال مع كسب الطبق، واسمها EIRP. لا تلغِ قيود البلد من الإعدادات.
## إعداد وصلة بين جهازي MikroTik
هذا المثال للأجهزة التي تستخدم قائمة wireless:
```
# الطرف المرسل. جهاز برخصة L3 يكفي لمحطة واحدة
/interface wireless set wlan1 mode=bridge ssid=link-a-b band=5ghz-a/n/ac channel-width=20/40mhz-Ce frequency=5500 wireless-protocol=nv2 disabled=no
# الطرف المستقبل
/interface wireless set wlan1 mode=station-bridge ssid=link-a-b band=5ghz-a/n/ac channel-width=20/40mhz-Ce wireless-protocol=nv2 disabled=no
# على الطرفين
/interface bridge add name=bridge
/interface bridge port add bridge=bridge interface=ether1
/interface bridge port add bridge=bridge interface=wlan1
```
أضف حماية للوصلة، وعنوان إدارة لكل جهاز. الوضع `station` العادي لا يمرر الطبقة الثانية بشكل كامل، لذلك نستخدم `station-bridge`.
## إعداد LiteBeam باختصار
1. وصّله بمحول PoE المرفق معه، وضع لابتوبك على عنوان مثل 192.168.1.100.
2. ادخل من المتصفح إلى العنوان الافتراضي 192.168.1.20، وغيّر كلمة السر فورًا.
3. الطرف الأول Access Point PtP، والثاني Station PtP، والاثنان في وضع Bridge.
4. أعط كل جهاز عنوان إدارة مختلفًا، ثم حدّث النظام.
## التركيب والتوجيه
- جهّز الجهازين على الطاولة وتأكد من الاتصال قبل الصعود.
- وجّه تقريبيًا بالبوصلة أو الخريطة، ثم حرّك ببطء يمينًا ويسارًا، ثم فوق وتحت، وشخص يقرأ الإشارة.
- قد تمسك إشارة جانبية ضعيفة وتظنها الأفضل. تابع الحركة لترى إن كانت هناك قمة أقوى.
- شد البراغي والإشارة أمامك، لأن الشد نفسه يحرك الطبق.
- كابل خارجي محمي، وتأريض، وحلقة تنزل عن مستوى المدخل حتى لا يدخل الماء.
!> العمل على الأسطح والأبراج خطر. لا تصعد وحدك أو بلا معدات سلامة، ولا تعمل قرب خطوط الكهرباء أو وقت العواصف.
## وصلة ضعيفة؟
| العرض | السبب المحتمل |
| الإشارة أقل من الحساب | توجيه أو عائق |
| الإشارة قوية والسرعة سيئة | تداخل، غيّر القناة بعد فحص الطيف |
| تسوء وقت المطر | ماء في الكابل أو الرأس، فتأثير المطر نفسه على 5GHz صغير |
| تنقطع مع الرياح | عمود غير ثابت |
@@ خطط لوصلة حقيقية
- اختر مبنيين من الخريطة تعرفهما، بينهما من 1 إلى 5 كم.
- قس المسافة، وافحص مسار الارتفاع في أداة خرائط.
- احسب منطقة Fresnel والإشارة المتوقعة بأطباق كسبها 23dBi.
- اختر القناة وعرضها، واكتب السبب.
- اكتب قائمة المواد وقائمة السلامة.
@= الحساب مكتوب خطوة خطوة.
@= ارتفاع الأعمدة يترك 60% من المنطقة خالية.
@= لا تذكر عناوين المباني الحقيقية في إجابتك.
?? ترى المبنى الآخر بعينك لكن الوصلة ضعيفة، وفي المنتصف شجرة تحت الخط بقليل. ما السبب؟
- الرؤية تكفي دائمًا
+ الشجرة داخل منطقة Fresnel
- الكابل قصير
= الموجة تحتاج مساحة حول الخط، وليس الخط وحده.
?? قدرة 20dBm وكسب 23 و23 وخسارة 122. كم الإشارة المتوقعة؟
+ -56dBm
- -76dBm
- 188dBm
= 20 + 23 + 23 - 122 = -56.
?? تريد أن تعمل الوصلة مثل كابل شفاف بين المبنيين. أي وضع للجهازين؟
- NAT على الطرفين
+ Bridge على الطرفين
- Hotspot
= الراوتر الرئيسي يبقى المسؤول عن العناوين والإنترنت.

# capsman | CAPsMAN: إدارة كل الأكسس بوينت | 25 | تضبط عشرات الأجهزة من مكان واحد وتفهم التجوال.
بدل الدخول إلى 20 أكسس بوينت لتغيير كلمة السر، تجعل راوترًا واحدًا هو المدير، والباقي **CAP** يأخذ إعداداته منه.
!> نظام CAPsMAN الجديد لأجهزة wifi يختلف عن القديم لأجهزة wireless، ولا يدير أحدهما الآخر. افحص حزم أجهزتك قبل الشراء.
## المدير
```
/interface wifi channel add name=ch5 band=5ghz-ax width=20/40/80mhz
/interface wifi channel add name=ch2 band=2ghz-ax width=20mhz frequency=2412,2437,2462
/interface wifi security add name=sec authentication-types=wpa2-psk,wpa3-psk passphrase="كلمة-طويلة" ft=yes ft-over-ds=yes
/interface wifi configuration add name=cfg5 ssid="Office" country="Jordan" security=sec channel=ch5
/interface wifi configuration add name=cfg2 ssid="Office" country="Jordan" security=sec channel=ch2
/interface wifi capsman set enabled=yes interfaces=vlan99-mgmt
/interface wifi provisioning add action=create-dynamic-enabled master-configuration=cfg5 supported-bands=5ghz-ax
/interface wifi provisioning add action=create-dynamic-enabled master-configuration=cfg2 supported-bands=2ghz-ax
```
## على كل أكسس بوينت
```
/interface wifi cap set enabled=yes discovery-interfaces=bridge slaves-datapath=capdp
/interface wifi datapath add name=capdp bridge=bridge
/interface wifi set [find default-name=wifi1] configuration.manager=capsman disabled=no
/interface wifi set [find default-name=wifi2] configuration.manager=capsman disabled=no
```
أنشئ datapath قبل استخدامه. وهناك طريق أسرع: ضغط زر Reset وقت الإقلاع يدخل كثيرًا من الأجهزة في وضع CAP، وراجع دليل جهازك لمدة الضغط.
## التجوال Roaming
**الهاتف هو الذي يقرر الانتقال**، وليس الأكسس بوينت. أنت تساعده:
- نفس SSID ونفس الأمان في كل مكان.
- الخيار `ft=yes` وهو 802.11r لتسريع الانتقال.
- قدرة معتدلة وتداخل تغطية من 15 إلى 20%.
- قنوات مختلفة للأجهزة المتجاورة.
## كم أكسس بوينت؟
لا تحسب بالمساحة فقط. احسب عدد الأجهزة الفعّالة: قرابة 25 إلى 40 جهازًا نشطًا لكل راديو رقم تخطيطي معقول للمكاتب، ثم تأكد بمسح فعلي للموقع.
@@ تصميم فندق
هذا المختبر تصميم مكتوب، لأن CHR بلا راديو.
- الفندق ثلاثة طوابق، كل طابق 20 غرفة وممر بطول 40 مترًا.
- اختر عدد الأكسس بوينت ومكانها وقنواتها.
- اكتب إعداد CAPsMAN لشبكتين: Guests وStaff، مع VLAN لكل واحدة.
- احسب ميزانية PoE للسويتش.
@= كل جهاز له قناة مختلفة عن جاره في نفس الطابق وفوقه وتحته.
@= مجموع واط الأجهزة أقل من 80% من ميزانية PoE.
!! فعّل CAPsMAN الجديد على vlan99-mgmt => /interface wifi capsman set enabled=yes interfaces=vlan99-mgmt
?? من يقرر انتقال الهاتف بين الأكسس بوينت؟
- CAPsMAN
+ الهاتف نفسه
- خادم DHCP
= الشبكة تهيئ الظروف وتساعد فقط.
?? لديك أجهزة wireless قديمة وأجهزة wifi جديدة. هل يديرها نظام CAPsMAN واحد؟
- نعم
+ لا، لكل نوع نظام مختلف
- فقط برخصة L6
= خطط للترحيل أو شغّل النظامين منفصلين.
?? ما فائدة ft=yes؟
+ تسريع الانتقال بين الأجهزة
- زيادة مدى الإشارة
- إخفاء SSID
= 802.11r يختصر المصادقة عند الانتقال.
