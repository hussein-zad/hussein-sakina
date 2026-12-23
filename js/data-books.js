/* مكتبة سكينة — الكتب المدمجة */
const TOPICS = [
 {id:"addiction", name:"الإدمان والتعافي", ic:"🌿"},
 {id:"parents", name:"التربية والحماية", ic:"🧸"},
 {id:"family", name:"العلاقات والأسرة", ic:"🏡"},
 {id:"growth", name:"النمو الشخصي", ic:"🌱"},
 {id:"spirit", name:"الروحانية والدعاء", ic:"🕌"}
];
const AUDIENCES = [
 {id:"all", name:"للجميع"},
 {id:"adult", name:"للبالغين"},
 {id:"married", name:"للمتزوجين"},
 {id:"teen", name:"للمراهقين"},
 {id:"parents", name:"للوالدين والمربين"}
];
const BOOKS = [
 /* ---- كتب المؤلف ---- */
 {id:"grow-mind", file:"books/grow-mind.pdf", title:"كيف تنمي عقلك من منظور نفسي", author:"أ. حسين أيمن", pages:42, size:"0.6 MB",
  topic:"growth", aud:["all"], own:true, text:true,
  desc:"كيف تنمو الملكات العقلية والنفسية من منظور نفسي: التفكير، العادات، الانتباه، والتوازن الانفعالي."},
 {id:"reflections", file:"books/reflections.pdf", title:"خواطر ورسائل نفسية", author:"أ. حسين أيمن", pages:23, size:"0.5 MB",
  topic:"growth", aud:["all"], own:true, text:true,
  desc:"تأملات في الدين والحياة والأسرة والصحة النفسية، ودروس من سنوات العمل مع الناس."},
 {id:"divorce-study", file:"books/divorce-study.pdf", title:"دراسة حول ظاهرة الطلاق في المجتمع المصري", author:"أ. حسين أيمن", pages:14, size:"0.8 MB",
  topic:"family", aud:["adult","married"], own:true, text:true,
  desc:"دراسة لأسباب الطلاق وآثاره على المجتمع والأسرة، ووسائل تجنّب مخاطره، والأسس الصحيحة للحياة الزوجية."},

 /* ---- الإدمان والتعافي ---- */
 {id:"dopamine", file:"books/dopamine.pdf", title:"التحكم في الدوبامين", author:"نيك ترينتون", pages:180, size:"1.7 MB",
  topic:"addiction", aud:["adult","teen"], own:false, text:true,
  desc:"كيف يعمل الدوبامين في الدماغ، وكيف يتشكل السلوك القهري والبحث عن المكافأة السريعة، وأدوات عملية لاستعادة التوازن والتركيز."},
 {id:"seven-steps", file:"books/seven-steps.pdf", title:"الخطوات السبعة للشفاء من إدمان الإباحية", author:"د. محمد عبد الجواد", pages:69, size:"1.3 MB",
  topic:"addiction", aud:["adult","teen"], own:false, text:true,
  desc:"تعريف الإدمان وعلاماته، ثم خطوات عملية متتابعة للشفاء: الاعتراف، فهم الدائرة، بناء البدائل، ومنع الانتكاس."},
 {id:"breaking-cycle", file:"books/breaking-cycle.pdf", title:"كسر الدائرة: تحرر من إدمان وهواوس المواد الإباحية والشعور بالخزي", author:"", pages:237, size:"2.4 MB",
  topic:"addiction", aud:["adult"], own:false, text:true,
  desc:"مرجع موسّع عن دورة الإدمان والخزي، وأدوات التعافي المعرفية والسلوكية، والتعامل مع الهواجس والانتكاس."},
 {id:"visual-cocaine", file:"books/visual-cocaine.pdf", title:"الكوكايين البصري", author:"", pages:63, size:"4.6 MB",
  topic:"addiction", aud:["adult"], own:false, text:true,
  desc:"كيف تغري الإباحية الدماغ وتؤثر على العلاقات: شرح علمي مبسّط لتأثير المشاهد على نظام المكافأة والارتباط العاطفي."},
 {id:"recovery-path", file:"books/recovery-path.pdf", title:"سبيل التعافي من إدمان الإباحية (برنامج متكامل)", author:"د. محمد عبد الجواد", pages:110, size:"1.9 MB",
  topic:"addiction", aud:["adult","teen"], own:false, text:true,
  desc:"برنامج متكامل للتعافي: فهم الإدمان، الدوافع، بناء الإرادة، الوقاية من الانتكاس، وخطة عملية متدرجة."},
 {id:"feed-good-wolf", file:"books/feed-good-wolf.pdf", title:"أطعم ذئب الخير — برنامج أليكس للتعافي", author:"ترجمة: د. محمد عبد الجواد", pages:136, size:"11.6 MB",
  topic:"addiction", aud:["adult","teen"], own:false, text:true,
  desc:"برنامج تعافٍ عملي مبني على استعارتَي الذئبين: كل سلوك يغذّي جانبًا فيك. أدوات يومية لبناء الحياة التي تريدها."},
 {id:"porn-cycle-90", file:"books/porn-cycle-90.pdf", title:"دائرة الإباحية — افهم دماغك واكسر عادات الإباحية في ٩٠ يومًا", author:"ترجمة: د. محمد عبد الجواد", pages:108, size:"7.7 MB",
  topic:"addiction", aud:["adult","teen"], own:false, text:true,
  desc:"شرح دائرة السلوك في الدماغ، وخطة ٩٠ يومًا عملية مع مهام يومية لكسر العادة وبناء بدائل."},
 {id:"quit-forever", file:"books/quit-forever.pdf", title:"كيف تُقلع عن الإباحية للأبد", author:"شون راسيل — ترجمة: د. محمد عبد الجواد", pages:110, size:"14.2 MB",
  topic:"addiction", aud:["adult"], own:false, text:true,
  desc:"منهج شون راسيل للتخلص من السلوك القهري: تفكيك الاعتقادات التي تغذيه، واستعادة الاختيار."},
 {id:"stop-habit", file:"books/stop-habit.pdf", title:"كيف توقف العادة السرية", author:"أندرو ميشيل — ترجمة: د. محمد عبد الجواد", pages:73, size:"9.9 MB",
  topic:"addiction", aud:["adult","teen"], own:false, text:true,
  desc:"دليل عملي للتعامل مع العادة بلا وصم ولا تخويف: المحفزات، الاستبدال، الروتين، والتعامل مع التعثر."},
 {id:"recovered-stories", file:"books/recovered-stories.pdf", title:"متعافٍ — قصص واقعية وحلول عملية", author:"ترجمة: د. محمد عبد الجواد", pages:60, size:"5.6 MB",
  topic:"addiction", aud:["adult"], own:false, text:true,
  desc:"قصص واقعية لمن تعافوا، وما الذي نفع فعلًا في كل حالة، مع حلول عملية قابلة للتطبيق."},

 /* ---- التربية والحماية ---- */
 {id:"porn-children-dialogue", file:"books/porn-children-dialogue.pdf", title:"الإباحية وخطرها على الأطفال (حوار بين أم وابن)", author:"كريستين جنسون ود. جيل بويرن — ترجمة: د. محمد عبد الجواد", pages:41, size:"4.4 MB",
  topic:"parents", aud:["parents"], own:false, text:true,
  desc:"حوار موجّه بين أم وابنها عن الإباحية: كيف تُفتح المحادثة بهدوء، ماذا نقول، وكيف نحمي الطفل دون تخويف أو لوم."},
 {id:"parents-guide", file:"books/parents-guide.pdf", title:"دليل الوالدين لحماية الأبناء من خطر الإباحية", author:"ترجمة: د. محمد عبد الجواد", pages:59, size:"3.9 MB",
  topic:"parents", aud:["parents"], own:false, text:true,
  desc:"دليل عملي للوالدين: علامات الانتباه، الأمان الرقمي، الحوار المناسب لكل عمر، وخطة حماية أسرية."},
 {id:"protect-young-minds", file:"books/protect-young-minds.pdf", title:"حماية العقول الصغيرة من تأثيرات الإباحية الخطيرة", author:"فريق واعي", pages:345, size:"18.2 MB",
  topic:"parents", aud:["parents"], own:false, text:true,
  desc:"مرجع موسّع لحماية الأطفال والمراهقين: الأثر العصبي والنفسي، الأدوات الرقمية، والحوار التربوي المرحلي."},

 /* ---- الروحانية ---- */
 {id:"adhkar", file:"books/adhkar.pdf", title:"جوامع من أدعية النبي ﷺ وتعوذاته", author:"", pages:4, size:"0.7 MB",
  topic:"spirit", aud:["all"], own:false, text:false,
  desc:"جوامع من أدعية النبي ﷺ وتعوذاته — صفحات مصوّرة (بدون طبقة نصية، القراءة بالعرض)."}
];
