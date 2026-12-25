# a-v6 | IPv6 بعمق: العناوين والتوزيع | 35 | توزع IPv6 على شبكة كاملة وتفهم كل سطر في العنوان.
عناوين IPv4 انتهت تقريبًا، لذلك يعطيك بعض المزودين IPv6. الفكرة نفسها: عنوان ومسار وبوابة. الذي يتغير هو شكل العنوان وطريقة التوزيع.
> هذه المرحلة مرجع متقدم. لا يلزمك إنهاؤها كلها لتبدأ العمل. ابدأ بالمواضيع التي تحتاجها، وارجع للباقي لاحقًا.
## شكل العنوان
العنوان 8 مجموعات من أرقام Hexadecimal بينها نقطتان. نختصره بقاعدتين: احذف الأصفار في بداية كل مجموعة، واستبدل أطول سلسلة أصفار بـ `::` مرة واحدة فقط.
```
2001:0db8:0000:0000:0000:0000:0000:0001
2001:db8::1
```
## أنواع ستراها كل يوم
| النوع | يبدأ بـ | معناه |
| Global | 2000::/3 | عام ويصل من الإنترنت |
| Link-local | fe80::/10 | للرابط المباشر فقط، وموجود دائمًا |
| ULA | fc00::/7 | خاص مثل 192.168، وعمليًا يبدأ بـ fd |
| Multicast | ff00::/8 | لمجموعة أجهزة. لا يوجد Broadcast في IPv6 |
## كيف تأخذ الأجهزة عنوانها؟
%% المزود;يعطي /56 ~DHCPv6-PD~ الراوتر;يقسمها إلى /64 ~RA~ الهاتف;يكوّن عنوانه بنفسه
- **DHCPv6-PD**: المزود يسلّم راوترك Prefix كاملًا، وليس عنوانًا واحدًا.
- **RA**: إعلان يرسله الراوتر للأجهزة: هذا هو الـ Prefix وأنا البوابة.
- **SLAAC**: الجهاز يكمل النصف الثاني من العنوان وحده، بلا سيرفر.
لهذا تكون الشبكة المحلية دائمًا /64. قناع أصغر يعطل SLAAC.
## الإعداد
```
/ipv6 dhcp-client add interface=ether1 request=prefix pool-name=isp6 pool-prefix-length=64 add-default-route=yes
/ipv6 address add address=::1 from-pool=isp6 interface=bridge advertise=yes
/ipv6 nd set [find default=yes] advertise-dns=yes
```
السطر الأول يستلم الـ Prefix ويضعه في pool. الثاني يأخذ منه شبكة /64 ويعلنها. إذا كان عندك VLAN أخرى أضف سطر address لكل واحدة، والراوتر يختار لها /64 مختلفة.
> من `/56` تخرج 256 شبكة /64، لأن 64 ناقص 56 يساوي 8 بت، و2 أس 8 يساوي 256.
!> حتى مع IPv6، تبقى أغلب المواقع تحتاج IPv4. الوضع الطبيعي اليوم هو **Dual Stack**: الاثنان معًا.
@@ شبكة IPv6 بلا مزود
لا تحتاج IPv6 من مزودك. نستخدم عناوين خاصة ULA بين راوترين:
- على R1 أضف `fd00:10::1/64` على واجهة R2 مع advertise=yes.
- على R2 نفّذ `/ipv6 settings set accept-router-advertisements=yes` ثم أعد تشغيل الواجهة.
- اعرض العناوين على R2، وميّز الذي كوّنه وحده.
- نفّذ ping من R2 إلى `fd00:10::1`، ثم إلى عنوان R1 الذي يبدأ بـ fe80 مع تحديد الواجهة.
@= عند R2 عنوان ديناميكي يبدأ بـ fd00:10.
@= شرحت لماذا يحتاج ping إلى fe80 اسم الواجهة.
!! اطلب Prefix من المزود على ether1 وضعه في pool باسم isp6 => /ipv6 dhcp-client add interface=ether1 request=prefix pool-name=isp6
!! خذ عنوانًا من isp6 للواجهة bridge وأعلنه => /ipv6 address add address=::1 from-pool=isp6 interface=bridge advertise=yes
?? أي اختصار صحيح للعنوان `2001:0db8:0000:0000:0000:0000:0000:0001`؟
- 2001:db8:::1
+ 2001:db8::1
- 2001:db8::0::1
= نحذف الأصفار البادئة، ونستخدم `::` مرة واحدة فقط.
?? لماذا تكون شبكة LAN في IPv6 بقياس /64؟
+ لأن SLAAC يحتاجها ليكوّن الجهاز عنوانه
- لتقليل عدد الأجهزة
- لأن المزود يمنع غيرها
= الجهاز يولّد النصف الثاني، أي 64 بت، بنفسه.
?? أعطاك المزود /60. كم شبكة /64 عندك؟
- 4
+ 16
- 60
= 64 ناقص 60 يساوي 4 بت، و2 أس 4 يساوي 16.

# a-v6fw | جدار IPv6 الناري | 25 | تحمي أجهزة لها عناوين عامة بلا NAT.
في IPv4 كان NAT يخفي أجهزتك بالصدفة. في IPv6 كل جهاز له عنوان عام، فالذي يحميه هو الجدار الناري فقط. وقواعد `/ip firewall` **لا تنطبق** على IPv6.
## قواعد input
```
/ipv6 firewall filter
add chain=input connection-state=established,related,untracked action=accept
add chain=input connection-state=invalid action=drop
add chain=input protocol=icmpv6 action=accept
add chain=input protocol=udp dst-port=546 src-address=fe80::/10 action=accept comment="DHCPv6 reply"
add chain=input in-interface-list=!LAN action=drop
```
## قواعد forward
```
add chain=forward connection-state=established,related,untracked action=accept
add chain=forward connection-state=invalid action=drop
add chain=forward protocol=icmpv6 hop-limit=equal:1 action=drop
add chain=forward protocol=icmpv6 action=accept
add chain=forward in-interface-list=!LAN action=drop
```
## لماذا لا نحذف ICMPv6؟
في IPv6 هو جزء من عمل الشبكة نفسها:
- يحل مكان ARP، واسمه Neighbor Discovery.
- يحمل إعلانات الراوتر RA.
- يخبر المرسل أن الحزمة كبيرة، لأن الراوتر في IPv6 لا يقسّم الحزم.
!> حذف ICMPv6 كله خطأ مشهور. النتيجة شبكة تعمل دقائق ثم تتوقف، أو مواقع تفتح نصفها.
## نشر سيرفر داخلي
لا يوجد port forwarding. يكفي أن تسمح بالعنوان والمنفذ قبل قاعدة drop:
```
/ipv6 firewall filter add chain=forward dst-address=2001:db8:1::20/128 protocol=tcp dst-port=443 action=accept place-before=[find chain=forward action=drop in-interface-list="!LAN"]
```
@@ افحص الباب الثاني
- طبّق القواعد على R1 من مختبر [الدرس السابق](#/lesson/a-v6/lab)، بحيث لا تكون واجهة R2 ضمن قائمة LAN.
- من R2 نفّذ ping إلى R1، ثم حاول SSH إلى عنوانه IPv6.
- أضف log مؤقتًا قبل آخر drop وشاهد المحاولة.
@= ping ينجح، وSSH لا يصل.
@= المحاولة ظهرت في السجل بعنوان IPv6.
!! اسمح بـ icmpv6 في input => /ipv6 firewall filter add chain=input protocol=icmpv6 action=accept
!! امنع في forward كل ما لا يأتي من LAN => /ipv6 firewall filter add chain=forward in-interface-list=!LAN action=drop
?? جدارك في /ip firewall ممتاز. هل أجهزة IPv6 محمية به؟
- نعم، القواعد مشتركة
+ لا، تحتاج قواعد في /ipv6 firewall
- نعم إذا كان NAT مفعّلًا
= النظامان منفصلان تمامًا.
?? ماذا يحصل إذا منعت ICMPv6 كله؟
- تزيد السرعة
+ يتعطل اكتشاف الجيران ورسائل حجم الحزمة
- لا شيء، هو ping فقط
= ICMPv6 يقوم بعمل ARP وأكثر.
?? كيف تنشر سيرفر ويب داخليًا على IPv6؟
+ قاعدة accept إلى عنوانه ومنفذه في forward
- قاعدة dst-nat
- قاعدة masquerade
= العنوان عام أصلًا، فلا حاجة للترجمة.

# a-cert | الشهادات الرقمية | 30 | تنشئ سلطة شهادات خاصة بك وتفهم من يثق بمن.
الشهادة بطاقة هوية. السلطة **CA** هي الجهة التي تختم البطاقة. إذا وثق جهازك بالـ CA وثق بكل بطاقة ختمتها.
%% CA;تختم الشهادات ~تختم~ شهادة الراوتر;router.lan ~يتحقق منها~ جهازك;يثق بالـ CA
## ثلاث كلمات
- **Private Key**: المفتاح السري. لا يخرج من صاحبه أبدًا.
- **Certificate**: البطاقة العلنية، وفيها الاسم والمفتاح العام والتاريخ.
- **SAN**: الأسماء والعناوين التي تصلح لها الشهادة. المتصفح يفحصها هي.
## أنشئ CA وشهادة للراوتر
```
/certificate
add name=ca common-name="Academy CA" days-valid=3650 key-usage=key-cert-sign,crl-sign
sign ca
add name=router common-name=192.168.88.1 subject-alt-name=IP:192.168.88.1 days-valid=365 key-usage=digital-signature,key-encipherment,tls-server
sign router ca=ca
export-certificate ca file-name=academy-ca
```
التوقيع يأخذ ثواني، فانتظره قبل الأمر التالي. ثم شغّل WebFig المشفر:
```
/ip service set www-ssl certificate=router disabled=no
/ip service set www disabled=yes
```
ملف `academy-ca.crt` فيه الشهادة فقط بلا مفتاح. ركّبه على جهازك فيختفي تحذير المتصفح.
!> لا تصدّر مفتاح الـ CA. من يملكه يستطيع أن ينتحل أي موقع أمام أجهزتك.
## شهادة موثوقة مجانًا
Let's Encrypt تعطي شهادة يثق بها كل متصفح. أسهل طريقة مع اسم IP Cloud، لأن الإثبات يتم عبر DNS ولا تفتح أي منفذ:
```
/ip cloud set ddns-enabled=yes
/certificate add-acme name=cloud-name domain-names=[/ip cloud get dns-name]
```
مدتها قصيرة والراوتر يجددها وحده.
> الخطأ الأول في الشهادات هو **ساعة الجهاز**. راوتر تاريخه 1970 يرى كل شهادة غير صالحة. اضبط NTP أولًا.
@@ قفل أخضر على WebFig
- اضبط NTP وتأكد من التاريخ.
- أنشئ CA وشهادة بعنوان CHR عندك في SAN.
- شغّل www-ssl وافتح `https://` من المتصفح، وشاهد التحذير واقرأ سببه.
- ركّب شهادة CA على جهازك وافتح مرة ثانية. بعد التجربة احذفها من جهازك.
@= التحذير اختفى بعد تركيب CA.
@= في `/certificate print` ترى حرف K عند الراوتر وحرف A عند الـ CA، وشرحت معناهما.
!! اختم الشهادة router من السلطة ca => /certificate sign router ca=ca
!! شغّل خدمة www-ssl بالشهادة router => /ip service set www-ssl certificate=router disabled=no
?? المتصفح يحذر رغم أن الشهادة سليمة ومن CA خاصة بك. لماذا؟
- الشهادة غير مشفرة
+ جهازك لا يثق بهذه الـ CA بعد
- المنفذ خاطئ
= ركّب شهادة CA على الجهاز فقط، وليس مفتاحها.
?? أي ملف يجب ألا يخرج من جهازه؟
+ المفتاح الخاص
- شهادة الراوتر
- شهادة CA
= الشهادات علنية، والسر هو المفتاح.
?? كل الشهادات أصبحت غير صالحة بعد انقطاع كهرباء. ما أول فحص؟
- سرعة الإنترنت
+ تاريخ الراوتر وNTP
- إعداد NAT
= صلاحية الشهادة تحسب من ساعة الجهاز.

# a-tls | ‏SSTP وOpenVPN | 30 | تختار VPN يعبر الشبكات التي تمنع غيره.
WireGuard هو الخيار الأول غالبًا. لكن بعض الشبكات، مثل فندق أو شركة، تمنع UDP. وبعض الزبائن عندهم نظام قائم على OpenVPN.
| النوع | النقل | متى؟ |
| WireGuard | UDP | الخيار الأول، سريع وبسيط |
| OpenVPN | UDP أو TCP 1194 | أجهزة وأنظمة كثيرة، ومصادقة بشهادة وكلمة سر |
| SSTP | TCP 443 | شبكة تمنع كل شيء إلا المواقع |
## الأساس المشترك
```
/ip pool add name=vpn-pool ranges=10.99.0.10-10.99.0.100
/ppp profile add name=vpn local-address=10.99.0.1 remote-address=vpn-pool
/ppp secret add name=ali password="كلمة-طويلة" profile=vpn service=any
```
## SSTP
```
/interface sstp-server server set enabled=yes certificate=router default-profile=vpn authentication=mschap2
/ip firewall filter add chain=input protocol=tcp dst-port=443 in-interface-list=WAN action=accept comment="SSTP"
```
ضع قاعدة السماح قبل drop. وإذا كان www-ssl يعمل على 443، غيّر منفذ أحدهما.
## OpenVPN
```
/interface ovpn-server server add name=ovpn1 certificate=router default-profile=vpn protocol=udp port=1194 auth=sha256 cipher=aes256-gcm disabled=no
/interface ovpn-client add name=to-office connect-to=203.0.113.1 protocol=udp auth=sha256 cipher=aes256-gcm user=ali password="كلمة-طويلة"
```
يجب أن يتطابق protocol وauth وcipher عند الطرفين. وللأمان أضف `require-client-certificate=yes`، فيحتاج الداخل إلى شهادة وكلمة سر معًا.
!> VPN فوق TCP يحمل داخله TCP أيضًا. عند فقد الحزم يعيد الاثنان الإرسال معًا فيصبح بطيئًا جدًا. لذلك SSTP حل أخير وليس الخيار الأول.
!> لا تستخدم PPTP أبدًا، حتى للتجربة عند زبون. تشفيره مكسور منذ سنوات.
@@ نفقان ومقارنة
- استخدم شهادة [درس الشهادات](#/lesson/a-cert/lab) على R1.
- شغّل OpenVPN بين R1 وR2، ثم SSTP.
- أضف مسارًا على R2 إلى شبكة LAN خلف R1 عبر النفق.
- قس السرعة لكل نفق بأداة bandwidth-test داخل المختبر.
@= ping من R2 إلى LAN خلف R1 ينجح في الحالتين.
@= جدول من سطرين: النوع والسرعة واستهلاك المعالج.
!! أنشئ مجموعة عناوين vpn-pool من 10.99.0.10 إلى 10.99.0.100 => /ip pool add name=vpn-pool ranges=10.99.0.10-10.99.0.100
!! شغّل سيرفر SSTP بالشهادة router والبروفايل vpn => /interface sstp-server server set enabled=yes certificate=router default-profile=vpn
?? الموظف في فندق يسمح بالمواقع فقط. أي VPN؟
- WireGuard
+ SSTP
- L2TP/IPsec
= يعمل على TCP 443 مثل المواقع الآمنة.
?? لماذا SSTP أبطأ مع خط فيه فقد؟
+ لأنه TCP داخل TCP، والاثنان يعيدان الإرسال
- لأن الشهادة كبيرة
- لأن المنفذ 443 بطيء
= الأفضل نقل UDP عندما يكون متاحًا.
?? فعّلت SSTP فتعطل WebFig المشفر. ما السبب المتوقع؟
- الشهادة انتهت
+ الخدمتان على المنفذ 443
- MTU
= لا تستمع خدمتان مختلفتان على نفس المنفذ. غيّر منفذ إحداهما.

# a-l2vpn | ‏EoIP وVXLAN | 30 | تمد شبكة واحدة بين موقعين، وتعرف متى لا تفعل ذلك.
كل VPN درسته حتى الآن يوصل شبكتين مختلفتين. هذان يمدان **نفس** الشبكة: جهاز في الفرع يحصل على عنوان من DHCP المركز كأنه في الغرفة المجاورة.
%% LAN المركز;bridge ~EoIP أو VXLAN~ الإنترنت;الإطار داخل حزمة ~يخرج كما دخل~ LAN الفرع;bridge
## EoIP
خاص بـ MikroTik، وبسيط جدًا. رقم `tunnel-id` يجب أن يتطابق:
```
# المركز
/interface eoip add name=eoip1 remote-address=198.51.100.2 tunnel-id=1 allow-fast-path=no ipsec-secret="سر-طويل"
/interface bridge port add bridge=bridge interface=eoip1
# الفرع
/interface eoip add name=eoip1 remote-address=203.0.113.1 tunnel-id=1 allow-fast-path=no ipsec-secret="سر-طويل"
/interface bridge port add bridge=bridge interface=eoip1
```
الخيار `ipsec-secret` ينشئ IPsec تلقائيًا، ويحتاج `allow-fast-path=no`.
## VXLAN
معيار عالمي يعمل مع كل الشركات، ومنتشر في مراكز البيانات. الرقم **VNI** مثل رقم VLAN لكنه يصل إلى 16 مليونًا:
```
/interface vxlan add name=vx110 vni=110 local-address=10.0.0.1 bridge=bridge
/interface vxlan vteps add interface=vx110 remote-ip=10.0.0.2
```
المنفذ الافتراضي UDP 4789. الجهاز الذي يغلف ويفتح اسمه **VTEP**.
!> EoIP بلا `ipsec-secret` وVXLAN كلاهما **بلا تشفير**. على الإنترنت مررهما داخل WireGuard أو IPsec.
## الثمن
- **MTU**: EoIP يأخذ 42 بايت، فيبقى 1458 على خط 1500. وVXLAN يأخذ 50 بايت.
- كل بث broadcast في المركز يعبر خط الإنترنت إلى الفرع.
- الحلقة في موقع تسقط الموقعين معًا.
- سيرفرا DHCP على شبكة واحدة يتعارضان.
> السؤال الصحيح قبل البدء: هل يحتاج التطبيق فعلًا نفس الشبكة؟ في أغلب الحالات التوجيه العادي أفضل وأثبت.
@@ مد LAN بين راوترين
- أنشئ EoIP بين R1 وR2 فوق رابط بينهما، وأدخله في bridge على الطرفين.
- أبقِ DHCP على R1 فقط، وصل R3 خلف R2.
- كرر التجربة مع VXLAN بعد حذف EoIP.
@= R3 أخذ عنوانًا من DHCP الموجود على R1.
@= فحصت ping مع do-not-fragment ووجدت أكبر حجم يمر.
!! أنشئ EoIP باسم eoip1 إلى 198.51.100.2 برقم نفق 1 => /interface eoip add name=eoip1 remote-address=198.51.100.2 tunnel-id=1
!! أنشئ VXLAN باسم vx110 ورقم 110 => /interface vxlan add name=vx110 vni=110
?? ما الفرق بين WireGuard وEoIP؟
+ الأول يوجّه بين شبكتين والثاني يمد نفس الشبكة
- لا فرق
- EoIP أكثر أمانًا
= WireGuard يعمل بالطبقة الثالثة، وEoIP ينقل إطارات الطبقة الثانية.
?? شبّكت VXLAN بين موقعين على الإنترنت مباشرة. ما المشكلة الأخطر؟
- الرقم 110 قليل
+ البيانات تمر بلا تشفير
- يحتاج سويتش خاص
= VXLAN يغلّف فقط ولا يشفّر.
?? المواقع تفتح ببطء عبر EoIP وping الصغير ممتاز. ما المشتبه به؟
- DNS
- كلمة السر
+ MTU
= الحزم الكبيرة لا تتسع بعد إضافة ترويسة النفق.

# a-cloud | ‏Back To Home وZeroTier | 20 | تصل إلى بيتك حتى لو كنت خلف CGNAT.
إذا كان مزودك يستخدم CGNAT فلا أحد يستطيع أن يبدأ اتصالًا نحوك، وWireGuard العادي لا يجد عنوانًا يصل إليه. هنا يأتي وسيط يلتقي عنده الطرفان.
## Back To Home
خدمة من MikroTik مبنية على WireGuard. إذا كان عندك عنوان عام يتصل الهاتف مباشرة، وإلا تمر البيانات عبر سيرفر وسيط وهي مشفرة من الطرف إلى الطرف.
```
/ip cloud set back-to-home-vpn=enabled
/ip cloud back-to-home-user add name=laptop allow-lan=yes
/ip cloud back-to-home-user show-client-config [find name=laptop]
```
الأسهل من تطبيق Back To Home على الهاتف. يحتاج معالج ARM أو ARM64 أو TILE، وRouterOS 7.12 فأحدث.
> الإيقاف النهائي: `/ip cloud set back-to-home-vpn=revoked-and-disabled`. هذا يلغي كل المفاتيح القديمة.
## ZeroTier
شبكة وهمية واحدة تجمع أجهزتك أينما كانت. تنشئ شبكة على موقع ZeroTier وتأخذ رقمًا من 16 خانة، ثم ينضم كل جهاز به:
```
/zerotier enable zt1
/zerotier interface add network=e47058aa3e17bf41 instance=zt1
/ip firewall filter add chain=input in-interface=zerotier1 action=accept comment="ZeroTier" place-before=0
```
الحزمة `zerotier` منفصلة، ومتوفرة لمعالجات ARM وARM64 فقط. وبعد الانضمام يجب أن **توافق** على الجهاز من لوحة ZeroTier.
!> القاعدة الأخيرة تثق بكل من في الشبكة. احصرها بعنوانك إذا كان فيها أشخاص آخرون.
## أيهما؟
| الحاجة | الخيار |
| أصل إلى بيتي من هاتفي | Back To Home |
| أجهزة كثيرة في أماكن مختلفة | ZeroTier |
| فرعان بعنوان عام ثابت | WireGuard عادي |
هذه الخدمات تعتمد على طرف ثالث. إذا توقف الوسيط قد يتوقف اتصالك، فلا تجعلها الطريق الوحيد إلى راوتر زبون.
@@ قرار مبرر
CHR لا يشغّل هاتين الخدمتين، لأن معالجه x86. إذا كان عندك راوتر ARM فطبّق Back To Home عليه. وإلا نفّذ هذا:
- افحص هل أنت خلف CGNAT: قارن عنوان WAN في الراوتر بالعنوان الذي يظهر على موقع يعرض عنوانك.
- لثلاثة زبائن: بيت خلف CGNAT، وشركة بفرعين لهما عنوان ثابت، وفني يدير 20 موقعًا. اختر الحل واكتب السبب والبديل.
@= عرفت هل أنت خلف CGNAT، مع الدليل.
@= ثلاثة قرارات مع نقطة ضعف لكل واحد.
!! فعّل Back To Home => /ip cloud set back-to-home-vpn=enabled
?? لماذا لا يعمل port forwarding خلف CGNAT؟
- لأن الراوتر ضعيف
+ لأن العنوان العام عند المزود وليس عندك
- لأن المنفذ مشغول
= الطلب يصل إلى جهاز المزود، وهو لا يعرف إلى من يسلمه.
?? ما أساس Back To Home؟
+ WireGuard
- PPTP
- SSTP
= MikroTik أضافت الإعداد السهل والوسيط عند الحاجة.
?? انضم الراوتر إلى ZeroTier وحالته ليست OK. ما أول فحص؟
- سرعة الخط
+ الموافقة على الجهاز من لوحة الشبكة
- إعادة ضبط الراوتر
= الشبكات الخاصة لا تقبل أحدًا قبل الموافقة.

# a-cake | ‏CAKE وfq_codel | 30 | تقتل التأخير عندما يمتلئ الخط.
جرّب: شغّل تنزيلًا كبيرًا ونفّذ ping في الوقت نفسه. إذا قفز من 20 إلى 400 ملّي ثانية فعندك **Bufferbloat**. الحزم لا تضيع، لكنها تنتظر في طابور طويل جدًا.
%% مكالمة;حزم صغيرة ~طابور ممتلئ~ المودم;انتظار 400ms ~تصل متأخرة~ صوت متقطع
## الفكرة
الطابور في المودم خارج سيطرتك. الحل أن تجعل راوترك هو نقطة الاختناق: تحدد سرعة أقل قليلًا من الاشتراك، فيتكون الطابور عندك، ثم تديره بذكاء.
- **fq_codel**: طابور لكل اتصال، ويحذف من الطابور الذي طال انتظاره.
- **CAKE**: أحدث. يعدل أيضًا بين الأجهزة، ويفهم NAT، ويحسب ترويسة نوع الخط.
## الإعداد
```
/queue type add name=cake-wan kind=cake cake-nat=yes
/queue simple add name=internet target=192.168.88.0/24 max-limit=19M/95M queue=cake-wan/cake-wan
```
الأرقام لاشتراك 20 رفع و100 تنزيل. الترتيب دائمًا upload/download.
وللأجهزة الأضعف استخدم fq_codel:
```
/queue type add name=fq kind=fq-codel
/queue simple set internet queue=fq/fq
```
!> الترافيك الذي يمر عبر **FastTrack** يتجاوز الطوابير. عطّل القاعدة وإلا لن يتغير شيء:
```
/ip firewall filter disable [find action=fasttrack-connection]
```
هذا يرفع استهلاك المعالج، فافحصه بـ `/tool profile` بعد التعديل.
## كيف تختار الرقم؟
1. قس السرعة الحقيقية بالكابل وقت الذروة.
2. ابدأ من 95% منها.
3. شغّل تنزيلًا وراقب ping. إذا بقي التأخير عاليًا أنقص 5% وأعد.
@@ قبل وبعد
- أنشئ queue بحد 10M/10M بالنوع default-small، وشغّل bandwidth-test أو تنزيلًا.
- سجّل ping إلى الراوتر التالي أثناء الضغط.
- بدّل النوع إلى CAKE وأعد القياس، ثم fq_codel.
@= جدول: النوع، وping بلا ضغط، وping تحت الضغط.
@= عداد bytes في `/queue simple print stats` يزيد، وهذا يثبت أن الترافيك يمر من الطابور.
!! أنشئ نوع طابور cake باسم cake-wan يفهم NAT => /queue type add name=cake-wan kind=cake cake-nat=yes
!! عطّل قاعدة FastTrack => /ip firewall filter disable [find action=fasttrack-connection]
?? ما سبب Bufferbloat؟
- كابل مقطوع
+ طابور طويل تنتظر فيه الحزم
- DNS بطيء
= الحزم تصل كلها لكن متأخرة.
?? وضعت CAKE بحد أعلى من سرعة الاشتراك. ماذا يحصل؟
+ لا يفيد، لأن الطابور يبقى في المودم
- تزيد السرعة
- ينقطع الخط
= يجب أن يكون راوترك هو نقطة الاختناق.
?? أنشأت queue وعدّادها صفر دائمًا. ما أول مشتبه به؟
- الرخصة
+ FastTrack
- WiFi
= FastTrack يتجاوز الطوابير والـ mangle.

# a-dns | حجب الإعلانات والرقابة الأبوية | 25 | تحجب آلاف نطاقات الإعلانات وتضبط وقت الأطفال.
## DNS Adlist
الراوتر يقرأ قائمة فيها آلاف أسماء الإعلانات. إذا سأل جهاز عن اسم منها يأخذ الجواب `0.0.0.0` فلا يُحمّل الإعلان.
```
/ip dns set allow-remote-requests=yes cache-size=16384
/ip dns adlist add url=https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts
/ip dns adlist print
```
- `name-count`: عدد الأسماء التي قُرئت.
- `match-count`: كم مرة حجبت طلبًا.
قائمة من 75 ألف اسم تحتاج نحو 6 ميجابايت، لذلك رفعنا cache-size. إذا بقي صغيرًا يتوقف التحميل في منتصفه.
> موقع تعطل عند زبون؟ أوقف الحجب مؤقتًا للتأكد: `/ip dns adlist pause duration=10m`
!> لا تفتح `allow-remote-requests` بلا قاعدة تمنع المنفذ 53 من WAN. وإلا أصبح راوترك أداة في هجمات DDoS.
## أجبر الأجهزة على DNS الراوتر
جهاز كتب 8.8.8.8 بيده يتجاوز الحجب. حوّل طلباته:
```
/ip firewall nat add chain=dstnat in-interface-list=LAN protocol=udp dst-port=53 action=redirect
/ip firewall nat add chain=dstnat in-interface-list=LAN protocol=tcp dst-port=53 action=redirect
```
هذا لا يكشف DNS المشفر داخل المتصفح، لأنه يبدو كموقع عادي على 443. الحجب يقلل المشكلة ولا يلغيها.
## Kid Control
```
/ip kid-control add name=Sami mon=16h-20h tue=16h-20h wed=16h-20h thu=16h-20h fri=9h-21h sat=9h-21h sun=16h-20h rate-limit=5M
/ip kid-control device add name=tablet user=Sami mac-address=00:00:5E:00:53:63
/ip kid-control pause Sami
```
الوقت المكتوب هو وقت **السماح**. وخارج هذا الوقت يُمنع الجهاز. والأمر resume يعيد الجدول.
!> الهواتف الحديثة تستخدم عنوان MAC عشوائيًا، فلا يعرفها الراوتر. عطّل Private Address لشبكة البيت على جهاز الطفل. واضبط NTP وإلا سيعمل الجدول في وقت خاطئ.
@@ بيت هادئ
- فعّل adlist على R1، واجعل R2 يستخدمه كسيرفر DNS.
- اسأل من R2 عن اسم موجود في القائمة بالأمر `:put [:resolve اسم]`.
- أضف redirect، واجعل R2 يستخدم 8.8.8.8 وأعد السؤال.
- أنشئ profile في Kid Control لعنوان MAC الخاص بـ R2 وجرّب pause وresume.
@= الاسم المحجوب يعطي 0.0.0.0، وmatch-count زاد.
@= pause قطع إنترنت R2 وresume أعاده.
!! ارفع ذاكرة DNS إلى 16384 => /ip dns set cache-size=16384
!! أوقف الحجب عشر دقائق => /ip dns adlist pause duration=10m
!! أوقف إنترنت المستخدم Sami فورًا => /ip kid-control pause Sami
?? name-count أقل بكثير من حجم القائمة. ما السبب المتوقع؟
+ cache-size صغير
- القائمة مدفوعة
- الجهاز يحتاج WiFi
= الأسماء تُحفظ داخل ذاكرة DNS نفسها.
?? الحجب يعمل على كل الأجهزة إلا متصفحًا واحدًا. لماذا؟
- الراوتر بطيء
+ المتصفح يستخدم DNS مشفرًا ولا يسأل الراوتر
- الجهاز على VLAN 1
= عطّل الخيار من المتصفح أو من سياسة الأجهزة.
?? لم يعمل جدول الطفل على هاتفه الجديد. ما أول فحص؟
- قوة الإشارة
+ هل يستخدم الهاتف عنوان MAC عشوائيًا
- رخصة الراوتر
= Kid Control يعرف الجهاز من عنوان MAC فقط.

# a-fw | طرق سرية وفخاخ الجدار الناري | 30 | تستخدم Port Knocking وتعرف حدود Layer7 وخطر UPnP.
## Port Knocking: الطرقة السرية
المنفذ مغلق أمام الجميع. إذا طرقت ثلاثة منافذ بترتيب تعرفه أنت، يفتح لعنوانك فقط.
%% أنت;تطرق 7001 ~ثم~ 8002;خلال 10 ثوان ~ثم~ WinBox;مفتوح لك 30 دقيقة
```
/ip firewall filter
add chain=input protocol=tcp dst-port=7001 in-interface-list=WAN action=add-src-to-address-list address-list=knock1 address-list-timeout=10s
add chain=input protocol=tcp dst-port=8002 in-interface-list=WAN src-address-list=knock1 action=add-src-to-address-list address-list=secured address-list-timeout=30m
add chain=input protocol=tcp dst-port=8291 in-interface-list=WAN src-address-list=secured action=accept
```
ضعها قبل قاعدة drop. للطرق من ويندوز افتح `http://العنوان:7001` في المتصفح ثم 8002.
!> هذه طبقة إضافية وليست بديلًا. من يراقب خطك يرى الأرقام. الأفضل دائمًا الإدارة عبر VPN.
## Layer7: لماذا لا يحجب المواقع؟
هذا المطابق يبحث عن نص داخل أول 10 حزم أو أول 2 كيلوبايت من الاتصال. الشروحات القديمة تستخدمه لحجب المواقع، وهو اليوم لا ينجح لسببين:
- أغلب المواقع مشفرة، فلا يرى النص.
- يستهلك المعالج كثيرًا.
البديل المعقول للحجب هو DNS Adlist أو static، ومعه قاعدة `tls-host` لبعض الحالات:
```
/ip firewall filter add chain=forward protocol=tcp dst-port=443 tls-host=*.example.com action=drop
```
حتى `tls-host` لا يعمل دائمًا. لا يرى QUIC على UDP 443، ولا يرى الاسم إذا كان مشفرًا. قل هذا للزبون قبل أن تعده بالحجب الكامل.
## UPnP: باب يفتحه أي برنامج
UPnP يسمح للألعاب بفتح المنافذ وحدها. والمشكلة أن أي برنامج خبيث على جهاز داخلي يستطيع ذلك أيضًا.
```
/ip upnp print
/ip upnp set enabled=no
/ip firewall nat print where dynamic
```
في الشركات يبقى مغلقًا. في البيت إذا احتجته، حدده على واجهات معينة وراجع القواعد الديناميكية.
@@ اطرق لتدخل
- نفّذ Port Knocking على R1، وتأكد أن WinBox من جهة WAN مغلق.
- من R2 اطرق بالترتيب الصحيح: `/system telnet 10.0.0.1 7001` ثم 8002. سيفشل الاتصال وهذا طبيعي.
- اعرض address-list وراقب العداد التنازلي.
- جرّب الترتيب المعكوس.
@= الترتيب الصحيح يدخلك في secured، والمعكوس لا.
@= شرحت لماذا فشل اتصال telnet لا يعني فشل الطرقة.
!! احجب نطاقات example.com الفرعية المشفرة باستخدام tls-host => /ip firewall filter add chain=forward protocol=tcp dst-port=443 tls-host=*.example.com action=drop
!! أغلق UPnP => /ip upnp set enabled=no
?? لماذا لا يحجب Layer7 موقعًا يعمل بـ HTTPS؟
+ لأن المحتوى مشفر ولا يراه
- لأن الراوتر قديم
- لأن القاعدة تحتاج رخصة
= وفوق ذلك يستهلك المعالج.
?? ما الخطر الأول في UPnP؟
- يبطئ WiFi
+ أي برنامج داخلي يفتح منفذًا من الإنترنت
- يغيّر كلمة السر
= لا يوجد سؤال ولا موافقة من المدير.
?? الطرقة الثانية جاءت بعد 15 ثانية والمهلة 10. ماذا يحصل؟
- تدخل بشكل طبيعي
- يُحظر عنوانك
+ لا شيء، تعيد من البداية
= العنوان خرج من knock1 قبل الطرقة الثانية.

# a-offload | العتاد: Switch Chip وL3HW | 35 | تجعل السويتش يوجّه بسرعة الأسلاك بدل المعالج.
الجهاز فيه عقلان: **المعالج** ذكي وبطيء نسبيًا، و**شريحة السويتش** بسيطة وسريعة جدًا. العمل على الشريحة اسمه Hardware Offloading.
%% منفذ 1 ~سريع جدًا~ شريحة السويتش;لا تتعب ~سريع جدًا~ منفذ 2
## L2: السويتشنج على الشريحة
```
/interface bridge port print
```
حرف **H** بجانب المنفذ يعني أن الشريحة تنقل عنه. إذا اختفى فالمعالج يعمل كل شيء. الأسباب الشائعة:
- أكثر من bridge على جهاز فيه شريحة واحدة. الشريحة تخدم bridge واحدًا غالبًا.
- `vlan-filtering=yes` على شريحة لا تدعمه.
- ميزة لا تدعمها الشريحة، ويختلف هذا حسب الموديل.
## L3HW: التوجيه على الشريحة
سويتشات CRS3xx وCRS5xx وبعض CCR تستطيع التوجيه بين VLAN بلا معالج:
```
/interface ethernet switch set 0 l3-hw-offloading=yes
/ip route print where static
```
حرف **H** في المسار يعني أنه على الشريحة. الترتيب الآمن عند تغيير VLAN: أطفئ L3HW، ثم عدّل، ثم شغّله.
!> الترافيك الذي توجهه الشريحة **لا يمر على الجدار الناري** ولا على الطوابير. إذا أردت فحص منفذ الإنترنت، أطفئ الخيار على منفذه:
```
/interface ethernet switch port set sfp-sfpplus1 l3-hw-offloading=no
```
هكذا يفحص المعالج ترافيك الإنترنت، ويبقى التوجيه الداخلي سريعًا.
## قواعد على مستوى الشريحة
```
/interface ethernet switch rule add switch=switch1 ports=ether2 dst-address=192.168.20.0/24 new-dst-ports=""
```
`new-dst-ports=""` تعني لا ترسل إلى أحد، أي منع بسرعة العتاد. وهي بلا ذاكرة: لا تعرف الاتصال القائم من الجديد.
## اقرأ صفحة المنتج
سعر سويتش رخيص مع 10G لا يعني أنه يوجّه 10G. ابحث في صفحته عن Test results، وقارن رقم **Routing** برقم **Switching**.
@@ محقق العتاد
CHR بلا شريحة سويتش، فهذا مختبر قراءة وتحليل:
- افتح صفحة منتجين على موقع MikroTik: واحد من سلسلة CRS3xx، وواحد hEX أو hAP.
- سجّل اسم الشريحة، وسرعة switching، وسرعة routing بحزم 1518 و64 بايت.
- صمم مكتبًا من 60 جهازًا و4 شبكات VLAN: أين يحصل التوجيه؟ وأين الجدار الناري؟
- إذا كان عندك راوتر حقيقي، اعرض منافذ bridge واكتب أيها عليه H.
@= جدول المقارنة من الصفحات الرسمية.
@= التصميم يحدد أي ترافيك يمر على المعالج ولماذا.
!! فعّل التوجيه على الشريحة الأولى => /interface ethernet switch set 0 l3-hw-offloading=yes
!! أطفئ L3HW على المنفذ sfp-sfpplus1 => /interface ethernet switch port set sfp-sfpplus1 l3-hw-offloading=no
?? ما معنى حرف H في bridge port print؟
+ الشريحة تنقل ترافيك المنفذ
- المنفذ معطل
- المنفذ Hybrid
= غيابه يعني أن المعالج يحمل العمل.
?? فعّلت L3HW فتوقفت قواعد المنع بين VLAN. لماذا؟
- القواعد حُذفت
+ الترافيك يمر على الشريحة ولا يصل إلى الجدار الناري
- NAT توقف
= انقل المنع إلى switch rules، أو أبقِ هذا الترافيك على المعالج.
?? سويتش بمنافذ 10G ومعالج ضعيف. متى يعطي 10G كاملة؟
- دائمًا
- عند استخدام queue
+ عندما يعمل الترافيك على الشريحة
= أي مرور عبر المعالج ينزل السرعة كثيرًا.

# a-mstp | ‏MSTP: شجرة لكل مجموعة VLAN | 30 | تستخدم كل الروابط بدل أن يبقى نصفها معطلًا.
RSTP يوقف الرابط الزائد لكل الشبكات. رابطان بسرعة 10G، وواحد منهما نائم دائمًا. **MSTP** يبني أكثر من شجرة: نصف VLAN يستخدم الرابط الأول، والنصف الثاني يستخدم الآخر.
%% SW1;Root لـ 10,20 ~رابط أ~ SW3;المستخدمون ~رابط ب~ SW2;Root لـ 30,40
## مصطلحات
- **Instance**: شجرة مستقلة لها رقم من 1 إلى 31.
- **Region**: سويتشات تتفق على نفس التقسيم.
- **IST** أو Instance 0: الشجرة الأساسية لكل VLAN لم تذكرها.
## الإعداد
هذه الأوامر **متطابقة** على كل السويتشات:
```
/interface bridge set bridge vlan-filtering=yes protocol-mode=mstp region-name=OFFICE region-revision=1
/interface bridge msti add bridge=bridge identifier=1 vlan-mapping=10,20
/interface bridge msti add bridge=bridge identifier=2 vlan-mapping=30,40
```
ثم الأولوية فقط تختلف. على SW1:
```
/interface bridge msti set [find identifier=1] priority=0x1000
/interface bridge msti set [find identifier=2] priority=0x3000
```
وعلى SW2 اعكس القيمتين. الأقل هو Root، مثل STP العادي.
!> يجب أن يتطابق الاسم والـ revision وتقسيم VLAN حرفًا بحرف. اختلاف بسيط يجعل السويتش في Region أخرى، فتخسر توزيع الحمل.
!> MSTP يحتاج `vlan-filtering=yes`. وتغييره يعيد حساب الشجرة وقد يقطع الشبكة قليلًا، فنفذه في وقت صيانة.
## الفحص
```
/interface bridge monitor bridge once
/interface bridge msti monitor [find identifier=2] once
```
قارن `mst-config-digest` بين السويتشات. إذا اختلف فالتقسيم غير متطابق.
> شبكة فيها سويتشان ورابط واحد؟ لا تحتاج MSTP. اترك RSTP. التعقيد بلا فائدة هو عطل مؤجل.
@@ رابطان يعملان
- صل R1 وR2 وR3 على شكل مثلث، وكلها bridge بـ vlan-filtering.
- ابدأ بـ RSTP وسجّل المنفذ الموقوف.
- انتقل إلى MSTP مع Instance 1 و2، وROOT مختلف لكل واحد.
- غيّر اسم Region على جهاز واحد وشاهد ما يحصل للـ digest والأدوار.
@= المنفذ الموقوف مختلف بين Instance 1 و2.
@= عرفت الخطأ المتعمد من أمر monitor.
!! اجعل bridge يعمل بـ MSTP في منطقة OFFICE ومراجعة 1 مع vlan-filtering => /interface bridge set bridge vlan-filtering=yes protocol-mode=mstp region-name=OFFICE region-revision=1
!! أنشئ Instance رقم 1 لشبكتي VLAN 10 و20 على bridge => /interface bridge msti add bridge=bridge identifier=1 vlan-mapping=10,20
?? ما فائدة MSTP على RSTP؟
- أسرع في كل الحالات
+ يوزع مجموعات VLAN على روابط مختلفة
- لا يحتاج VLAN
= بدل أن يبقى رابط كامل بلا عمل.
?? أي شيء يجب أن يتطابق داخل Region؟
+ الاسم والمراجعة وتقسيم VLAN
- الأولوية
- عنوان MAC
= الأولوية هي التي نغيرها عمدًا.
?? أين تذهب VLAN 50 التي لم تضعها في أي Instance؟
- تتوقف
- إلى آخر Instance
+ إلى Instance 0
= الشجرة الأساسية تحمل كل ما لم يُذكر.

# a-dot1x | ‏802.1X: المنفذ يسأل من أنت | 30 | تمنع أي جهاز غريب من العمل حتى لو وصل الكابل.
أي زائر يستطيع أن يصل لابتوبه بمقبس في قاعة الاجتماعات. مع 802.1X يبقى المنفذ مغلقًا حتى يثبت الجهاز هويته.
%% اللابتوب;Supplicant ~EAP~ السويتش;Authenticator ~RADIUS~ السيرفر;يقرر VLAN
## الأدوار الثلاثة
- **Supplicant**: الجهاز الذي يطلب الدخول. موجود في ويندوز وماك ولينكس.
- **Authenticator**: السويتش. لا يعرف كلمة السر، بل ينقل الأسئلة.
- **Authentication Server**: سيرفر RADIUS مثل User Manager أو FreeRADIUS أو NPS.
## الإعداد على السويتش
```
/radius add service=dot1x address=192.168.88.10 secret="سر-طويل"
/interface dot1x server add interface=ether2 auth-types=dot1x
/interface dot1x server state print
/interface dot1x server active print detail
```
## VLAN حسب الشخص
سيرفر RADIUS يعيد ثلاث صفات، فيوضع المنفذ في VLAN الموظف وليس VLAN المقبس:
```
ali  Cleartext-Password := "كلمة"
     Tunnel-Type = VLAN,
     Tunnel-Medium-Type = IEEE-802,
     Tunnel-Private-Group-Id = "20"
```
يلزم أن يكون bridge بـ `vlan-filtering=yes`، وأن تكون VLAN 20 معرفة على الـ Trunk.
## ماذا عن الطابعة والضيف؟
```
/interface dot1x server set [find interface=ether2] auth-types=dot1x,mac-auth guest-vlan-id=50 reject-vlan-id=60 server-fail-vlan-id=70
```
- **mac-auth**: للأجهزة التي لا تفهم 802.1X. أضعف، لأن عنوان MAC يمكن تقليده.
- **guest**: لا يوجد رد من الجهاز. **reject**: كلمة سر خاطئة. **server-fail**: السيرفر لا يرد.
!> خطط لحالة توقف سيرفر RADIUS **قبل** التفعيل. وإلا يتوقف المكتب كله معه. ولا تفعّل على منفذ الـ Uplink أو منفذ إدارتك.
> ابدأ بمنفذ واحد لأسبوع، ثم غرفة، ثم المبنى.
@@ منفذ بحارس
- ثبّت حزمة user-manager على R1، وأضف R2 كـ router وأنشئ مستخدمًا.
- R2 هو Authenticator على المنفذ المتصل بـ R3.
- R3 هو Supplicant عبر `/interface dot1x client` مع شهادة CA من [درس الشهادات](#/lesson/a-cert) عند استخدام PEAP.
- جرّب كلمة سر خاطئة، ثم أوقف R1.
@= قبل الدخول الحالة un-authorized، وبعده يمر الترافيك.
@= كتبت ماذا حصل عند توقف RADIUS، وما الحل الذي تختاره.
!! اطلب 802.1X على المنفذ ether2 => /interface dot1x server add interface=ether2
!! أضف سيرفر RADIUS عنوانه 192.168.88.10 لخدمة dot1x بالسر Radius-1 => /radius add service=dot1x address=192.168.88.10 secret=Radius-1
?? من يتحقق من كلمة السر في 802.1X؟
- السويتش
+ سيرفر RADIUS
- الكابل
= السويتش وسيط ينفذ القرار.
?? طابعة لا تدعم 802.1X. ما الحل المعقول؟
+ mac-auth مع VLAN محدودة الصلاحية
- إلغاء 802.1X من الشبكة كلها
- وضعها في VLAN الإدارة
= لأن MAC سهل التقليد، قلل ما يمكن الوصول إليه منها.
?? سيرفر RADIUS توقف صباحًا. أي خيار يحدد مصير الأجهزة؟
- guest-vlan-id
- reject-vlan-id
+ server-fail-vlan-id
= الثلاثة لحالات مختلفة، فلا تخلط بينها.

# a-mlag | ‏MLAG: سويتشان كأنهما واحد | 30 | تصل سيرفرًا بسويتشين فلا يسقط مع سقوط أحدهما.
Bonding العادي يحمي من عطل كابل، لكن الكابلين على نفس السويتش. **MLAG** يجعل سويتشين يظهران للسيرفر كأنهما سويتش واحد.
%% SW1;Primary ~كابل 1~ السيرفر;bond عادي ~كابل 2~ SW2;Secondary
## القطع
- **Peer link**: كابل مباشر بين السويتشين يتبادلان فيه الجداول. اجعله قويًا.
- **mlag-id**: رقم متطابق على bond في السويتشين، فيعرفان أنه لنفس الجهاز.
- **السيرفر**: لا يعرف شيئًا. عنده LACP عادي.
## الإعداد
نفسه على السويتشين. هنا `sfp-sfpplus1` هو Peer link و`sfp-sfpplus2` نحو السيرفر:
```
/interface bonding add name=srv1 mode=802.3ad lacp-rate=1sec slaves=sfp-sfpplus2 mlag-id=10
/interface bridge add name=bridge1 vlan-filtering=yes priority=0x1000 mlag-peer-port=sfp-sfpplus1
/interface bridge port add bridge=bridge1 interface=sfp-sfpplus1
/interface bridge port add bridge=bridge1 interface=srv1 pvid=10
/interface bridge vlan add bridge=bridge1 tagged=sfp-sfpplus1 vlan-ids=10
```
bond فيه منفذ واحد على كل سويتش، وهذا صحيح.
```
/interface bridge monitor bridge1 once
```
ابحث عن `mlag-state: connected`.
!> كل VLAN تعمل على MLAG يجب أن تكون tagged على Peer link. نسيانها عطل لا يظهر إلا عندما يسقط أحد السويتشين.
!> MLAG لا يعمل مع L3HW. أطفئ L3HW على مستوى السويتش كله وليس على منافذ محددة.
في الإصدارات الأقدم من v7 كان الإعداد في قائمة `/interface bridge mlag`. إذا لم تجد الخيار فراجع توثيق إصدارك.
## MLAG أم VRRP؟
لا يتنافسان. MLAG يحمي الطبقة الثانية، أي الوصول بالكابل. وVRRP يحمي البوابة، أي الطبقة الثالثة. تصميم مركز بيانات صغير يستخدم الاثنين.
@@ سويتشان وسيرفر
كل أجهزة RouterOS تستطيع تشغيل MLAG بالمعالج، والتسريع على شرائح Marvell Prestera فقط. جرّب على CHR:
- R1 وR2 سويتشان بينهما Peer link، وR3 سيرفر عليه bond من منفذين.
- شغّل ping مستمرًا من R3 إلى عنوان على R1، ثم افصل كابل R3 نحو R1.
- أوقف R2 ثم أرجعه، وراقب الأدوار.
@= mlag-state يساوي connected، وأحدهما primary والآخر secondary.
@= سجلت عدد حزم ping الضائعة عند فصل الكابل. وإذا لم يعمل LACP في برنامج المحاكاة عندك، اكتب ما ظهر لك.
!! أنشئ bond باسم srv1 بنمط 802.3ad من المنفذ sfp-sfpplus2 برقم MLAG 10 => /interface bonding add name=srv1 mode=802.3ad slaves=sfp-sfpplus2 mlag-id=10
!! راقب حالة bridge1 مرة واحدة => /interface bridge monitor bridge1 once
?? ما الذي يضيفه MLAG على bonding؟
- سرعة WiFi
+ الحماية من سقوط سويتش كامل
- التشفير
= bonding وحده يحمي من عطل كابل أو منفذ.
?? ماذا تغيّر في إعداد السيرفر عند استخدام MLAG؟
+ لا شيء خاص، LACP عادي
- يحتاج برنامج MikroTik
- يحتاج عنوانين
= هو يرى سويتشًا واحدًا.
?? السيرفر يعمل، ثم انقطعت VLAN 20 فقط بعد سقوط كابله إلى SW1. ما السبب المتوقع؟
- كلمة السر
- DHCP
+ VLAN 20 غير موجودة على Peer link
= الترافيك احتاج أن يعبر بين السويتشين ولم يجد طريقًا.

# a-lte | راوترات LTE و5G | 30 | تشغّل خط شريحة وتقرأ جودة الإشارة كمحترف.
LTE مفيد لموقع بلا فايبر، ولخط احتياطي من شركة مختلفة تمامًا.
## التشغيل
```
/interface lte apn add name=isp apn=internet
/interface lte set [find] apn-profile=isp
/interface lte monitor lte1 once
```
اسم **APN** تأخذه من شركة الاتصالات. الخطأ فيه يعني إشارة ممتازة بلا إنترنت.
## اقرأ الإشارة
| القيمة | ماذا تقيس؟ | جيد | ضعيف |
| RSRP | قوة إشارة البرج | أعلى من -90 | أقل من -110 |
| RSRQ | جودتها مع الازدحام | أعلى من -10 | أقل من -15 |
| SINR | الإشارة مقابل الضجيج | أعلى من 13 | أقل من 0 |
الأرقام تقريبية للمقارنة. **SINR** هو الذي يحدد السرعة غالبًا. إشارة قوية مع SINR سيئ تعني تداخلًا أو برجًا مزدحمًا.
> جرّب الجهاز في ثلاثة أماكن وسجّل القيم. نقل الراوتر من الرف إلى النافذة قد يضاعف السرعة مجانًا.
## اختيار الـ Band
الراوتر قد يتمسك بتردد قوي لكنه مزدحم. جرّب تثبيت غيره:
```
/interface lte show-capabilities lte1
/interface lte set lte1 band=3,7
```
اتركه يختار وحده بعد التجربة إذا لم تجد فرقًا ثابتًا في أكثر من وقت. التثبيت يعني انقطاعًا إذا توقف ذلك التردد.
## خط احتياطي
```
/interface lte apn set [find name=isp] default-route-distance=10
```
المسار الرئيسي distance=1، فلا يُستخدم LTE إلا عند سقوطه. راجع [درس Failover](#/lesson/failover)، لأن سقوط الإنترنت قد لا يسقط المسار وحده.
!> خطوط LTE غالبًا خلف CGNAT وباقة محدودة. لا تعتمد على الدخول من الخارج بلا VPN يبدأ من الراوتر. وامنع النسخ الاحتياطي الكبير والكاميرات من المرور عليه.
## Passthrough
الراوتر الخارجي على السطح يستقبل LTE ويسلّم العنوان نفسه لراوتر آخر في الداخل، فتتجنب NAT مرتين:
```
/interface lte apn set [find name=isp] passthrough-interface=ether1 passthrough-mac=auto
```
!> لا تجعل منفذ Passthrough هو منفذ إدارتك الوحيد. ستفقد الدخول. استخدم VLAN إدارة منفصلة.
@@ خطة الموقع البعيد
لا يوجد LTE على CHR. نقلّده ونحلل:
- اجعل ether3 على R1 يمثل LTE بـ distance=10، وether1 هو الفايبر.
- أسقط ether1 وأثبت الانتقال، ثم أضف قاعدة تمنع عنوان الكاميرات من الخروج عبر ether3.
- حلل ثلاث قراءات: (RSRP -85، SINR 2) و(RSRP -105، SINR 15) و(RSRP -118، SINR -3). رتبها واقترح خطوة لكل واحدة.
@= الانتقال حصل، والكاميرات لا تستخدم الخط الاحتياطي.
@= شرحت لماذا قد تكون القراءة الثانية أسرع من الأولى.
!! أنشئ APN profile باسم isp للاسم internet => /interface lte apn add name=isp apn=internet
!! راقب lte1 مرة واحدة => /interface lte monitor lte1 once
?? الإشارة ممتازة والجهاز متصل بالبرج بلا إنترنت. ما أول فحص؟
+ اسم APN
- قناة WiFi
- كابل الطاقة
= يحدد طريق البيانات عند شركة الاتصالات.
?? RSRP ممتاز وSINR سيئ. ما المعنى؟
- الشريحة محروقة
+ يوجد تداخل أو ازدحام
- المسافة بعيدة جدًا
= القوة وحدها لا تكفي، والمهم فرقها عن الضجيج.
?? لماذا نضع distance أعلى لمسار LTE الاحتياطي؟
- ليصبح أسرع
+ ليُستخدم فقط عند غياب الرئيسي
- لأنه مشفر
= الأقل distance هو المفضل.

# a-cont | ‏Container ومشاركة الملفات | 30 | تشغّل برنامجًا كاملًا داخل الراوتر، وتعرف خطره.
**Container** صندوق فيه برنامج وكل ما يحتاجه. بدل شراء جهاز صغير لتشغيل Pi-hole، تشغّله على الراوتر نفسه.
## الشروط
- معالج ARM أو ARM64 أو x86، والحزمة `container`.
- تخزين خارجي مثل USB. الذاكرة الداخلية صغيرة وتتلف من كثرة الكتابة.
- موافقة فيزيائية من **device-mode**:
```
/system device-mode update container=yes
```
لديك 5 دقائق لتفصل الكهرباء أو تضغط الزر. على CHR أوقف الجهاز الافتراضي ثم شغله. إعادة التشغيل العادية **تلغي** الطلب.
> لماذا هذا التعقيد؟ حتى لا يستطيع مخترق عن بعد أن يشغّل برنامجه على راوترك.
## الشبكة أولًا
%% البرنامج;172.17.0.2 ~veth~ bridge;172.17.0.1 ~NAT~ الإنترنت
```
/interface veth add name=veth1 address=172.17.0.2/24 gateway=172.17.0.1
/interface bridge add name=containers
/ip address add address=172.17.0.1/24 interface=containers
/interface bridge port add bridge=containers interface=veth1
/ip firewall nat add chain=srcnat src-address=172.17.0.0/24 action=masquerade
```
## ثم البرنامج
```
/container config set registry-url=https://registry-1.docker.io tmpdir=disk1/tmp
/container envs add list=pihole key=TZ value="Asia/Hebron"
/container add remote-image=pihole/pihole interface=veth1 root-dir=disk1/images/pihole envlists=pihole name=pihole logging=yes
/container print
/container start pihole
```
انتظر انتهاء التنزيل قبل start. وأسماء بعض الخيارات تغيرت بين إصدارات v7، فاستخدم Tab ليعرض لك المتاح عندك.
!> كل container برنامج من شخص آخر داخل شبكتك. استخدم الصور الرسمية، وضعه في شبكة منفصلة، واكتب قواعد forward تحدد ما يصل إليه.
!> الراوتر وظيفته الأولى التوجيه. راقب الذاكرة والمعالج، ولا تشغّل خدمات ثقيلة على راوتر زبون.
## مشاركة ملفات SMB
```
/ip smb users add name=ali password="كلمة-طويلة" read-only=no
/ip smb shares add name=files directory=usb1/files
/ip smb users disable guest
/ip smb set interfaces=bridge
```
تصلح لملفات قليلة داخل البيت. وليست بديلًا عن NAS، ولا تفتح المنفذ 445 للإنترنت أبدًا.
@@ أول Container
- أضف قرصًا ثانيًا إلى CHR من VirtualBox وهيئه من `/disk`.
- فعّل container من device-mode وأوقف الجهاز الافتراضي ثم شغله.
- شغّل صورة صغيرة ورسمية، وتأكد أن لها نسخة تناسب معالجك.
- امنع الـ container من الوصول إلى شبكة الإدارة.
CHR بالرخصة المجانية سرعته محدودة، فالتنزيل يأخذ وقتًا.
@= `/container print` يعرضه شغالًا، والسجل بلا أخطاء.
@= ping من الـ container أو إليه يعمل، والإدارة محجوبة عنه.
!! أنشئ veth1 بعنوان 172.17.0.2/24 وبوابة 172.17.0.1 => /interface veth add name=veth1 address=172.17.0.2/24 gateway=172.17.0.1
!! اطلب تفعيل container من device-mode => /system device-mode update container=yes
!! عطّل ضيف SMB => /ip smb users disable guest
?? نفذت أمر device-mode ثم reboot عادي ولم يتفعل. لماذا؟
- الأمر خاطئ
+ يحتاج تأكيدًا فيزيائيًا بفصل الكهرباء أو الزر
- يحتاج رخصة أعلى
= إعادة التشغيل العادية تلغي الطلب.
?? أين تضع ملفات الـ container؟
- الذاكرة الداخلية
+ قرص خارجي
- مجلد السجلات
= الداخلية صغيرة وتتلف من الكتابة المستمرة.
?? لماذا نضع الـ container في شبكة منفصلة؟
+ لنحدد بالجدار الناري ما يصل إليه
- ليصبح أسرع
- لأن veth لا يعمل مع bridge
= إذا اختُرق البرنامج لا يصل إلى كل الشبكة.

# a-aaa | ‏FreeRADIUS خارج الراوتر | 30 | تدير آلاف المشتركين من سيرفر واحد مستقل.
User Manager ممتاز للبداية. لكن مزودًا عنده 20 راوترًا وآلاف المشتركين يحتاج سيرفرًا مستقلًا مع قاعدة بيانات ولوحة فواتير. FreeRADIUS هو الأشهر، ومجاني، وتعتمد عليه برامج كثيرة.
%% المشترك ~PPPoE~ الراوتر;NAS ~UDP 1812/1813~ FreeRADIUS;القرار ~SQL~ قاعدة البيانات
## ثلاثة أسئلة: AAA
- **Authentication**: من أنت؟ المنفذ 1812.
- **Authorization**: ماذا يحق لك؟ مثل السرعة والعنوان.
- **Accounting**: كم استهلكت؟ المنفذ 1813.
## جهة السيرفر
ملف `clients.conf` يعرّف الراوتر:
```
client r1 {
    ipaddr = 192.168.88.1
    secret = Lab-Secret-1
}
```
وملف `users` أو `mods-config/files/authorize` يعرّف المشتركين:
```
ali   Cleartext-Password := "Lab-Pass-1"
      Framed-IP-Address = 10.50.0.10,
      Mikrotik-Rate-Limit = "10M/50M"
```
السطر الأول فيه التحقق، والأسطر المزاحة فيها ما يُرسل للراوتر.
## جهة الراوتر
```
/radius add service=ppp address=192.168.88.10 secret=Lab-Secret-1 timeout=3s
/ppp aaa set use-radius=yes accounting=yes interim-update=5m
/radius incoming set accept=yes port=3799
```
- `interim-update` يرسل الاستهلاك كل 5 دقائق.
- `incoming` يسمح للسيرفر بقطع المشترك أو تغيير سرعته وهو متصل. اسمه **CoA**.
## الفحص
شغّل السيرفر بـ `freeradius -X` فيطبع كل خطوة. وعلى الراوتر:
```
/radius monitor 0 once
/system logging add topics=radius,debug action=memory
```
| العرض | السبب المتوقع |
| timeout | جدار ناري، أو عنوان الراوتر غير معرف في clients.conf |
| reject | كلمة سر أو مستخدم خاطئ |
| متصل بلا سرعة محددة | الصفة لم تُرسل أو كُتبت خطأ |
!> السر المشترك ليس كلمة سر المستخدم. هو بين الراوتر والسيرفر فقط. واجعل سيرفر RADIUS في شبكة الإدارة ولا يصل إليه المشتركون.
> السيرفر الواحد نقطة فشل واحدة. أضف سيرفرًا ثانيًا بسطر `/radius add` آخر.
@@ سيرفر حقيقي
- شغّل Linux كجهاز افتراضي أو WSL وثبّت freeradius من مستودع النظام.
- عرّف R1 ومستخدمين بسرعتين مختلفتين.
- شغّل PPPoE server على R1 مع use-radius، واتصل من R2.
- اكتب السر خطأ عمدًا وقارن الرسائل في الطرفين.
@= في `/queue simple print` queue ديناميكية بالسرعة القادمة من RADIUS.
@= عرفت من خرج السيرفر الفرق بين reject وسر خاطئ.
!! اجعل ppp يستخدم RADIUS مع accounting => /ppp aaa set use-radius=yes accounting=yes
!! اسمح للسيرفر بتعديل الجلسات على المنفذ 3799 => /radius incoming set accept=yes port=3799
?? أين تُحدد سرعة المشترك مع RADIUS؟
- في ether1
+ في صفة Mikrotik-Rate-Limit من السيرفر
- في DNS
= الراوتر ينشئ queue ديناميكية من القيمة.
?? الراوتر يعرض timeout والسيرفر يعمل. ما أول فحصين؟
+ الجدار الناري وتعريف الراوتر في clients.conf
- كلمة سر المشترك وسرعته
- WiFi وDHCP
= السيرفر لا يرد أصلًا على راوتر لا يعرفه.
?? تريد قطع مشترك انتهى اشتراكه فورًا. ماذا تستخدم؟
- إعادة تشغيل الراوتر
+ RADIUS incoming، أي CoA أو Disconnect
- تغيير السر المشترك
= السيرفر يرسل الطلب إلى المنفذ 3799.

# a-flow | ‏Traffic Flow وThe Dude | 25 | تعرف من استهلك الخط أمس الساعة 9.
torch يعرض هذه اللحظة فقط. وSNMP يعرض كم مر، لا من مر. **Traffic Flow** يرسل ملخص كل اتصال إلى برنامج يحفظه.
%% الراوتر;يلخص الاتصالات ~NetFlow UDP 2055~ Collector;يخزن ويحلل ~تقرير~ أنت
## الإعداد
```
/ip traffic-flow set enabled=yes interfaces=bridge
/ip traffic-flow target add dst-address=192.168.88.30 port=2055 version=9
/ip traffic-flow monitor duration=3
```
الملخص فيه: المصدر والوجهة والمنفذ والبروتوكول والحجم والوقت. وليس فيه محتوى الاتصال. استخدم version=9 أو ipfix، لأن الإصدار 5 لا يدعم IPv6.
برامج الاستقبال كثيرة، منها المفتوحة مثل ntopng وElasticsearch مع Filebeat.
> على خط سريع قد يتعب المعالج. استخدم `packet-sampling` لتأخذ عينة بدل كل الحزم.
!> هذه بيانات تكشف سلوك الناس. احفظ أقل مدة لازمة، واحصر من يراها، وأخبر المستخدمين حسب قانون بلدك وسياسة الشركة.
## The Dude
برنامج MikroTik القديم للمراقبة: يكتشف الأجهزة ويرسم خريطة ويرسل تنبيهات. السيرفر حزمة على الراوتر:
```
/dude set enabled=yes data-directory=dude
```
!> MikroTik أوقفت تطويره رسميًا. ستجده عند زبائن كثيرين، فاعرفه. لكن لا تبدأ به مشروعًا جديدًا. البدائل: Zabbix وLibreNMS.
## أي أداة لأي سؤال؟
| السؤال | الأداة |
| من يستهلك الآن؟ | torch |
| كم استهلاك الخط هذا الشهر؟ | SNMP مع Zabbix |
| من استهلك أمس الساعة 9؟ | Traffic Flow |
| ما داخل هذا الاتصال؟ | sniffer مع Wireshark |
@@ محقق الاستهلاك
- فعّل Traffic Flow على R1 نحو جهازك.
- إذا لم يكن عندك Collector، التقط المنفذ 2055 في Wireshark. وسيحلل لك حزم NetFlow بعد استلام القالب.
- شغّل تنزيلًا من R2 وابحث عن الاتصال في الملخص.
@= وجدت اتصالًا واحدًا وذكرت مصدره ووجهته وحجمه.
@= اخترت أداة لكل سؤال من أسئلة الجدول وشرحت السبب بكلماتك.
!! أرسل الملخصات إلى 192.168.88.30 على المنفذ 2055 بالإصدار 9 => /ip traffic-flow target add dst-address=192.168.88.30 port=2055 version=9
!! فعّل traffic-flow => /ip traffic-flow set enabled=yes
?? المدير يسأل من استهلك الخط أمس. أي أداة تجيب؟
- torch
+ Traffic Flow مع Collector
- ping
= تحتاج بيانات محفوظة مفصلة حسب الجهاز.
?? هل يحفظ NetFlow محتوى الرسائل؟
+ لا، ملخص الاتصال فقط
- نعم، كل شيء
- نعم إذا كان HTTPS
= المصدر والوجهة والحجم والوقت، بلا محتوى.
?? زبون جديد يطلب نظام مراقبة. هل تختار The Dude؟
- نعم، هو الأحدث
+ لا، تطويره متوقف. أختار Zabbix أو LibreNMS
- نعم، لأنه يعمل بلا إعداد
= لا تبنِ مشروعًا جديدًا على برنامج متوقف.

# a-api | ‏REST API | 30 | تتحكم بالراوتر من برنامجك.
كل ما تكتبه في الطرفية يستطيع برنامج أن يطلبه عبر HTTPS ويأخذ الجواب بصيغة JSON.
## التجهيز الآمن
تحتاج شهادة على www-ssl كما في [درس الشهادات](#/lesson/a-cert)، ومستخدمًا محدود الصلاحية:
```
/user group add name=rest-read policy=read,api,rest-api
/user add name=monitor group=rest-read password="كلمة-طويلة"
/ip service set www-ssl certificate=router disabled=no address=192.168.88.0/24
```
!> لا تستخدم REST عبر HTTP بلا تشفير. كلمة السر تُرسل مع كل طلب. ولا تفتحه على WAN.
> في أحدث الإصدارات صار الخيار `address` في قائمة الخدمات اسمه `available-from`. الاسم القديم ما زال مقبولًا.
## القراءة
العنوان هو مسار القائمة نفسها:
```
curl --cacert academy-ca.crt -u monitor https://192.168.88.1/rest/system/resource
curl --cacert academy-ca.crt -u monitor https://192.168.88.1/rest/interface?type=ether
```
curl يسألك عن كلمة السر، فلا تبقى في سجل الأوامر.
## الأفعال
| الفعل | في RouterOS | مثال |
| GET | print | قراءة العناوين |
| PUT | add | إضافة عنوان |
| PATCH | set | تعديل سطر |
| DELETE | remove | حذف سطر |
| POST | أي أمر | ping أو backup |
```
curl --cacert academy-ca.crt -u admin -X PUT https://192.168.88.1/rest/ip/firewall/address-list -H "Content-Type: application/json" --data '{"list":"blocked","address":"203.0.113.50"}'
```
كل سطر له رقم `.id` مثل `*1`، وتستخدمه في التعديل والحذف.
## من Python
```
import requests
r = requests.get("https://192.168.88.1/rest/ip/dhcp-server/lease",
                 auth=("monitor", PASSWORD), verify="academy-ca.crt", timeout=10)
for lease in r.json():
    print(lease.get("address"), lease.get("host-name", "-"))
```
الأرقام في الجواب نصوص، مثل `"7"`. حوّلها قبل الحساب. والطلب الذي يتجاوز 60 ثانية يُقطع.
> API القديم على المنفذ 8728 و8729 ما زال موجودًا وتستخدمه برامج كثيرة. للمشاريع الجديدة REST أسهل.
> لا تكتب `verify=False` أو `-k`. هكذا تلغي فائدة الشهادة وتسلّم كلمة السر لأي منتحل.
@@ لوحة صغيرة
- جهّز الشهادة والمستخدم على CHR.
- اقرأ system/resource بـ curl.
- اكتب برنامجًا بأي لغة يطبع أجهزة DHCP مع أسمائها.
- جرّب إضافة عنوان بالمستخدم monitor وشاهد الرفض.
@= البرنامج يطبع قائمة الأجهزة مع فحص الشهادة.
@= مستخدم القراءة لم يستطع التعديل.
!! أنشئ مجموعة rest-read بصلاحيات read وapi وrest-api => /user group add name=rest-read policy=read,api,rest-api
!! اسمح لـ www-ssl من شبكة 192.168.88.0/24 فقط => /ip service set www-ssl address=192.168.88.0/24
?? أي فعل يضيف سطرًا جديدًا في REST؟
+ PUT
- GET
- PATCH
= في RouterOS يقابل PUT الأمر add.
?? برنامج مراقبة يقرأ فقط. أي صلاحية تعطيه؟
- full
+ مجموعة فيها read وrest-api فقط
- write
= أقل صلاحية تكفي العمل. إذا سُرقت الكلمة كان الضرر محدودًا.
?? cpu-load + 10 أعطى خطأ في برنامجك. لماذا؟
- الراوتر مشغول
+ القيمة نص وليست رقمًا
- الشهادة انتهت
= حوّلها إلى عدد صحيح أولًا.

# a-ecmp | ‏ECMP وRIP وBFD | 30 | تستخدم طريقين معًا وتكشف العطل خلال ثانية.
## ECMP: طريقان متساويان
مساران لنفس الوجهة وبنفس distance، فيستخدمهما الراوتر معًا:
```
/ip route add dst-address=10.20.0.0/16 gateway=10.0.1.2
/ip route add dst-address=10.20.0.0/16 gateway=10.0.2.2
/ip route print where dst-address=10.20.0.0/16
```
الحرف **+** يعني ECMP. التوزيع يكون حسب الاتصال وليس حسب الحزمة، فتنزيل واحد لا يصبح أسرع. الفائدة عند كثرة المستخدمين.
!> ECMP بين مزودي إنترنت مختلفين مع NAT يسبب مشاكل، لأن الاتصال قد ينتقل إلى الخط الآخر بعنوان مختلف. للإنترنت استخدم [PCC مع mangle](#/lesson/pcc). وECMP ممتاز داخل شبكتك وبين الراوترات.
OSPF يعمل ECMP وحده عندما تتساوى الكلفة.
## BFD: كاشف العطل السريع
الرابط أحيانًا يبقى up والطرف الآخر ميت، مثل سويتش في الوسط. OSPF يحتاج 40 ثانية ليكتشف. BFD يرسل نبضات كل 200 ملّي ثانية، ويعلن العطل خلال ثانية تقريبًا.
```
/routing bfd configuration add interfaces=ether2
/routing ospf interface-template set [find interfaces=ether2] use-bfd=yes
/routing bfd session print
```
السطر الأول **يسمح** بالجلسات، والثاني يطلبها. بدون السماح تبقى الجلسة inactive. نفّذ على الطرفين. ومع BGP يكون `use-bfd=yes` في connection، ومع مسار ثابت `check-gateway=bfd`.
!> على رابط لاسلكي متذبذب قد يسقط BFD المسار مرارًا. ارفع المدة أو لا تستخدمه هناك.
## RIP: للمعرفة
أقدم بروتوكول توجيه. يحسب عدد القفزات فقط ولا يرى السرعة، والحد الأقصى 15 قفزة.
```
/routing rip instance add name=rip1 redistribute=connected
/routing rip interface-template add instance=rip1 interfaces=ether2
```
ستقابله في شبكة قديمة أو سؤال مقابلة. لمشروع جديد استخدم OSPF.
| | RIP | OSPF | BGP |
| يختار حسب | القفزات | الكلفة، أي السرعة | السياسة |
| الحجم | صغير جدًا | شبكة شركة | بين الشركات |
| سرعة التعافي | بطيء | ثوانٍ | بطيء بلا BFD |
@@ سباق التعافي
- صل R1 وR2 برابطين، وشغّل OSPF بنفس الكلفة عليهما.
- أثبت ECMP من جدول المسارات.
- قس زمن الانقطاع عند تعطيل أحد الطرفين بقاعدة تمنع OSPF، بلا BFD ثم معه. مع BFD امنع UDP 3784 أيضًا.
@= حرف + ظاهر على المسارين.
@= رقمان لزمن التعافي، قبل BFD وبعده.
!! اسمح بجلسات BFD على ether2 => /routing bfd configuration add interfaces=ether2
!! اعرض جلسات BFD => /routing bfd session print
?? فعّلت ECMP على رابطين 100 ميجا، وتنزيل واحد بقي 100. لماذا؟
- الإعداد خاطئ
+ التوزيع حسب الاتصال، والتنزيل اتصال واحد
- يحتاج رخصة
= مع مستخدمين كثيرين يصل المجموع إلى 200 تقريبًا.
?? ماذا يفعل BFD؟
- يزيد السرعة
- يشفّر OSPF
+ يكشف عطل الجار خلال أجزاء من الثانية
= ثم يخبر بروتوكول التوجيه ليغيّر الطريق.
?? طريق قفزتين بسرعة 1G، وطريق قفزة واحدة بسرعة 10M. ماذا يختار RIP؟
- الأسرع
+ القفزة الواحدة البطيئة
- الاثنين
= RIP لا يعرف السرعة. هذا سبب تركه.

# a-vrf | ‏VRF: عدة راوترات في جهاز واحد | 30 | تخدم زبونين بنفس العناوين على راوتر واحد.
VLAN تقسم السويتش إلى عدة سويتشات. **VRF** يقسم الراوتر إلى عدة راوترات، ولكل واحد جدول مسارات خاص.
%% الزبون أ;192.168.1.0/24 ~vrf-a~ راوتر واحد;جدولان منفصلان ~vrf-b~ الزبون ب;192.168.1.0/24
العنوان نفسه عند الزبونين، ولا يتعارضان لأن كل واحد في جدول.
## الإعداد
```
/ip vrf add name=vrf-a interfaces=ether3
/ip vrf add name=vrf-b interfaces=ether4
/ip address add address=192.168.1.1/24 interface=ether3
/ip address add address=192.168.1.1/24 interface=ether4
/ip route print where routing-table=vrf-a
```
ضع الواجهة في VRF قبل العنوان، فيكون الإعداد أوضح.
## إنترنت مشترك
```
/ip route add dst-address=0.0.0.0/0 gateway=203.0.113.1@main routing-table=vrf-a
```
علامة `@main` تعني: ابحث عن هذه البوابة في الجدول الرئيسي. وللرجوع من الإنترنت تحتاج NAT مع mark-connection وmark-routing يعيد كل اتصال إلى جدوله.
## أشياء تتغير
- في الجدار الناري اكتب اسم الـ VRF مكان الواجهة: `in-interface=vrf-a`. كتابة ether3 تجعل القاعدة invalid في input.
- أدوات الفحص تحتاج تحديد الجدول: `/ping 192.168.1.10 vrf=vrf-a`.
- الخدمات تستمع في VRF واحد: `/ip service set winbox vrf=main`.
!> لا تنقل واجهة إدارتك أو خدمة WinBox إلى VRF وأنت متصل منها. استخدم Safe Mode.
## VRF أم VLAN مع جدار ناري؟
مكتب واحد فيه ضيوف وموظفون: VLAN وقواعد تكفي. زبائن مختلفون، أو عناوين متكررة، أو شبكة إدارة معزولة تمامًا: VRF.
@@ توأمان على راوتر
- R1 فيه vrf-a وvrf-b، وكل واحد بعنوان 192.168.1.1/24.
- R2 على vrf-a وR3 على vrf-b، وكلاهما بعنوان 192.168.1.10.
- نفّذ ping من R1 إلى 192.168.1.10 في كل VRF، وغيّر identity على الجهازين لتتأكد من تصل إليه عبر SSH.
- حاول الوصول من R2 إلى R3.
@= نفس العنوان يوصلك إلى جهازين مختلفين حسب VRF.
@= R2 لا يصل إلى R3 بلا أي قاعدة منع.
!! أنشئ VRF باسم vrf-a على ether3 => /ip vrf add name=vrf-a interfaces=ether3
!! اعرض مسارات vrf-a => /ip route print where routing-table=vrf-a
?? زبونان يستخدمان 192.168.1.0/24 على راوتر واحد. ما الحل النظيف؟
+ VRF لكل زبون
- تغيير عناوين أحدهما إجباريًا
- bridge واحد
= لكل زبون جدول مسارات منفصل.
?? ping إلى جهاز الزبون يفشل من الراوتر رغم وجوده. ما الذي نسيته غالبًا؟
- كلمة السر
+ تحديد vrf في الأمر
- NTP
= بدونها يبحث الراوتر في جدول main.
?? ما معنى gateway=203.0.113.1@main؟
- عنوان بريد
- مسار معطل
+ البوابة تُبحث في الجدول الرئيسي
= بهذا يخرج VRF عبر واجهة ليست فيه.

# a-mpls | ‏MPLS وLDP | 40 | تفهم كيف ينقل المزود ترافيك آلاف الزبائن بملصق صغير.
الراوتر العادي يقرأ عنوان الوجهة ويبحث في الجدول عند كل قفزة. في **MPLS** يلصق الراوتر الأول رقمًا، والباقي ينظرون إلى الرقم فقط. مثل شركة شحن: موظف واحد يقرأ العنوان ويضع باركود، والبقية يقرأون الباركود.
%% PE1;يلصق رقمًا ~Label 19~ P;يبدل الرقم ~بلا رقم~ PE2;يسلّم للزبون
## لماذا يستخدمه المزودون؟
ليس للسرعة، فالأجهزة الحديثة سريعة في الحالتين. الفائدة في ما يُبنى فوقه:
- **VPLS**: يمد شبكة الزبون بين مدينتين.
- **L3VPN**: شبكة خاصة لكل زبون فوق نفس الراوترات.
- الراوترات في الوسط لا تعرف شيئًا عن الزبائن.
## كلمات
- **LSR**: راوتر داخل شبكة MPLS. **PE** على الطرف مع الزبون، و**P** في الوسط، و**CE** راوتر الزبون.
- **LDP**: يوزع أرقام الملصقات بين الراوترات تلقائيًا.
- **PHP**: الراوتر قبل الأخير يزيل الملصق ليخفف عن الأخير.
## الشرط الأول: OSPF سليم
LDP لا يختار الطريق، بل يتبع جدول المسارات. كل راوتر يحتاج عنوان **Loopback** على الواجهة `lo`، يعلنه OSPF:
```
/ip address add address=10.255.255.1/32 interface=lo
/ip address add address=10.0.12.1/30 interface=ether2
/routing ospf instance add name=v2 router-id=10.255.255.1
/routing ospf area add name=backbone instance=v2
/routing ospf interface-template add area=backbone interfaces=ether2 type=ptp
/routing ospf interface-template add area=backbone interfaces=lo passive
```
## ثم LDP
```
/mpls ldp add afi=ip lsr-id=10.255.255.1 transport-addresses=10.255.255.1
/mpls ldp interface add interface=ether2
```
كرر على كل راوتر بعنوانه وواجهاته الداخلية. **لا** تضف واجهة الزبون.
## الفحص
```
/mpls ldp neighbor print
/mpls forwarding-table print
/tool traceroute 10.255.255.4 src-address=10.255.255.1
```
الجار يجب أن يكون **O** أي Operational. وفي traceroute يظهر `MPLS:L=19`.
!> كل ملصق يضيف 4 بايت. اضبط `mpls-mtu` في `/mpls interface` وMTU الروابط على كل الطريق. وإلا يعمل ping الصغير وتتعطل الملفات الكبيرة.
!> LDP يستخدم المنفذ 646 على UDP وTCP. اسمح به في input بين راوترات الشبكة فقط، وامنعه من جهة الزبائن.
@@ شبكة مزود صغيرة
أربعة CHR على خط واحد، أو ثلاثة إذا كانت ذاكرتك قليلة: R1 - R2 - R3 - R4.
- عناوين الروابط من 10.0.12.0/30 و10.0.23.0/30 و10.0.34.0/30، وعناوين lo من 10.255.255.0/24.
- شغّل OSPF وتأكد أن كل lo يصل إلى الآخر، **قبل** LDP.
- شغّل LDP وافحص الجيران وجدول الملصقات.
- قارن traceroute قبل وبعد.
@= traceroute من R1 إلى R4 يعرض ملصقات.
@= شرحت من جدول R2 ماذا يفعل بملصق داخل إليه.
!! أضف عنوان loopback بقيمة 10.255.255.1/32 => /ip address add address=10.255.255.1/32 interface=lo
!! شغّل LDP على ether2 => /mpls ldp interface add interface=ether2
!! اعرض جيران LDP => /mpls ldp neighbor print
?? ماذا يفعل راوتر P في الوسط؟
- يقرأ عنوان الزبون
+ يبدّل الملصق ويمرر
- يعمل NAT
= لا يحتاج أن يعرف مسارات الزبائن.
?? LDP لا يعمل. ما أول شيء تفحصه؟
+ وصول عناوين loopback عبر OSPF
- سرعة المعالج
- DHCP
= الجلسة تُبنى بين هذه العناوين.
?? لماذا نستخدم loopback وليس عنوان ether2؟
- لأنه أسرع
+ لأنه يبقى حيًا ما دام للراوتر أي طريق
- لأنه عام
= إذا سقط رابط واحد لا تسقط الجلسة.

# a-vpls | ‏VPLS وL3VPN | 40 | تبيع لزبون شبكة خاصة بين مدنه فوق MPLS.
بنيت الطريق بـ MPLS. الآن تبيع عليه خدمتين مختلفتين.
| | VPLS | L3VPN |
| الطبقة | الثانية | الثالثة |
| الزبون يرى | سويتشًا طويلًا | راوترًا |
| من يوجّه؟ | الزبون | المزود |
| يناسب | نفس الشبكة في موقعين | فروع كثيرة بشبكات مختلفة |
## VPLS
كل راوتر طرفي يصل بكل راوتر طرفي آخر للزبون نفسه. رقم `vpls-id` يجمعهم:
```
/interface bridge add name=cust-a protocol-mode=none
/interface bridge port add bridge=cust-a interface=ether5
/interface vpls add name=a-r3 peer=10.255.255.3 vpls-id=65000:10 bridge=cust-a bridge-horizon=1
/interface vpls add name=a-r4 peer=10.255.255.4 vpls-id=65000:10 bridge=cust-a bridge-horizon=1
```
**Split horizon**: ما يدخل من نفق VPLS لا يخرج إلى نفق VPLS آخر له نفس رقم horizon. هذا يمنع الحلقة، لأن الكل متصل بالكل أصلًا.
```
/interface vpls monitor a-r4 once
```
## L3VPN
يجمع ما درسته: VRF لكل زبون، وBGP ينقل مساراته، وMPLS ينقل بياناته.
```
/ip vrf add name=cust-one interfaces=ether3
/routing bgp instance add name=bgp1 as=65000 router-id=10.255.255.1
/routing bgp connection add name=to-pe2 instance=bgp1 remote.address=10.255.255.4 local.address=10.255.255.1 local.role=ibgp afi=vpnv4
/routing bgp vpn add name=cust-one instance=bgp1 vrf=cust-one route-distinguisher=65000:1 label-allocation-policy=per-vrf import.route-targets=65000:1 export.route-targets=65000:1 export.redistribute=connected
```
- **RD** يجعل مسار 192.168.1.0/24 للزبون أ مختلفًا عن نفسه عند الزبون ب.
- **RT** يقرر من يستورد المسار. زبونان بنفس RT يصلان إلى بعضهما.
!> خطأ واحد في RT يفتح شبكة زبون على زبون آخر. راجع القيم مع شخص ثان قبل التنفيذ.
## Traffic Engineering باختصار
RSVP-TE يجبر الترافيك على طريق تختاره أنت ويحجز له سعة، بدل أقصر طريق في OSPF. تحتاجه الشبكات الكبيرة. اعرف اسمه وفائدته، وتعلمه عند الحاجة من `/mpls traffic-eng`.
@@ زبونان على شبكتك
أكمل مختبر MPLS:
- الزبون أ عنده VPLS بين R1 وR4. ضع عنوانين من نفس الشبكة على cust-a في الطرفين وافحص ping.
- الزبون ب عنده L3VPN بين R1 وR4، بشبكتين مختلفتين.
- تأكد أن الزبونين لا يصلان إلى بعضهما.
- على R2 ابحث عن مسارات الزبون ب في جدوله.
@= الخدمتان تعملان معًا بلا اختلاط.
@= R2 في الوسط لا يعرف أي مسار للزبائن، وشرحت لماذا يعمل رغم ذلك.
!! أنشئ VPLS باسم a-r3 إلى 10.255.255.3 برقم 65000:10 داخل cust-a وhorizon 1 => /interface vpls add name=a-r3 peer=10.255.255.3 vpls-id=65000:10 bridge=cust-a bridge-horizon=1
!! راقب a-r4 مرة واحدة => /interface vpls monitor a-r4 once
?? زبون يريد نفس الشبكة 192.168.10.0/24 في مدينتين. أي خدمة؟
+ VPLS
- L3VPN
- NAT
= VPLS يمد الطبقة الثانية.
?? ما وظيفة bridge-horizon؟
- يزيد السرعة
+ يمنع الحلقة بين أنفاق VPLS
- يشفّر البيانات
= ما جاء من نفق لا يُرسل إلى نفق آخر بنفس الرقم.
?? مسارات زبون ظهرت عند زبون آخر في L3VPN. أين الخطأ؟
- MTU
- عنوان loopback
+ route-targets
= RT يحدد من يستورد المسارات.

# a-igmp | ‏Multicast وIGMP | 30 | تبث IPTV لمئة شاشة دون أن تغرق الشبكة.
بث تلفزيوني بسرعة 8 ميجا لمئة شاشة يحتاج 800 ميجا إذا أرسلت لكل شاشة وحدها. مع **Multicast** يرسل السيرفر نسخة واحدة، والشبكة تنسخها فقط حيث توجد شاشات.
%% سيرفر البث;نسخة واحدة ~239.1.1.1~ السويتش;ينسخ لمن طلب ~IGMP~ الشاشات;انضمت للمجموعة
## العناوين والانضمام
- المجموعات من `224.0.0.0/4`. والنطاق `239.0.0.0/8` للاستخدام الداخلي، مثل العناوين الخاصة.
- الشاشة ترسل **IGMP Join**: أريد هذه القناة. وعند التبديل ترسل Leave.
## المشكلة: السويتش لا يعرف
بدون إعداد، يعامل السويتش multicast مثل broadcast ويرسله إلى كل المنافذ. النتيجة أن WiFi والطابعات تتوقف. الحل **IGMP Snooping**: السويتش يسمع طلبات الانضمام ويرسل إلى المنافذ المعنية فقط.
```
/interface bridge set bridge igmp-snooping=yes multicast-querier=yes
/interface bridge mdb print
```
**Querier** يسأل كل فترة: من ما زال يشاهد؟ واحد يكفي في الشبكة.
!> Snooping بلا Querier عطل مشهور: إما أن يبقى البث يغرق كل المنافذ، أو تعمل القناة دقائق ثم تتوقف.
## IGMP Proxy: بين شبكتين
Multicast لا يعبر الراوتر وحده. إذا جاءك IPTV من المزود، هذه أبسط طريقة:
```
/routing igmp-proxy interface add interface=ether1 upstream=yes
/routing igmp-proxy interface add interface=bridge
/ip firewall filter add chain=input protocol=igmp in-interface=ether1 action=accept
/ip firewall filter add chain=forward dst-address=224.0.0.0/4 in-interface=ether1 action=accept
```
ضع القاعدتين قبل drop. ويُسمح بواجهة upstream واحدة فقط.
> على WiFi يُرسل multicast بأبطأ سرعة ليصل للجميع. شغّل `multicast-enhance` في إعدادات wifi ليتحول إلى unicast، أو وصّل الشاشات بالكابل.
@@ قناة لمن طلبها فقط
- R1 فيه bridge من ثلاثة منافذ نحو R2 وR3 وجهاز إرسال، أو استخدم R4 للإرسال.
- على R2 انضم إلى مجموعة: `/routing gmp add groups=239.1.1.1 interfaces=ether1`.
- أرسل ping إلى 239.1.1.1 من جهاز الإرسال، وراقب منافذ R1 بـ torch مع snooping وبدونه.
@= بلا snooping يصل البث إلى R3، ومعه لا يصل.
@= المجموعة 239.1.1.1 ظاهرة في mdb.
!! فعّل igmp-snooping مع querier على bridge => /interface bridge set bridge igmp-snooping=yes multicast-querier=yes
!! اجعل ether1 جهة المزود في igmp-proxy => /routing igmp-proxy interface add interface=ether1 upstream=yes
?? 50 شاشة على قناة واحدة بسرعة 8 ميجا. كم يخرج من السيرفر مع Multicast؟
- 400 ميجا
+ 8 ميجا
- 50 ميجا
= نسخة واحدة، والسويتش ينسخها لمن طلب.
?? تركيب IPTV جديد أبطأ الشبكة كلها. ما أول ما تفحصه؟
+ IGMP snooping على السويتشات
- كلمة سر WiFi
- DNS
= البث يصل إلى كل منفذ كأنه broadcast.
?? القناة تعمل نحو 4 دقائق ثم تتوقف. ما السبب المشهور؟
- الاشتراك منتهٍ
- الشاشة قديمة
+ لا يوجد Querier
= السويتش ينسى العضو لأن لا أحد يسأله هل ما زال موجودًا.

# a-pim | ‏PIM-SM: بث عبر عدة راوترات | 30 | توصل البث في شبكة فيها أكثر من راوتر.
IGMP Proxy يكفي راوترًا واحدًا. جامعة فيها عشرة راوترات تحتاج بروتوكول توجيه خاصًا للبث: **PIM-SM**.
## المشكلة والحل
كيف يعرف المشاهد أين السيرفر؟ نتفق على نقطة لقاء اسمها **RP**. السيرفر يخبرها أنه يبث، والمشاهد يسألها.
%% السيرفر ~يسجل~ RP;نقطة اللقاء ~شجرة مشتركة~ راوتر المشاهد ~IGMP~ الشاشة
1. الشاشة ترسل IGMP Join إلى أقرب راوتر.
2. الراوتر يرسل PIM Join نحو RP.
3. البث يصل عبر RP.
4. ثم ينتقل راوتر المشاهد إلى أقصر طريق نحو السيرفر مباشرة.
## RPF: قاعدة منع الحلقة
الراوتر يقبل البث فقط من الواجهة التي يستخدمها هو للوصول إلى المصدر. لذلك يجب أن يكون OSPF سليمًا أولًا. إذا كان مسار الرجوع مختلفًا يُحذف البث بصمت.
## الإعداد
على كل راوتر، مع اختلاف الواجهات:
```
/routing pimsm instance add name=pim1
/routing pimsm interface-template add instance=pim1 interfaces=ether2,ether3
/routing pimsm igmp-interface-template add instance=pim1 interfaces=bridge
/routing pimsm static-rp add address=10.255.255.1 instance=pim1
```
- interface-template للروابط بين الراوترات ونحو المصدر.
- igmp-interface-template للشبكات التي فيها مشاهدون.
- عنوان RP نفسه على كل الراوترات، ويفضل أن يكون loopback لراوتر في الوسط.
في الشبكة الأكبر يوزع **BSR** عنوان RP تلقائيًا بدل الكتابة اليدوية.
## الفحص بالترتيب
```
/routing pimsm neighbor print
/routing pimsm uib-g print
/routing pimsm uib-sg print
```
1. هل الجيران موجودون؟
2. هل المجموعة ظهرت عند راوتر المشاهد؟ هذا `(*,G)`.
3. هل المصدر ظهر؟ هذا `(S,G)`.
!> كثير من برامج البث ترسل بـ TTL=1، فتموت الحزمة عند أول راوتر. إذا كان كل شيء سليمًا ولا صورة، افحص TTL في إعداد السيرفر.
!> PIM غير متوفر على أجهزة SMIPS مثل hAP lite.
@@ بث يعبر راوترين
- R1 وR2 وR3 على خط واحد مع OSPF وعناوين lo، وR2 هو RP.
- فعّل PIM على كل الروابط، وانضم إلى 239.1.1.1 من جهاز خلف R3 باستخدام `/routing gmp`.
- أرسل من خلف R1 ping إلى المجموعة. ارفع TTL بقاعدة mangle: action=change-ttl وnew-ttl=set:16.
- أزل قاعدة TTL وشاهد الفشل.
@= uib-sg على R3 يعرض المصدر والمجموعة.
@= شرحت لماذا فشل الإرسال بلا TTL.
!! أنشئ PIM instance باسم pim1 => /routing pimsm instance add name=pim1
!! عيّن 10.255.255.1 نقطة لقاء للـ instance pim1 => /routing pimsm static-rp add address=10.255.255.1 instance=pim1
?? ما وظيفة RP؟
- تشفير البث
+ نقطة يلتقي عندها المصدر والمشاهد
- توزيع عناوين IP
= بعدها قد ينتقل البث إلى طريق أقصر.
?? البث يصل إلى الراوتر على واجهة غير التي يستخدمها نحو المصدر. ماذا يفعل؟
+ يحذفه بسبب فحص RPF
- يمرره بشكل عادي
- يرسله إلى RP
= القاعدة تمنع الحلقات والتكرار.
?? جيران PIM سليمون والمجموعة ظاهرة، ولا يخرج البث من أول راوتر. ما المشتبه به؟
- كلمة السر
+ TTL=1 من السيرفر
- لون الكابل
= الراوتر ينقص TTL فيصبح صفرًا وتُحذف الحزمة.

# a-gpon | ‏GPON والفايبر إلى البيت | 30 | تفهم شبكة المزود الضوئية وتوصل MikroTik بها.
فايبر منفصل لكل بيت مكلف. في **GPON** يخرج فايبر واحد من المزود ويقسمه **Splitter** بلا كهرباء على 32 أو 64 بيتًا.
%% OLT;عند المزود ~فايبر واحد~ Splitter 1:32;بلا كهرباء ~فايبر لكل بيت~ ONT;في البيت ~Ethernet~ MikroTik
## القطع
- **OLT**: الجهاز الرئيسي عند المزود. يدير كل المشتركين.
- **ONT / ONU**: جهاز البيت. يحول الضوء إلى Ethernet.
- **Splitter**: زجاج يقسم الضوء. لا يتعطل من الكهرباء، لكنه يضعف الإشارة.
السرعة مشتركة: 2.5 جيجا تنزيل و1.25 رفع لكل المشتركين على المنفذ نفسه. والأحدث **XGS-PON** يعطي 10 في الاتجاهين.
## أين يقع MikroTik؟
MikroTik ليس OLT لشبكات GPON. مكانه في ثلاثة مواضع:
- عند المشترك بعد ONT، وهذا الأكثر شيوعًا.
- مع وحدة SFP من نوع ONU داخل الراوتر مباشرة، إذا وافق المزود وسجّل رقمها.
- عند المزود فوق OLT: راوتر PPPoE وRADIUS والتوجيه.
!> وحدة SFP عادية لا تعمل على GPON. ووحدة ONU لا تعمل مع سويتش عادي. تأكد من النوع قبل الشراء.
## Bridge mode
اطلب من المزود تحويل ONT إلى Bridge، فيأخذ راوترك العنوان العام ولا يحصل NAT مرتين. غالبًا تحتاج VLAN من المزود ثم PPPoE:
```
/interface vlan add name=wan-vlan interface=ether1 vlan-id=35
/interface pppoe-client add name=wan interface=wan-vlan user=USER password=PASS add-default-route=yes
```
رقم VLAN يختلف من مزود إلى آخر، والرقم 35 مثال فقط. وأضف الواجهة wan إلى قائمة WAN.
## ميزانية الضوء
القوة تقاس بـ dBm. نقسمها على 32 فنخسر نحو 17 dB، مع خسارة الكابل والوصلات.
| القراءة عند ONT | الحكم |
| بين -10 و-25 | جيد غالبًا |
| أضعف من -27 | حد الخطر، انقطاع متوقع |
| أقوى من -8 | قوي زيادة وقد يضر المستقبل |
مثال: OLT يرسل +3، والـ Splitter يأخذ 17، والكابل والوصلات 3. الناتج 3 ناقص 20 يساوي **-17 dBm**.
> أغلب أعطال الفايبر رأس متسخ أو ثنية حادة. نظف الرأس بالأداة المناسبة قبل أي شيء.
!> لا تنظر أبدًا إلى رأس فايبر موصول. الضوء غير مرئي ويؤذي العين.
@@ مصمم الفايبر
مختبر حساب وتصميم مع محاكاة جهة MikroTik:
- احسب القوة لبيت: إرسال +4، وSplitter خسارته 17، وكابل 5 كيلومتر بخسارة 0.35 لكل كيلومتر، و4 وصلات بخسارة 0.5.
- بيت يقرأ -29 وجاره على نفس Splitter يقرأ -18. أين تبحث؟
- على CHR أنشئ VLAN 35 بين R1 وR2، وPPPoE server على R1 وclient على R2 فوق الـ VLAN.
@= حسابك أعطى -16.75 dBm، وكتبت الخطوات.
@= PPPoE متصل فوق VLAN، والمسار الافتراضي ظهر على R2.
!! أنشئ VLAN 35 باسم wan-vlan على ether1 => /interface vlan add name=wan-vlan interface=ether1 vlan-id=35
?? أين يوضع OLT؟
+ عند المزود
- في بيت المشترك
- داخل الـ Splitter
= جهاز البيت اسمه ONT أو ONU.
?? بيت واحد إشارته ضعيفة وكل جيرانه سليمون. أين العطل غالبًا؟
- في OLT
+ في كابل البيت أو رأسه أو وصلته
- في الفايبر الرئيسي
= لو كان في الجزء المشترك لتأثر الجميع.
?? لماذا نطلب Bridge mode على ONT؟
- لزيادة قوة الضوء
+ ليأخذ راوترك العنوان العام ونتجنب NAT مرتين
- لتشغيل WiFi أسرع
= ويصبح التحكم الكامل في راوترك.
