# l2 | كيف يفكر السويتش: MAC وSTP | 25 | تفهم جدول MAC والحلقات ولماذا قد تتوقف شبكة كاملة بسبب كابل واحد.
السويتش يتعلم. كلما دخل إطار من منفذ، يسجل عنوان MAC المصدر ومنفذه. وعند الإرسال يبحث عن الوجهة في الجدول. إذا لم يجدها يرسل إلى كل المنافذ، وهذا اسمه **Flooding**.
```
/interface bridge host print
/ip arp print
```
جدول `bridge host` يربط MAC بالمنفذ. وجدول `arp` يربط IP بعنوان MAC. بهما تجد مكان أي جهاز في المبنى: من IP إلى MAC، ومن MAC إلى المنفذ.
## الحلقة: كابوس الطبقة الثانية
إذا وصلت سويتشين بكابلين بلا حماية، يدور إطار البث إلى الأبد ويتضاعف، لأن إطار Ethernet لا يحمل عداد TTL. خلال ثوانٍ يصل المعالج إلى 100% وتتوقف الشبكة. هذا هو **Broadcast Storm**.
## الحل: RSTP
البروتوكول يختار سويتشًا رئيسيًا اسمه Root Bridge، ثم يوقف المسارات الزائدة. إذا انقطع المسار الأساسي يفتح البديل.
```
/interface bridge set bridge protocol-mode=rstp priority=0x1000
/interface bridge monitor bridge once
/interface bridge port monitor [find] once
```
أقل قيمة priority تفوز. اجعل السويتش المركزي هو الرئيسي بيدك، ولا تتركها للصدفة، لأن الجهاز الأقدم قد يفوز بسبب عنوان MAC الأصغر.
## منافذ الأجهزة
```
/interface bridge port set [find interface=ether3] edge=yes bpdu-guard=yes
```
الخيار `edge=yes` يشغّل المنفذ فورًا بلا انتظار، و`bpdu-guard` يغلقه إذا وصل أحدهم سويتشًا مكانه.
> علامات الحلقة: أضواء كل المنافذ تومض بسرعة معًا، والمعالج مرتفع، وفي السجل رسائل عن MAC ينتقل بين منفذين.
@@ ابحث عن جهاز
- من R1 نفّذ ping إلى R2.
- أوجد MAC الخاص بـ R2 من جدول arp.
- أوجد المنفذ الذي خلفه من جدول bridge host.
- اضبط R1 كـ Root Bridge.
@= كتبت سلسلة IP ثم MAC ثم المنفذ.
@= الأمر `/interface bridge monitor bridge once` يعرض `root-bridge: yes`.
!! اعرض جدول عناوين MAC في الـ bridge => /interface bridge host print
!! اجعل أولوية bridge تساوي 0x1000 => /interface bridge set bridge priority=0x1000
?? لماذا تدور الإطارات إلى الأبد في حلقة الطبقة الثانية؟
+ لأن إطار Ethernet لا يحوي TTL
- لأن الراوتر بطيء
- لأن الكابل طويل
= حزمة IP يتناقص فيها TTL عند كل راوتر، والإطار لا يملك مثله.
?? من يصبح Root Bridge؟
- الأعلى أولوية رقميًا
+ صاحب أصغر رقم أولوية، ثم أصغر MAC
- الأحدث
= لذلك نحدد القيمة يدويًا على السويتش المركزي.
?? تعرف IP جهاز مزعج وتريد معرفة منفذه. ما الترتيب؟
- route ثم nat
+ arp ثم bridge host
- dns ثم log
= ARP يعطيك MAC، وجدول bridge يعطيك المنفذ.

# vlan0 | فكرة VLAN بوضوح | 20 | تعرف الفرق بين Access وTrunk وPVID قبل كتابة أي أمر.
عندك سويتش واحد وتريد فصل المحاسبة عن الضيوف. بدل شراء سويتش لكل قسم، تقسم السويتش منطقيًا بـ **VLAN**. كل VLAN شبكة مستقلة لا ترى الأخرى إلا عبر راوتر.
## كيف يعرف السويتش لمن الإطار؟
يضيف بطاقة صغيرة من 4 بايت اسمها **Tag** فيها رقم من 1 إلى 4094. المعيار اسمه 802.1Q.
| المصطلح | معناه | أين يستخدم |
| Access | الإطار يخرج بلا بطاقة | كمبيوتر، طابعة، كاميرا |
| Trunk | يحمل عدة شبكات ببطاقات | بين السويتشات وإلى الراوتر |
| PVID | رقم الشبكة الذي يُعطى للإطار الداخل بلا بطاقة | منفذ Access |
| Hybrid | شبكة بلا بطاقة ومعها شبكات ببطاقة | هاتف وخلفه كمبيوتر |
%% كمبيوتر;بلا بطاقة ~Access VLAN 10~ سويتش ~Trunk 10,20~ راوتر;بوابات الشبكات
## رحلة إطار
1. الكمبيوتر يرسل إطارًا عاديًا.
2. يدخل منفذًا عليه PVID=10، فيصبح ضمن VLAN 10.
3. يخرج من Trunk وعليه البطاقة 10.
4. الراوتر يقرأ البطاقة ويسلمه لواجهة vlan10.
## خطة أرقام مرتبة
اربط رقم الشبكة بالعنوان: VLAN 10 تساوي `10.10.10.0/24`، وVLAN 20 تساوي `10.10.20.0/24`. ستعرف القسم من العنوان مباشرة.
| VLAN | الاسم | الشبكة |
| 10 | الموظفون | 10.10.10.0/24 |
| 20 | الضيوف | 10.10.20.0/24 |
| 30 | الكاميرات | 10.10.30.0/24 |
| 99 | الإدارة | 10.10.99.0/24 |
!> VLAN تفصل الطبقة الثانية فقط. الراوتر سيوصل بينها تلقائيًا ما لم تمنعه بقواعد forward. كثيرون يظنون أن الضيوف معزولون وهم ليسوا كذلك.
@@ صمّم على الورق
مدرسة فيها: إدارة 15 جهازًا، ومعلمون 40، وطلاب 180، وكاميرات 24.
- اختر رقم VLAN وشبكة وقناعًا لكل قسم مع مجال للنمو.
- اكتب المسموح والممنوع بين الأقسام في جدول.
- حدد منافذ Access وTrunk في سويتش من 24 منفذًا.
@= قناع الطلاب يكفي 180 جهازًا مع نمو 30% على الأقل.
@= الكاميرات لا تبدأ أي اتصال نحو الأقسام الأخرى.
?? منفذ عليه كمبيوتر عادي في VLAN 20. ما الإعداد؟
+ Access مع PVID=20
- Trunk لكل الشبكات
- Tagged 20
= الكمبيوتر العادي لا يفهم البطاقات.
?? فصلت الضيوف في VLAN 20 ولم تكتب قواعد. هل يصلون إلى الموظفين؟
- لا أبدًا
+ نعم، لأن الراوتر يوجّه بين شبكاته افتراضيًا
- فقط في الليل
= العزل يحتاج قاعدة forward تمنع.
?? أين تستخدم Trunk؟
- نحو طابعة
+ بين سويتشين يحملان عدة شبكات
- نحو كاميرا
= رابط واحد يحمل كل الشبكات مع بطاقاتها.

# vlan1 | تطبيق Bridge VLAN Filtering | 40 | تنفّذ VLAN بالطريقة الصحيحة في v7 بدون قفل نفسك خارج الجهاز.
هذه الطريقة المعتمدة حاليًا: **bridge واحد** لكل المنافذ، وجدول VLAN داخله، ثم نفعّل التصفية في **آخر خطوة**.
%% الراوتر الأعلى ~ether1 Trunk~ السويتش;bridge1 ~ether3 Access 10~ موظف
## الخطوات بالترتيب
```
# 1. الجسر بدون تصفية حتى ننتهي
/interface bridge add name=bridge1 vlan-filtering=no
# 2. المنافذ مع PVID لمنافذ الأجهزة
/interface bridge port add bridge=bridge1 interface=ether1
/interface bridge port add bridge=bridge1 interface=ether3 pvid=10 frame-types=admit-only-untagged-and-priority-tagged
/interface bridge port add bridge=bridge1 interface=ether4 pvid=20 frame-types=admit-only-untagged-and-priority-tagged
# 3. جدول الشبكات
/interface bridge vlan add bridge=bridge1 vlan-ids=10 tagged=bridge1,ether1 untagged=ether3
/interface bridge vlan add bridge=bridge1 vlan-ids=20 tagged=bridge1,ether1 untagged=ether4
/interface bridge vlan add bridge=bridge1 vlan-ids=99 tagged=bridge1,ether1
# 4. واجهة الإدارة
/interface vlan add interface=bridge1 vlan-id=99 name=vlan99-mgmt
/ip address add address=10.10.99.2/24 interface=vlan99-mgmt
# 5. فعّل التصفية وأنت في Safe Mode
/interface bridge set bridge1 vlan-filtering=yes
```
## لماذا bridge1 موجود داخل tagged؟
هذه النقطة التي يتعثر فيها الجميع. كلمة bridge1 لها دوران: السويتش نفسه، و**المنفذ الذي يصل السويتش بمعالج الراوتر**. إذا أردت أن يكون للراوتر عنوان أو DHCP داخل VLAN، يجب أن يصل الإطار إلى المعالج، فتضيف bridge1 في tagged. وإذا كانت VLAN تمر مرورًا فقط فلا تضفه.
!> لا تنشئ bridge منفصلًا لكل VLAN، ولا تضع واجهة VLAN على ether عضو في bridge. طريقة قديمة تسبب ضياع Hardware Offload ومشاكل مع STP.
## الفحص
```
/interface bridge vlan print
/interface bridge port print
/interface bridge host print where vid=10
```
العمودان `current-tagged` و`current-untagged` يعرضان الواقع وليس ما كتبته فقط.
> على CRS3xx تعمل التصفية داخل شريحة السويتش بسرعة كاملة. على أجهزة أخرى قد تنتقل إلى المعالج حسب الشريحة والإصدار. راجع حرف H بعد التفعيل.
@@ VLAN 10 و20 بين راوترين
- اجعل R1 يعطي Trunk على ether3 نحو R2.
- أضف VLAN 10 و20 و99 على R1 مع عناوين `10.10.X.1/24`.
- على R2 أنشئ واجهة vlan10 وواجهة vlan20 على ether1، واطلب عنوانًا بـ DHCP client على كل واحدة.
- جهّز DHCP server لكل شبكة على R1.
@= أخذ R2 عنوانًا من 10.10.10.0/24 وآخر من 10.10.20.0/24.
@= ما زلت تدخل على R1 بعد تفعيل vlan-filtering.
@= شرحت بكلماتك لماذا أضفت bridge في tagged.
!! أضف VLAN 10 على bridge1: ببطاقة على bridge1 وether1، وبلا بطاقة على ether3 => /interface bridge vlan add bridge=bridge1 vlan-ids=10 tagged=bridge1,ether1 untagged=ether3
!! أنشئ واجهة vlan10 برقم 10 فوق bridge1 => /interface vlan add interface=bridge1 vlan-id=10 name=vlan10
!! فعّل تصفية VLAN على bridge1 => /interface bridge set bridge1 vlan-filtering=yes
?? متى تفعّل vlan-filtering؟
- أول خطوة
+ آخر خطوة وأنت في Safe Mode
- لا نفعّله
= قبل اكتمال الجدول ستقطع التصفية وصولك للجهاز.
?? واجهة vlan10 عليها عنوان وDHCP، لكن لا أحد يأخذ عنوانًا. ماذا نسيت غالبًا؟
+ إضافة bridge1 نفسه في tagged لشبكة 10
- قاعدة NAT
- عنوان DNS
= بدونها لا تصل إطارات الشبكة إلى المعالج.
?? VLAN 50 تمر عبر السويتش بين منفذين ولا يحتاج السويتش عنوانًا فيها. هل تضيف bridge1 في tagged؟
- نعم دائمًا
+ لا، المنفذان فقط
- فقط على CHR
= عدم إضافتها يقلل الترافيك الواصل للمعالج ويقلل سطح الهجوم.

# inter | التوجيه بين الشبكات وعزلها | 25 | تعطي كل VLAN بوابتها وتتحكم بمن يكلّم من.
هذا الأسلوب يسمى **Router on a stick**: كابل واحد من السويتش إلى الراوتر، وفوقه بوابة لكل شبكة.
```
/interface vlan add interface=bridge1 vlan-id=10 name=vlan10-staff
/interface vlan add interface=bridge1 vlan-id=20 name=vlan20-guest
/ip address add address=10.10.10.1/24 interface=vlan10-staff
/ip address add address=10.10.20.1/24 interface=vlan20-guest
# قوائم حسب الثقة
/interface list add name=TRUSTED
/interface list add name=GUEST
/interface list member add list=TRUSTED interface=vlan10-staff
/interface list member add list=GUEST interface=vlan20-guest
```
وتكرر لكل شبكة: pool ثم dhcp-server ثم network.
## سياسة العزل
القاعدة العامة: امنع كل شيء بين الشبكات ثم اسمح بالضروري.
```
/ip firewall filter
add chain=forward connection-state=established,related action=accept
add chain=forward connection-state=invalid action=drop
add chain=forward in-interface-list=TRUSTED action=accept comment="Staff everywhere"
add chain=forward in-interface-list=GUEST out-interface-list=WAN action=accept comment="Guest internet only"
add chain=forward action=drop comment="Drop the rest"
```
الموظف يستطيع فتح طابعة الضيوف، والرد يرجع بفضل established. لكن الضيف لا يستطيع بدء اتصال نحو الموظفين.
!> سلسلة forward لا تحمي الراوتر. الضيف ما زال يصل إلى 10.10.10.1 لأنه عنوان على الراوتر نفسه، وهذا يمر عبر input. سنغلقه في [مرحلة الجدار الناري](#/stage/4).
## استثناء دقيق
```
/ip firewall filter add chain=forward in-interface=vlan20-guest dst-address=10.10.10.50 protocol=tcp dst-port=9100 action=accept comment="Guest print" place-before=[find comment="Drop the rest"]
```
الخيار `place-before` يضع القاعدة قبل المنع. لو جاءت بعده فلن يصلها شيء.
@@ اعزل الضيوف
- أكمل مختبر VLAN السابق، وأضف قواعد العزل على R1.
- على R2 استخدم `/ping 10.10.10.1 src-address=...` من عنوان VLAN 20.
- اسمح للضيوف بالوصول إلى عنوان واحد فقط في شبكة الموظفين.
- اكتب جدولًا: من، إلى من، المتوقع، النتيجة.
@= شبكة الضيوف تصل للإنترنت.
@= عداد قاعدة المنع يزيد عند محاولة الضيف.
@= فسّرت لماذا قد ينجح ping على بوابة الموظفين نفسها.
!! ضع 10.10.20.1/24 على vlan20 => /ip address add address=10.10.20.1/24 interface=vlan20
!! اسمح لقائمة GUEST بالخروج إلى WAN فقط في forward => /ip firewall filter add chain=forward in-interface-list=GUEST out-interface-list=WAN action=accept
?? الموظف يفتح جهاز الضيوف والرد يرجع. ما الذي سمح بالرد؟
- قاعدة الضيوف
+ قاعدة established,related
- NAT
= الرد جزء من اتصال مسجل، لا اتصال جديد.
?? أضفت قاعدة سماح بعد قاعدة drop العامة. ما النتيجة؟
- تعمل بشكل طبيعي
+ لا يصلها أي ترافيك
- تلغي drop
= القواعد تُقرأ من الأعلى، والمطابقة الأولى النهائية تحسم.
?? الضيف يصل إلى 10.10.10.1 رغم المنع في forward. لماذا؟
+ لأن الوجهة عنوان على الراوتر، فتمر عبر input
- لأن VLAN معطلة
- لأن ping لا يمكن منعه
= كل عناوين الراوتر محلية بالنسبة له مهما كانت الواجهة.

# bond | Bonding وربط السويتشات | 20 | تجمع كابلين لزيادة السعة والاعتمادية بدون حلقات.
كابل واحد بين السويتشين نقطة ضعف وعنق زجاجة. **Bonding** يجعل كابلين أو أكثر رابطًا منطقيًا واحدًا.
%% سويتش A ~LACP: ether1 + ether2~ سويتش B
```
/interface bonding add name=bond1 slaves=ether1,ether2 mode=802.3ad transmit-hash-policy=layer-2-and-3
/interface bridge port add bridge=bridge1 interface=bond1
/interface bonding monitor bond1 once
```
## أي وضع تختار؟
| الوضع | متى |
| 802.3ad | الخيار الأول إذا كان الطرفان يدعمان LACP |
| active-backup | تريد احتياطًا فقط، أو الطرفان جهازان مختلفان |
| balance-rr | يرفع سرعة اتصال واحد لكنه قد يخلط ترتيب الحزم |
## الفهم الصحيح للسرعة
رابطان بسرعة 1Gbps لا يعطيان تنزيلًا واحدًا بسرعة 2Gbps. الاتصال الواحد يبقى على كابل واحد حسب نتيجة hash. الفائدة تظهر عندما يعمل عدة مستخدمين معًا.
!> لا تدخل ether1 وether2 في bridge وهما داخل bond1. أدخل bond1 فقط. واضبط الطرفين قبل توصيل الكابل الثاني.
## نصائح السويتشات CRS
- استخدم RouterOS وbridge واحدًا مع hardware offload.
- لا تجعل CRS3xx راوتر إنترنت رئيسيًا، فمعالجه مصمم للسويتشنج.
- للروابط الطويلة استخدم SFP من نفس النوع والموجة على الطرفين.
- راقب قوة الضوء بالأمر `/interface ethernet monitor sfp1 once`.
@@ رابط احتياطي
- أضف لكل من R1 وR2 واجهتين على شبكتين داخليتين `b1` و`b2` في VirtualBox.
- أنشئ bond1 على الطرفين بوضع active-backup.
- ضع عنوانين من 10.99.0.0/30 على الطرفين.
- شغّل ping مستمرًا وعطّل الواجهة الأساسية.
@= انقطع ping لحظات ثم رجع وحده.
@= الأمر `/interface bonding monitor bond1 once` يعرض تغير المنفذ الفعال.
!! أنشئ bond1 من ether1 وether2 بوضع LACP => /interface bonding add name=bond1 slaves=ether1,ether2 mode=802.3ad
?? نسخ ملف واحد عبر LACP من رابطين 1Gbps. ما أقصى سرعة متوقعة؟
- 2Gbps
+ نحو 1Gbps
- 500Mbps
= الاتصال الواحد يسلك كابلًا واحدًا.
?? أي منفذ يدخل في bridge؟
- ether1 وether2
+ bond1
- الثلاثة
= الأعضاء تابعون للرابط، والواجهة المنطقية هي bond1.
?? الطرف الآخر لا يدعم LACP. ما الخيار الآمن للاحتياط؟
+ active-backup
- 802.3ad
- توصيل الكابلين بلا إعداد
= منفذ واحد يعمل، والثاني ينتظر.
