# ipv6 | IPv6 | العناوين الجديدة | نفس أفكار قائمة IP، لكن بعناوين أطول وبدون حاجة إلى NAT في معظم الحالات. كل جهاز يأخذ عنوانًا عامًا، لذلك الجدار الناري هنا ضروري.
+ Addresses | عناوين IPv6 | /ipv6/address | a-v6
تضع عنوانًا على كل شبكة داخلية، وغالبًا يأخذه الراوتر من Pool المزود. **advertise=yes** يخبر الأجهزة بالشبكة فتصنع عناوينها وحدها.
$ /ipv6 address add address=::1/64 from-pool=isp6 interface=bridge advertise=yes
! الشبكة الداخلية حجمها /64 دائمًا. حجم آخر يعطل التوزيع التلقائي.
+ DHCP Client | أخذ Prefix من المزود | /ipv6/dhcp-client | a-v6
يطلب من المزود **prefix**، أي مجموعة شبكات كاملة، ويضعها في Pool تقسم منه على شبكاتك.
$ /ipv6 dhcp-client add interface=pppoe-out1 request=prefix pool-name=isp6 pool-prefix-length=64 add-default-route=yes
! إذا كان اتصالك PPPoE فاختر واجهة PPPoE وليس ether1.
+ DHCP Relay | تمرير طلبات DHCPv6 | /ipv6/dhcp-relay | a-v6
يسلم طلبات شبكة إلى خادم DHCPv6 في شبكة أخرى، ويحفظ المسارات للـ Prefix الموزعة.
? عند مزود لديه خادم مركزي وراوترات توزيع كثيرة.
$ /ipv6 dhcp-relay add name=relay6 interface=vlan100 dhcp-server=2001:db8::5
= DHCP Server
+ Server | توزيع Prefix على المشتركين | /ipv6/dhcp-server | a-v6
يعطي راوتر المشترك شبكة كاملة، وليس عنوانًا واحدًا. لبيت أو مكتب صغير يكفي الإعلان من ND.
$ /ipv6 dhcp-server add name=dhcp6 interface=vlan100 prefix-pool=customers6
! معظم هواتف Android لا تأخذ عنوانًا من DHCPv6. اترك advertise مفعلًا على الشبكات العادية.
+ Bindings | من أخذ ماذا | /ipv6/dhcp-server/binding | a-v6
مثل Leases، لكن المشترك يُعرف برقم DUID بدل MAC. يمكنك تثبيت Prefix لمشترك وتحديد سرعته.
$ /ipv6 dhcp-server binding print
+ Options | معلومات إضافية | /ipv6/dhcp-server/option | a-v6
خيارات مرقمة تُرسل للعملاء. الأرقام هنا مختلفة عن أرقام DHCP القديم.
$ /ipv6 dhcp-server option print
! لا تنسخ أرقام خيارات IPv4 إلى هنا، فلكل منهما قائمة مستقلة.
= Firewall
+ Filter Rules | حماية الأجهزة | /ipv6/firewall/filter | a-v6fw
أجهزتك هنا مكشوفة بعناوين عامة، ولا يوجد NAT يخفيها. اقبل الردود، وامنع كل اتصال جديد يبدأ من الإنترنت.
$ /ipv6 firewall filter add chain=forward connection-state=established,related action=accept
$ /ipv6 firewall filter add chain=forward protocol=icmpv6 action=accept
$ /ipv6 firewall filter add chain=forward in-interface-list=!LAN action=drop
! لا تمنع ICMPv6 كله. بدونه تتعطل أشياء أساسية مثل اكتشاف الجيران وحجم الحزمة.
+ Mangle | وضع علامات | /ipv6/firewall/mangle | a-v6fw
نفس فكرة Mangle في IPv4: علامات للـ Queue أو لاختيار المسار.
$ /ipv6 firewall mangle print
! قواعد IPv4 لا تنطبق على IPv6. إذا وضعت علامة على ترافيك فاكتبها في القائمتين.
+ Raw | منع مبكر | /ipv6/firewall/raw | a-v6fw
إسقاط الحزم قبل تتبع الاتصال، بأقل كلفة.
$ /ipv6 firewall raw add chain=prerouting src-address-list=bad6 action=drop
+ Address Lists | قوائم عناوين | /ipv6/firewall/address-list | a-v6fw
قوائم مستقلة عن قوائم IPv4 حتى لو كان الاسم نفسه.
$ /ipv6 firewall address-list add list=bad6 address=2001:db8:bad::/48
+ Connections | الاتصالات الجارية | /ipv6/firewall/connection | a-v6fw
كل اتصال IPv6 يمر من الراوتر الآن وحالته.
? لتعرف هل أجهزتك تستخدم IPv6 فعلًا.
$ /ipv6 firewall connection print
= باقي القوائم
+ ND | إعلان الراوتر للشبكة | /ipv6/nd | a-v6
الراوتر يعلن كل فترة: أنا البوابة، وهذه هي الشبكة، وهذا DNS. من هذا الإعلان تصنع الأجهزة عناوينها.
$ /ipv6 nd set [find default=yes] advertise-dns=yes
! إذا أخذت الأجهزة عناوين ولم تجد DNS فافحص advertise-dns، وأن الراوتر يقبل طلبات DNS من LAN.
+ Neighbors | الأجهزة المجاورة | /ipv6/neighbor | a-v6
بديل جدول ARP في IPv6: أي عنوان عند أي MAC.
$ /ipv6 neighbor print
! لا تخلطه مع IP ثم Neighbors الذي يعرض أجهزة الشبكة المكتشفة.
+ Pool | نطاقات الشبكات | /ipv6/pool | a-v6
مجموعة تُقسم إلى شبكات أصغر. غالبًا يصنعها DHCP Client تلقائيًا.
$ /ipv6 pool add name=customers6 prefix=2001:db8:100::/40 prefix-length=56
! prefix-length هو حجم القطعة التي تعطيها، وليس حجم المجموعة.
+ Routes | جدول التوجيه | /ipv6/route | a-v6
الطريق الافتراضي هنا يُكتب ::/0. البوابة غالبًا عنوان يبدأ بـ fe80 مع اسم الواجهة.
$ /ipv6 route add dst-address=::/0 gateway=fe80::1%ether1
! عنوان fe80 بلا اسم الواجهة لا معنى له، لأنه يتكرر على كل واجهة.
+ Settings | إعدادات عامة | /ipv6/settings | a-v6
تشغيل IPv6 أو إيقافه، وهل يقبل الراوتر إعلانات غيره.
$ /ipv6 settings print
! إذا لم تكن تستخدم IPv6 فأوقفه بـ disable-ipv6=yes، بدل أن تتركه بلا جدار ناري.

# mpls | MPLS | التوجيه بالملصقات | يستخدمه المزودون. الراوتر الأول يلصق رقمًا على الحزمة، وبقية الراوترات تنظر إلى الرقم فقط بدل عنوان IP.
+ MPLS (Settings) | الإعدادات العامة | /mpls/settings | a-mpls
مدى أرقام الملصقات، وهل تنتقل قيمة TTL إلى الملصق.
$ /mpls settings print
? اجعل propagate-ttl=no إذا أردت إخفاء راوتراتك الداخلية عن Traceroute الزبائن.
+ Interface | حجم الحزمة MPLS MTU | /mpls/interface | a-mpls
يحدد أي الواجهات تقبل MPLS وأكبر حزمة مع ملصقاتها. كل ملصق يزيد 4 بايت.
$ /mpls interface add interface=ether1 mpls-mtu=1530
! إذا كان L2MTU في سويتش بالمنتصف أصغر فستضيع الحزم الكبيرة فقط، وهو من أصعب الأعطال اكتشافًا.
+ LDP | توزيع الملصقات | /mpls/ldp | a-mpls
البروتوكول الذي تتفق به الراوترات على الأرقام تلقائيًا. تفعّله على كل واجهة بين راوترات الشبكة، وترى الجيران في **LDP Neighbors**.
$ /mpls ldp add lsr-id=10.255.0.1 transport-addresses=10.255.0.1
$ /mpls ldp interface add interface=ether1
$ /mpls ldp neighbor print
! LDP يحتاج إلى OSPF يعمل أولًا، وإلى عنوان Loopback بحجم /32. ولا تفعّله باتجاه الزبائن.
+ Traffic Eng | هندسة المرور | /mpls/traffic-eng/tunnel | a-mpls
يصنع نفقًا في طريق تختاره أنت، وليس أقصر طريق، مع حجز سعة. **Path** يحدد الطريق، و**Tunnel** يستخدمه.
? لتوزيع ترافيك المزود على رابط طويل فارغ بدل رابط قصير مزدحم.
$ /mpls traffic-eng path add name=dyn use-cspf=yes
$ /mpls traffic-eng tunnel add name=te1 from-address=10.255.0.1 to-address=10.255.0.3 primary-path=dyn bandwidth=100M
! الحجز حساب على الورق فقط. لن يحدد السرعة الفعلية إلا إذا ضبطت bandwidth-limit.
+ Forwarding Table | ماذا يفعل بكل ملصق | /mpls/forwarding-table | a-mpls
لكل رقم داخل: استبدله بكذا وأرسله من هنا، أو أزله.
$ /mpls forwarding-table print
+ Local Bindings | ملصقات اخترتها أنا | /mpls/ldp/local-mapping | a-mpls
الأرقام التي أعطاها هذا الراوتر لكل شبكة ثم أخبر بها جيرانه. اسمها في v7 هو Local Mapping.
$ /mpls ldp local-mapping print
+ Remote Bindings | ملصقات الجيران | /mpls/ldp/remote-mapping | a-mpls
الأرقام التي أخبرني بها الجيران. اسمها في v7 هو Remote Mapping.
? إذا لم يظهر ملصق لشبكة بعيدة فابحث أين انقطع الجوار على الطريق.
$ /mpls ldp remote-mapping print

# routing | Routing | بروتوكولات التوجيه | هنا تتعلم الراوترات الطرق من بعضها بدل كتابتها يدويًا. للشبكات التي فيها أكثر من راوترين.
+ Tables | جداول توجيه إضافية | /routing/table | pcc
جدول توجيه ثانٍ مستقل. تستخدمه عندما تريد أن يخرج بعض المستخدمين من خط مختلف.
$ /routing table add name=to-wan2 fib
$ /ip route add dst-address=0.0.0.0/0 gateway=203.0.113.1 routing-table=to-wan2
! في v7 يجب إنشاء الجدول هنا أولًا. وإذا نسيت كلمة **fib** فلن يُستخدم للترافيك.
+ Rules | من يستخدم أي جدول | /routing/rule | pcc
قاعدة بسيطة: من هذا العنوان استخدم ذلك الجدول. أسهل من Mangle عندما يكون الشرط عنوانًا فقط.
$ /routing rule add src-address=192.168.10.0/24 dst-address=192.168.0.0/16 action=lookup table=main
$ /routing rule add src-address=192.168.10.0/24 action=lookup table=to-wan2
! السطر الأول مهم: بدونه تُرسل حتى حزم الشبكات الداخلية إلى خط الإنترنت.
= BGP
+ Instances | هوية الراوتر | /routing/bgp/instance | bgp
رقم AS ورقم الراوتر. هذه القائمة جديدة في الإصدارات الأخيرة، وقبلها كانت القيم داخل Connection.
$ /routing bgp instance add name=bgp1 as=65001 router-id=10.255.0.1
+ Connections | الجيران | /routing/bgp/connection | bgp
تعريف كل جلسة: عنوان الطرف الآخر ورقم AS، ودورك وهو ebgp مع شبكة أخرى وibgp داخل شبكتك.
$ /routing bgp connection add name=isp1 instance=bgp1 remote.address=203.0.113.1 remote.as=65010 local.role=ebgp
! لا تفتح جلسة مع مزود بلا فلاتر. قد تعلن له كل الإنترنت من خطك الثاني.
+ Templates | قالب مشترك | /routing/bgp/template | bgp
إعدادات تتكرر بين عدة جلسات، تكتبها مرة واحدة ثم تستخدمها في كل Connection.
$ /routing bgp template print
+ Sessions | حالة الجلسات | /routing/bgp/session | bgp
الجلسات العاملة ومدة عملها وعدد المسارات. الحرف **E** يعني Established.
? أول شاشة عند شكوى من BGP.
$ /routing bgp session print
! إذا لم يظهر سطر فالجلسة لم تبدأ. افحص المنفذ 179 في الجدار الناري والوصول إلى العنوان.
+ Advertisements | ماذا أعلنتُ | /routing/bgp/advertisements | bgp
المسارات التي أرسلتها لكل جار. تحتاج إلى تفعيل حفظ ما يُرسل قبل أن تظهر.
$ /routing bgp connection set isp1 output.keep-sent-attributes=yes
$ /routing bgp advertisements print
= OSPF
+ Instances | تشغيل OSPF | /routing/ospf/instance | ospf
الإصدار 2 لـ IPv4 والإصدار 3 لـ IPv6، ورقم الراوتر الذي يجب أن يكون مختلفًا في كل جهاز.
$ /routing ospf instance add name=v2 version=2 router-id=10.255.0.1
+ Areas | تقسيم الشبكة | /routing/ospf/area | ospf
المنطقة 0.0.0.0 هي العمود الفقري، وكل منطقة أخرى يجب أن تتصل بها.
$ /routing ospf area add name=backbone area-id=0.0.0.0 instance=v2
! أقل من عشرات الراوترات تكفيها منطقة واحدة. التقسيم المبكر يعقد الأمور بلا فائدة.
+ Interface Templates | أين يعمل | /routing/ospf/interface-template | ospf
تحدد الشبكات أو الواجهات المشاركة ونوعها وكلفتها. الوضع **passive** يعلن الشبكة دون البحث عن جيران فيها.
$ /routing ospf interface-template add area=backbone networks=10.0.0.0/30 type=ptp
$ /routing ospf interface-template add area=backbone interfaces=bridge passive
! شبكة المستخدمين يجب أن تكون passive، حتى لا يدخل أحد راوترًا وهميًا.
+ Neighbors | الراوترات المتصلة | /routing/ospf/neighbor | ospf
الحالة السليمة **Full**. وبين راوترين عاديين على شبكة مشتركة قد تكون 2-Way، وهذا طبيعي.
$ /routing ospf neighbor print
! الوقوف عند ExStart أو Exchange يعني غالبًا أن MTU مختلف بين الطرفين.
+ Routes | المسارات القادمة من OSPF | /routing/route | ospf
كل ما تعلمه الراوتر من كل البروتوكولات. اختر منه ما يخص OSPF.
$ /routing route print where ospf
= RIP
+ Instances | تشغيل RIP | /routing/rip/instance | a-ecmp
أقدم بروتوكول توجيه. يختار الطريق الأقل عددًا من الراوترات ولا يهتم بالسرعة.
? مع جهاز قديم لا يفهم غيره. لأي شبكة جديدة استخدم OSPF.
$ /routing rip instance add name=rip1 redistribute=connected
+ Interface Templates | أين يعمل | /routing/rip/interface-template | a-ecmp
الواجهات التي يتبادل عليها المسارات.
$ /routing rip interface-template add instance=rip1 interfaces=ether2
+ Neighbors | الجيران | /routing/rip/neighbor | a-ecmp
الراوترات التي وصل منها تحديث حديث.
$ /routing rip neighbor print
+ Routes | المسارات القادمة من RIP | /routing/route | a-ecmp
نفس الجدول العام مع اختيار RIP. أي طريق بعده 15 راوترًا يُعتبر غير موجود.
$ /routing route print where rip
= باقي القوائم
+ BFD | كشف الانقطاع بسرعة | /routing/bfd/configuration | a-ecmp
حزم صغيرة جدًا كل جزء من الثانية بين راوترين. إذا توقفت يُبلغ OSPF أو BGP فورًا بدل انتظار 40 ثانية.
$ /routing bfd configuration add interfaces=ether1 min-rx=200ms min-tx=200ms multiplier=5
$ /routing ospf interface-template set [find] use-bfd=yes
$ /routing bfd session print
! على رابط لاسلكي غير مستقر تسبب القيم القصيرة انقطاعات وهمية. ابدأ بقيم كبيرة.
+ Filters | التحكم في المسارات | /routing/filter/rule | bgp
قواعد نصية تقبل المسارات أو ترفضها أو تعدلها، وتُربط ببروتوكول من اسم السلسلة (Chain).
$ /routing filter rule add chain=isp-in rule="if (dst in 10.0.0.0/8) { reject } else { accept }"
! إذا وصل المسار إلى آخر السلسلة دون قرار فهو مرفوض. لا تنسَ accept في النهاية.
+ IGMP Proxy | تمرير بث المزود | /routing/igmp-proxy/interface | a-igmp
يمرر طلبات القنوات من أجهزتك إلى المزود، والبث منه إليك. **upstream** هي جهة مصدر البث.
? الحل المعتاد لخدمة IPTV من المزود في بيت أو فندق.
$ /routing igmp-proxy interface add interface=ether1 upstream=yes
$ /routing igmp-proxy interface add interface=bridge
! فعّل igmp-snooping على الـ Bridge أيضًا، وإلا سيغرق البث كل المنافذ وشبكة WiFi.
+ PIM | توجيه البث بين راوترات | /routing/pimsm/instance | a-pim
يبني مسار Multicast بين عدة راوترات بالاعتماد على نقطة لقاء (RP).
? عندما يوجد أكثر من راوتر بين مصدر البث والمشاهدين.
$ /routing pimsm instance add name=pim1 vrf=main
$ /routing pimsm interface-template add instance=pim1 interfaces=ether1,ether2
! لا تشغّل IGMP Proxy وPIM معًا على نفس الراوتر.

# system | System | النظام نفسه | الهوية والتحديث والمستخدمون والجدولة والسجلات. ليست عن الشبكة، بل عن صحة الجهاز وإدارته.
+ Auto Upgrade | التحديث من راوتر داخلي | /system/package/local-update | backup
راوتر واحد يحمل ملفات التحديث، والبقية تأخذها منه. اسمها في الإصدارات الحديثة Local Update.
? عشرات الأجهزة بلا إنترنت مباشر، أو عندما تريد نفس الإصدار على الجميع.
$ /system package local-update update-package-source add address=192.168.10.1 user=updater
$ /system package local-update refresh
! جرّب الإصدار على جهاز واحد أيامًا قبل أن توزعه على الكل.
= Certificates
+ Certificates | الشهادات | /certificate | a-cert
تنشئ الشهادات وتستوردها وتوقعها. تستخدمها SSTP وOpenVPN وIKEv2 وواجهة الويب وHotspot.
$ /certificate add name=my-ca common-name=my-ca key-usage=key-cert-sign,crl-sign
$ /certificate sign my-ca
! ضبط الساعة شرط أساسي. شهادة سليمة تُرفض إذا كان الراوتر يظن أنه في 1970.
+ CRL | الشهادات الملغاة | /certificate/crl | a-cert
قائمة بالشهادات التي أُلغيت قبل انتهائها، مثل شهادة لابتوب مسروق.
$ /certificate crl print
! وجود القائمة لا يكفي. يجب تفعيل crl-use وcrl-download في إعدادات الشهادات حتى تُفحص.
+ SCEP | إصدار الشهادات آليًا | /certificate/scep-server | a-cert
أجهزة تطلب شهادتها من خادم وتجددها وحدها، بدل نسخ الملفات يدويًا.
? شركة فيها عشرات الراوترات تستخدم IPsec بشهادات.
$ /certificate scep-server print
! يعمل عبر خدمة www. افتحها للشبكة الداخلية فقط.
= الهوية والوقت
+ Clock | الوقت والمنطقة | /system/clock | cli
وقت الراوتر ومنطقته الزمنية. معظم الأجهزة تنسى الوقت عند انقطاع الكهرباء.
$ /system clock set time-zone-name=Asia/Hebron
$ /system clock print
! وقت خاطئ يفسد السجلات والجدولة والشهادات معًا. اضبط NTP أيضًا.
+ SNTP Client | مزامنة الوقت | /system/ntp/client | monitor
يأخذ الوقت الصحيح من الإنترنت. اسمه في v7 هو NTP Client. الحالة السليمة **synchronized**.
$ /system ntp client set enabled=yes servers=pool.ntp.org
$ /system ntp client print
+ Identity | اسم الراوتر | /system/identity | cli
الاسم الذي يظهر في WinBox وفي سطر الأوامر وعند الجيران.
$ /system identity set name=Branch1-RTR
! أول شيء تغيّره في كل جهاز. عشرة أجهزة كلها باسم MikroTik وصفة لتعديل الجهاز الخطأ.
+ Password | كلمة سرك الحالية | /password | secure
تغيّر كلمة سر المستخدم الذي دخلت به الآن. لتغيير كلمة سر غيرك استخدم Users.
! استخدم كلمة طويلة واحفظها في مدير كلمات سر. نسيانها يعني إعادة ضبط المصنع.
+ Special Login | دخول مباشر عبر Serial | /special-login | cli
يحول مستخدمًا معينًا بعد دخوله إلى منفذ Serial مباشرة، فيتحكم بجهاز موصول بالراوتر. نادر جدًا.
$ /special-login print
= الجهاز والعتاد
+ Health | الحرارة والكهرباء | /system/health | monitor
الحرارة والفولت وسرعة المراوح. تختلف القراءات حسب الجهاز، وبعضها لا يعرض شيئًا.
? جهاز على سطح يعيد التشغيل ظهرًا: افحص الحرارة أولًا، ثم الفولت.
$ /system health print
+ Resources | المعالج والذاكرة | /system/resource | monitor
حمل المعالج والذاكرة المتبقية والمساحة والإصدار والموديل ومدة العمل (Uptime).
$ /system resource print
! معالج فوق 80% باستمرار يعني أن الجهاز صغير على الحمل، أو أن هناك حلقة أو هجومًا.
+ CPU | حمل كل نواة | /system/resource/cpu | trouble
قد يكون المعدل 25% بينما نواة واحدة ممتلئة 100%، وهي سبب البطء.
$ /system resource cpu print
+ IRQ | توزيع مقاطعات العتاد | /system/resource/irq | trouble
كل منفذ يطلب من المعالج أن يستلم حزمه، وهنا ترى أي نواة تخدم أي منفذ.
$ /system resource irq print
! اتركه auto. التوزيع اليدوي مفيد في حالات نادرة على أجهزة قوية.
+ PCI وUSB | الأجهزة الموصولة | /system/resource/hardware | a-lte
كل ما وُصل بالراوتر عبر USB أو PCI، مثل مودم أو فلاشة. في v7 اسم القائمة Hardware.
? لتعرف هل رأى الراوتر المودم أصلًا قبل البحث في إعداداته.
$ /system resource hardware print
+ Ports | منافذ Serial وUSB | /port | a-lte
سرعة منفذ Console، ومن يستخدم كل منفذ الآن.
$ /port print
+ Console | إعدادات الطرفية | /system/console | cli
على أي منفذ Serial يظهر سطر الأوامر.
$ /system console print
! إذا عطلت Console على المنفذ الوحيد فقدت آخر طريقة للدخول عند تعطل الشبكة.
+ Disks | الأقراص الخارجية | /disk | a-cont
الفلاشات والأقراص: تهيئة وفحص وإخراج آمن.
$ /disk print
$ /disk format usb1 file-system=ext4
! الأمر الثاني يمسح كل شيء على القرص نهائيًا. تأكد من الاسم من print أولًا.
+ LEDs | أضواء الجهاز | /system/leds | monitor
تختار ماذا يعني كل ضوء، أو تطفئ الأضواء كلها في غرفة نوم.
$ /system leds print
$ /system leds settings set all-leds-off=immediate
+ License | الرخصة | /system/license | intro
مستوى الرخصة ورقم الجهاز. الراوتر الحقيقي يأتي برخصة دائمة، وCHR المجاني محدود بسرعة 1Mbps لكل واجهة.
$ /system license print
! الرخصة مرتبطة بالذاكرة الداخلية. تهيئتها ببرنامج خارجي غير Netinstall قد تضيعها.
= RouterBOARD
+ Firmware | إصدار الـ Bootloader | /system/routerboard | backup
برنامج صغير يشغّل العتاد قبل النظام. يُحدّث بعد تحديث RouterOS، ثم إعادة تشغيل ثانية.
$ /system routerboard print
$ /system routerboard upgrade
! لا تفصل الكهرباء أثناء إعادة التشغيل بعد هذا الأمر.
+ Settings | خيارات الإقلاع | /system/routerboard/settings | backup
من أين يقلع الجهاز، وتردد المعالج، والتحديث التلقائي للـ Firmware.
$ /system routerboard settings set auto-upgrade=yes
! ميزة **protected-routerboot** تمنع إعادة الضبط بالزر. إذا نسيت كلمة السر معها فقد تخسر الجهاز.
+ Mode Button وReset Button | برمجة الأزرار | /system/routerboard/mode-button | script
تشغّل سكربتًا عند ضغط الزر، مثل فتح شبكة الضيوف. يعمل بينما الجهاز شغال، ولا علاقة له بإعادة الضبط عند الإقلاع.
$ /system routerboard mode-button set enabled=yes on-event=guest-wifi hold-time=0s..2s
! يجب أن يوجد سكربت بنفس الاسم في Scripts، والأزرار تختلف من جهاز إلى آخر.
= السجلات والأتمتة
+ Logging Rules | ماذا يُسجل | /system/logging | monitor
كل قاعدة تختار مواضيع مثل firewall أو hotspot أو error، وترسلها إلى وجهة.
$ /system logging add topics=pppoe,info action=memory
! الموضوع debug يغرق السجل. شغّله أثناء البحث عن عطل ثم أوقفه.
+ Logging Actions | أين يُسجل | /system/logging/action | monitor
**memory** يضيع عند إعادة التشغيل، و**disk** يبقى، و**remote** يرسله إلى خادم Syslog.
$ /system logging action set remote remote=192.168.10.5
$ /system logging add topics=critical action=remote
! أول شيء يفعله المخترق هو مسح السجل. النسخة البعيدة هي دليلك الوحيد.
+ Scheduler | مواعيد التنفيذ | /system/scheduler | script
ينفذ أمرًا أو سكربتًا في وقت محدد أو كل فترة، أو عند الإقلاع بـ start-time=startup.
$ /system scheduler add name=weekly-backup start-time=03:00:00 interval=7d on-event="/system backup save name=weekly"
! جدولة غريبة لم تكتبها أنت، خصوصًا فيها fetch، علامة اختراق معروفة.
+ Scripts | السكربتات | /system/script | script
أوامر محفوظة باسم، تشغّلها يدويًا أو من Scheduler أو Netwatch.
$ /system script add name=hello source=":log info \"hello\""
$ /system script run hello
! أعط السكربت الصلاحيات (policy) التي يحتاجها فقط، وليس الكل.
+ Environment | المتغيرات العامة | /system/script/environment | script
المتغيرات التي عرفتها بـ :global وقيمها الآن. تضيع عند إعادة التشغيل.
$ /system script environment print
+ Jobs | السكربتات العاملة | /system/script/job | script
ما يعمل في هذه اللحظة. حذف السطر يوقفه.
? إذا بقي سكربت عالقًا في حلقة لا تنتهي.
$ /system script job print
= الحزم وإعادة التشغيل
+ Packages | الحزم والتحديث | /system/package | backup
الحزم المثبتة، ومنها تفحص التحديث بزر **Check For Updates**. القناة stable للعمل اليومي، وlong-term لمن يفضل أقل تغيير.
$ /system package update check-for-updates
$ /system package print
! خذ Backup وExport قبل كل تحديث، ولا تستخدم testing على جهاز زبون.
+ Reboot | إعادة التشغيل | /system/reboot | backup
يعيد تشغيل الراوتر، ويقطع الشبكة نحو دقيقة أو أكثر.
$ /system reboot
! إذا كنت تعمل عن بعد فتأكد أن آخر تعديل لا يمنعك من الدخول بعد الإقلاع.
+ Reset Configuration | ضبط المصنع | /system/reset-configuration | backup
يمسح الإعدادات. **keep-users** يبقي الحسابات، و**no-defaults** يترك الجهاز فارغًا تمامًا، و**run-after-reset** ينفذ ملفًا بعدها.
$ /system reset-configuration no-defaults=yes skip-backup=no
! بعد no-defaults لا يوجد عنوان IP. ادخل من WinBox بعنوان MAC، ولا تنفذه على جهاز بعيد عنك.
+ Shutdown | إيقاف التشغيل | /system/shutdown | backup
يوقف النظام بأمان قبل فصل الكهرباء، خصوصًا إذا كان على الجهاز قرص أو قاعدة بيانات.
$ /system shutdown
! لا يعود الجهاز وحده. يجب أن يفصل شخص الكهرباء ويعيدها، فلا تستخدمه عن بعد.
+ Watchdog | إعادة تشغيل عند التجمد | /system/watchdog | ha
يعيد التشغيل إذا تجمد النظام دقيقة. ويمكنه أيضًا مراقبة عنوان وإعادة التشغيل إذا توقف عن الرد.
$ /system watchdog set watchdog-timer=yes watch-address=none
! لا تضع في watch-address عنوانًا مثل 8.8.8.8. انقطاع الإنترنت سيجعل الراوتر يعيد التشغيل بلا توقف.
= Users
+ Users | حسابات الدخول | /user | secure
من يدخل إلى الراوتر ومن أي عنوان.
$ /user add name=mjadmin group=full password="CHANGE-ME-LONG" address=192.168.10.0/24
$ /user disable admin
! جرّب الدخول بالحساب الجديد قبل تعطيل admin. ولكل شخص حساب باسمه حتى تعرف من عدّل.
+ Groups | الصلاحيات | /user/group | secure
**read** يقرأ فقط، و**write** يعدّل، و**full** كل شيء ومنها إدارة المستخدمين. ويمكنك صنع مجموعة خاصة.
$ /user group add name=support policy=read,winbox,test,reboot
! مجموعة read الجاهزة فيها صلاحيات أكثر مما يوحي اسمها. راجعها بـ print.
+ AAA | الدخول عبر RADIUS | /user/aaa | radius
حسابات المدراء على خادم مركزي بدل كل راوتر وحده.
$ /user aaa set use-radius=yes default-group=read
! أبق حسابًا محليًا واحدًا بكلمة سر قوية، حتى تدخل إذا توقف الخادم.
+ Active Users | الداخلون الآن | /user/active | secure
من يدير الراوتر الآن، ومن أي عنوان، وبأي طريقة.
$ /user active print
+ SSH Keys | دخول بلا كلمة سر | /user/ssh-keys | script
تضع مفتاحك العام على الراوتر فتدخل بمفتاحك الخاص. أكثر أمانًا وأسهل للأتمتة.
$ /user ssh-keys import public-key-file=mykey.pub user=mjadmin
! بعد إضافة مفتاح لمستخدم يُرفض دخوله عبر SSH بكلمة السر. احتفظ بنسخة من مفتاحك الخاص.

# queues | Queues | تحديد السرعة | توزع سعة الخط على المستخدمين. القاعدة الذهبية: يجب أن يكون الحد أقل قليلًا من سعة الخط الحقيقية حتى تتحكم أنت بالازدحام.
+ Simple Queues | حد بسيط لكل هدف | /queue/simple | queue
تحدد هدفًا (جهاز أو شبكة أو منفذ) وسرعة رفعه وتنزيله. الأنسب لعدد قليل من الأجهزة.
$ /queue simple add name=ali target=192.168.10.50/32 max-limit=5M/20M
! الترتيب رفع ثم تنزيل. وإذا بقي العداد صفرًا فالسبب غالبًا FastTrack.
+ Interface Queues | طابور كل منفذ | /queue/interface | a-cake
نوع الطابور الذي تنتظر فيه الحزم قبل خروجها من المنفذ.
$ /queue interface print
! only-hardware-queue هو الأفضل للأداء العادي. غيّره فقط إذا كنت تعرف السبب.
+ Queue Tree | حدود شجرية | /queue/tree | qtree
يحدد السرعة حسب علامة الحزمة، بأولويات وفروع داخل فروع. يعمل باتجاه واحد لكل سطر.
? لإعطاء المكالمات أولوية، أو لتوزيع الخط على مئات المستخدمين.
$ /queue tree add name=download parent=bridge max-limit=95M
$ /queue tree add name=web parent=download packet-mark=web-p limit-at=20M max-limit=95M priority=5
! لا يعمل بلا Mangle صحيح. وتأكد أن مجموع limit-at للأبناء لا يتجاوز حد الأب.
+ Queue Types | خوارزميات التنظيم | /queue/type | a-cake
**PCQ** يقسم السعة بالتساوي على المستخدمين، و**FQ-CoDel** و**CAKE** يقللان التأخير، و**SFQ** يوزع بالدور، و**RED** يسقط حزمًا مبكرًا قبل الامتلاء.
$ /queue type add name=pcq-down kind=pcq pcq-rate=0 pcq-classifier=dst-address
$ /queue type add name=cake1 kind=cake
! في PCQ التنزيل يُصنف بـ dst-address والرفع بـ src-address. العكس يجعل التوزيع بلا معنى.

# files | Files | ملفات الراوتر | نافذة واحدة فيها النسخ الاحتياطية وملفات Export وصفحات الهوتسبوت وحزم التحديث. تسحب الملفات منها وإليها بالفأرة.
+ Backup وExport | النسختان المهمتان | /file | backup
**.backup** نسخة كاملة تُستعاد على نفس الجهاز، و**.rsc** نص مقروء تنقله إلى جهاز آخر وتراجعه.
$ /system backup save name=before-change password="CHANGE-ME"
$ /export file=config-today
! نسخة موجودة على الراوتر فقط ليست نسخة احتياطية. انسخها إلى جهازك.
+ مجلد hotspot | صفحة الدخول | /file | hotspot
ملفات HTML لصفحة الدخول. اسحب المجلد إلى جهازك وعدّل login.html ثم أعده.
? لإضافة شعار المقهى أو تعريب الصفحة.
$ /file print where name~"hotspot"
! لا تحذف المتغيرات التي تبدأ بـ $ داخل الصفحة. بدونها لا يعمل الدخول.
+ حزم npk | تحديث يدوي | /file | backup
تضع ملف التحديث في المجلد الرئيسي ثم تعيد التشغيل فيُثبت وحده.
? راوتر بلا إنترنت، أو إضافة حزمة مثل container.
$ /system package print
! يجب أن تطابق الحزمة معمارية الجهاز (arm أو arm64 أو mipsbe) والإصدار نفسه.
+ flash والمساحة | أين يبقى الملف | /system/resource | backup
في بعض الأجهزة يوجد مجلد **flash**، وما هو خارجه يضيع عند إعادة التشغيل.
$ /system resource print
! إذا رأيت مجلد flash فاحفظ ملفاتك داخله. وامتلاء المساحة يمنع التحديث.

# log | Log | سجل الأحداث | أول مكان تنظر إليه عند أي عطل. كل سطر فيه وقت ومصدر (Buffer) ومواضيع (Topics) ورسالة.
+ قراءة السجل | الوقت والموضوع والرسالة | /log | monitor
اقرأ من الأحدث إلى الأقدم وابحث عن أول رسالة قبل العطل. الأحمر خطأ أو تحذير يستحق القراءة.
$ /log print
! إذا كان الوقت خاطئًا فلن تستطيع ربط الأحداث ببعضها. اضبط NTP أولًا.
+ التصفية والبحث | إيجاد السطر المطلوب | /log | monitor
في WinBox تختار الموضوع أو تكتب كلمة. وفي سطر الأوامر تستخدم where.
$ /log print where topics~"error"
$ /log print where message~"login failure"
$ /log print follow where topics~"pppoe"
? الأمر الأخير يبقى يعرض الجديد مباشرة أثناء تجربة الاتصال.
+ رسائل يجب أن تعرفها | المعنى السريع | /log | trouble
**login failure** محاولة دخول فاشلة. **link down** الكابل أو الجهاز الآخر انقطع. **rebooted without proper shutdown** انقطاع كهرباء أو تجمد. **out of memory** الذاكرة امتلأت.
$ /log print where message~"link down"
! عشرات رسائل login failure من عناوين غريبة تعني أن باب الإدارة مفتوح على الإنترنت. أغلقه.

# radius | Radius | الحسابات المركزية | يسأل خادمًا خارجيًا: هل هذا المستخدم مسموح وما سرعته؟ مفيد عندما يكون لديك أكثر من راوتر يخدم نفس المشتركين.
+ Radius | خوادم المصادقة | /radius | radius
لكل خادم عنوان وكلمة سر مشتركة (**Secret**) والخدمات التي يستخدمها: ppp أو hotspot أو login أو dhcp أو wireless.
$ /radius add service=ppp,hotspot address=192.168.10.5 secret="CHANGE-ME" timeout=3s
$ /ppp aaa set use-radius=yes accounting=yes interim-update=5m
! إضافة الخادم وحدها لا تكفي. فعّل use-radius في الخدمة نفسها أيضًا.
+ Incoming | أوامر من الخادم | /radius/incoming | a-aaa
يسمح للخادم أن يقطع مشتركًا أو يغير سرعته فورًا (CoA وPoD) على المنفذ 3799.
$ /radius incoming set accept=yes port=3799
! اسمح بهذا المنفذ من عنوان الخادم فقط في الجدار الناري.

# tools | Tools | أدوات الفحص والتشخيص | هذه القائمة تفرق بين من يخمن ومن يعرف. ابدأ بـ Ping ثم Traceroute ثم Torch، وPacket Sniffer عند الحاجة.
+ Ping | هل الطرف يرد؟ | /ping | trouble
يقيس الوصول والزمن ونسبة الضياع. جرّب بالترتيب: البوابة، ثم 1.1.1.1، ثم اسم موقع.
$ /ping 1.1.1.1 count=5
$ /ping 1.1.1.1 src-address=192.168.10.1 count=5
! نجاح Ping من الراوتر لا يعني أن المستخدمين يصلون. السطر الثاني يختبر بعنوان شبكتهم.
+ Traceroute | أين يتوقف الطريق؟ | /tool/traceroute | trouble
يعرض كل راوتر على الطريق وزمنه.
$ /tool traceroute 8.8.8.8 use-dns=yes
! راوتر في المنتصف لا يرد وما بعده يرد ليس مشكلة. المهم أين يبدأ الضياع ويستمر إلى النهاية.
+ Torch | من يستهلك الآن؟ | /tool/torch | trouble
يعرض الترافيك الحي على منفذ: المصدر والوجهة والمنفذ والسرعة.
$ /tool torch interface=bridge src-address=0.0.0.0/0 dst-address=0.0.0.0/0 port=any
! لا يرى ما تنقله شريحة السويتش بالعتاد. وشغّله على واجهة LAN لترى عناوين الأجهزة قبل NAT.
+ Packet Sniffer Settings | التقاط الحزم | /tool/sniffer | trouble
يسجل الحزم في ملف pcap تفتحه في Wireshark، أو يرسلها مباشرة إلى جهازك.
$ /tool sniffer set file-name=trace.pcap file-limit=10000KiB
$ /tool sniffer start
$ /tool sniffer stop
! الالتقاط قد يحتوي بيانات خاصة. التقط في شبكة تملك الإذن فيها، واحذف الملف بعد الانتهاء.
+ Packet Sniffer Filter | التقاط ما يلزم فقط | /tool/sniffer | trouble
تحدد الواجهة والعنوان والمنفذ والبروتوكول قبل البدء، حتى لا يمتلئ الملف بما لا يهمك.
$ /tool sniffer set filter-interface=ether1 filter-ip-address=192.168.10.50/32 filter-port=53
! الفلاتر تبقى محفوظة. إذا لم يظهر شيء في المرة القادمة فتأكد أنك مسحت الفلتر القديم.
+ Packet Sniffer Packets | عرض الملتقط | /tool/sniffer/packet | trouble
الحزم التي في الذاكرة، ومعها نوافذ Connections وHosts وProtocols للتلخيص.
$ /tool sniffer packet print
$ /tool sniffer quick interface=ether1 port=53
+ Bandwidth Test | قياس السرعة بين جهازين | /tool/bandwidth-test | trouble
يقيس بين راوترين MikroTik. الجهاز الآخر يجب أن يفعّل BTest Server.
$ /tool bandwidth-test address=10.0.0.2 direction=both protocol=udp user=btest password="CHANGE-ME" duration=10s
! توليد الترافيك يستهلك المعالج فيعطي نتيجة أقل من الحقيقة. الأدق أن تقيس بين جهازين خلف الراوترين. ولا تترك الخادم مفتوحًا للإنترنت.
+ Email | إرسال البريد | /tool/e-mail | script
بيانات خادم SMTP، وتستخدمها السكربتات لإرسال نسخة أو تنبيه.
$ /tool e-mail set server=smtp.example.com port=587 tls=starttls from=router@example.com user=router@example.com password="APP-PASSWORD"
$ /tool e-mail send to=admin@example.com subject="Test" body="Hello"
! استخدم بريدًا مخصصًا للراوتر وكلمة سر تطبيق (App Password)، وليس بريدك الشخصي.
+ Flood Ping | مئات الطلبات بسرعة | /tool/flood-ping | trouble
يرسل طلبات متتالية بأقصى سرعة ويعرض المجموع فقط، فيكشف ضياعًا صغيرًا لا يظهر في Ping العادي.
$ /tool flood-ping address=10.0.0.2 count=500 size=1500
! على أجهزتك فقط. توجيهه إلى جهاز غيرك يعتبر هجومًا. ويحتاج إلى السماح بميزة traffic-gen في Device Mode.
+ Ping Speed | تقدير سرعة الوصلة | /tool/ping-speed | trouble
يرسل حجمين مختلفين من Ping ويحسب السرعة من فرق الزمن. تقدير تقريبي لا يحتاج إلى خادم في الطرف الآخر.
$ /tool ping-speed address=10.0.0.2
! لا تعتمد عليه في وصلات سريعة. استخدم Bandwidth Test إن أمكن.
= Graphing
+ Interface Rules | رسم ترافيك المنافذ | /tool/graphing/interface | monitor
رسم يومي وأسبوعي وشهري وسنوي تفتحه من المتصفح على /graphs.
$ /tool graphing interface add interface=ether1 allow-address=192.168.10.0/24
! يحتاج إلى خدمة www. ولا تترك allow-address على 0.0.0.0/0.
+ Queue Rules | رسم استهلاك الطوابير | /tool/graphing/queue | monitor
رسم لكل Simple Queue. الخيار allow-target يسمح للمستخدم أن يرى رسمه.
$ /tool graphing queue add simple-queue=ali allow-address=192.168.10.0/24
+ Resource Rules | رسم المعالج والذاكرة | /tool/graphing/resource | monitor
يبين متى يرتفع حمل المعالج خلال اليوم.
$ /tool graphing resource add allow-address=192.168.10.0/24
= الاكتشاف والدخول
+ IP Scan | من موجود على الشبكة؟ | /tool/ip-scan | trouble
يعرض الأجهزة التي ترد: العنوان وMAC والاسم إن وُجد.
$ /tool ip-scan interface=bridge address-range=192.168.10.0/24
! افحص شبكتك فقط، أو شبكة لديك إذن من صاحبها.
+ MAC Telnet Server | أوامر بلا عنوان IP | /tool/mac-server | secure
يدخل إلى الراوتر عبر عنوان MAC من نفس الشبكة، حتى لو لم يكن له IP.
$ /tool mac-server set allowed-interface-list=LAN
! الافتراضي في جهاز بلا إعداد يسمح من كل المنافذ. احصره في LAN.
+ MAC WinBox Server | WinBox بعنوان MAC | /tool/mac-server/mac-winbox | secure
ينقذك عندما تخطئ في عنوان IP أو الجدار الناري، لأن قواعد IP لا تنطبق عليه.
$ /tool mac-server mac-winbox set allowed-interface-list=LAN
! لنفس السبب هو باب لا يغلقه جدارك الناري. لا تتركه مفتوحًا على منفذ الإنترنت أو شبكة الضيوف.
+ MAC Ping Server | الرد على Ping بعنوان MAC | /tool/mac-server/ping | secure
يجعل الراوتر يرد على ping لعنوان MAC. مفيد للفحص في طبقة ثانية فقط.
$ /tool mac-server ping set enabled=no
+ RoMON Settings | شبكة إدارة مخفية | /tool/romon | trouble
يصل WinBox إلى راوتر من خلال راوتر آخر، حتى لو كان عنوانه أو توجيهه معطلًا.
$ /tool romon set enabled=yes secrets="CHANGE-ME-LONG"
! ضع Secret دائمًا. بدونه أي MikroTik على نفس الشبكة ينضم إلى شبكة إدارتك.
+ RoMON Ports | أين يعمل | /tool/romon/port | trouble
تسمح أو تمنع RoMON على كل منفذ.
$ /tool romon port add interface=ether1 forbid=yes
! امنعه على منفذ الإنترنت ومنافذ الزبائن.
+ RoMON Discovery | الأجهزة المكتشفة | /tool/romon/discover | trouble
كل راوترات RoMON وعدد القفزات إليها. من WinBox استخدم زر Connect To RoMON.
$ /tool romon discover
+ Telnet | الدخول إلى جهاز آخر | /system/ssh | trouble
من الراوتر نفسه تفتح SSH أو Telnet أو MAC-Telnet إلى جهاز آخر.
? للوصول إلى سويتش أو LiteBeam لا يصل إليه جهازك مباشرة.
$ /system ssh address=192.168.10.2 user=admin
$ /tool mac-telnet AA:BB:CC:DD:EE:FF
! Telnet يرسل كلمة السر بلا تشفير. استخدم SSH كلما أمكن.
= المراقبة والقياس
+ Netwatch | راقب ونفّذ | /tool/netwatch | failover
يفحص عنوانًا كل فترة، وينفذ أمرًا عندما ينقطع وآخر عندما يعود. في v7 يفحص أيضًا منفذ TCP أو صفحة ويب أو DNS.
$ /tool netwatch add name=server host=192.168.10.5 type=icmp interval=30s down-script=":log error \"server down\"" up-script=":log warning \"server up\""
! السكربت ينفذ مرة عند تغير الحالة، وليس كل فحص.
+ Profile | من يستهلك المعالج؟ | /tool/profile | trouble
نسبة كل خدمة: firewall وnetworking وqueuing وwireless وغيرها.
? معالج مرتفع: إذا كان السبب firewall فراجع القواعد وLayer7، وإذا كان queuing فراجع الطوابير.
$ /tool profile cpu=all
! الأسطر المسماة idle هي الوقت الفارغ وليست مشكلة.
+ Traffic Generator | توليد حمل اختباري | /tool/traffic-generator | trouble
يولد حزمًا بحجم وسرعة تحددهما ليقيس أقصى قدرة راوتر أو وصلة، مع التأخير والضياع.
$ /tool traffic-generator packet-template print
$ /tool traffic-generator stats latency-distribution print
! قادر على إيقاف شبكة كاملة. في المختبر فقط، ويحتاج إلى السماح به من Device Mode.
+ Traffic Monitor | تنبيه عند حد معين | /tool/traffic-monitor | monitor
يراقب سرعة واجهة وينفذ سكربتًا عندما تتجاوز رقمًا أو تنزل عنه.
$ /tool traffic-monitor add name=wan-high interface=ether1 traffic=received trigger=above threshold=90000000 on-event=notify
! الرقم بالبت في الثانية: 90000000 تعني 90Mbps. واكتب السكربت notify قبلها.
+ SMS | رسائل عبر الشريحة | /tool/sms | a-lte
يرسل ويستقبل رسائل من مودم LTE. ويمكن لرسالة من رقم محدد أن تشغّل سكربتًا.
$ /tool sms set receive-enabled=yes port=lte1 allowed-number="+970500000000" secret="CHANGE-ME"
$ /tool sms inbox print
$ /tool sms send lte1 phone-number="+970500000000" message="WAN down"
! حدد allowed-number وsecret دائمًا، وإلا استطاع أي شخص يعرف الرقم تنفيذ السكربت.

# final | القوائم الختامية | Terminal وSupout والحزم الإضافية | آخر ما في القائمة الجانبية، ومعه الأقسام التي تظهر بعد تثبيت حزمة إضافية.
+ New Terminal | سطر الأوامر | - | cli
نفس كل ما تراه في النوافذ لكن بالكتابة، وأسرع بعد أن تعتاد. Tab يكمل الكلمة، وF1 يعرض المساعدة، وCtrl+X يشغل Safe Mode.
$ /export terse
! الأوامر تعمل فورًا بلا Apply ولا تراجع. استخدم Safe Mode قبل أي تعديل خطر.
+ Make Supout.rif | ملف للدعم الفني | /system/sup-output | trouble
يجمع حالة النظام كاملة في ملف واحد ترسله لدعم MikroTik.
$ /system sup-output name=supout.rif
! فيه تفاصيل كثيرة عن شبكتك. لا ترسله إلا إلى الدعم الرسمي، ولا تنشره في منتدى.
+ Manual | الدليل الرسمي | - | intro
يفتح توثيق MikroTik. هو المرجع عندما يختلف اسم خيار بين الشرح وجهازك، وتجده على [manual.mikrotik.com](https://manual.mikrotik.com/docs/introduction).
? اكتب اسم الخيار بالإنجليزي في البحث، وتأكد أن الشرح للإصدار 7.
+ Exit | إغلاق البرنامج | - | cli
يغلق WinBox فقط، والراوتر يبقى يعمل.
! إذا أغلقته وSafe Mode مفعل فسيتراجع الراوتر عن كل تعديلاتك. أوقف Safe Mode أولًا لتثبيتها.
= أقسام تظهر مع الحزم الإضافية
+ User Manager | خادم RADIUS داخلي | /user-manager | radius
يدير الكروت والمشتركين والباقات من راوتر واحد لكل الراوترات، بدون سيرفر خارجي.
$ /user-manager set enabled=yes
$ /user-manager router add name=me address=127.0.0.1 shared-secret="CHANGE-ME"
$ /user-manager user add name=card001 password=4821
! قاعدة بياناته تكبر. انقلها إلى قرص خارجي وخذ منها نسخة منفصلة عن نسخة الراوتر.
+ Container | تشغيل حاويات | /container | a-cont
يشغّل برامج جاهزة مثل Pi-hole داخل الراوتر. يحتاج إلى معالج مناسب وقرص خارجي وتفعيل من Device Mode مع ضغطة زر على الجهاز.
$ /system device-mode update container=yes
$ /container print
! أي حاوية برنامج غريب داخل راوترك. لا تشغّل إلا صورًا تثق بمصدرها، وحدد لها الذاكرة.
+ IoT | مستشعرات MQTT وLoRa | /iot/mqtt/brokers | script
يربط الراوتر بمستشعرات حرارة أو أبواب، ويرسل القراءات إلى خادم MQTT. وLoRa يحتاج إلى جهاز فيه راديو LoRa.
$ /iot mqtt brokers add name=home address=192.168.10.5 port=1883 client-id=router1
$ /iot mqtt publish broker=home topic="office/router" message="online"
! المنفذ 1883 بلا تشفير. خارج شبكتك استخدم 8883 مع ssl=yes.
+ The Dude | خريطة ومراقبة | /dude | a-flow
برنامج قديم يرسم خريطة الشبكة وينبهك عند سقوط جهاز. توقف تطويره.
? لتفهم شبكة زبون ما زال يستخدمه. لمشروع جديد اختر Zabbix أو LibreNMS.
! لا تبنِ عليه نظامًا جديدًا.
