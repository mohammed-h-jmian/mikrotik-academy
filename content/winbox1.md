# quickset | Quick Set | الإعداد السريع | نافذة واحدة تجمع أهم الإعدادات لتشغيل راوتر جديد خلال دقيقتين. تتغير حقولها حسب الوضع الذي تختاره.
+ Mode | وضع عمل الجهاز | - | cli
الوضع يحدد الحقول التي تراها. **Home AP** راوتر بيت يبث WiFi، و**CPE** جهاز على السطح يستقبل من المزود، و**PTP Bridge** طرف في وصلة بين موقعين، و**WISP AP** برج يخدم مشتركين. القائمة تختلف حسب الجهاز.
? أول تشغيل لراوتر بيت أو محل صغير، قبل أي تعديل يدوي.
! بعد أن تعدّل الإعدادات يدويًا لا ترجع إلى Quick Set. الضغط على Apply فيها قد يعيد كتابة العناوين وNAT التي ضبطتها أنت.
+ Internet | طريقة الاتصال بالمزود | /ip/dhcp-client | addr
تختار كيف يأخذ الراوتر عنوانه من المزود: **Automatic** يعني DHCP، و**Static** تكتب العنوان بيدك، و**PPPoE** تكتب اسم المستخدم وكلمة السر.
? عندما يعطيك المزود ورقة فيها معلومات الاشتراك.
$ /ip dhcp-client print
+ Local Network | الشبكة الداخلية | /ip/address | dhcp
عنوان الراوتر داخل البيت، ومدى DHCP الذي توزعه على الأجهزة. خيار **NAT** هو الذي يجعل كل الأجهزة تخرج بعنوان واحد، فلا تطفئه في راوتر البيت.
? عند تغيير شبكة البيت من 192.168.88.0 إلى رقم آخر.
$ /ip address print
! إذا كان راوتر المزود يستخدم نفس الشبكة 192.168.88.0/24 فلن يعمل الإنترنت. غيّر شبكتك الداخلية.
+ System | كلمة السر والتحديث | /user | secure
من هنا تضع كلمة سر الراوتر وتفحص التحديثات وتعيد ضبط الجهاز. كلمة السر أول شيء تفعله قبل توصيل الإنترنت.
$ /user print

# capsman | CAPsMAN | إدارة نقاط الوصول من مكان واحد | راوتر واحد يدير كل نقاط الوصول (CAPs). هذه القائمة للأجهزة القديمة التي تستخدم حزمة wireless. أجهزة WiFi الجديدة تُدار من قائمة WiFi.
+ Interfaces (CAP Interface) | واجهات البث | /caps-man/interface | capsman
كل راديو في كل نقطة وصول يظهر هنا كواجهة على المدير، مثل cap1. النافذة وزر الإضافة فيها اسمهما CAP Interface. تُنشأ الواجهات تلقائيًا من قواعد Provisioning.
? لترى أي راديو يعمل وعلى أي قناة.
$ /caps-man interface print
! لا تعدّل واجهة ديناميكية (علامة D)، لأن التعديل يضيع عند إعادة الاتصال. عدّل قالب Configuration.
+ Provisioning | قواعد التوزيع التلقائي | /caps-man/provisioning | capsman
عندما تتصل نقطة وصول جديدة يقرأ المدير هذه القواعد من الأعلى إلى الأسفل، ويعطيها القالب المناسب. **master-configuration** للشبكة الأساسية، و**slave-configurations** للشبكات الإضافية مثل شبكة الضيوف.
? عند إضافة نقاط وصول كثيرة دون ضبط كل واحدة.
$ /caps-man provisioning add action=create-dynamic-enabled master-configuration=office
! القاعدة تُطبق وقت الاتصال فقط. بعد تعديلها اضغط Provision من تبويب Radio أو Remote CAP.
+ Configuration | قالب الإعدادات | /caps-man/configuration | capsman
القالب الذي يجمع كل شيء: الاسم (SSID) والدولة والقناة والحماية ومسار البيانات. تعدّله مرة فيتغير على كل النقاط.
$ /caps-man configuration add name=office ssid=Office security=office-sec datapath=office-dp channel=ch1
! اختر دولتك الحقيقية في حقل Country، لأنها تحدد القنوات والطاقة المسموحة قانونيًا.
+ Channel | الترددات والقنوات | /caps-man/channel | wifi
قوالب للقنوات: التردد والعرض وطاقة البث. تنشئ قالبًا لكل قناة ثم توزعها حتى لا تتداخل النقاط المتجاورة.
? في 2.4GHz استخدم 1 و6 و11 فقط، أي 2412 و2437 و2462.
$ /caps-man channel add name=ch1 frequency=2412 control-channel-width=20mhz band=2ghz-g/n
! عرض 40 في 2.4GHz داخل مبنى مزدحم يضر أكثر مما ينفع.
+ Datapath | مسار بيانات العملاء | /caps-man/datapath | capsman
يحدد أين تذهب بيانات العميل. إما أن تمر كلها إلى المدير، أو تخرج من كابل نقطة الوصول مباشرة وهذا هو **local-forwarding**.
? فعّل local-forwarding عندما تكون السرعة أهم من مرور كل البيانات على المدير.
$ /caps-man datapath add name=office-dp bridge=bridge local-forwarding=yes
! مع local-forwarding وVLAN يجب أن يسمح منفذ السويتش بهذه الـ VLAN على كابل نقطة الوصول.
+ Security | التشفير وكلمة المرور | /caps-man/security | wifi
قالب الحماية: نوع التوثيق وكلمة سر WiFi. استخدم WPA2 مع aes-ccm. اسم التبويب في WinBox هو Security Cfg.
$ /caps-man security add name=office-sec authentication-types=wpa2-psk encryption=aes-ccm passphrase="CHANGE-ME-NOW"
! لا تستخدم tkip ولا WPA الأول. حمايتهما ضعيفة وتخفضان السرعة.
+ Access List | السماح والمنع | /caps-man/access-list | capsman
قواعد تُفحص عند اتصال كل جهاز، حسب عنوان MAC أو قوة الإشارة أو الوقت. أول قاعدة مطابقة هي التي تُنفّذ.
? لمنع جهاز، أو لرفض من إشارته ضعيفة حتى ينتقل إلى نقطة أقرب.
$ /caps-man access-list add signal-range=-120..-85 action=reject comment="weak clients"
! الهواتف الحديثة تغيّر عنوان MAC، فلا تعتمد عليه وحده للحماية.
+ Rates | سرعات البث | /caps-man/rates | wifi
السرعات التي تقبلها النقطة. حذف السرعات القديمة البطيئة يمنع جهازًا واحدًا من إبطاء الجميع.
$ /caps-man rates add name=no-b basic=12Mbps supported=12Mbps,18Mbps,24Mbps,36Mbps,48Mbps,54Mbps
! أجهزة قديمة جدًا مثل بعض قارئات الباركود لا تتصل بعد إلغاء سرعات 802.11b. جرّب قبل التعميم.
+ Remote CAP | نقاط الوصول المسجلة | /caps-man/remote-cap | capsman
قائمة نقاط الوصول المتصلة بالمدير الآن: اسمها وعنوانها وموديلها وإصدارها. الحالة السليمة هي **Run**.
? أول مكان تنظر إليه إذا قال أحدهم إن WiFi في طابق معين لا يعمل.
$ /caps-man remote-cap print
+ Radio | الراديوهات | /caps-man/radio | capsman
كل بطاقة لاسلكية داخل نقاط الوصول. نقطة ثنائية التردد تظهر براديوهين. ومن هنا تعيد تطبيق القواعد بزر Provision.
$ /caps-man radio print
+ Registration Table | العملاء المتصلون | /caps-man/registration-table | capsman
الهواتف واللابتوبات المتصلة، مع إشارتها وسرعتها والنقطة التي تخدمها.
? لتعرف هل المشكلة ضعف إشارة. أفضل من -65 ممتاز، وأسوأ من -80 ضعيف.
$ /caps-man registration-table print
+ Manager | تشغيل المدير والشهادات | /caps-man/manager | capsman
الزر الموجود في تبويب Interfaces. منه تشغّل المدير وتختار الشهادات وسياسة ترقية نقاط الوصول.
$ /caps-man manager set enabled=yes
$ /caps-man manager interface print
! لا تترك المدير يستقبل اتصالات من منفذ الإنترنت. حدد الواجهات المسموحة من نافذة Manager Interfaces.

# interfaces | Interfaces | كل المنافذ والأنفاق | أي شيء تمر منه البيانات هو واجهة: منفذ كابل أو WiFi أو VLAN أو نفق VPN. الحرف R بجانبها يعني أنها تعمل الآن.
+ Interface | كل الواجهات | /interface | bridge0
القائمة الكاملة، ومعها سرعة الإرسال (Tx) والاستقبال (Rx) الحية. من زر + تضيف أي نوع من الواجهات الافتراضية.
? لتعرف بسرعة أي منفذ يعمل وأي منفذ عليه ضغط.
$ /interface print stats
$ /interface monitor-traffic ether1
! اكتب Comment لكل منفذ، مثل WAN-1. بعد سنة لن تتذكر أين يذهب ether7.
+ Ethernet | المنافذ السلكية | /interface/ethernet | n-cab
إعدادات الكابل نفسه: التفاوض على السرعة وMTU وPoE، وكذلك **Loop Protect** الذي يغلق المنفذ إذا رجعت إليه حزمه، أي إذا وُجدت حلقة.
? إذا كان الإنترنت أبطأ من المتوقع افحص سرعة المنفذ أولًا.
$ /interface ethernet monitor ether1 once
$ /interface ethernet set ether5 loop-protect=on
! منفذ جيجا يعمل على 100Mbps يعني غالبًا كابلًا فيه زوج مقطوع. لا تثبّت السرعة يدويًا، بل غيّر الكابل.
+ VLAN | الشبكات الوهمية | /interface/vlan | inter
واجهة لها رقم VLAN، تضع عليها عنوان IP حتى يكون الراوتر بوابة لتلك الشبكة.
$ /interface vlan add name=vlan20 vlan-id=20 interface=bridge
$ /ip address add address=192.168.20.1/24 interface=vlan20
! إذا كان المنفذ داخل Bridge فضع واجهة VLAN على الـ Bridge وليس على المنفذ.
+ VXLAN | مد الشبكة فوق IP | /interface/vxlan | a-l2vpn
ينقل شبكة طبقة ثانية كاملة فوق شبكة IP عادية. الرقم **VNI** يميّز الشبكة مثل رقم VLAN، لكن بمدى أكبر بكثير. تكتب عنوان الطرف الآخر في VTEPs.
? في مراكز البيانات، أو لربط موقعين على شبكة واحدة مع أجهزة من شركات أخرى.
$ /interface vxlan add name=vx100 vni=100 port=4789
$ /interface vxlan vteps add interface=vx100 remote-ip=10.0.0.2
! لا يشفّر البيانات. لا تمرره عبر الإنترنت إلا داخل VPN.
+ Bonding | دمج عدة كابلات | /interface/bonding | bond
يجعل كابلين أو أكثر واجهة واحدة، فتزيد السعة ويبقى الاتصال إذا انقطع كابل. الوضع **802.3ad** هو LACP المعروف في معظم السويتشات المُدارة.
$ /interface bonding add name=bond1 slaves=ether1,ether2 mode=802.3ad transmit-hash-policy=layer-2-and-3
! كابلان بسرعة 1G لا يعطيان تحميلًا واحدًا بسرعة 2G. كل اتصال يسير في كابل واحد، والفائدة تظهر مع عدة أجهزة.
+ EoIP Tunnel | كابل شبكة وهمي | /interface/eoip | a-l2vpn
نفق خاص بـ MikroTik ينقل إطارات Ethernet فوق IP، كأن كابلًا طويلًا يربط الموقعين. رقم **tunnel-id** يجب أن يتطابق في الطرفين.
$ /interface eoip add name=eoip-br2 remote-address=203.0.113.2 tunnel-id=10
! إذا أضفته إلى Bridge في الجهتين فسيعبر معه DHCP والبث والحلقات. استخدم التوجيه العادي إن لم تحتج إلى طبقة ثانية.
+ IP Tunnel | نفق IP بسيط | /interface/ipip | s2s
نفق IPIP: أخف الأنفاق. ينقل IPv4 داخل IPv4. وللنقل فوق IPv6 يوجد نوع منفصل اسمه IPIPv6.
? بين راوترين لكل منهما عنوان عام ثابت، وتريد أقل زيادة على الحزمة.
$ /interface ipip add name=ipip-br2 remote-address=203.0.113.2 ipsec-secret="CHANGE-ME-NOW" allow-fast-path=no
! بدون ipsec-secret لا يوجد تشفير. ومع IPsec يجب أن يكون allow-fast-path=no.
+ GRE Tunnel | نفق معياري | /interface/gre | s2s
مثل IPIP لكنه يعمل مع Cisco وغيرها، وينقل أكثر من بروتوكول، ويمر فيه OSPF بسهولة.
$ /interface gre add name=gre-br2 remote-address=203.0.113.2
$ /ip address add address=10.255.0.1/30 interface=gre-br2
! النفق يصغّر حجم الحزمة المتاح. اترك clamp-tcp-mss=yes حتى لا تتوقف بعض المواقع عن الفتح.
+ GRE6 Tunnel | نفق GRE فوق IPv6 | /interface/gre6 | a-v6
نفس GRE، لكن طرفي النفق عناوين IPv6.
? عندما يعطيك المزود IPv6 عامًا، بينما IPv4 خلف CGNAT.
$ /interface gre6 add name=gre6-br2 local-address=2001:db8:1::1 remote-address=2001:db8:2::1
+ 6to4 Tunnel | نقل IPv6 فوق IPv4 | /interface/6to4 | a-v6
يغلّف حزم IPv6 داخل IPv4. يستخدم اليوم مع خدمات الأنفاق التي تعطيك IPv6 إذا كان مزودك لا يدعمه.
$ /interface 6to4 add name=sit1 local-address=198.51.100.2 remote-address=203.0.113.9
! هو حل مؤقت. إذا وفر المزود IPv6 أصليًا فاستخدمه بدل النفق.
+ VRRP | راوتر احتياطي بنفس البوابة | /interface/vrrp | ha
راوتران يتشاركان عنوان بوابة واحدًا. الأعلى **priority** هو العامل، وإذا مات يستلم الثاني خلال ثوانٍ.
$ /interface vrrp add name=vrrp1 interface=bridge vrid=10 priority=200
$ /ip address add address=192.168.88.1/32 interface=vrrp1
! يجب أن يتطابق vrid في الجهازين، وأن يكون لكل راوتر عنوان حقيقي مختلف على نفس الواجهة.
+ WireGuard | VPN الحديث | /interface/wireguard | wg
نفق سريع وبسيط. لكل طرف مفتاح خاص يبقى عنده ومفتاح عام يعطيه للآخر. في نافذة **Peers** تضيف كل جهاز بعيد.
$ /interface wireguard add name=wg1 listen-port=13231
$ /interface wireguard peers add interface=wg1 name=phone public-key="PHONE-PUBLIC-KEY" allowed-address=10.10.10.2/32
! النفق لا يعطي خطأ إذا كان المفتاح غلطًا، بل يصمت. راقب **last-handshake**: إذا بقي فارغًا فالمشكلة في المفتاح أو العنوان أو الجدار الناري.
+ VETH | واجهة للحاويات | /interface/veth | a-cont
كابل وهمي بين الراوتر وحاوية (Container) تعمل داخله. تعطيه عنوانًا وبوابة ثم تختاره عند إنشاء الحاوية.
$ /interface veth add name=veth1 address=172.17.0.2/24 gateway=172.17.0.1
! ضع العنوان 172.17.0.1 على الراوتر نفسه، وإلا فلن تصل الحاوية إلى أي مكان.
+ Interface List | مجموعات المنافذ | /interface/list | filter
اسم يجمع عدة منافذ مثل LAN وWAN. تكتب قواعد الجدار الناري على الاسم، فإذا أضفت خط إنترنت جديدًا يكفي أن تضيفه للقائمة.
$ /interface list add name=WAN
$ /interface list member add list=WAN interface=ether1
! خط PPPoE واجهة مستقلة. أضف pppoe-out1 إلى WAN، وليس المنفذ الفيزيائي وحده.
+ Detect Internet | كشف الإنترنت تلقائيًا | /interface/detect-internet | failover
يفحص المنافذ ويصنف كل واحد: LAN أو WAN أو Internet، ويضيفه للقائمة المناسبة.
? لمعرفة سريعة أي منفذ وراءه إنترنت. في معظم الشبكات اتركه مطفأً.
$ /interface detect-internet set detect-interface-list=none
! قد يضيف DHCP client على منافذ لا تتوقعها. لا تشغّله على كل المنافذ في شبكة عمل.

# wireless | Wireless / WiFi | اللاسلكي | هناك قائمتان. Wireless للأجهزة القديمة، وWiFi لأجهزة WiFi 6 والأجهزة التي تستخدم الحزمة الجديدة. اسم القائمة عندك يعتمد على الحزمة المثبتة.
= القائمة الجديدة WiFi
+ WiFi | المنافذ اللاسلكية | /interface/wifi | wifi
كل راديو في الجهاز يظهر كواجهة، مثل wifi1 وwifi2. تضبط الاسم والدولة والحماية إما هنا مباشرة أو من قوالب.
$ /interface wifi print
$ /interface wifi set wifi1 configuration.mode=ap configuration.ssid=Home security.authentication-types=wpa2-psk,wpa3-psk security.passphrase="CHANGE-ME-NOW" disabled=no
! إذا لم يظهر البث فتأكد أن الواجهة ليست معطلة، وأن الدولة مختارة، وانتظر دقيقة إذا كانت القناة تحتاج فحص رادار.
+ Registration | المتصلون وجودة الإشارة | /interface/wifi/registration-table | wifi
كل عميل متصل الآن، وإشارته وسرعة إرساله واستقباله ومدة اتصاله.
? عندما يشتكي شخص من بطء WiFi، ابدأ من إشارته هنا.
$ /interface wifi registration-table print
! سرعة الربط الظاهرة ليست السرعة الفعلية. توقع نصفها تقريبًا.
+ Access List | السماح والمنع | /interface/wifi/access-list | wifi
قواعد حسب MAC أو الإشارة أو الوقت أو اسم الشبكة. ويمكنها إعطاء جهاز معين كلمة سر خاصة أو VLAN خاصة.
$ /interface wifi access-list add signal-range=-120..-85 action=reject
$ /interface wifi access-list add action=accept
! القواعد تُقرأ بالترتيب. قاعدة قبول عامة في الأعلى تلغي كل ما بعدها.
+ Configuration وSecurity وChannel وDatapath | قوالب الإعدادات | /interface/wifi/configuration | wifi
نفس فكرة قوالب CAPsMAN: تكتب الإعداد مرة وتستخدمه على عدة راديوهات. **Security** لكلمة السر، و**Channel** للتردد، و**Datapath** للـ Bridge والـ VLAN.
$ /interface wifi security add name=sec1 authentication-types=wpa2-psk,wpa3-psk passphrase="CHANGE-ME-NOW"
$ /interface wifi configuration add name=cfg1 ssid=Home security=sec1
$ /interface wifi set wifi1 configuration=cfg1
! القيمة المكتوبة على الواجهة نفسها أقوى من القالب. إذا لم يتأثر الراديو بالقالب فابحث عن قيمة مكتوبة يدويًا.
+ CAPsMAN وProvisioning | الإدارة المركزية الجديدة | /interface/wifi/capsman | capsman
مدير نقاط الوصول لأجهزة WiFi الجديدة. الراوتر المدير يفعّل CAPsMAN، ونقطة الوصول تفعّل **CAP**.
$ /interface wifi capsman set enabled=yes interfaces=bridge
$ /interface wifi provisioning add action=create-dynamic-enabled master-configuration=cfg1
$ /interface wifi cap set enabled=yes discovery-interfaces=bridge
! السطر الأخير يُكتب على نقطة الوصول وليس على المدير. المدير الجديد لا يدير أجهزة الحزمة القديمة، ولا العكس.
= القائمة القديمة Wireless
+ WiFi Interfaces | المنافذ في الحزمة القديمة | /interface/wireless | wifi
الواجهات wlan1 وwlan2. الحقل **mode** يحدد الدور: ap-bridge يبث، وstation-bridge يستقبل من MikroTik آخر.
$ /interface wireless set wlan1 mode=ap-bridge ssid=Home frequency=auto disabled=no
! الوضع station العادي لا يدخل في Bridge بشكل سليم. بين جهازي MikroTik استخدم station-bridge.
+ Connect List | الشبكات التي يتصل بها الجهاز | /interface/wireless/connect-list | ptp
عندما يكون الجهاز مستقبلًا (Station)، تحدد له بأي نقطة يتصل وبأيها لا يتصل.
? على برج فيه عدة قطاعات بنفس الاسم، لتثبيت المشترك على قطاع معين.
$ /interface wireless connect-list add interface=wlan1 ssid=Tower1 signal-range=-75..120 security-profile=default connect=yes
! هذه القائمة لاختيار من يتصل به هذا الجهاز. لمنع العملاء على نقطة البث استخدم Access List.
+ Security Profiles | كلمات المرور والتشفير | /interface/wireless/security-profiles | wifi
تنشئ بروفايل فيه كلمة السر ثم تختاره على الواجهة. البروفايل الأصلي default يبدأ بلا تشفير.
$ /interface wireless security-profiles add name=home mode=dynamic-keys authentication-types=wpa2-psk wpa2-pre-shared-key="CHANGE-ME-NOW"
$ /interface wireless set wlan1 security-profile=home
! إنشاء البروفايل وحده لا يحمي شيئًا. يجب أن تختاره على wlan.
+ Channels | القنوات المسموحة | /interface/wireless/channels | ptp
قائمة ترددات تصنعها بنفسك، ثم تستخدم اسمها في scan-list حتى يبحث الجهاز فيها فقط.
? في الوصلات الخارجية، لتسريع البحث وتجنب ترددات مشوشة.
$ /interface wireless channels add list=clean name=c1 frequency=5500 width=20 band=5ghz-a/n
+ Nstreme وNv2 | بروتوكولات MikroTik اللاسلكية | /interface/wireless/nstreme | ptp
بروتوكولات خاصة بالوصلات الخارجية. **Nv2** يعطي كل مشترك دورًا محددًا في الكلام فلا يتصادمون، وهو الأفضل للأبراج. **Nstreme** أقدم منه.
? وصلات بعيدة أو برج عليه مشتركون كثيرون، وكل الأجهزة MikroTik.
$ /interface wireless set wlan1 wireless-protocol=nv2
! الهواتف واللابتوبات لا تتصل بشبكة تعمل بـ Nv2، ولا LiteBeam من Ubiquiti. وتختاره من حقل Wireless Protocol في الواجهة نفسها.

# bridge | Bridge | الجسر أو السويتش الداخلي | يجمع عدة منافذ كأنها سويتش واحد. معظم الشبكات تحتاج Bridge واحدًا فقط، وتفصل بين الشبكات بـ VLAN.
+ Bridge | إنشاء الجسر | /interface/bridge | bridge0
تنشئ الجسر وتختار بروتوكول منع الحلقات، والأفضل **RSTP**. عنوان IP يوضع على الجسر وليس على المنافذ التي بداخله.
$ /interface bridge add name=bridge protocol-mode=rstp
! في معظم الأجهزة جسر واحد فقط يعمل بسرعة العتاد. الجسر الثاني قد يمر على المعالج ويبطئ.
+ Ports | منافذ الجسر | /interface/bridge/port | bridge0
تضيف المنافذ التي ستصبح في نفس الشبكة. **pvid** هو رقم VLAN للجهاز العادي على هذا المنفذ، و**edge** للمنافذ التي عليها أجهزة نهائية، والحرف **H** يعني أن الشريحة هي التي تنقل البيانات.
$ /interface bridge port add bridge=bridge interface=ether2
$ /interface bridge port set [find interface=ether2] edge=yes bpdu-guard=yes
! لا تضف منفذ الإنترنت إلى الجسر. ستخلط شبكتك بشبكة المزود.
+ VLANs | توزيع VLAN | /interface/bridge/vlan | vlan1
جدول يقول: هذه الـ VLAN تخرج بعلامة (tagged) من هنا، وبدون علامة (untagged) من هناك. يعمل فقط عندما تفعّل vlan-filtering على الجسر.
$ /interface bridge vlan add bridge=bridge vlan-ids=20 tagged=bridge,ether1 untagged=ether3
$ /interface bridge set bridge vlan-filtering=yes
! اكتب الجدول أولًا، ثم فعّل vlan-filtering داخل Safe Mode. وإذا نسيت إضافة الجسر نفسه إلى tagged فلن تصل الـ VLAN إلى الراوتر.
+ MST | أشجار MSTP | /interface/bridge/msti | a-mstp
اسم التبويب في WinBox هو MSTIs. منع الحلقات نفسه يأتي من protocol-mode على الجسر، وهنا تنشئ مجموعات VLAN وتعطي كل مجموعة شجرة خاصة، فتستخدم كل الروابط.
$ /interface bridge msti add bridge=bridge identifier=1 vlan-mapping=10,20 priority=0x1000
! لا تحتاجها إلا إذا كان لديك عدة سويتشات وروابط احتياطية. RSTP يكفي معظم الشبكات.
+ Hosts | جدول عناوين MAC | /interface/bridge/host | l2
كل عنوان MAC تعلمه الجسر، وعلى أي منفذ. هذه ذاكرة السويتش.
? لتعرف على أي منفذ يجلس جهاز معين.
$ /interface bridge host print where mac-address=AA:BB:CC:DD:EE:FF
! إذا قفز نفس العنوان بين منفذين باستمرار فغالبًا توجد حلقة في الشبكة.
+ MDB | جدول مجموعات البث | /interface/bridge/mdb | a-igmp
يعرض أي منفذ طلب أي مجموعة Multicast، فيذهب بث IPTV إلى من طلبه فقط. يمتلئ عندما تفعّل igmp-snooping.
$ /interface bridge set bridge igmp-snooping=yes
$ /interface bridge mdb print
! يجب أن يوجد جهاز يرسل أسئلة IGMP (Querier)، وإلا يتوقف البث بعد دقائق.
+ Filters | جدار ناري للطبقة الثانية | /interface/bridge/filter | l2
يفلتر الإطارات حسب MAC أو نوعها، قبل أن تصل إلى جدار IP الناري.
? لمنع خادم DHCP دخيل، أو لعزل منافذ معينة.
$ /interface bridge filter add chain=forward in-interface=ether5 mac-protocol=ip ip-protocol=udp src-port=67 action=drop
! القاعدة لا ترى الحزم التي تنقلها الشريحة (H). وتمرير الحزم على المعالج بدلها يخفض السرعة.
+ NAT | تبديل عناوين MAC | /interface/bridge/nat | l2
يغيّر عنوان MAC المصدر أو الوجهة، أو يرد على ARP بدل جهاز آخر. نادر الاستخدام.
? مع جهاز استقبال لاسلكي يقبل عنوان MAC واحدًا فقط.
$ /interface bridge nat add chain=srcnat out-interface=wlan1 action=src-nat to-src-mac-address=AA:BB:CC:00:11:22
! ليس له علاقة بـ NAT الإنترنت. ذاك موجود في IP ثم Firewall ثم NAT.
+ Settings | إعدادات عامة | /interface/bridge/settings | flow
أهمها **use-ip-firewall**: يجعل الحزم بين منافذ نفس الجسر تمر على جدار IP الناري.
? عندما تريد تحديد سرعة أو فلترة أجهزة داخل نفس الشبكة.
$ /interface bridge settings print
! تفعيله يرفع استهلاك المعالج كثيرًا. فكّر أولًا بفصل الأجهزة في VLAN.

# ppp | PPP | حسابات المشتركين والاتصالات النفقية | هنا تُدار اتصالات PPPoE وPPTP وL2TP وSSTP وOpenVPN، وكلها تستخدم نفس الحسابات ونفس البروفايلات.
+ Interface | اتصالات PPP | /interface/pppoe-client | addr
تظهر هنا الاتصالات الثابتة والديناميكية، وتضيف منها عميلًا أو خادمًا. أزرار L2TP Server وغيرها موجودة في نفس الشاشة.
? لإدخال اشتراك PPPoE الذي أعطاك إياه المزود.
$ /interface pppoe-client add name=pppoe-out1 interface=ether1 user=myuser password="CHANGE-ME" add-default-route=yes use-peer-dns=yes disabled=no
! لا تستخدم PPTP لأي شيء مهم، فتشفيره مكسور منذ سنوات.
+ PPPoE Servers | خادم المشتركين | /interface/pppoe-server/server | pppoe
يستقبل اتصالات المشتركين على منفذ أو VLAN معينة. فعّل **one-session-per-host** حتى لا يفتح نفس الجهاز جلستين.
$ /interface pppoe-server server add service-name=isp interface=vlan100 default-profile=10M one-session-per-host=yes disabled=no
! لا تشغّل DHCP على منفذ المشتركين نفسه، وإلا دخلوا بلا حساب.
+ Secrets | حسابات المستخدمين | /ppp/secret | pppoe
اسم المستخدم وكلمة السر والبروفايل. ويمكن تثبيت IP لمشترك معين من remote-address.
$ /ppp secret add name=ahmad password="CHANGE-ME" service=pppoe profile=10M
! حدد **service** لكل حساب. حساب PPPoE بقيمة any يستطيع الدخول أيضًا عبر VPN.
+ Profiles | الباقات | /ppp/profile | pppoe
قالب مشترك للحسابات: السرعة وPool العناوين وDNS. تغيير البروفايل يصل إلى المشترك بعد إعادة اتصاله.
$ /ppp profile add name=10M local-address=10.0.0.1 remote-address=pppoe-pool rate-limit=5M/10M only-one=yes dns-server=10.0.0.1
! ترتيب rate-limit هو رفع المشترك ثم تنزيله. كتابة 10M/5M تعطيه تنزيل 5 فقط.
+ Active Connections | المتصلون الآن | /ppp/active | pppoe
من متصل، ومنذ متى، وبأي عنوان. حذف السطر يقطع الجلسة، فيعود المشترك بإعداداته الجديدة. أما الاستهلاك فتراه في واجهة المشترك أو في Queue.
$ /ppp active print
$ /ppp active remove [find name=ahmad]
! المتصل عبر RADIUS يظهر بالحرف R، وحسابه ليس في Secrets.

# switch | Switch | شريحة السويتش | إعدادات تنفذها الشريحة بدل المعالج، لذلك هي سريعة جدًا. التبويبات تختلف حسب نوع الشريحة في جهازك.
+ Switch | الشريحة نفسها | /interface/ethernet/switch | a-offload
اسم الشريحة ونوعها، وإعداد نسخ الترافيك (Mirror)، وتفعيل L3HW في الأجهزة التي تدعمه.
? أول شيء تفحصه لتعرف ما الذي يستطيع جهازك فعله بسرعة العتاد.
$ /interface ethernet switch print
! جهازان من نفس العائلة قد تختلف شريحتهما. ابحث عن اسم الشريحة وليس عن اسم الجهاز.
+ Port | إعدادات منافذ الشريحة | /interface/ethernet/switch/port | a-offload
في الشرائح الصغيرة تحدد كيف يتعامل كل منفذ مع علامة VLAN. وفي CRS3xx وما بعدها تجد منها إعدادات L3HW والنسخ.
$ /interface ethernet switch port print
+ VLAN | جدول VLAN في الشريحة | /interface/ethernet/switch/vlan | a-offload
أي المنافذ تنتمي لأي VLAN على مستوى الشريحة. هذه الطريقة للأجهزة الصغيرة وCRS1xx وCRS2xx.
$ /interface ethernet switch vlan print
! لا تخلطها مع Bridge VLAN Filtering على نفس الجهاز. في CRS3xx والأجهزة الحديثة اضبط VLAN من الجسر فقط.
+ Rule | قواعد بسرعة الأسلاك | /interface/ethernet/switch/rule | a-offload
جدار ناري بسيط تنفذه الشريحة (ACL): منع أو تحويل أو نسخ حسب المنفذ أو العنوان أو البروتوكول.
? لمنع ترافيك كثيف دون أن يتعب المعالج. ترك new-dst-ports فارغًا يعني الإسقاط.
$ /interface ethernet switch rule add switch=switch1 ports=ether5 mac-protocol=ip protocol=udp src-port=67 new-dst-ports=""
! القواعد هنا لا تتذكر الاتصالات. إذا منعت اتجاهًا فلا يوجد Established يسمح بالرد.
+ Host | جدول MAC في الشريحة | /interface/ethernet/switch/host | l2
عناوين MAC التي تعرفها الشريحة. ويمكن في بعض الشرائح إضافة إدخال ثابت لمنع عنوان أو تحويله.
$ /interface ethernet switch host print
+ Settings | إعدادات عامة | /interface/ethernet/switch/l3hw-settings | a-offload
إعدادات تختلف حسب الشريحة. في الأجهزة التي توجّه بالعتاد تجد إعدادات L3HW.
$ /interface ethernet switch l3hw-settings print
! هذه القائمة لا تظهر في الأجهزة التي لا تدعم التوجيه بالعتاد.

# mesh | Mesh | شبكة نقاط متشابكة | بروتوكول HWMP+ من MikroTik، تجد فيه النقاط أفضل طريق بينها لاسلكيًا أو سلكيًا. قديم ونادر اليوم، لكن اعرفه.
+ Mesh | إنشاء الواجهة | /interface/mesh | wifi
تنشئ واجهة mesh مثلما تنشئ Bridge، ثم تضع العنوان عليها. النقطة المتصلة بالإنترنت تُسمى **Portal**.
? عندما لا يصل كابل إلى كل النقاط، وكلها أجهزة MikroTik قديمة.
$ /interface mesh add name=mesh1 mesh-portal=yes
! ليست نفس Mesh التي تراها في علب أجهزة المنازل، ولن تتفاهم معها.
+ Ports | منافذ الـ Mesh | /interface/mesh/port | wifi
تضيف الواجهات اللاسلكية والسلكية المشاركة. **path-cost** يجعل طريقًا مفضلًا على آخر، والأقل هو الأفضل.
$ /interface mesh port add interface=wlan1 mesh=mesh1
! لا تضع نفس الواجهة في Bridge وفي Mesh معًا.
+ FDB | جدول الوجهات | /interface/mesh/fdb | l2
أي عنوان MAC يوجد خلف أي نقطة، وما كلفة الطريق إليه.
? لتعرف من أي طريق تصل البيانات إلى جهاز معين.
$ /interface mesh fdb print
