# ip | IP | قلب الراوتر | أكبر قائمة وأهمها. إذا أتقنت Addresses وDHCP Server وDNS وFirewall وRoutes فقد أتقنت معظم عملك اليومي.
= القوائم المباشرة
+ Addresses | عناوين الراوتر | /ip/address | addr
كل عنوان IP للراوتر وعلى أي واجهة. الرقم بعد الشرطة المائلة هو حجم الشبكة، وحقل **Network** يُحسب وحده.
$ /ip address add address=192.168.10.1/24 interface=bridge
! نسيان /24 يجعل العنوان /32، فلا يرى الراوتر أي جهاز في الشبكة. ولا تضع عنوانًا على منفذ داخل Bridge.
+ ARP | ربط IP بعنوان MAC | /ip/arp | n-mac
جدول يقول إن هذا العنوان يملكه هذا الجهاز. الراوتر يملؤه بالسؤال على الشبكة.
? لتعرف هل الجهاز موجود فعلًا، حتى لو كان يمنع Ping.
$ /ip arp print where address=192.168.10.50
! ظهور IP بلا MAC يعني أن الجهاز لا يرد. وتغيّر MAC لنفس العنوان يعني غالبًا جهازين بنفس IP.
+ DHCP Client | أخذ عنوان من المزود | /ip/dhcp-client | addr
يجعل الراوتر يطلب عنوانًا وبوابة وDNS من المزود. الحالة السليمة **bound**.
$ /ip dhcp-client add interface=ether1 add-default-route=yes use-peer-dns=yes
! الحالة searching تعني أن لا أحد يرد: افحص الكابل، ثم اسأل المزود إن كان يربط الخط بعنوان MAC قديم.
+ DHCP Relay | تمرير طلبات DHCP | /ip/dhcp-relay | dhcp
طلب DHCP لا يعبر الراوتر. الـ Relay يأخذه من الشبكة ويسلمه لخادم مركزي في شبكة أخرى.
? شركة فيها خادم DHCP واحد لكل الفروع أو كل الـ VLAN.
$ /ip dhcp-relay add name=relay20 interface=vlan20 dhcp-server=10.0.0.5 local-address=192.168.20.1 disabled=no
! على الخادم المركزي يجب أن تكتب نفس العنوان في خانة relay، وأن يعرف الخادم طريق العودة إلى الشبكة.
+ Neighbors | الأجهزة المجاورة | /ip/neighbor | trouble
الأجهزة التي تعلن عن نفسها عبر MNDP أو LLDP أو CDP: اسمها وموديلها وعنوانها. زر **Discovery Settings** يحدد أين يعلن راوترك عن نفسه.
? لرسم خريطة شبكة لا تعرفها، أو لإيجاد راوتر نسيت عنوانه.
$ /ip neighbor print
$ /ip neighbor discovery-settings set discover-interface-list=LAN
! لا تتركه يعلن على منفذ الإنترنت. أنت تخبر الغرباء بالموديل والإصدار.
+ Packing | تجميع الحزم وضغطها | /ip/packing | queue
يجمع حزمًا صغيرة في حزمة واحدة، ويضغطها إن أردت. يجب ضبطه في الراوترين معًا.
? كان مفيدًا على وصلات لاسلكية ضعيفة وقديمة. اليوم نادر، لأن معظم البيانات مشفرة فلا تنضغط.
$ /ip packing add interface=wlan1 packing=simple unpacking=simple aggregated-size=1500
! يحتاج إلى Neighbor Discovery بين الطرفين، ويستهلك المعالج، ويزيد التأخير.
+ Services | أبواب الدخول إلى الراوتر | /ip/service | secure
الخدمات التي يستمع لها الراوتر: winbox على 8291، وssh على 22، وwww على 80، وغيرها. كل خدمة مفتوحة باب.
$ /ip service disable telnet,ftp,www,api,api-ssl
$ /ip service set winbox address=192.168.10.0/24
! تغيير رقم المنفذ ليس حماية. الحماية هي إغلاق ما لا تحتاجه، وتحديد من يصل، وجدار ناري في input.
+ Settings | سلوك IP العام | /ip/settings | flow
**ip-forward** يجعل الجهاز راوترًا، و**rp-filter** يرفض حزمًا بمصدر مزور، و**tcp-syncookies** يصمد أمام SYN flood. وتعرض أيضًا هل FastTrack يعمل فعلًا.
$ /ip settings print
$ /ip settings set tcp-syncookies=yes
! القيمة rp-filter=strict تكسر الشبكات التي فيها أكثر من خط إنترنت. استخدم loose هناك.
+ TFTP | خادم ملفات بسيط | /ip/tftp | backup
يعطي ملفات بلا كلمة سر. تستخدمه هواتف IP وأجهزة الإقلاع من الشبكة (PXE) لأخذ ملف إعدادها.
$ /ip tftp add ip-addresses=192.168.10.0/24 req-filename=phone.cfg real-filename=phone.cfg allow=yes read-only=yes
! لا توجد حماية فيه أصلًا، فاحصره في شبكتك الداخلية.
= Cloud
+ DDNS | اسم ثابت لراوتر عنوانه يتغير | /ip/cloud | wg
يعطيك MikroTik اسمًا مجانيًا ينتهي بـ sn.mynetname.net، ويحدّثه كلما تغير عنوانك العام.
? للوصول إلى بيتك عبر VPN عندما يتغير عنوان IP.
$ /ip cloud set ddns-enabled=yes
$ /ip cloud print
! إذا ظهر تحذير أن الراوتر خلف NAT فالاسم يشير إلى المزود وليس إليك، ولن تنجح الاتصالات الواردة. الحل هو Back To Home أو طلب عنوان عام.
+ Back To Home | دخول شبكتك من هاتفك | /ip/cloud | a-cloud
WireGuard جاهز يُضبط من تطبيق على الهاتف، ويمر عبر خوادم MikroTik إذا كنت خلف CGNAT.
$ /ip cloud set back-to-home-vpn=enabled
$ /ip cloud back-to-home-user print
! يحتاج إلى راوتر حقيقي مدعوم ولا يعمل على CHR. من تشاركه الدخول يصل إلى شبكتك، فاحذفه عند انتهاء الحاجة.
= DHCP Server
+ DHCP | الخوادم المفعلة | /ip/dhcp-server | dhcp
كل سطر خادم على واجهة، ومعه Pool العناوين ومدة الحجز. زر **DHCP Setup** ينشئ كل شيء بأسئلة بسيطة.
$ /ip dhcp-server add name=dhcp1 interface=bridge address-pool=pool1 lease-time=1h disabled=no
! الخادم باللون الأحمر يعني غالبًا أنه على منفذ داخل Bridge. انقله إلى الـ Bridge.
+ Networks | ما يأخذه الجهاز مع العنوان | /ip/dhcp-server/network | dhcp
البوابة وDNS واسم النطاق لكل شبكة. هنا تصلح مشكلة جهاز أخذ عنوانًا لكن بلا إنترنت.
$ /ip dhcp-server network add address=192.168.10.0/24 gateway=192.168.10.1 dns-server=192.168.10.1
! بعد التعديل لا تتغير الأجهزة فورًا. افصل الجهاز وأعد وصله ليأخذ القيم الجديدة.
+ Leases | الأجهزة التي أخذت عناوين | /ip/dhcp-server/lease | dhcp
العنوان وMAC واسم الجهاز ومتى ينتهي الحجز. زر **Make Static** يثبت العنوان، ومن السطر نفسه تحدد السرعة أو تمنع الجهاز.
$ /ip dhcp-server lease make-static [find address=192.168.10.50]
$ /ip dhcp-server lease set [find address=192.168.10.50] rate-limit=5M/20M comment="Printer"
! الحالة waiting تعني أن الحجز موجود لكن الجهاز غير متصل، وليست خطأ.
+ Options | معلومات إضافية للعملاء | /ip/dhcp-server/option | dhcp
لكل معلومة رقم. مثلًا 66 عنوان خادم TFTP للهواتف، و43 لعنوان مدير نقاط الوصول.
$ /ip dhcp-server option add name=tftp code=66 value="s'192.168.10.5'"
! صيغة القيمة مهمة: النص يوضع بين علامتين مفردتين داخل علامتين مزدوجتين. راجع حقل raw-value لتتأكد مما يُرسل.
+ Option Sets | مجموعات خيارات | /ip/dhcp-server/option/sets | dhcp
تجمع عدة Options باسم واحد، ثم تعطيها لخادم أو جهاز محدد.
$ /ip dhcp-server option sets add name=phones options=tftp
+ Alerts | كشف خادم دخيل | /ip/dhcp-server/alert | dhcp
ينبهك إذا وزّع جهاز آخر عناوين في شبكتك، مثل راوتر منزلي وصله موظف بالعكس. تكتب MAC خادمك في **valid-server** وكل ما عداه دخيل.
$ /ip dhcp-server alert add interface=bridge valid-server=AA:BB:CC:DD:EE:FF alert-timeout=1h disabled=no
! ينبه فقط ولا يمنع. للمنع استخدم dhcp-snooping على السويتش.
+ Matcher | تصنيف الأجهزة تلقائيًا | /ip/dhcp-server/matcher | dhcp
يقرأ خيارًا من طلب الجهاز، مثل نوع الشركة في الرقم 60، ويعطيه عناوين من Pool خاص.
? لتجعل كل هواتف IP في مدى منفصل دون أن تضيفها واحدًا واحدًا.
$ /ip dhcp-server matcher add name=phones server=dhcp1 address-pool=pool-phones code=60 value="yealink" matching-type=substring
! الجهاز الذي له Lease ثابت يبقى على عنوانه حتى لو طابق القاعدة.
= DNS
+ Settings | خوادم الأسماء والكاش | /ip/dns | dns
الخوادم التي يسألها الراوتر، وحجم الذاكرة، وDoH المشفر. **Allow Remote Requests** يجعل الراوتر خادم أسماء لأجهزتك.
$ /ip dns set servers=1.1.1.1,8.8.8.8 allow-remote-requests=yes cache-size=4096KiB
! إذا فعّلت Allow Remote Requests فامنع المنفذ 53 من الإنترنت لكل من UDP وTCP، وإلا استُخدم راوترك في الهجوم على غيرك.
+ Static | أسماء تصنعها بنفسك | /ip/dns/static | dns
تعطي جهازًا داخليًا اسمًا سهلًا، أو تحجب نطاقًا بالنوع NXDOMAIN، أو توجه نطاق الشركة إلى خادمها بالنوع FWD.
$ /ip dns static add name=nas.home.arpa address=192.168.10.5
$ /ip dns static add name=ads.example.com type=NXDOMAIN match-subdomain=yes
! تعمل فقط للأجهزة التي تستخدم الراوتر كخادم DNS. المتصفح الذي يستخدم DoH خاصًا به يتجاوزها.
+ Cache | الأسماء المحفوظة | /ip/dns/cache | dns
الإجابات التي يتذكرها الراوتر ومدة بقائها.
? بعد نقل موقع إلى سيرفر جديد وبقاء الاسم على العنوان القديم.
$ /ip dns cache flush
! جهاز المستخدم له كاش خاص أيضًا. على Windows نفّذ ipconfig /flushdns.
= Firewall
+ Filter Rules | السماح والمنع | /ip/firewall/filter | filter
القواعد تُقرأ من الأعلى إلى الأسفل، وأول قاعدة مطابقة تُنفذ. **input** لما يدخل إلى الراوتر نفسه، و**forward** لما يعبر منه، و**output** لما يخرج منه.
$ /ip firewall filter add chain=input connection-state=established,related action=accept
$ /ip firewall filter add chain=input in-interface-list=!LAN action=drop
! قبل كتابة قاعدة drop فعّل Safe Mode. وقاعدة drop عامة في الأعلى توقف كل ما تحتها.
+ NAT | تبديل العناوين | /ip/firewall/nat | nat
**srcnat** مع masquerade يخرج الشبكة إلى الإنترنت. و**dstnat** يوجه اتصالًا قادمًا إلى جهاز داخلي. و**redirect** يحول الاتصال إلى الراوتر نفسه.
$ /ip firewall nat add chain=srcnat out-interface-list=WAN action=masquerade
$ /ip firewall nat add chain=dstnat in-interface-list=WAN protocol=tcp dst-port=8443 action=dst-nat to-addresses=192.168.10.5 to-ports=443
! بدون تحديد الواجهة في dstnat ستخطف القاعدة اتصالات أجهزتك إلى كل المواقع على نفس المنفذ.
+ Mangle | وضع علامات | /ip/firewall/mangle | mangle
لا يمنع ولا يسمح، بل يضع علامة على الاتصال أو الحزمة أو المسار، ثم تستخدمها Queue Tree أو جدول توجيه.
$ /ip firewall mangle add chain=forward connection-state=new protocol=tcp dst-port=443 action=mark-connection new-connection-mark=web passthrough=yes
$ /ip firewall mangle add chain=forward connection-mark=web action=mark-packet new-packet-mark=web-p passthrough=no
! FastTrack يتجاوز Mangle. إذا بقيت العدادات شبه ثابتة فاستثنِ هذا الترافيك من FastTrack.
+ Raw | منع مبكر | /ip/firewall/raw | mangle
يفحص الحزمة قبل تتبع الاتصال، فيسقطها بأقل كلفة على المعالج. فيه سلسلتان: prerouting وoutput.
? لإسقاط قائمة عناوين كبيرة أو هجوم كثيف.
$ /ip firewall raw add chain=prerouting src-address-list=blacklist action=drop
! لا يعرف هل الحزمة رد على اتصالك، لأن connection-state غير متاح هنا.
+ Service Ports | مساعدات البروتوكولات | /ip/firewall/service-port | nat2
بعض البروتوكولات مثل FTP وSIP تكتب العنوان داخل البيانات فيكسرها NAT. هذه المساعدات تصلحه.
? إذا كانت مكالمات VoIP بلا صوت أو باتجاه واحد فجرّب تعطيل sip.
$ /ip firewall service-port print
$ /ip firewall service-port disable sip
! ليست قائمة المنافذ المفتوحة. لإغلاق خدمات الراوتر استخدم IP ثم Services.
+ Connections | الاتصالات الجارية | /ip/firewall/connection | flow
كل اتصال يمر الآن: المصدر والوجهة والحالة والحجم. زر **Tracking** فيه إعدادات تتبع الاتصال ومهلاته.
? لتعرف من يفتح آلاف الاتصالات، أو هل وصل الترافيك أصلًا.
$ /ip firewall connection print count-only
$ /ip firewall connection print where src-address~"192.168.10.50"
! بعد تعديل قاعدة NAT تبقى الاتصالات القديمة على حالها. احذفها من هنا حتى تُطبق القاعدة.
+ Address Lists | قوائم عناوين | /ip/firewall/address-list | mangle
اسم يجمع عناوين كثيرة، ويمكن أن يكون الإدخال شبكة أو اسم نطاق. ويمكن لقاعدة أن تضيف إليها تلقائيًا لمدة محددة.
$ /ip firewall address-list add list=admins address=192.168.10.10
$ /ip firewall address-list add list=blacklist address=203.0.113.0/24 timeout=1d
! الإدخال الذي له timeout يضيع عند إعادة التشغيل. الدائم يُحفظ على القرص.
+ Layer7 Protocols | البحث داخل المحتوى | /ip/firewall/layer7-protocol | a-fw
تعبير Regex يبحث في بداية كل اتصال عن نص معين.
$ /ip firewall layer7-protocol add name=demo regexp="example"
! لا يرى داخل HTTPS، ويستهلك المعالج بشدة. لحجب المواقع استخدم DNS أو tls-host، ولا تعتبر Layer7 حلًا عمليًا اليوم.
= Hotspot
+ Servers | خوادم صفحة الدخول | /ip/hotspot | hotspot
كل خادم على واجهة. زر **Hotspot Setup** ينشئ العناوين والـ Pool والقواعد كلها بخطوات.
$ /ip hotspot setup
$ /ip hotspot print
! لا تشغّله على الواجهة التي تدير الراوتر منها، فستطلب منك صفحة الدخول أنت أيضًا.
+ Server Profiles | شكل الدخول وطريقته | /ip/hotspot/profile | hotspot
اسم صفحة الدخول ومجلد ملفاتها، وطرق الدخول المقبولة، والشهادة، وتفعيل RADIUS.
$ /ip hotspot profile set [find name=hsprof1] dns-name=wifi.cafe.example login-by=http-chap,cookie html-directory=hotspot
! بدون شهادة موثوقة لا تُحمى صفحة الدخول بـ HTTPS. لا تستخدم فيها كلمات سر مهمة.
+ Users | الكروت المحلية | /ip/hotspot/user | hotspot
اسم وكلمة سر، ويمكن تحديد مدة الاستخدام أو كمية البيانات لكل كرت.
$ /ip hotspot user add name=card001 password=4821 profile=1hour limit-uptime=1h
! بعد انتهاء الكرت لا يُحذف وحده. احذفه بسكربت، أو استخدم User Manager للأعداد الكبيرة.
+ User Profiles | باقات الكروت | /ip/hotspot/user/profile | hotspot
السرعة وعدد الأجهزة لكل كرت (**shared-users**) ومهلة الخمول، وسكربت ينفذ عند الدخول أو الخروج.
$ /ip hotspot user profile add name=1hour rate-limit=2M/8M shared-users=1 keepalive-timeout=2m
! الترتيب هو رفع العميل ثم تنزيله، مثل PPP.
+ Active | من دخل الآن | /ip/hotspot/active | hotspot
المستخدمون الذين سجلوا الدخول، ومدة الجلسة والوقت المتبقي. حذف السطر يخرج المستخدم.
$ /ip hotspot active print
$ /ip hotspot active remove [find user=card001]
! مع تفعيل cookie قد يعود المستخدم تلقائيًا. احذف سطره من Cookies أيضًا.
+ Hosts | كل جهاز رآه الهوتسبوت | /ip/hotspot/host | hotspot
الأجهزة قبل الدخول وبعده. الحرف **A** يعني أنه سجل الدخول، و**P** يعني أنه مستثنى.
? عندما لا تفتح صفحة الدخول لشخص، تأكد أولًا أن جهازه ظاهر هنا.
$ /ip hotspot host print
+ IP Bindings | استثناء وحظر | /ip/hotspot/ip-binding | hotspot
**bypassed** يدخل بلا صفحة، مثل الطابعة والكاميرا. و**blocked** ممنوع تمامًا. و**regular** عادي مع إمكانية تثبيت عنوانه.
$ /ip hotspot ip-binding add mac-address=AA:BB:CC:DD:EE:FF type=bypassed comment="Printer"
! أي شخص يقلد عنوان MAC المستثنى يدخل مجانًا. لا تستثنِ إلا الضروري.
+ Service Ports | مساعد البروتوكولات | /ip/hotspot/service-port | hotspot
البروتوكولات التي يساعدها الهوتسبوت عند تبديل العناوين، مثل FTP. نادرًا ما تلمسها.
$ /ip hotspot service-port print
! ليست منافذ صفحة الدخول، رغم أن الاسم يوحي بذلك.
+ Walled Garden | مواقع قبل الدخول بالاسم | /ip/hotspot/walled-garden | hotspot
مواقع HTTP وHTTPS مسموحة قبل تسجيل الدخول، حسب اسم النطاق.
? للسماح بموقع الفندق أو صفحة الدفع قبل شراء الكرت.
$ /ip hotspot walled-garden add dst-host=*.hotel.example action=allow
! المواقع الكبيرة تأخذ ملفات من نطاقات أخرى. إذا ظهرت الصفحة مكسورة فأضف تلك النطاقات أيضًا.
+ Walled Garden IP List | مواقع قبل الدخول بالعنوان | /ip/hotspot/walled-garden/ip | hotspot
نفس الفكرة لكن بالعنوان والبروتوكول والمنفذ، وتعمل لأي خدمة وليس للمواقع فقط.
$ /ip hotspot walled-garden ip add dst-address=192.168.10.5 protocol=tcp dst-port=443 action=accept
+ Cookies | تذكّر الدخول | /ip/hotspot/cookie | hotspot
جلسات محفوظة تجعل الجهاز يدخل وحده في المرة القادمة. مدتها من Server Profile.
$ /ip hotspot cookie print
! إذا أوقفت كرتًا وبقي صاحبه يدخل فاحذف الـ Cookie الخاص به.
= IPsec
+ Profiles | تشفير المرحلة الأولى | /ip/ipsec/profile | s2s
كيف يتعارف الطرفان: الخوارزمية ومجموعة DH ومدة المفتاح وفحص بقاء الطرف الآخر (DPD).
$ /ip ipsec profile add name=p1 hash-algorithm=sha256 enc-algorithm=aes-256 dh-group=modp2048 lifetime=8h
! يجب أن تتطابق الخوارزميات في الطرفين. لا تستخدم md5 ولا des ولا modp1024.
+ Peers | الطرف الآخر | /ip/ipsec/peer | s2s
عنوان الطرف البعيد ونوع التبادل. اختر **ike2** دائمًا إن أمكن.
$ /ip ipsec peer add name=branch address=203.0.113.2/32 profile=p1 exchange-mode=ike2
+ Identities | كيف تثبت هويتك | /ip/ipsec/identity | s2s
كلمة سر مشتركة أو شهادة أو اسم مستخدم لكل Peer.
$ /ip ipsec identity add peer=branch auth-method=pre-shared-key secret="LONG-RANDOM-SECRET"
! كلمة سر قصيرة يمكن تخمينها. استخدم 30 حرفًا عشوائيًا أو أكثر، أو شهادة.
+ Proposals | تشفير المرحلة الثانية | /ip/ipsec/proposal | s2s
تشفير البيانات نفسها. **pfs-group** يصنع مفتاحًا جديدًا مستقلًا كل فترة.
$ /ip ipsec proposal add name=p2 auth-algorithms=sha256 enc-algorithms=aes-256-cbc pfs-group=modp2048
! إذا نجحت المرحلة الأولى وفشلت الثانية فالخطأ غالبًا هنا أو في Policies.
+ Policies | ما الذي يُشفّر | /ip/ipsec/policy | s2s
تحدد أن الترافيك من هذه الشبكة إلى تلك يدخل النفق. الحالة السليمة **established**.
$ /ip ipsec policy add peer=branch tunnel=yes src-address=192.168.10.0/24 dst-address=192.168.20.0/24 proposal=p2
! قاعدة masquerade تغيّر المصدر قبل الـ Policy فلا يدخل النفق. ضع فوقها قاعدة accept بين الشبكتين.
+ Groups | مجموعات قوالب | /ip/ipsec/policy/group | l2tp
تجمع قوالب Policy حتى تستخدمها Identity عند إنشاء سياسات تلقائية للعملاء المتنقلين.
$ /ip ipsec policy group add name=roadwarrior
+ Mode Configs | عناوين للعملاء | /ip/ipsec/mode-config | l2tp
يعطي عميل IKEv2 عنوانًا وDNS والشبكات التي يصل إليها. ويمكن أن يعمل العكس عندما يكون راوترك هو العميل.
$ /ip ipsec mode-config add name=rw address-pool=vpn-pool split-include=192.168.10.0/24 system-dns=yes
+ Users | مستخدمو IPsec | /ip/ipsec/identity | l2tp
تبويب من إصدارات قديمة. في RouterOS 7 لم تعد له قائمة مستقلة: اسم المستخدم وكلمة السر يُكتبان في **Identities**.
$ /ip ipsec identity print detail
! إذا وجدت شرحًا يطلب ip ipsec user فهو مكتوب لإصدار قديم.
+ Active Peers | المتصلون الآن | /ip/ipsec/active-peers | s2s
الأطراف التي نجحت معها المرحلة الأولى، ومدة الاتصال.
? أول فحص عند تعطل نفق: إذا كانت القائمة فارغة فالمشكلة في المرحلة الأولى.
$ /ip ipsec active-peers print
$ /ip ipsec active-peers kill-connections
! الأمر الثاني يقطع كل الأنفاق، وليس نفقًا واحدًا.
+ Installed SAs | المفاتيح العاملة | /ip/ipsec/installed-sa | s2s
مفتاح لكل اتجاه مع عداد البايتات.
? إذا زاد عداد اتجاه واحد فقط فالطرف الآخر لا يرد، والمشكلة غالبًا توجيه أو جدار ناري عنده.
$ /ip ipsec installed-sa print
! هذه الشاشة تعرض مفاتيح التشفير. لا تنشر صورتها.
+ Statistics | عدادات الأخطاء | /ip/ipsec/statistics | s2s
عداد لكل نوع خطأ، مثل in-no-states أو out-no-states.
? راقب أي عداد يزيد أثناء الاختبار، فاسمه يدلك على السبب.
$ /ip ipsec statistics print
= Pool
+ Pools | نطاقات عناوين | /ip/pool | dhcp
مدى تأخذ منه خدمات DHCP وHotspot وPPP. **next-pool** يُستخدم عند امتلاء الأول.
$ /ip pool add name=pool1 ranges=192.168.10.100-192.168.10.200
! لا تضع داخل المدى عنوان الراوتر أو أجهزة عناوينها مكتوبة يدويًا.
+ Used Addresses | العناوين المستخدمة | /ip/pool/used | dhcp
أي عنوان مأخوذ ومن أي خدمة.
? عندما لا تأخذ الأجهزة الجديدة عناوين، تأكد أن المدى لم يمتلئ.
$ /ip pool used print
= Routes
+ Routes | جدول التوجيه | /ip/route | static
لكل شبكة طريق. **0.0.0.0/0** هو الطريق إلى كل شيء، أي الإنترنت. الحرف **A** يعني مستخدم الآن، و**s** ثابت، و**D** تلقائي.
$ /ip route add dst-address=192.168.20.0/24 gateway=10.0.0.2
$ /ip route add dst-address=0.0.0.0/0 gateway=198.51.100.1 distance=2 check-gateway=ping
! الأدق يفوز أولًا، ثم الأقل distance. ولا تنسَ طريق العودة على الراوتر الآخر.
+ Nexthops | القفزات التالية | /routing/nexthop | failover
كل بوابة يستخدمها الراوتر وهل يمكن الوصول إليها. الحقل **gw-state** يبين: reachable أو recursive أو unreachable. في v7 تجدها في قائمة Routing.
? لتعرف لماذا بقي طريق غير فعال، خصوصًا مع البوابات المتداخلة (Recursive).
$ /routing nexthop print
= SMB
+ Shares | مجلدات مشاركة | /ip/smb/shares | a-cont
مجلد على قرص الراوتر تفتحه من Windows مثل أي جهاز في الشبكة.
$ /ip smb shares add name=files directory=usb1/files valid-users=ali
$ /ip smb set enabled=yes interfaces=bridge
! الراوتر ليس NAS. استخدمه لملفات قليلة، ولا تفتح SMB على الإنترنت أبدًا.
+ Users | مستخدمو المشاركة | /ip/smb/users | a-cont
حسابات مستقلة عن حسابات دخول الراوتر.
$ /ip smb users add name=ali password="CHANGE-ME" read-only=no
! تأكد أن المستخدم guest معطل، حتى لا يدخل أي شخص بلا كلمة سر.
= SNMP
+ Communities | من يقرأ بيانات المراقبة | /snmp/community | monitor
اسم يعمل مثل كلمة سر لبرامج المراقبة مثل Zabbix. الإصدار 3 يضيف مستخدمًا وتشفيرًا.
$ /snmp community set [find default=yes] name=mon-7f3k addresses=192.168.10.5/32 read-access=yes write-access=no
! الاسم public معروف للجميع. غيّره، ولا تفعّل الكتابة.
+ Trap Settings | التشغيل والتنبيهات | /snmp | monitor
من نافذة SNMP Settings تشغّل الخدمة وتكتب الموقع والمسؤول، والعنوان الذي يُرسل إليه Trap وهو تنبيه يرسله الراوتر من نفسه.
$ /snmp set enabled=yes contact="IT" location="Rack 1" trap-target=192.168.10.5 trap-version=2
$ /snmp set trap-generators=interfaces trap-interfaces=ether1
! Trap قد يضيع في الطريق. لا تعتمد عليه وحده، واجعل البرنامج يسأل الراوتر دوريًا أيضًا.
= Socks
+ Settings | تشغيل بروكسي SOCKS | /ip/socks | harden
بروكسي عام يمرر أي اتصال TCP نيابة عن العميل، على المنفذ 1080.
$ /ip socks print
$ /ip socks set enabled=no
! وجوده مفعلًا دون علمك علامة معروفة على راوتر مخترق. افحصه في كل راوتر تستلمه.
+ Access | من يستخدمه | /ip/socks/access | harden
قواعد سماح ومنع بالترتيب.
$ /ip socks access add src-address=192.168.10.10 action=allow
$ /ip socks access add action=deny
! بدون قاعدة deny في النهاية قد يستخدمه أي شخص يصل إلى المنفذ.
+ Users | حسابات البروكسي | /ip/socks/users | harden
اسم وكلمة سر، وتعمل مع الإصدار 5 عند اختيار auth-method=password.
$ /ip socks users add name=ali password="CHANGE-ME"
$ /ip socks set version=5 auth-method=password
+ Connections | الاتصالات الجارية | /ip/socks/connections | harden
من يستخدم البروكسي الآن وإلى أين.
? لو وجدت عناوين غريبة هنا فتعامل مع الراوتر كأنه مخترق.
$ /ip socks connections print
= Traffic Flow
+ Settings | تصدير بيانات الترافيك | /ip/traffic-flow | a-flow
يلخص كل اتصال: من كلّم من وكم نقل، ثم يرسله إلى برنامج يحفظه ويرسمه.
$ /ip traffic-flow set enabled=yes interfaces=ether1
! يرسل ملخصًا فقط ولا يحفظ شيئًا على الراوتر. بلا برنامج مستلم لن تجد تاريخًا ترجع إليه.
+ Targets | البرنامج المستلم | /ip/traffic-flow/target | a-flow
عنوان الخادم ومنفذه والإصدار. استخدم 9 أو IPFIX مع البرامج الحديثة.
$ /ip traffic-flow target add dst-address=192.168.10.5 port=2055 version=9
! البيانات تمر بلا تشفير وتكشف سلوك المستخدمين. أبقها داخل الشبكة.
= UPnP
+ Interfaces | فتح المنافذ تلقائيًا | /ip/upnp/interfaces | a-fw
تسمح للألعاب والبرامج بفتح منفذ على الراوتر وحدها. تحدد أي واجهة داخلية وأيها خارجية.
? في بيت فيه جهاز ألعاب يشتكي من NAT Strict.
$ /ip upnp interfaces add interface=bridge type=internal
$ /ip upnp interfaces add interface=ether1 type=external
$ /ip upnp set enabled=yes
! أي برنامج خبيث داخل الشبكة يستطيع فتح منفذ أيضًا. لا تفعّله في شركة.
= Web Proxy
+ Settings | تشغيل البروكسي | /ip/proxy | a-dns
يستقبل طلبات HTTP ويمررها، وقد يحفظ نسخة من الملفات.
$ /ip proxy set enabled=yes port=8080 max-cache-size=none
! معظم الإنترنت اليوم HTTPS ولا يستطيع البروكسي حفظه ولا رؤية محتواه. فائدته الآن محدودة جدًا، وتركه مفتوحًا للإنترنت خطر.
+ Access | حظر المواقع | /ip/proxy/access | a-dns
سماح أو منع أو تحويل حسب اسم الموقع أو المسار.
$ /ip proxy access add dst-host=*.example.com action=deny
$ /ip proxy access add src-address=192.168.10.0/24 action=allow
$ /ip proxy access add action=deny
! لحجب مواقع HTTPS استخدم DNS Static أو Adlist أو قاعدة tls-host.
+ Direct | تجاوز البروكسي الأعلى | /ip/proxy/direct | a-dns
إذا كان بروكسيك يرسل طلباته إلى بروكسي آخر (parent)، فهذه القواعد تحدد المواقع التي يذهب إليها مباشرة.
$ /ip proxy direct add dst-host=*.local.example action=allow
! لا تأثير لها إذا لم تضبط parent-proxy.
+ Cache | قواعد الحفظ | /ip/proxy/cache | a-dns
أي الطلبات يُسمح بحفظ نسخة منها.
$ /ip proxy cache add path=*.iso action=allow
$ /ip proxy cache add action=deny
+ Cache Contents | الملفات المحفوظة | /ip/proxy/cache-contents | a-dns
الملفات الموجودة الآن في الكاش وحجمها.
$ /ip proxy cache-contents print
! كثرة الكتابة تتلف ذاكرة الراوتر الداخلية مع الوقت. استخدم قرصًا خارجيًا.
+ Connections | الاتصالات عبر البروكسي | /ip/proxy/connections | a-dns
من يستخدم البروكسي الآن ومع أي خادم.
? لتتأكد أن قاعدة redirect توصل الترافيك إلى البروكسي فعلًا.
$ /ip proxy connections print
