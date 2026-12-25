# bridge0 | الواجهات وأول Bridge | 20 | تجمع منافذ LAN في شبكة واحدة وتفهم لماذا العنوان يوضع على الـ Bridge.
كل منفذ في RouterOS مستقل. إذا أردت أن تعمل عدة منافذ كسويتش واحد، تجمعها داخل **Bridge**.
%% الإنترنت ~ether1~ R1;bridge 192.168.88.1 ~ether3~ أجهزة LAN
```
/interface bridge add name=bridge comment="LAN"
/interface bridge port add bridge=bridge interface=ether3
/interface bridge port add bridge=bridge interface=ether4
# لا تنس قائمة LAN
/interface list member add list=LAN interface=bridge
```
## القاعدة الذهبية
بعد دخول المنفذ في bridge يصبح مجرد منفذ سويتش. العنوان وDHCP server والقواعد توضع على **bridge** نفسه، وليس على ether3.
!> وضع العنوان على منفذ عضو في bridge خطأ مشهور جدًا، ونتيجته ARP وDHCP يعملان مرة ويفشلان مرة.
## فحص الواجهة
```
/interface ethernet monitor ether1 once
/interface print stats
/interface ethernet print stats
```
انظر إلى `rate` و`full-duplex`. منفذ جيجابت يعمل على 100Mbps غالبًا سببه كابل أو كبسة فيها زوج مقطوع، لأن الجيجابت يحتاج الأزواج الأربعة. وزيادة عداد `rx-fcs-error` تعني كابلًا تالفًا أو تشويشًا.
## Hardware Offload
على الأجهزة الحقيقية يظهر الحرف `H` أمام منفذ الـ bridge. معناه أن شريحة السويتش تمرر الترافيك بدون المعالج. على CHR لن تراه، وهذا طبيعي.
@@ ابنِ LAN
- أنشئ bridge باسم `bridge` وأدخل فيه ether3.
- أضف bridge إلى قائمة LAN، واحذف ether3 من القائمة إن كان مضافًا.
- أبقِ ether2 خارج الـ bridge كمنفذ إدارة منفصل.
@= الأمر `/interface bridge port print` يعرض ether3 تحت bridge.
@= الأمر `/interface list member print` لا يعرض ether3 مباشرة.
!! أنشئ bridge باسم bridge => /interface bridge add name=bridge
!! أدخل ether3 في bridge => /interface bridge port add bridge=bridge interface=ether3
?? المنفذ ether3 عضو في bridge. أين تضع عنوان LAN؟
- على ether3
+ على bridge
- على الاثنين
= المنفذ العضو طبقة ثانية فقط، والواجهة المنطقية هي bridge.
?? منفذ جيجابت يتصل بسرعة 100Mbps. ما السبب الأكثر احتمالًا؟
+ زوج مقطوع في الكابل أو كبسة سيئة
- إعداد NAT خاطئ
- عنوان IP مكرر
= سرعة 100 تكفيها زوجان، والجيجابت يحتاج أربعة.
?? ماذا يعني الحرف H أمام منفذ bridge؟
- المنفذ معطل
+ التمرير يتم بواسطة شريحة السويتش
- المنفذ مخفي
= Hardware offload يوفر المعالج ويعطي سرعة كاملة.

# addr | العناوين والاتصال بالمزود | 25 | توصل الراوتر بالإنترنت بأي طريقة يعطيك إياها المزود.
## عنوان LAN
```
/ip address add address=192.168.88.1/24 interface=bridge comment="LAN gateway"
```
اكتب القناع دائمًا. إذا كتبت `192.168.88.1` فقط سيعتبره الراوتر `/32` ولن تتصل به الأجهزة. وعند إضافة العنوان يضيف النظام مسارًا متصلًا تلقائيًا.
## ثلاث طرق للإنترنت
**الأولى: DHCP client**، عندما يعطيك المزود العنوان تلقائيًا.
```
/ip dhcp-client add interface=ether1 disabled=no
/ip dhcp-client print
```
الحالة المطلوبة هي `bound`. إذا بقيت `searching` فالمشكلة قبل الراوتر: كابل أو VLAN أو المزود.
**الثانية: عنوان ثابت.**
```
/ip address add address=203.0.113.10/29 interface=ether1
/ip route add dst-address=0.0.0.0/0 gateway=203.0.113.9
/ip dns set servers=1.1.1.1,8.8.8.8
```
**الثالثة: PPPoE client**، وهي الشائعة مع خطوط DSL والفايبر.
```
/interface pppoe-client add name=pppoe-wan interface=ether1 user="user@isp" password="secret" add-default-route=yes use-peer-dns=yes disabled=no
/interface list member add list=WAN interface=pppoe-wan
```
!> مع PPPoE الإنترنت يخرج من `pppoe-wan` وليس من ether1. إذا كتبت NAT على ether1 فلن يعمل. لهذا نستخدم قائمة WAN.
## ترتيب الفحص
```
/ping 1.1.1.1 count=4
/ping google.com count=4
/ip route print where dst-address=0.0.0.0/0
```
نجح الأول وفشل الثاني؟ المشكلة DNS. فشل الاثنان؟ راجع المسار الافتراضي ثم الواجهة.
@@ وصّل R1
- ضع 192.168.88.1/24 على bridge.
- تأكد أن DHCP client على ether1 في حالة bound.
- احذف DHCP client، وأعد الاتصال بعنوان ثابت من شبكة VirtualBox: العنوان 10.0.2.15/24 والبوابة 10.0.2.2.
- أرجع DHCP client في النهاية، واحذف الإعداد الثابت.
@= تجاوز `ping 1.1.1.1` بالطريقتين.
@= عندك مسار افتراضي واحد فقط في النهاية.
!! أضف العنوان 192.168.88.1/24 على bridge => /ip address add address=192.168.88.1/24 interface=bridge
!! أضف DHCP client مفعّلًا على ether1 => /ip dhcp-client add interface=ether1 disabled=no
!! أضف مسارًا افتراضيًا عبر 203.0.113.9 => /ip route add dst-address=0.0.0.0/0 gateway=203.0.113.9
?? أضفت العنوان 192.168.88.1 بدون قناع. ماذا يحدث؟
- يستخدم /24 تلقائيًا
+ يُسجّل كـ /32 فلا تصل إليه أجهزة LAN
- يرفض الأمر
= بدون شبكة متصلة لا يعرف الراوتر أن الأجهزة موجودة على هذه الواجهة.
?? ينجح ping 1.1.1.1 ويفشل ping google.com. ما السبب؟
- NAT
+ DNS
- الكابل
= الوصول بالعنوان ناجح، إذن المشكلة في ترجمة الاسم.
?? الاتصال PPPoE على ether1. ما واجهة الخروج للإنترنت؟
+ واجهة pppoe
- ether1
- bridge
= الواجهة ether1 تحمل النفق فقط.

# dhcp | خادم DHCP باحتراف | 25 | توزّع العناوين، وتثبّت الأجهزة المهمة، وتكتشف خادم DHCP الدخيل.
## كيف يحصل الجهاز على عنوان؟
أربع خطوات اسمها **DORA**: الجهاز يصرخ Discover، والخادم يعرض Offer، والجهاز يطلب Request، والخادم يؤكد ACK. كلها ببث على نفس الشبكة، لذلك لا تعبر الراوتر إلا بوجود DHCP Relay.
## البناء من ثلاث قطع
```
# 1. من أين نوزع؟
/ip pool add name=lan-pool ranges=192.168.88.100-192.168.88.200
# 2. على أي واجهة؟
/ip dhcp-server add name=lan-dhcp interface=bridge address-pool=lan-pool lease-time=1h disabled=no
# 3. ماذا نخبر الأجهزة؟
/ip dhcp-server network add address=192.168.88.0/24 gateway=192.168.88.1 dns-server=192.168.88.1
```
نسيان القطعة الثالثة يعطي أجهزة تأخذ عنوانًا بلا بوابة، فلا تصل للإنترنت.
## كيف تختار المدة والنطاق؟
- مكتب ثابت: مدة 8 ساعات إلى يوم.
- مقهى أو ضيوف: من 30 دقيقة إلى ساعة، حتى لا ينفد النطاق.
- اترك جزءًا خارج pool للسيرفرات والطابعات، مثل من 2 إلى 99.
## تثبيت عنوان لجهاز
```
/ip dhcp-server lease print
/ip dhcp-server lease make-static [find address=192.168.88.150]
/ip dhcp-server lease add address=192.168.88.20 mac-address=AA:BB:CC:DD:EE:FF server=lan-dhcp comment="Printer"
```
هذا أفضل من ضبط العنوان يدويًا على الجهاز، لأن كل العناوين تبقى موثقة في مكان واحد.
## خادم DHCP دخيل
أحدهم وصل راوتره البيتي بالشبكة، وصارت الأجهزة تأخذ عناوين غريبة. الحماية على مستوى الـ bridge:
```
/interface bridge set bridge dhcp-snooping=yes
# المنفذ الموثوق فقط هو الذي خلفه خادم DHCP شرعي
/interface bridge port set [find interface=ether3] trusted=no
```
> سؤال مقابلات متكرر: الجهاز أخذ عنوان 169.254.x.x. معناه أنه لم يتلقَ أي رد DHCP، فاختار لنفسه عنوانًا.
@@ وزّع العناوين
- أنشئ DHCP على bridge بنطاق من 100 إلى 200.
- على R2 أضف DHCP client على ether1 وتأكد أنه أخذ عنوانًا.
- ثبّت لـ R2 العنوان 192.168.88.50.
- تعمّد حذف سطر network، وجدد العنوان، ولاحظ ماذا ينقص على R2. ثم أرجعه.
@= الحالة على R1 تظهر `bound` وعلى R2 كذلك.
@= بعد التجديد أخذ R2 العنوان 192.168.88.50.
@= كتبت ما الذي اختفى عند حذف network.
!! أنشئ pool باسم lan-pool من 192.168.88.100 إلى 192.168.88.200 => /ip pool add name=lan-pool ranges=192.168.88.100-192.168.88.200
!! أعلن للشبكة 192.168.88.0/24 أن البوابة وخادم DNS هما 192.168.88.1 => /ip dhcp-server network add address=192.168.88.0/24 gateway=192.168.88.1 dns-server=192.168.88.1
!! ثبّت العنوان الذي أخذه الجهاز 192.168.88.150 => /ip dhcp-server lease make-static [find address=192.168.88.150]
?? الأجهزة تأخذ عناوين لكنها بلا بوابة. ما الناقص؟
- ip pool
+ dhcp-server network
- dhcp-client
= سطر network هو الذي يحمل البوابة وDNS.
?? مقهى فيه 300 زائر يوميًا وpool من 200 عنوان، وينفد بعد الظهر. ما أسرع حل منطقي؟
+ تقصير lease-time ثم توسيع الشبكة إن لزم
- إيقاف DHCP
- زيادة سرعة الخط
= الزوار يغادرون والعناوين تبقى محجوزة حتى تنتهي المدة.
?? ماذا يعني العنوان 169.254.10.5 على جهاز ويندوز؟
- عنوان عام
+ لم يصل رد من أي خادم DHCP
- الجهاز خلف CGNAT
= افحص الكابل وVLAN وحالة الخادم.

# dns | خدمة DNS والأسماء المحلية | 20 | تجعل الراوتر خادم أسماء سريعًا وآمنًا لشبكتك.
```
/ip dns set servers=1.1.1.1,8.8.8.8 allow-remote-requests=yes cache-size=4096KiB
/ip dns print
/ip dns cache print
/ip dns cache flush
```
الخيار `allow-remote-requests=yes` يجعل الراوتر يجيب أجهزة الشبكة.
!> هذا الخيار يفتح الخدمة على **كل** الواجهات، ومنها الإنترنت. راوتر يجيب DNS للعالم يُستغل في هجمات التضخيم ويستهلك خطك. يجب أن تمنع قواعد input الوصول إليه من WAN.
## أسماء محلية
```
/ip dns static add name=nas.lan address=192.168.88.20
/ip dns static add name=router.lan address=192.168.88.1
```
الآن يفتح الموظف `nas.lan` بدل حفظ الأرقام.
## DNS مشفّر DoH
```
/tool fetch url=https://curl.se/ca/cacert.pem
/certificate import file-name=cacert.pem passphrase=""
/ip dns set use-doh-server=https://1.1.1.1/dns-query verify-doh-cert=yes
```
يخفي أسئلة DNS عن المزود، لكنه لا يخفي عناوين IP التي تزورها. ولا تستخدمه بلا شهادة، لأن `verify-doh-cert=no` يلغي فائدة التشفير أمام من ينتحل الخادم.
## إجبار الأجهزة على DNS الراوتر
بعض الأجهزة فيها DNS مكتوب يدويًا. نحوّل طلباتها إلى الراوتر:
```
/ip firewall nat add chain=dstnat in-interface-list=LAN protocol=udp dst-port=53 action=redirect to-ports=53 comment="Force DNS"
/ip firewall nat add chain=dstnat in-interface-list=LAN protocol=tcp dst-port=53 action=redirect to-ports=53
```
القاعدة لا تمسك DoH الذي يعمل داخل HTTPS على 443. منعه يحتاج قوائم عناوين وسياسة على الأجهزة.
@@ خادم أسماء
- فعّل DNS على R1، واجعل DHCP يوزع 192.168.88.1 كخادم أسماء.
- أضف الاسم `r2.lan` ليشير إلى 192.168.88.50.
- من R2 نفّذ ping على الاسم.
- امسح cache، واطلب نفس الاسم مرتين، ولاحظ فرق الزمن.
@= الأمر `/ping r2.lan` ينجح من R2.
@= الأمر `/ip dns cache print` يعرض الأسماء التي طلبتها.
!! اجعل الراوتر يستخدم 1.1.1.1 و8.8.8.8 ويجيب أجهزة الشبكة => /ip dns set servers=1.1.1.1,8.8.8.8 allow-remote-requests=yes
!! أضف الاسم nas.lan للعنوان 192.168.88.20 => /ip dns static add name=nas.lan address=192.168.88.20
?? ما خطر allow-remote-requests بلا جدار ناري؟
+ يصبح الراوتر خادم DNS مفتوحًا للإنترنت
- يتوقف DHCP
- تُحذف الأسماء المحلية
= يُستغل في هجمات تضخيم على الآخرين من خلال خطك.
?? ما وظيفة action=redirect؟
- يحظر الطلب
+ يحوّل الوجهة إلى الراوتر نفسه
- يغير عنوان المصدر
= هو حالة خاصة من dst-nat وجهتها الراوتر.
?? غيّرت سجل DNS وما زال العنوان القديم يظهر. ماذا تجرب أولًا؟
- إعادة ضبط الراوتر
+ مسح cache على الراوتر ثم على الجهاز
- تغيير الكابل
= الجهاز نفسه يحتفظ بنسخة أيضًا.

# nat | NAT وخروج الشبكة للإنترنت | 30 | تشغّل الإنترنت لكل الأجهزة وتنشر خدمة داخلية بأمان.
الأجهزة الداخلية تملك عناوين خاصة لا يعرفها الإنترنت. **srcnat** يبدّل عنوان المصدر عند الخروج، و**dstnat** يبدّل عنوان الوجهة عند الدخول.
%% جهازك;192.168.88.50 ~قبل NAT~ R1;masquerade ~بعد NAT~ الإنترنت;203.0.113.10
## إخراج الشبكة
```
/ip firewall nat add chain=srcnat out-interface-list=WAN action=masquerade comment="LAN to internet"
```
الفعل `masquerade` يأخذ عنوان الواجهة الحالي، ويناسب العنوان المتغير. عندك عنوان ثابت؟ استخدم `src-nat`، فهو أدق وأخف عند انقطاع الخط:
```
/ip firewall nat add chain=srcnat out-interface-list=WAN action=src-nat to-addresses=203.0.113.10
```
!> لا تكتب masquerade بدون `out-interface-list`. ستخفي كل عناوين الشبكة عن بعضها، وتفقد معرفة المصدر الحقيقي في السجلات.
## نشر خدمة داخلية
سيرفر ويب على `192.168.88.10` ونريد الوصول إليه من الخارج:
```
/ip firewall nat add chain=dstnat in-interface-list=WAN protocol=tcp dst-port=443 action=dst-nat to-addresses=192.168.88.10 to-ports=443 comment="Web server"
```
ولا تنشر أبدًا سطح المكتب البعيد أو WinBox أو كاميرات بهذه الطريقة. استخدم VPN من المرحلة السابعة.
## إعداد كامل من الصفر
هذا كل ما تحتاجه شبكة صغيرة قبل الجدار الناري. حاول كتابته من ذاكرتك:
```
/interface bridge add name=bridge
/interface bridge port add bridge=bridge interface=ether3
/interface list add name=WAN
/interface list add name=LAN
/interface list member add list=WAN interface=ether1
/interface list member add list=LAN interface=bridge
/ip address add address=192.168.88.1/24 interface=bridge
/ip dhcp-client add interface=ether1 disabled=no
/ip pool add name=lan-pool ranges=192.168.88.100-192.168.88.200
/ip dhcp-server add name=lan-dhcp interface=bridge address-pool=lan-pool disabled=no
/ip dhcp-server network add address=192.168.88.0/24 gateway=192.168.88.1 dns-server=192.168.88.1
/ip dns set servers=1.1.1.1 allow-remote-requests=yes
/ip firewall nat add chain=srcnat out-interface-list=WAN action=masquerade
```
> العداد هو صديقك. إذا كان عداد القاعدة صفرًا والترافيك موجود، فالشروط لا تطابق.
@@ شبكة كاملة ضد الساعة
- امسح R1 بالخيار no-defaults.
- ابنِ الشبكة كاملة من ذاكرتك حتى يصل R2 للإنترنت. الهدف أقل من 15 دقيقة.
- أعدها مرة ثانية، والهدف أقل من 7 دقائق.
- الصق export النهائي في خانة الإجابة.
@= من R2 ينجح `/ping 1.1.1.1` و`/ping google.com`.
@= عداد قاعدة masquerade يزيد.
!! أخرج الشبكة للإنترنت باستخدام masquerade وقائمة WAN => /ip firewall nat add chain=srcnat out-interface-list=WAN action=masquerade
!! حوّل TCP 443 القادم من WAN إلى 192.168.88.10 على نفس المنفذ => /ip firewall nat add chain=dstnat in-interface-list=WAN protocol=tcp dst-port=443 action=dst-nat to-addresses=192.168.88.10 to-ports=443
?? متى تفضّل src-nat على masquerade؟
- مع عنوان WAN متغير
+ مع عنوان WAN ثابت
- لا فرق أبدًا
= masquerade يعيد اكتشاف العنوان ويمسح اتصالات الواجهة عند انقطاعها، وهذا غير لازم مع عنوان ثابت.
?? R1 يصل للإنترنت وأجهزة LAN لا تصل رغم أن عناوينها وبواباتها صحيحة. ما أول شيء تفحصه؟
+ قاعدة srcnat وعدادها
- كلمة سر WinBox
- اسم الراوتر
= الراوتر يخرج بعنوانه هو، والأجهزة تحتاج NAT.
?? ما المشكلة في masquerade بلا تحديد واجهة خروج؟
- لا تعمل نهائيًا
+ تخفي المصدر الحقيقي حتى بين الشبكات الداخلية
- تمنع DHCP
= السيرفر الداخلي سيرى كل الزوار بعنوان الراوتر.
